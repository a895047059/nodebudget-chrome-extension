// Local LLM VRAM & GGUF Fit Checker v2.0.0 — Popup Controller (ES module)
// Syncs "My Rig" + default context/KV prefs via storage.local to open HF & Ollama tabs.
// Zero network calls, zero telemetry, zero affiliate links.

import {
  RIG_PRESETS,
  loadUserPrefs,
  saveUserPrefs,
  resolveRig,
  detectWebGpuHint,
} from './src/rigs.mjs';
import {
  computeFit,
  computeUsableVram,
  buildLaunchCommands,
  buildNodeBudgetUrls,
} from './src/vram-engine.mjs';

const REFERENCE_MODELS = Object.freeze([
  Object.freeze({
    id: 'qwen25_7b',
    label: 'Qwen2.5-Coder 7B (GQA)',
    repoSlug: 'unsloth/Qwen2.5-Coder-7B-Instruct-GGUF',
    ollamaTag: 'qwen2.5-coder:7b',
    arch: 'qwen2',
    paramsB: 7.6,
    numLayers: 28,
    hiddenSize: 3584,
    numHeads: 28,
    numKvHeads: 4,
    keyLength: 128,
    valueLength: 128,
  }),
  Object.freeze({
    id: 'gemma3_27b',
    label: 'Gemma 3 27B (SWA 1:6)',
    repoSlug: 'unsloth/gemma-3-27b-it-GGUF',
    ollamaTag: 'gemma3:27b',
    arch: 'gemma3',
    paramsB: 27.4,
    numLayers: 62,
    hiddenSize: 5376,
    numHeads: 32,
    numKvHeads: 16,
    keyLength: 128,
    valueLength: 128,
    slidingWindow: 1024,
  }),
  Object.freeze({
    id: 'qwen3_30b_moe',
    label: 'Qwen3-30B-A3B (MoE)',
    repoSlug: 'unsloth/Qwen3-30B-A3B-GGUF',
    ollamaTag: 'qwen3:30b-a3b',
    arch: 'qwen3moe',
    paramsB: 30.5,
    numLayers: 48,
    hiddenSize: 2048,
    numHeads: 32,
    numKvHeads: 4,
    keyLength: 128,
    valueLength: 128,
    expertCount: 128,
    expertUsedCount: 8,
  }),
  Object.freeze({
    id: 'qwen25_32b',
    label: 'Qwen2.5-Coder 32B (GQA)',
    repoSlug: 'unsloth/Qwen2.5-Coder-32B-Instruct-GGUF',
    ollamaTag: 'qwen2.5-coder:32b',
    arch: 'qwen2',
    paramsB: 32.8,
    numLayers: 64,
    hiddenSize: 5120,
    numHeads: 40,
    numKvHeads: 8,
    keyLength: 128,
    valueLength: 128,
  }),
  Object.freeze({
    id: 'llama33_70b',
    label: 'Llama 3.3 70B (GQA)',
    repoSlug: 'unsloth/Llama-3.3-70B-Instruct-GGUF',
    ollamaTag: 'llama3.3:70b',
    arch: 'llama',
    paramsB: 70.6,
    numLayers: 80,
    hiddenSize: 8192,
    numHeads: 64,
    numKvHeads: 8,
    keyLength: 128,
    valueLength: 128,
  }),
  Object.freeze({
    id: 'qwen3_235b_moe',
    label: 'Qwen3-235B-A22B (MoE)',
    repoSlug: 'unsloth/Qwen3-235B-A22B-GGUF',
    ollamaTag: 'qwen3:235b',
    arch: 'qwen3moe',
    paramsB: 235,
    numLayers: 94,
    hiddenSize: 4096,
    numHeads: 64,
    numKvHeads: 4,
    keyLength: 128,
    valueLength: 128,
    expertCount: 128,
    expertUsedCount: 8,
  }),
  Object.freeze({
    id: 'deepseek_r1_671b',
    label: 'DeepSeek-R1 671B (MLA MoE)',
    repoSlug: 'unsloth/DeepSeek-R1-GGUF',
    ollamaTag: 'deepseek-r1:671b',
    arch: 'deepseek2',
    paramsB: 671,
    numLayers: 61,
    hiddenSize: 7168,
    numHeads: 128,
    numKvHeads: 128,
    kvLoraRank: 512,
    qkRopeHeadDim: 64,
    expertCount: 256,
    expertUsedCount: 8,
  }),
]);

const copyTimers = new WeakMap();
let lastAnnouncement = '';
let currentPrefs = null;
let currentCmds = { llamaServer: '', ollama: '' };

async function copyText(button, tipEl, text) {
  if (!text) return;
  let ok = false;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch {
    ok = false;
  }
  clearTimeout(copyTimers.get(button));
  button.removeAttribute('data-copied');
  button.removeAttribute('data-failed');
  let msg = ok ? 'Copied' : 'Copy failed';
  if (msg === lastAnnouncement) msg += '\u00A0';
  lastAnnouncement = msg;
  tipEl.textContent = '';
  button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
  window.requestAnimationFrame(() => { tipEl.textContent = msg; });
  copyTimers.set(
    button,
    window.setTimeout(() => {
      button.removeAttribute('data-copied');
      button.removeAttribute('data-failed');
      tipEl.textContent = '';
    }, 1800),
  );
}

function populateSelects() {
  const rigSel = document.getElementById('rig-select');
  rigSel.textContent = '';
  for (const preset of RIG_PRESETS) {
    const opt = document.createElement('option');
    opt.value = preset.id;
    opt.textContent = preset.label;
    rigSel.append(opt);
  }
  const customOpt = document.createElement('option');
  customOpt.value = 'custom';
  customOpt.textContent = 'Custom Rig (Manual VRAM / GB/s)';
  rigSel.append(customOpt);

  const modelSel = document.getElementById('model-select');
  modelSel.textContent = '';
  for (const m of REFERENCE_MODELS) {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = m.label;
    if (m.id === 'qwen3_30b_moe') opt.selected = true;
    modelSel.append(opt);
  }
}

function syncFormFromPrefs(prefs) {
  document.getElementById('rig-select').value = prefs.rigId;
  document.getElementById('ctx-select').value = String(prefs.ctx);
  document.getElementById('kv-select').value = prefs.kvQuant;
  document.getElementById('custom-vram').value = String(prefs.customRig.vramGiB);
  document.getElementById('custom-bw').value = String(prefs.customRig.bwGBs);
  document.getElementById('custom-backend').value = prefs.customRig.backend;
  document.getElementById('custom-unified').checked = Boolean(prefs.customRig.unified);
  document.getElementById('custom-panel').hidden = prefs.rigId !== 'custom';
}

function renderEstimate() {
  if (!currentPrefs) return;
  const rig = resolveRig(currentPrefs);
  const usable = computeUsableVram(rig);
  document.getElementById('rig-meta').textContent =
    `${usable.toFixed(1)} GiB usable · ${rig.bwGBs} GB/s · ${rig.backend.toUpperCase()}`;

  const modelId = document.getElementById('model-select').value;
  const quant = document.getElementById('quant-select').value;
  const model = REFERENCE_MODELS.find((m) => m.id === modelId) || REFERENCE_MODELS[0];

  const fit = computeFit(model, rig, {
    ctx: currentPrefs.ctx,
    kvQuant: currentPrefs.kvQuant,
    quant,
  });

  document.getElementById('est-attn').textContent = `${fit.attentionType}${fit.isMoE ? ' · MoE' : ''}`;

  const pill = document.getElementById('fit-pill');
  pill.className = `pill pill-${fit.tone}`;
  pill.textContent = fit.status === 'PARTIAL'
    ? `PARTIAL (-ngl ${fit.ngl}/${fit.numLayers})`
    : (fit.status === 'OOM' ? `OOM (0/${fit.numLayers})` : fit.status);

  document.getElementById('fit-speed').textContent = `~${fit.tokPerSec} tok/s`;
  document.getElementById('fit-total').textContent = `${fit.totalGiB.toFixed(1)} / ${fit.usableGiB.toFixed(1)} GiB`;
  document.getElementById('fit-split').textContent =
    `${fit.weightsGiB.toFixed(1)} wt + ${fit.kvGiB.toFixed(1)} KV + ${fit.overheadGiB.toFixed(1)} ovh`;

  const meter = document.getElementById('fit-meter');
  const pct = Math.min(100, Math.max(4, Math.round((fit.totalGiB / Math.max(1, fit.usableGiB)) * 100)));
  meter.style.width = `${pct}%`;
  meter.className = `meter-fill${fit.tone === 'ok' ? '' : ` ${fit.tone}`}`;

  currentCmds = buildLaunchCommands({
    site: 'huggingface',
    repoSlug: model.repoSlug,
    quant,
    fit,
    ollamaTag: model.ollamaTag,
  });
  document.getElementById('copy-llama').title = currentCmds.llamaServer;
  document.getElementById('copy-ollama').title = currentCmds.ollama;

  const urls = buildNodeBudgetUrls(
    { paramsB: model.paramsB, isMoE: Boolean(fit.isMoE), quant },
    fit,
  );
  document.getElementById('matrix-link').href = urls.vramCheckerUrl;
}

async function handlePrefsChange() {
  const rigId = document.getElementById('rig-select').value;
  document.getElementById('custom-panel').hidden = rigId !== 'custom';
  const patch = {
    rigId,
    ctx: Number(document.getElementById('ctx-select').value),
    kvQuant: document.getElementById('kv-select').value,
    customRig: {
      vramGiB: Number(document.getElementById('custom-vram').value),
      bwGBs: Number(document.getElementById('custom-bw').value),
      backend: document.getElementById('custom-backend').value,
      unified: document.getElementById('custom-unified').checked,
    },
  };
  currentPrefs = await saveUserPrefs(patch);
  renderEstimate();
}

async function initPopup() {
  populateSelects();
  currentPrefs = await loadUserPrefs();
  syncFormFromPrefs(currentPrefs);
  renderEstimate();

  for (const id of ['rig-select', 'ctx-select', 'kv-select', 'custom-backend', 'custom-unified']) {
    document.getElementById(id).addEventListener('change', handlePrefsChange);
  }
  for (const id of ['custom-vram', 'custom-bw']) {
    document.getElementById(id).addEventListener('input', handlePrefsChange);
  }
  for (const id of ['model-select', 'quant-select']) {
    document.getElementById(id).addEventListener('change', renderEstimate);
  }

  document.getElementById('copy-llama').addEventListener('click', (e) => {
    copyText(e.currentTarget, document.getElementById('tip-llama'), currentCmds.llamaServer);
  });
  document.getElementById('copy-ollama').addEventListener('click', (e) => {
    copyText(e.currentTarget, document.getElementById('tip-ollama'), currentCmds.ollama);
  });
  document.getElementById('copy-cli').addEventListener('click', (e) => {
    copyText(e.currentTarget, document.getElementById('tip-cli'), 'uvx gguf-fit doctor');
  });

  const hint = await detectWebGpuHint();
  if (hint && hint.suggestedRigId && hint.suggestedRigId !== currentPrefs.rigId) {
    const hintBox = document.getElementById('webgpu-hint');
    document.getElementById('webgpu-text').textContent = `WebGPU: ${hint.adapterText}`;
    hintBox.hidden = false;
    document.getElementById('webgpu-apply').addEventListener('click', async () => {
      currentPrefs = await saveUserPrefs({ rigId: hint.suggestedRigId });
      syncFormFromPrefs(currentPrefs);
      hintBox.hidden = true;
      renderEstimate();
    });
  }
}

initPopup();
