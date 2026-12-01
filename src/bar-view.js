// Shadow DOM Top Decision Bar renderer & accessible clipboard feedback helper.
// Pure DOM construction (document.createElement + textContent) — zero HTML string injection, zero affiliate links.
// Expects RIG_PRESETS, getShadowSheet, SHADOW_CSS in scope.

const copyTimers = new WeakMap();
let lastAnnouncement = '';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function legacyCopyText(text) {
  try {
    const prev = document.activeElement;
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    if (prev && typeof prev.focus === 'function') prev.focus({ preventScroll: true });
    return ok;
  } catch {
    return false;
  }
}

async function copyWithFeedback(button, tipEl, text) {
  if (!text) return;
  let ok = false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      ok = true;
    } else {
      ok = legacyCopyText(text);
    }
  } catch {
    ok = legacyCopyText(text);
  }

  clearTimeout(copyTimers.get(button));
  button.removeAttribute('data-copied');
  button.removeAttribute('data-failed');
  let msg = ok ? 'Copied' : 'Copy failed';
  if (msg === lastAnnouncement) msg += '\u00A0';
  lastAnnouncement = msg;

  tipEl.textContent = '';
  button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
  window.requestAnimationFrame(() => {
    tipEl.textContent = msg;
  });
  copyTimers.set(
    button,
    window.setTimeout(() => {
      button.removeAttribute('data-copied');
      button.removeAttribute('data-failed');
      tipEl.textContent = '';
    }, 1800),
  );
}

function makeCopyChip(label, cmd, extraClass = '') {
  const wrap = el('span', 'nb-copy-wrap');
  const btn = el('button', `nb-copy-btn ${extraClass}`.trim(), label);
  btn.type = 'button';
  btn.setAttribute('title', cmd);
  const tip = el('span', 'nb-status-tip');
  tip.setAttribute('role', 'status');
  btn.addEventListener('click', () => copyWithFeedback(btn, tip, cmd));
  wrap.append(btn, tip);
  return wrap;
}

function formatVerdictLabel(fit) {
  if (fit.status === 'PARTIAL') return `PARTIAL (-ngl ${fit.ngl}/${fit.numLayers})`;
  if (fit.status === 'OOM') return `OOM (0/${fit.numLayers} layers)`;
  return fit.status;
}

function buildSelectControl(labelText, ariaLabel, options, selectedValue, onChange) {
  const wrap = el('label', 'nb-ctrl');
  wrap.append(el('span', 'nb-ctrl-lbl', labelText));
  const sel = el('select', 'nb-select');
  sel.setAttribute('aria-label', ariaLabel);
  for (const [val, txt] of options) {
    const opt = document.createElement('option');
    opt.value = String(val);
    opt.textContent = txt;
    if (String(val) === String(selectedValue)) opt.selected = true;
    sel.append(opt);
  }
  sel.addEventListener('change', () => onChange(sel.value));
  wrap.append(sel);
  return wrap;
}

function buildBarDom(shadowRoot, state, handlers) {
  shadowRoot.textContent = '';
  const sheet = getShadowSheet();
  if (sheet && 'adoptedStyleSheets' in shadowRoot) {
    shadowRoot.adoptedStyleSheets = [sheet];
  } else {
    const styleEl = document.createElement('style');
    styleEl.textContent = SHADOW_CSS;
    shadowRoot.append(styleEl);
  }

  const { fit, prefs, quantChoices, selectedQuant, bestFit, cmds, urls, sourceLabel } = state;
  const bar = el('aside', 'nb-bar');
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Local LLM VRAM and GGUF Fit Checker');

  // --- Row 1: Identity + Rig / Quant / Context / KV Selectors ---
  const row1 = el('div', 'nb-row');
  const left = el('div', 'nb-group');
  const brand = el('span', 'nb-brand');
  const mark = el('span', 'nb-mark', 'GF');
  mark.setAttribute('aria-hidden', 'true');
  brand.append(mark, el('span', '', 'GGUF Fit'));
  left.append(brand, el('span', 'nb-tag', state.displayLabel));

  if (sourceLabel) {
    const srcBadge = el('span', 'nb-tag nb-tag-exact', sourceLabel);
    srcBadge.setAttribute('title', `Attention: ${fit.attentionType} · ${fit.numLayers} layers`);
    left.append(srcBadge);
  }

  const controls = el('div', 'nb-group');
  const rigOpts = [
    ...RIG_PRESETS.map((p) => [p.id, p.shortLabel]),
    ['custom', `Custom ${prefs.customRig.vramGiB}G`],
  ];
  controls.append(
    buildSelectControl('Rig', 'My hardware rig', rigOpts, prefs.rigId, handlers.onRigChange),
    buildSelectControl(
      'Quant',
      'Model quantization',
      quantChoices.map((c) => [c.id, c.label]),
      selectedQuant,
      handlers.onQuantChange,
    ),
    buildSelectControl(
      'Ctx',
      'Context length',
      [[8192, '8k'], [32768, '32k'], [65536, '64k'], [131072, '128k']],
      prefs.ctx,
      (v) => handlers.onCtxChange(Number(v)),
    ),
    buildSelectControl(
      'KV',
      'KV cache quantization',
      [['fp16', 'FP16'], ['q8_0', 'Q8_0'], ['q4_0', 'Q4_0']],
      prefs.kvQuant,
      handlers.onKvChange,
    ),
  );

  const closeBtn = el('button', 'nb-close', '×');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Dismiss VRAM Fit bar');
  closeBtn.setAttribute('title', 'Dismiss for this page');
  closeBtn.addEventListener('click', handlers.onDismiss);
  controls.append(closeBtn);
  row1.append(left, controls);

  // --- Row 2: Verdict, Breakdown, tok/s, Best-Fit Chip & 1-Click Commands ---
  const row2 = el('div', 'nb-row');
  const metrics = el('div', 'nb-metrics');
  metrics.append(el('span', `nb-pill nb-pill-${fit.tone}`, formatVerdictLabel(fit)));

  const memItem = el('span', 'nb-item');
  memItem.append(
    el('strong', 'nb-val', `${fit.totalGiB.toFixed(1)} / ${fit.usableGiB.toFixed(1)} GiB`),
    el('span', 'nb-subval', `(${fit.weightsGiB.toFixed(1)} wt + ${fit.kvGiB.toFixed(1)} KV + ${fit.overheadGiB.toFixed(1)} ovh)`),
  );
  metrics.append(memItem, el('span', 'nb-sep', '|'));

  const speedItem = el('span', 'nb-item');
  speedItem.append(el('span', 'nb-lbl', 'Est.'), el('strong', 'nb-val', `~${fit.tokPerSec} tok/s`));
  metrics.append(speedItem);

  if (
    bestFit
    && (bestFit.fit.status === 'FITS' || bestFit.fit.status === 'TIGHT')
    && bestFit.group.id !== selectedQuant
    && (fit.status === 'OOM' || fit.status === 'PARTIAL')
  ) {
    const recBtn = el('button', 'nb-rec-btn', `Best fit: ${bestFit.group.quant} (${bestFit.fit.totalGiB.toFixed(1)} GiB)`);
    recBtn.type = 'button';
    recBtn.addEventListener('click', () => handlers.onQuantChange(bestFit.group.id));
    metrics.append(recBtn);
  }

  const actions = el('div', 'nb-actions');
  actions.append(
    makeCopyChip('Copy llama-server', cmds.llamaServer),
    makeCopyChip('Copy ollama', cmds.ollama),
    makeCopyChip('Copy vllm', cmds.vllm),
    makeCopyChip(cmds.ggufFitCli, cmds.ggufFitCli, 'nb-copy-cli'),
  );

  const calcLink = el('a', 'nb-link-sub', 'VRAM Matrix ↗');
  calcLink.href = urls.vramCheckerUrl;
  calcLink.target = '_blank';
  calcLink.rel = 'noopener noreferrer';
  actions.append(calcLink);

  if (fit.totalGiB > 48) {
    const specLink = el('a', 'nb-link-sub', '128G Specs ↗');
    specLink.href = urls.strixSpecUrl;
    specLink.target = '_blank';
    specLink.rel = 'noopener noreferrer';
    actions.append(specLink);
  }

  row2.append(metrics, actions);
  bar.append(row1, row2);
  shadowRoot.append(bar);
}
