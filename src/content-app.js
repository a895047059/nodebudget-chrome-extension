// In-page Shadow DOM VRAM & Cloud GPU Decision Bar controller for Hugging Face & Ollama.
// Pure DOM node construction (document.createElement + textContent) — zero HTML string injection, zero dynamic code eval, zero telemetry.
// Expects parsePageRoute, extractModelSpec, computeExactKvMbPer1k, estimateModelVram, SHADOW_CSS, getShadowSheet in scope.

const HOST_ID = 'nodebudget-vram-bar-host';
const CONFIG_TIMEOUT_MS = 3000;
const dismissedRoutes = new Set();

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function collectPageSignals(route) {
  const h1 = document.querySelector('main h1') || document.querySelector('h1');
  const titleText = h1 ? h1.textContent.replace(/\s+/g, ' ').trim() : document.title || '';
  const badgeChunks = [];

  if (route.site === 'huggingface') {
    const header = h1 ? h1.closest('header') : document.querySelector('main header');
    if (header) {
      const nodes = header.querySelectorAll('a, span, button');
      for (const n of nodes) {
        if (n.children.length > 1) continue;
        const txt = (n.textContent || '').replace(/\s+/g, ' ').trim();
        if (!txt || txt.length > 48) continue;
        if (/\b(\d+(?:\.\d+)?\s*b\s*params|moe|gguf|awq|gptq|fp8|q4_k_m|q8_0|bf16|fp16)\b/i.test(txt)) {
          badgeChunks.push(txt);
        }
      }
    }
    const aside = document.querySelector('aside');
    if (aside) {
      const nodes = aside.querySelectorAll('span, div, a');
      for (const n of nodes) {
        if (n.children.length > 1) continue;
        const txt = (n.textContent || '').replace(/\s+/g, ' ').trim();
        if (!txt || txt.length > 48) continue;
        if (/\b(\d+(?:\.\d+)?\s*b\s*params|mixture[\s-]?of[\s-]?experts)\b/i.test(txt)) {
          badgeChunks.push(txt);
        }
      }
    }
  } else if (route.site === 'ollama') {
    const scope = document.querySelector('main') || document.body;
    const nodes = scope ? scope.querySelectorAll('a, span, button, code') : [];
    for (const n of nodes) {
      if (n.children.length > 1) continue;
      const txt = (n.textContent || '').replace(/\s+/g, ' ').trim();
      if (!txt || txt.length > 40) continue;
      if (/\b\d+(?:\.\d+)?b\b/i.test(txt) || /\b(q4_k_m|q8_0|fp16|bf16|moe)\b/i.test(txt)) {
        badgeChunks.push(txt);
        if (badgeChunks.length >= 12) break;
      }
    }
  }

  return {
    slug: route.modelSlug,
    tag: route.tag || '',
    title: titleText,
    badgesText: badgeChunks.join(' '),
  };
}

function findInsertionAnchor(route) {
  if (route.site === 'huggingface') {
    const h1 = document.querySelector('main h1') || document.querySelector('h1');
    const modelHeader = h1 ? h1.closest('header') : null;
    if (modelHeader && modelHeader.parentNode) {
      return { parent: modelHeader.parentNode, afterNode: modelHeader };
    }
    const main = document.querySelector('main');
    if (main) return { parent: main, afterNode: null };
  }

  if (route.site === 'ollama') {
    const main = document.querySelector('main');
    const h1 = main ? main.querySelector('h1') : document.querySelector('h1');
    if (h1) {
      const headerSection = h1.closest('header') || h1.closest('section') || h1.parentElement;
      if (headerSection && headerSection.parentNode) {
        return { parent: headerSection.parentNode, afterNode: headerSection };
      }
    }
    if (main) return { parent: main, afterNode: null };
  }

  return null;
}

function detectHostTheme(mediaQuery) {
  const root = document.documentElement;
  if (root.classList.contains('dark') || root.dataset.theme === 'dark') return 'dark';
  if (root.classList.contains('light') || root.dataset.theme === 'light') return 'light';
  return mediaQuery && mediaQuery.matches ? 'dark' : 'light';
}

async function fetchSameOriginHfConfig(configUrl) {
  if (!configUrl) return null;
  let parsed;
  try {
    parsed = new URL(configUrl);
  } catch {
    return null;
  }
  if (parsed.origin !== window.location.origin || parsed.hostname !== 'huggingface.co') {
    return null;
  }

  const controller = new AbortController();
  const timerId = window.setTimeout(() => controller.abort(), CONFIG_TIMEOUT_MS);
  try {
    const res = await fetch(parsed.toString(), {
      method: 'GET',
      credentials: 'omit',
      cache: 'force-cache',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = await res.json();
    return computeExactKvMbPer1k(json);
  } catch {
    return null;
  } finally {
    window.clearTimeout(timerId);
  }
}

let activeCleanup = null;
let renderRunId = 0;

function removeExistingBar() {
  if (typeof activeCleanup === 'function') {
    activeCleanup();
    activeCleanup = null;
  }
  const existing = document.getElementById(HOST_ID);
  if (existing) existing.remove();
}

function buildBarDom(shadowRoot, state, onQuantChange, onDismiss) {
  shadowRoot.textContent = '';

  const sheet = getShadowSheet();
  if (sheet && 'adoptedStyleSheets' in shadowRoot) {
    shadowRoot.adoptedStyleSheets = [sheet];
  } else {
    const styleEl = document.createElement('style');
    styleEl.textContent = SHADOW_CSS;
    shadowRoot.append(styleEl);
  }

  const est = state.estimate;
  const bar = el('aside', 'nb-bar');
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'NodeBudget VRAM and Cloud GPU Estimator');

  const left = el('div', 'nb-group');
  const brand = el('span', 'nb-brand');
  const mark = el('span', 'nb-mark', 'NB');
  mark.setAttribute('aria-hidden', 'true');
  brand.append(mark, el('span', '', 'NodeBudget'));
  left.append(brand, el('span', 'nb-tag', est.displayLabel));

  const quantSelect = el('select', 'nb-quant-select');
  quantSelect.setAttribute('aria-label', 'Quantization precision');
  const quantChoices = [
    { key: 'q4_k_m', label: 'Q4_K_M' },
    { key: 'q6_k', label: 'Q6_K' },
    { key: 'fp8', label: 'FP8' },
    { key: 'q8_0', label: 'Q8_0' },
    { key: 'fp16', label: 'BF16' },
  ];
  for (const choice of quantChoices) {
    const opt = document.createElement('option');
    opt.value = choice.key;
    opt.textContent = choice.label;
    if (choice.key === est.quantKey || (est.quantKey === 'q5_k_m' && choice.key === 'q4_k_m')) {
      opt.selected = true;
    }
    quantSelect.append(opt);
  }
  quantSelect.addEventListener('change', () => onQuantChange(quantSelect.value));
  left.append(quantSelect);

  if (est.kvSource === 'config.json') {
    const kvBadge = el('span', 'nb-tag nb-tag-exact', 'Exact KV');
    const attn = est.attentionType ? `${est.attentionType} · ` : '';
    kvBadge.setAttribute(
      'title',
      `Exact KV from config.json (${attn}${est.kvMbPer1kFp16} MiB/1k FP16, ${est.kvMbPer1kQ8} MiB/1k Q8)`,
    );
    left.append(kvBadge);
  }

  const metrics = el('div', 'nb-metrics');
  const kvNote = est.kvSource === 'config.json' ? 'exact config.json KV' : 'estimated KV';

  const vramItem = el('span', 'nb-item');
  vramItem.setAttribute(
    'title',
    `Weights: ${est.weightsGb} GB + 32k Q8 KV: ${est.kvGb} GB + Runtime: ${est.overheadGb} GB (${kvNote})`,
  );
  vramItem.append(
    el('span', 'nb-lbl', `Est. VRAM (${est.ctxK}k Q8 KV):`),
    el('strong', 'nb-val', `${est.totalGb.toFixed(1)} GB`),
  );

  const m4Item = el('span', 'nb-item');
  m4Item.setAttribute('title', `Apple Mac mini M4 Pro 48 GB (~37 GB usable · headroom ${est.m4Pro48.headroomGb >= 0 ? '+' : ''}${est.m4Pro48.headroomGb} GB)`);
  m4Item.append(
    el('span', 'nb-lbl', 'M4 Pro 48G:'),
    el('span', `nb-pill nb-pill-${est.m4Pro48.tone}`, est.m4Pro48.status),
  );

  const strixItem = el('span', 'nb-item');
  strixItem.setAttribute('title', `AMD Strix Halo 128 GB (~96 GB usable · headroom ${est.strixHalo128.headroomGb >= 0 ? '+' : ''}${est.strixHalo128.headroomGb} GB)`);
  strixItem.append(
    el('span', 'nb-lbl', 'Strix Halo 128G:'),
    el('span', `nb-pill nb-pill-${est.strixHalo128.tone}`, est.strixHalo128.status),
  );

  const cloudItem = el('span', 'nb-item');
  cloudItem.append(
    el('span', 'nb-lbl', `${est.cloudGpu.label}:`),
    el('strong', 'nb-val', est.cloudGpu.priceText),
  );

  metrics.append(
    vramItem,
    el('span', 'nb-sep', '|'),
    m4Item,
    el('span', 'nb-sep', '|'),
    strixItem,
    el('span', 'nb-sep', '|'),
    cloudItem,
  );

  const actions = el('div', 'nb-actions');
  const breakEvenLink = el('a', 'nb-link-sub', 'Cloud vs Local ↗');
  breakEvenLink.href = est.urls.breakEvenUrl;
  breakEvenLink.target = '_blank';
  breakEvenLink.rel = 'noopener noreferrer';

  const ctaLink = el('a', 'nb-cta', 'Full Break-Even & Ollama Flags →');
  ctaLink.href = est.urls.vramCheckerUrl;
  ctaLink.target = '_blank';
  ctaLink.rel = 'noopener noreferrer';

  const closeBtn = el('button', 'nb-close', '×');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Dismiss NodeBudget VRAM bar');
  closeBtn.setAttribute('title', 'Dismiss for this page');
  closeBtn.addEventListener('click', onDismiss);

  actions.append(breakEvenLink, ctaLink, closeBtn);
  bar.append(left, metrics, actions);
  shadowRoot.append(bar);
}

async function mountForCurrentPage() {
  const runId = ++renderRunId;
  const route = parsePageRoute(window.location.href);

  if (!route.eligible || dismissedRoutes.has(route.routeKey)) {
    removeExistingBar();
    return;
  }

  const signals = collectPageSignals(route);
  const spec = extractModelSpec(signals);
  if (!spec) {
    removeExistingBar();
    return;
  }

  const anchor = findInsertionAnchor(route);
  if (!anchor) return;

  const state = {
    route,
    spec,
    exactKv: null,
    quantOverride: null,
    estimate: estimateModelVram(spec, { ctxK: 32, kvQuant: 'q8_0' }),
  };
  if (!state.estimate) return;

  removeExistingBar();

  const host = document.createElement('div');
  host.id = HOST_ID;
  host.setAttribute('data-nb-site', route.site);

  const mediaQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const syncTheme = () => host.setAttribute('data-theme', detectHostTheme(mediaQuery));
  syncTheme();

  const onMediaChange = () => syncTheme();
  if (mediaQuery && mediaQuery.addEventListener) {
    mediaQuery.addEventListener('change', onMediaChange);
  }

  const themeObserver = new MutationObserver(() => syncTheme());
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class', 'data-theme'],
  });

  activeCleanup = () => {
    themeObserver.disconnect();
    if (mediaQuery && mediaQuery.removeEventListener) {
      mediaQuery.removeEventListener('change', onMediaChange);
    }
  };

  const shadowRoot = host.attachShadow({ mode: 'open', delegatesFocus: true });

  const rerender = () => {
    state.estimate = estimateModelVram(state.spec, {
      exactKv: state.exactKv,
      quantOverride: state.quantOverride,
      ctxK: 32,
      kvQuant: 'q8_0',
    });
    if (!state.estimate) return;
    window.requestAnimationFrame(() => {
      if (runId !== renderRunId || !host.isConnected) return;
      buildBarDom(shadowRoot, state, handleQuantChange, handleDismiss);
    });
  };

  const handleQuantChange = (nextQuant) => {
    state.quantOverride = nextQuant;
    rerender();
  };

  const handleDismiss = () => {
    dismissedRoutes.add(route.routeKey);
    removeExistingBar();
  };

  buildBarDom(shadowRoot, state, handleQuantChange, handleDismiss);

  await new Promise((resolve) => {
    window.requestAnimationFrame(() => {
      if (runId !== renderRunId) {
        resolve();
        return;
      }
      if (anchor.afterNode && anchor.afterNode.parentNode === anchor.parent) {
        anchor.afterNode.insertAdjacentElement('afterend', host);
      } else {
        anchor.parent.prepend(host);
      }
      resolve();
    });
  });

  if (route.site === 'huggingface' && route.configUrl) {
    const exactKv = await fetchSameOriginHfConfig(route.configUrl);
    if (runId !== renderRunId || !exactKv || !host.isConnected) return;
    state.exactKv = exactKv;
    rerender();
  }
}

function initExtensionOverlay() {
  let lastHref = window.location.href;
  let navTimer = null;

  const scheduleCheck = () => {
    if (navTimer !== null) window.clearTimeout(navTimer);
    navTimer = window.setTimeout(() => {
      navTimer = null;
      if (window.location.href !== lastHref) {
        lastHref = window.location.href;
        mountForCurrentPage();
      }
    }, 220);
  };

  window.addEventListener('popstate', scheduleCheck);
  window.addEventListener('hashchange', scheduleCheck);

  if (window.navigation && typeof window.navigation.addEventListener === 'function') {
    window.navigation.addEventListener('navigatesuccess', scheduleCheck);
  } else {
    const titleEl = document.querySelector('head > title') || document.head;
    if (titleEl) {
      const navObserver = new MutationObserver(() => {
        if (window.location.href !== lastHref) scheduleCheck();
      });
      navObserver.observe(titleEl, { childList: true, subtree: true, characterData: true });
    }
  }

  mountForCurrentPage();
}

initExtensionOverlay();
