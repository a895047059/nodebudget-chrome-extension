// In-page Shadow DOM Decision Bar & HF /tree/main lifecycle controller for Hugging Face & Ollama.
// Coordinates page signals, HF GGUF Range inspection, persistent "My Rig" storage sync, and SPA navigation.

const HOST_ID = 'nodebudget-vram-bar-host';
const dismissedRoutes = new Set();

function collectPageSignals(route) {
  const h1 = document.querySelector('main h1') || document.querySelector('h1');
  const titleText = h1 ? h1.textContent.replace(/\s+/g, ' ').trim() : document.title || '';
  const badgeChunks = [];

  if (route.site === 'huggingface') {
    const header = h1 ? h1.closest('header') : document.querySelector('main header');
    if (header) {
      for (const n of header.querySelectorAll('a, span, button')) {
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
      for (const n of aside.querySelectorAll('span, div, a')) {
        if (n.children.length > 1) continue;
        const txt = (n.textContent || '').replace(/\s+/g, ' ').trim();
        if (!txt || txt.length > 48) continue;
        if (/\b(\d+(?:\.\d+)?\s*b\s*params|mixture[\s-]?of[\s-]?experts)\b/i.test(txt)) {
          badgeChunks.push(txt);
        }
      }
    }
  } else if (route.site === 'ollama') {
    const scope = document.querySelector('main')
      || document.querySelector('body > div[class*="max-w-"]')
      || document.body;
    const nodes = scope ? scope.querySelectorAll('a, span, button, code') : [];
    const smallTags = [];
    for (const n of nodes) {
      if (n.children.length > 1) continue;
      const txt = (n.textContent || '').replace(/\s+/g, ' ').trim();
      if (!txt || txt.length > 40) continue;
      const m = txt.match(/\b(\d+(?:\.\d+)?)b\b/i);
      if (m) {
        const val = Number(m[1]);
        if (val >= 7) badgeChunks.push(txt);
        else smallTags.push(txt);
        if (badgeChunks.length + smallTags.length >= 14) break;
      } else if (/\b(q4_k_m|q8_0|fp16|bf16|moe)\b/i.test(txt)) {
        badgeChunks.push(txt);
      }
    }
    badgeChunks.push(...smallTags);
  }

  return { slug: route.modelSlug, tag: route.tag || '', title: titleText, badgesText: badgeChunks.join(' ') };
}

function findInsertionAnchor(route) {
  if (route.site === 'huggingface') {
    const h1 = document.querySelector('main h1') || document.querySelector('h1');
    const modelHeader = h1 ? h1.closest('header') : null;
    if (modelHeader && modelHeader.parentNode) return { parent: modelHeader.parentNode, afterNode: modelHeader };
    const main = document.querySelector('main');
    if (main) return { parent: main, afterNode: null };
  }
  if (route.site === 'ollama') {
    const main = document.querySelector('main');
    const h1 = main ? main.querySelector('h1') : document.querySelector('h1');
    if (h1) {
      const sec = h1.closest('header') || h1.closest('section') || h1.parentElement;
      if (sec && sec.parentNode) return { parent: sec.parentNode, afterNode: sec };
    }
    if (main) return { parent: main, afterNode: null };
    const container = document.querySelector('body > div[class*="max-w-"]')
      || document.querySelector('body > div');
    if (container) {
      const firstBlock = container.firstElementChild;
      if (firstBlock && firstBlock.parentNode === container) {
        return { parent: container, afterNode: firstBlock };
      }
      return { parent: container, afterNode: null };
    }
  }
  return null;
}

function detectHostTheme(mediaQuery) {
  const root = document.documentElement;
  if (root.classList.contains('dark') || root.dataset.theme === 'dark') return 'dark';
  if (root.classList.contains('light') || root.dataset.theme === 'light') return 'light';
  return mediaQuery && mediaQuery.matches ? 'dark' : 'light';
}

let activeCleanup = null;
let renderRunId = 0;

function removeExistingUi() {
  if (typeof activeCleanup === 'function') {
    activeCleanup();
    activeCleanup = null;
  }
  const existing = document.getElementById(HOST_ID);
  if (existing) existing.remove();
  clearTreeBadges();
}

function buildStateSummary(state) {
  const rig = resolveRig(state.prefs);
  state.rig = rig;

  const modelGroups = state.repoData?.modelGroups || [];
  let quantChoices;
  let selectedGroup = null;
  if (modelGroups.length > 0) {
    quantChoices = modelGroups.map((g) => ({
      id: g.id,
      quant: g.quant,
      label: `${g.quant} (${(g.totalBytes / GIB).toFixed(1)}G)`,
      totalBytes: g.totalBytes,
    }));
    selectedGroup = modelGroups.find((g) => g.id === state.selectedQuant)
      || modelGroups.find((g) => g.quant === 'Q4_K_M')
      || modelGroups[0];
    state.selectedQuant = selectedGroup.id;
  } else {
    const defaults = ['Q4_K_M', 'Q5_K_M', 'Q6_K', 'Q8_0', 'FP16'];
    const det = state.repoData?.archSpec?.configQuant || state.spec.quant;
    if (det && !defaults.includes(det)) defaults.unshift(det);
    quantChoices = defaults.map((q) => ({ id: q, quant: q, label: q, totalBytes: 0 }));
    if (!state.selectedQuant || !defaults.includes(state.selectedQuant)) {
      state.selectedQuant = state.spec.quantDetected ? state.spec.quant : (det || 'Q4_K_M');
    }
  }

  const baseParamsB = state.repoData?.paramsBFromApi || state.spec.paramsB;
  const archSpec = state.repoData?.archSpec || estimateFallbackArch(baseParamsB, state.spec.isMoE, state.spec.activeB);
  state.activeArch = { ...archSpec, paramsB: baseParamsB };

  const selectedQuantName = selectedGroup ? selectedGroup.quant : state.selectedQuant;
  const totalBytes = selectedGroup
    ? selectedGroup.totalBytes
    : (selectedQuantName === 'FP16' || selectedQuantName === 'BF16' ? (state.repoData?.safetensorsTotalBytes || 0) : 0);

  const fit = computeFit(
    { ...state.activeArch, totalBytes, quant: selectedQuantName },
    rig,
    { ctx: state.prefs.ctx, kvQuant: state.prefs.kvQuant },
  );

  const bestFit = modelGroups.length > 1
    ? findBestFitQuant(modelGroups, state.activeArch, rig, { ctx: state.prefs.ctx, kvQuant: state.prefs.kvQuant })
    : null;

  const cmds = buildLaunchCommands({
    site: state.route.site,
    repoSlug: state.route.modelSlug,
    quant: selectedQuantName,
    fit,
    ollamaTag: state.route.site === 'ollama' ? state.route.modelSlug : '',
  });

  const urls = buildNodeBudgetUrls(
    { paramsB: baseParamsB, isMoE: Boolean(state.spec.isMoE || fit.isMoE), quant: selectedQuantName },
    fit,
  );

  state.quantChoices = quantChoices;
  state.fit = fit;
  state.bestFit = bestFit;
  state.cmds = cmds;
  state.urls = urls;
  state.sourceLabel = archSpec.source === 'gguf'
    ? `GGUF · ${archSpec.arch}`
    : (archSpec.source === 'config.json' ? `config.json · ${fit.attentionType}` : null);
  state.displayLabel = archSpec.sizeLabel || state.spec.displayLabel;
}

async function insertHostEl(anchor, host, runId) {
  await new Promise((resolve) => {
    window.requestAnimationFrame(() => {
      if (runId !== renderRunId) { resolve(); return; }
      if (anchor.afterNode && anchor.afterNode.parentNode === anchor.parent) {
        anchor.afterNode.insertAdjacentElement('afterend', host);
      } else {
        anchor.parent.prepend(host);
      }
      resolve();
    });
  });
}

async function mountForCurrentPage() {
  const runId = ++renderRunId;
  const route = parsePageRoute(window.location.href);
  if (!route.eligible || dismissedRoutes.has(route.routeKey)) {
    removeExistingUi();
    return;
  }

  const signals = collectPageSignals(route);
  const spec = extractModelSpec(signals);
  if (!spec && !route.isTreePage) {
    removeExistingUi();
    return;
  }

  const anchor = findInsertionAnchor(route);
  if (!anchor) return;

  const prefs = await loadUserPrefs();
  if (runId !== renderRunId) return;

  const state = {
    route,
    spec: spec || { paramsB: 8, activeB: 8, isMoE: false, quant: 'Q4_K_M', quantDetected: false, displayLabel: route.repo },
    prefs,
    repoData: null,
    selectedQuant: null,
  };
  buildStateSummary(state);
  removeExistingUi();

  const host = document.createElement('div');
  host.id = HOST_ID;
  host.setAttribute('data-nb-site', route.site);

  const mediaQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  let currentTheme = detectHostTheme(mediaQuery);
  const syncTheme = () => {
    currentTheme = detectHostTheme(mediaQuery);
    host.setAttribute('data-theme', currentTheme);
    syncTreeBadgesTheme(currentTheme);
  };
  syncTheme();

  const onMediaChange = () => syncTheme();
  if (mediaQuery && mediaQuery.addEventListener) mediaQuery.addEventListener('change', onMediaChange);

  const themeObserver = new MutationObserver(() => syncTheme());
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });

  let treeObserver = null;
  let treeTimer = null;
  const shadowRoot = host.attachShadow({ mode: 'open', delegatesFocus: true });

  const rerender = () => {
    buildStateSummary(state);
    window.requestAnimationFrame(() => {
      if (runId !== renderRunId || !host.isConnected) return;
      buildBarDom(shadowRoot, state, handlers);
      if (state.route.isTreePage && state.repoData?.modelGroups?.length > 0) {
        renderTreeBadges(state, currentTheme);
      }
    });
  };

  const handlers = {
    onRigChange: async (nextRigId) => {
      state.prefs = await saveUserPrefs({ rigId: nextRigId });
      rerender();
    },
    onQuantChange: (nextQuant) => {
      state.selectedQuant = nextQuant;
      rerender();
    },
    onCtxChange: async (nextCtx) => {
      state.prefs = await saveUserPrefs({ ctx: nextCtx });
      rerender();
    },
    onKvChange: async (nextKv) => {
      state.prefs = await saveUserPrefs({ kvQuant: nextKv });
      rerender();
    },
    onDismiss: () => {
      dismissedRoutes.add(route.routeKey);
      removeExistingUi();
    },
  };

  const unsubPrefs = subscribeUserPrefs((nextPrefs) => {
    if (runId !== renderRunId || !host.isConnected) return;
    state.prefs = nextPrefs;
    rerender();
  });

  if (route.site === 'huggingface' && route.isTreePage) {
    const mainEl = document.querySelector('main') || document.body;
    if (mainEl) {
      treeObserver = new MutationObserver((mutations) => {
        if (!state.repoData?.modelGroups?.length) return;
        const onlySelf = mutations.every((m) => {
          const nodes = [...(m.addedNodes || []), ...(m.removedNodes || [])];
          return nodes.length > 0 && nodes.every((n) => n?.className === BADGE_HOST_CLASS || n?.id === HOST_ID);
        });
        if (onlySelf) return;
        if (treeTimer !== null) window.clearTimeout(treeTimer);
        treeTimer = window.setTimeout(() => {
          treeTimer = null;
          if (runId === renderRunId && host.isConnected) renderTreeBadges(state, currentTheme);
        }, 160);
      });
      treeObserver.observe(mainEl, { childList: true, subtree: true });
    }
  }

  activeCleanup = () => {
    themeObserver.disconnect();
    if (treeObserver) treeObserver.disconnect();
    if (treeTimer !== null) window.clearTimeout(treeTimer);
    unsubPrefs();
    if (mediaQuery && mediaQuery.removeEventListener) mediaQuery.removeEventListener('change', onMediaChange);
  };

  if (spec) {
    buildBarDom(shadowRoot, state, handlers);
    await insertHostEl(anchor, host, runId);
  }

  if (route.site === 'huggingface') {
    const repoData = await inspectHfRepo(route.owner, route.repo, fetch, route.revision);
    if (runId !== renderRunId) return;
    if (!spec && !(repoData?.archSpec || repoData?.modelGroups?.length > 0)) {
      removeExistingUi();
      return;
    }
    state.repoData = repoData;
    if (!host.isConnected) {
      buildStateSummary(state);
      buildBarDom(shadowRoot, state, handlers);
      await insertHostEl(anchor, host, runId);
    }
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
    document.addEventListener('click', () => { window.setTimeout(scheduleCheck, 80); }, true);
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
