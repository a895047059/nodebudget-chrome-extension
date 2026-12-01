// GENERATED FILE — run `node scripts/build-content.mjs` after editing src/*
// Local LLM VRAM & GGUF Fit Checker v2.0.0 (Hugging Face & Ollama ONLY)
// Unminified readable MV3 source — zero telemetry, zero remote code, zero affiliate links.
(function localLlmGgufFitOverlay() {
  'use strict';

  // --- Persistent "My Rig" Presets & Cross-Browser Storage Sync (src/rigs.mjs) ---
// Pure ES module: Persistent "My Rig" hardware presets, cross-browser storage.local sync
// (Chrome + Firefox MV3), and passive WebGPU adapter hint. Zero permissions beyond "storage".

const STORAGE_KEY = 'nb_v2_prefs';

const RIG_PRESETS = Object.freeze([
  Object.freeze({
    id: 'rtx-4090',
    label: 'RTX 4090 (24 GB)',
    shortLabel: 'RTX 4090 24G',
    vramGiB: 24,
    bwGBs: 1008,
    backend: 'cuda',
    unified: false,
    kind: 'discrete',
  }),
  Object.freeze({
    id: 'rtx-5090',
    label: 'RTX 5090 (32 GB)',
    shortLabel: 'RTX 5090 32G',
    vramGiB: 32,
    bwGBs: 1792,
    backend: 'cuda',
    unified: false,
    kind: 'discrete',
  }),
  Object.freeze({
    id: 'dual-3090',
    label: '2× RTX 3090 (48 GB)',
    shortLabel: '2×3090 48G',
    vramGiB: 48,
    bwGBs: 936,
    backend: 'cuda',
    unified: false,
    kind: 'discrete',
  }),
  Object.freeze({
    id: 'rtx-4060-ti-16g',
    label: 'RTX 4060 Ti (16 GB)',
    shortLabel: 'RTX 4060 Ti 16G',
    vramGiB: 16,
    bwGBs: 288,
    backend: 'cuda',
    unified: false,
    kind: 'discrete',
  }),
  Object.freeze({
    id: 'rtx-3060-12g',
    label: 'RTX 3060 (12 GB)',
    shortLabel: 'RTX 3060 12G',
    vramGiB: 12,
    bwGBs: 360,
    backend: 'cuda',
    unified: false,
    kind: 'discrete',
  }),
  Object.freeze({
    id: 'm4-16g',
    label: 'Apple M4 (16 GB)',
    shortLabel: 'M4 16G',
    vramGiB: 16,
    bwGBs: 120,
    backend: 'metal',
    unified: true,
    kind: 'apple_silicon',
  }),
  Object.freeze({
    id: 'm4-24g',
    label: 'Apple M4 (24 GB)',
    shortLabel: 'M4 24G',
    vramGiB: 24,
    bwGBs: 120,
    backend: 'metal',
    unified: true,
    kind: 'apple_silicon',
  }),
  Object.freeze({
    id: 'm4-pro-48g',
    label: 'Apple M4 Pro (48 GB)',
    shortLabel: 'M4 Pro 48G',
    vramGiB: 48,
    bwGBs: 273,
    backend: 'metal',
    unified: true,
    kind: 'apple_silicon',
  }),
  Object.freeze({
    id: 'm4-max-64g',
    label: 'Apple M4 Max (64 GB)',
    shortLabel: 'M4 Max 64G',
    vramGiB: 64,
    bwGBs: 410,
    backend: 'metal',
    unified: true,
    kind: 'apple_silicon',
  }),
  Object.freeze({
    id: 'm4-max-128g',
    label: 'Apple M4 Max (128 GB)',
    shortLabel: 'M4 Max 128G',
    vramGiB: 128,
    bwGBs: 546,
    backend: 'metal',
    unified: true,
    kind: 'apple_silicon',
  }),
  Object.freeze({
    id: 'strix-halo-128g',
    label: 'AMD Strix Halo (128 GB)',
    shortLabel: 'Strix Halo 128G',
    vramGiB: 128,
    bwGBs: 256,
    backend: 'rocm',
    unified: true,
    kind: 'strix_halo',
  }),
]);

const RIG_MAP = Object.freeze(
  Object.fromEntries(RIG_PRESETS.map((r) => [r.id, r])),
);

const DEFAULT_CUSTOM_RIG = Object.freeze({
  vramGiB: 24,
  bwGBs: 500,
  backend: 'cuda',
  unified: false,
  label: 'Custom Rig',
});

const DEFAULT_PREFS = Object.freeze({
  rigId: 'rtx-4090',
  customRig: DEFAULT_CUSTOM_RIG,
  ctx: 32768,
  kvQuant: 'q8_0',
});

const VALID_CTX = new Set([8192, 32768, 65536, 131072]);
const VALID_KV = new Set(['fp16', 'q8_0', 'q4_0']);
const VALID_BACKENDS = new Set(['cuda', 'metal', 'rocm', 'cpu']);

function clampNum(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function normalizePrefs(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const rigId = src.rigId === 'custom' || RIG_MAP[src.rigId] ? src.rigId : DEFAULT_PREFS.rigId;
  const rawCustom = src.customRig && typeof src.customRig === 'object' ? src.customRig : {};
  const backend = VALID_BACKENDS.has(rawCustom.backend) ? rawCustom.backend : 'cuda';
  const unified = Boolean(rawCustom.unified || backend === 'metal');
  const vramGiB = clampNum(rawCustom.vramGiB, 4, 2048, DEFAULT_CUSTOM_RIG.vramGiB);
  const bwGBs = clampNum(rawCustom.bwGBs, 20, 10000, DEFAULT_CUSTOM_RIG.bwGBs);
  const label = typeof rawCustom.label === 'string' && rawCustom.label.trim()
    ? rawCustom.label.trim().slice(0, 32)
    : `Custom (${vramGiB} GB)`;

  const ctxNum = Number(src.ctx);
  const ctx = VALID_CTX.has(ctxNum) ? ctxNum : DEFAULT_PREFS.ctx;
  const kvRaw = String(src.kvQuant || '').toLowerCase();
  const kvQuant = kvRaw === 'f16' ? 'fp16' : (VALID_KV.has(kvRaw) ? kvRaw : DEFAULT_PREFS.kvQuant);

  return {
    rigId,
    customRig: { vramGiB, bwGBs, backend, unified, label },
    ctx,
    kvQuant,
  };
}

function resolveRig(prefs) {
  const norm = normalizePrefs(prefs);
  if (norm.rigId === 'custom') {
    const c = norm.customRig;
    const kind = c.unified
      ? (c.backend === 'metal' ? 'apple_silicon' : (c.backend === 'rocm' ? 'strix_halo' : 'unified'))
      : (c.backend === 'cpu' ? 'cpu' : 'discrete');
    return {
      id: 'custom',
      label: `${c.label} (${c.vramGiB} GB)`,
      shortLabel: `Custom ${c.vramGiB}G`,
      vramGiB: c.vramGiB,
      ramGiB: c.vramGiB,
      bwGBs: c.bwGBs,
      backend: c.backend,
      unified: c.unified,
      kind,
    };
  }
  const preset = RIG_MAP[norm.rigId] || RIG_MAP[DEFAULT_PREFS.rigId];
  return { ...preset, ramGiB: preset.vramGiB };
}

function getStorageApi() {
  const ext = typeof globalThis.browser !== 'undefined' && globalThis.browser?.storage?.local
    ? globalThis.browser
    : (typeof globalThis.chrome !== 'undefined' && globalThis.chrome?.storage?.local ? globalThis.chrome : null);
  return ext ? ext.storage : null;
}

let memoryFallbackPrefs = normalizePrefs(DEFAULT_PREFS);

async function loadUserPrefs() {
  const storage = getStorageApi();
  if (!storage) return { ...memoryFallbackPrefs };
  try {
    const data = await storage.local.get(STORAGE_KEY);
    const parsed = normalizePrefs(data?.[STORAGE_KEY]);
    memoryFallbackPrefs = parsed;
    return parsed;
  } catch {
    return { ...memoryFallbackPrefs };
  }
}

async function saveUserPrefs(patch) {
  const current = await loadUserPrefs();
  const next = normalizePrefs({
    ...current,
    ...patch,
    customRig: patch?.customRig ? { ...current.customRig, ...patch.customRig } : current.customRig,
  });
  memoryFallbackPrefs = next;
  const storage = getStorageApi();
  if (storage) {
    try {
      await storage.local.set({ [STORAGE_KEY]: next });
    } catch {
      // Ignore storage quota or restricted-context errors cleanly
    }
  }
  return next;
}

function subscribeUserPrefs(onChange) {
  const storage = getStorageApi();
  if (!storage || !storage.onChanged || typeof storage.onChanged.addListener !== 'function') {
    return () => {};
  }
  const listener = (changes, areaName) => {
    if (areaName !== 'local' || !changes?.[STORAGE_KEY]) return;
    const next = normalizePrefs(changes[STORAGE_KEY].newValue);
    memoryFallbackPrefs = next;
    onChange(next);
  };
  storage.onChanged.addListener(listener);
  return () => {
    try {
      storage.onChanged.removeListener(listener);
    } catch {
      // Ignore cleanup errors on invalidated context
    }
  };
}

/**
 * Passive WebGPU adapter probe (zero browser permissions required).
 * Suggests a preset rig ID without ever overwriting the user's choice automatically.
 */
async function detectWebGpuHint() {
  try {
    const gpu = globalThis.navigator?.gpu;
    if (!gpu || typeof gpu.requestAdapter !== 'function') return null;
    const adapter = await gpu.requestAdapter();
    if (!adapter) return null;
    const info = adapter.info || (typeof adapter.requestAdapterInfo === 'function' ? await adapter.requestAdapterInfo() : null);
    if (!info) return null;
    const raw = [info.vendor, info.architecture, info.device, info.description].filter(Boolean).join(' ').trim();
    if (!raw) return null;
    const lower = raw.toLowerCase();
    let suggestedRigId = null;
    if (/5090/.test(lower)) suggestedRigId = 'rtx-5090';
    else if (/4090/.test(lower)) suggestedRigId = 'rtx-4090';
    else if (/3090/.test(lower)) suggestedRigId = 'dual-3090';
    else if (/4060\s*ti/.test(lower)) suggestedRigId = 'rtx-4060-ti-16g';
    else if (/3060/.test(lower)) suggestedRigId = 'rtx-3060-12g';
    else if (/8060s|gfx1151|strix\s*halo/.test(lower)) suggestedRigId = 'strix-halo-128g';
    else if (/apple/.test(lower)) {
      const mem = Number(globalThis.navigator?.deviceMemory || 0);
      suggestedRigId = mem >= 32 ? 'm4-pro-48g' : 'm4-24g';
    }
    return {
      adapterText: raw.slice(0, 64),
      vendor: info.vendor || '',
      suggestedRigId,
    };
  } catch {
    return null;
  }
}

  // --- Canonical VRAM, KV-Cache (MHA/GQA/MLA/SWA), MoE tok/s & Launch Commands (src/vram-engine.mjs) ---
// Pure ES module: Canonical LLM VRAM, KV-cache (MHA/GQA/MLA/SWA), MoE tok/s, partial-offload
// (-ngl) fit engine, deterministic CLI launch commands, and A-layer NodeBudget URL builder.
// Equations are shared 1:1 with `gguf-fit` (Python) for <= 0.01 GiB / 0.1 tok/s golden-vector parity.

const GIB = 1024 ** 3;

const BPP = Object.freeze({
  FP16: 16.0,
  BF16: 16.0,
  Q8_0: 8.5,
  Q6_K: 6.56,
  Q5_K_M: 5.69,
  Q4_K_M: 4.85,
  Q4_0: 4.5,
  IQ4_XS: 4.25,
  Q3_K_M: 3.91,
  IQ3_XS: 3.3,
  Q2_K: 3.1,
  IQ2_XXS: 2.06,
});

const EXTRA_BPP = Object.freeze({
  F16: 16.0,
  F32: 32.0,
  FP32: 32.0,
  FP8: 8.5,
  Q5_K_S: 5.5,
  Q5_0: 5.5,
  Q4_K_S: 4.58,
  IQ4_NL: 4.5,
  Q3_K_L: 4.22,
  Q3_K_S: 3.5,
  Q2_K_L: 3.35,
  IQ2_XS: 2.31,
  IQ1_M: 1.75,
  IQ1_S: 1.56,
});

const KV_BYTES = Object.freeze({
  fp16: 2.0,
  q8_0: 1.0625,
  q4_0: 0.5625,
});

const EFF = Object.freeze({
  cuda: 0.75,
  metal: 0.78,
  rocm: 0.68,
  cpu: 0.55,
});

function round1(n) {
  return Number(Number(n).toFixed(1));
}

function round2(n) {
  return Number(Number(n).toFixed(2));
}

function normalizeQuantName(q) {
  const s = String(q || 'Q4_K_M').trim().toUpperCase().replace(/-/g, '_');
  if (s === 'F16') return 'FP16';
  if (s === 'INT8') return 'Q8_0';
  if (s === 'INT4' || s === 'AWQ' || s === 'GPTQ') return 'Q4_K_M';
  return s || 'Q4_K_M';
}

function getBppForQuant(q) {
  const norm = normalizeQuantName(q);
  if (BPP[norm] !== undefined) return BPP[norm];
  if (EXTRA_BPP[norm] !== undefined) return EXTRA_BPP[norm];
  for (const key of Object.keys(BPP)) {
    if (norm.includes(key)) return BPP[key];
  }
  return BPP.Q4_K_M;
}

function normalizeKvQuant(kvQuant) {
  const raw = String(kvQuant || 'q8_0').trim().toLowerCase();
  if (raw === 'f16' || raw === 'fp16') return 'fp16';
  if (raw === 'q4_0' || raw === 'q4') return 'q4_0';
  return 'q8_0';
}

/**
 * Compute usable VRAM/unified-memory budget in GiB for a hardware rig.
 */
function computeUsableVram(rig = {}) {
  const explicit = Number(rig.usableGiB ?? rig.usable_gib);
  if (Number.isFinite(explicit) && explicit > 0) return explicit;

  const backend = String(rig.backend || 'cuda').toLowerCase();
  const kind = String(rig.kind || '').toLowerCase();
  const ramGiB = Number(rig.ramGiB ?? rig.ram_gib ?? rig.vramGiB ?? rig.vram_gib ?? 24);
  const vramGiB = Number(rig.vramGiB ?? rig.vram_gib ?? ramGiB);
  const isApple = kind === 'apple_silicon' || backend === 'metal';
  const isStrix = kind === 'strix_halo' || (backend === 'rocm' && Boolean(rig.unified));

  if (isApple) {
    return ramGiB >= 64 ? ramGiB * 0.80 : ramGiB * 0.75;
  }
  if (isStrix || rig.unified === true || backend === 'cpu') {
    return ramGiB * 0.75;
  }
  return vramGiB * 0.94;
}

function resolveSwaFullLayers(arch, numLayers, model) {
  const explicitFull = Number(model.fullLayers ?? model.full_layers);
  if (Number.isFinite(explicitFull) && explicitFull >= 0) {
    return Math.min(numLayers, Math.floor(explicitFull));
  }
  const ratio = String(model.swaFullRatio ?? model.swa_full_ratio ?? '').toLowerCase();
  const archLower = String(arch || '').toLowerCase();
  if (ratio === 'gemma2' || ratio === '1:1' || /gemma[-_]?2/.test(archLower)) {
    return Math.floor(numLayers / 2);
  }
  if (ratio === 'gemma3' || ratio === '1:6' || /gemma[-_]?3/.test(archLower)) {
    return Math.floor(numLayers / 6);
  }
  return 0;
}

/**
 * Fallback transformer architecture estimate when neither GGUF headers nor config.json are available
 * (e.g., Ollama library pages or gated HF repos).
 */
function estimateFallbackArch(paramsB, isMoE = false, activeB = null) {
  const p = Number(paramsB) || 8;
  let numLayers = 32;
  let hiddenSize = 4096;
  let numHeads = 32;
  let numKvHeads = 8;
  if (p <= 4) { numLayers = 28; hiddenSize = 2560; numHeads = 20; numKvHeads = 4; }
  else if (p <= 9) { numLayers = 32; hiddenSize = 4096; numHeads = 32; numKvHeads = 8; }
  else if (p <= 16) { numLayers = 48; hiddenSize = 5120; numHeads = 40; numKvHeads = 8; }
  else if (p <= 38) { numLayers = isMoE ? 48 : 64; hiddenSize = isMoE ? 2048 : 5120; numHeads = isMoE ? 32 : 40; numKvHeads = isMoE ? 4 : 8; }
  else if (p <= 80) { numLayers = 80; hiddenSize = 8192; numHeads = 64; numKvHeads = 8; }
  else if (p <= 150) { numLayers = 48; hiddenSize = 5120; numHeads = 40; numKvHeads = 8; }
  else { numLayers = 64; hiddenSize = 6144; numHeads = 48; numKvHeads = 8; }

  const keyLength = 128;
  const valueLength = 128;
  let expertCount = 0;
  let expertUsedCount = 0;
  if (isMoE) {
    expertCount = 128;
    const ratio = activeB && activeB > 0 && activeB < p ? activeB / p : 0.1;
    expertUsedCount = Math.max(1, Math.round(expertCount * ratio));
  }
  return {
    arch: isMoE ? 'moe' : 'llama',
    numLayers,
    hiddenSize,
    numHeads,
    numKvHeads,
    keyLength,
    valueLength,
    kvLoraRank: 0,
    qkRopeHeadDim: 0,
    slidingWindow: 0,
    expertCount,
    expertUsedCount,
    paramsB: p,
    source: 'heuristic',
  };
}

/**
 * Parse Hugging Face config.json into canonical model architecture fields for computeFit().
 */
function parseConfigJsonArch(rawConfig) {
  if (!rawConfig || typeof rawConfig !== 'object') return null;
  const cfg = rawConfig.text_config && typeof rawConfig.text_config === 'object'
    ? rawConfig.text_config
    : rawConfig;

  const numLayers = Number(cfg.num_hidden_layers ?? cfg.n_layer ?? cfg.num_layers);
  if (!Number.isFinite(numLayers) || numLayers <= 0 || numLayers > 1000) return null;

  const arch = String(cfg.model_type || rawConfig.model_type || (rawConfig.architectures?.[0] ?? 'llama')).toLowerCase();
  const numHeads = Number(cfg.num_attention_heads ?? cfg.n_head ?? cfg.num_heads) || 0;
  const hiddenSize = Number(cfg.hidden_size ?? cfg.n_embd ?? cfg.d_model) || 0;
  let numKvHeads = Number(cfg.num_key_value_heads ?? cfg.num_kv_heads);
  if (!Number.isFinite(numKvHeads) || numKvHeads <= 0) {
    numKvHeads = cfg.multi_query === true ? 1 : numHeads;
  }

  const kvLoraRank = Number(cfg.kv_lora_rank ?? 0) || 0;
  const qkRopeHeadDim = Number(cfg.qk_rope_head_dim ?? 0) || 0;
  const headDim = Number(cfg.head_dim ?? 0) || (numHeads > 0 && hiddenSize > 0 ? hiddenSize / numHeads : 0);
  if (kvLoraRank <= 0 && (!Number.isFinite(headDim) || headDim <= 0 || numKvHeads <= 0)) {
    return null;
  }

  const slidingWindow = Number(cfg.sliding_window ?? 0) || 0;
  const expertCount = Number(cfg.num_local_experts ?? cfg.n_routed_experts ?? cfg.num_experts ?? rawConfig.num_local_experts ?? 0) || 0;
  const expertUsedCount = Number(cfg.num_experts_per_tok ?? cfg.num_selected_experts ?? rawConfig.num_experts_per_tok ?? 0) || 0;
  const maxContext = Number(cfg.max_position_embeddings ?? cfg.n_positions ?? 0) || null;

  let configQuant = null;
  const qCfg = rawConfig.quantization_config || cfg.quantization_config;
  if (qCfg && typeof qCfg === 'object') {
    const method = String(qCfg.quant_method || '').toLowerCase();
    const bits = Number(qCfg.bits || 0);
    if (method === 'fp8' || method === 'fbgemm_fp8') configQuant = 'FP8';
    else if (bits === 4 || method === 'awq' || method === 'gptq') configQuant = 'Q4_K_M';
    else if (bits === 8) configQuant = 'Q8_0';
  }

  return {
    arch,
    numLayers,
    hiddenSize,
    numHeads,
    numKvHeads,
    keyLength: headDim,
    valueLength: headDim,
    kvLoraRank,
    qkRopeHeadDim,
    slidingWindow,
    expertCount: expertCount > 1 ? expertCount : 0,
    expertUsedCount: expertCount > 1 && expertUsedCount > 0 ? expertUsedCount : 0,
    maxContext,
    configQuant,
    source: 'config.json',
  };
}

/**
 * Canonical VRAM & Decode Throughput Fit Engine (1:1 parity with Python `gguf-fit`).
 *
 * @param {object} model - Model architecture & size fields (camelCase or snake_case).
 * @param {object} rig - Hardware profile `{ vramGiB, ramGiB?, bwGBs, backend, unified?, kind? }`.
 * @param {object} [options] - `{ ctx?: number, ctxK?: number, kvQuant?: 'fp16'|'q8_0'|'q4_0', quant?: string }`.
 * @returns {object} Exact fit breakdown: weightsGiB, kvGiB, overheadGiB, totalGiB, usableGiB,
 *   headroomGiB, status ('FITS'|'TIGHT'|'PARTIAL'|'OOM'), ngl, numLayers, offloadRatio,
 *   activeGiB, tokPerSec, attentionType, ctx, kvQuant, quant.
 */
function computeFit(model = {}, rig = {}, options = {}) {
  const ctx = Number(options.ctx) > 0
    ? Math.floor(Number(options.ctx))
    : (Number(options.ctxK) > 0 ? Math.floor(Number(options.ctxK) * 1024) : 8192);
  const kvQuant = normalizeKvQuant(options.kvQuant ?? options.kv_quant ?? 'fp16');
  const kvBytes = KV_BYTES[kvQuant] ?? 2.0;

  const quant = normalizeQuantName(options.quant ?? model.quant ?? model.quantType ?? 'Q4_K_M');
  const totalBytes = Number(model.totalBytes ?? model.total_bytes ?? 0);
  const paramsB = Number(model.paramsB ?? model.params_b ?? 0);
  const bpp = getBppForQuant(quant);
  const weightsGiB = totalBytes > 0
    ? totalBytes / GIB
    : (paramsB * 1e9 * bpp / 8) / GIB;

  const arch = String(model.arch ?? model.architecture ?? 'llama');
  const numLayers = Math.max(1, Math.floor(Number(model.numLayers ?? model.num_layers ?? 32) || 32));
  const hiddenSize = Number(model.hiddenSize ?? model.hidden_size ?? 4096) || 4096;
  const numHeads = Math.max(1, Number(model.numHeads ?? model.num_heads ?? 32) || 32);
  const numKvHeads = Math.max(1, Number(model.numKvHeads ?? model.num_kv_heads ?? numHeads) || numHeads);
  const keyLength = Number(model.keyLength ?? model.key_length ?? 0) || 0;
  const valueLength = Number(model.valueLength ?? model.value_length ?? 0) || 0;
  const kvLoraRank = Number(model.kvLoraRank ?? model.kv_lora_rank ?? 0) || 0;
  const qkRopeHeadDim = Number(model.qkRopeHeadDim ?? model.qk_rope_head_dim ?? 0) || 0;
  const slidingWindow = Number(model.slidingWindow ?? model.sliding_window ?? 0) || 0;
  const expertCount = Number(model.expertCount ?? model.expert_count ?? 0) || 0;
  const expertUsedCount = Number(model.expertUsedCount ?? model.expert_used_count ?? 0) || 0;

  let kvBytesTotal = 0;
  let attentionType = 'GQA';
  if (kvLoraRank > 0) {
    attentionType = 'MLA';
    kvBytesTotal = numLayers * ctx * (kvLoraRank + qkRopeHeadDim) * kvBytes;
  } else {
    const kDim = keyLength > 0 ? keyLength : (hiddenSize / numHeads);
    const vDim = valueLength > 0 ? valueLength : kDim;
    let effectiveLayerTokens = numLayers * ctx;
    if (slidingWindow > 0 && slidingWindow < ctx) {
      attentionType = 'SWA';
      const fullLayers = resolveSwaFullLayers(arch, numLayers, model);
      const swaLayers = numLayers - fullLayers;
      effectiveLayerTokens = fullLayers * ctx + swaLayers * Math.min(ctx, slidingWindow);
    } else {
      attentionType = numKvHeads < numHeads ? 'GQA' : 'MHA';
    }
    kvBytesTotal = effectiveLayerTokens * numKvHeads * (kDim + vDim) * kvBytes;
  }

  const kvGiB = kvBytesTotal / GIB;
  const overheadGiB = Math.max(0.5, 0.4 + 0.03 * weightsGiB + 0.06 * kvGiB);
  const totalGiB = weightsGiB + kvGiB + overheadGiB;
  const usableGiB = computeUsableVram(rig);
  const headroomGiB = usableGiB - totalGiB;

  let status;
  let ngl = numLayers;
  if (totalGiB <= usableGiB * 0.90) {
    status = 'FITS';
  } else if (totalGiB <= usableGiB) {
    status = 'TIGHT';
  } else {
    const perLayerGiB = weightsGiB / Math.max(1, numLayers);
    ngl = Math.max(0, Math.min(numLayers, Math.floor((usableGiB - kvGiB - overheadGiB) / Math.max(1e-9, perLayerGiB))));
    status = ngl >= 1 ? 'PARTIAL' : 'OOM';
  }

  const isMoE = expertCount > 0 && expertUsedCount > 0;
  const activeGiB = isMoE
    ? weightsGiB * (0.08 + 0.92 * (expertUsedCount / expertCount))
    : weightsGiB;

  const backend = String(rig.backend || 'cuda').toLowerCase();
  const bwGBs = Math.max(1, Number(rig.bwGBs ?? rig.bw_gbs ?? 500) || 500);
  const eff = EFF[backend] ?? 0.75;

  let tokPerSec;
  if (totalGiB <= usableGiB) {
    tokPerSec = (bwGBs * eff) / Math.max(0.1, activeGiB + kvGiB * 0.5);
  } else {
    const offload = ngl / Math.max(1, numLayers);
    const tGpu = (activeGiB * offload + kvGiB * 0.5) / Math.max(1e-6, bwGBs * eff);
    const tCpu = (activeGiB * (1 - offload)) / (50 * 0.55);
    tokPerSec = 1 / Math.max(1e-6, tGpu + tCpu);
  }

  const tone = status === 'FITS' ? 'ok' : (status === 'TIGHT' || status === 'PARTIAL' ? 'warn' : 'bad');

  return {
    weightsGiB: round2(weightsGiB),
    kvGiB: round2(kvGiB),
    overheadGiB: round2(overheadGiB),
    totalGiB: round2(totalGiB),
    usableGiB: round2(usableGiB),
    headroomGiB: round2(headroomGiB),
    status,
    tone,
    ngl,
    numLayers,
    offloadRatio: round2(ngl / Math.max(1, numLayers)),
    activeGiB: round2(activeGiB),
    tokPerSec: round1(tokPerSec),
    attentionType,
    isMoE,
    ctx,
    kvQuant,
    quant,
  };
}

/**
 * Pick the highest-quality quantization that fits (FITS preferred, then TIGHT) on the user's rig.
 */
function findBestFitQuant(ggufGroups, archSpec, rig, options = {}) {
  if (!Array.isArray(ggufGroups) || ggufGroups.length === 0) return null;
  const evaluated = ggufGroups
    .filter((g) => !g.isMmproj && g.totalBytes > 0)
    .map((group) => ({
      group,
      fit: computeFit({ ...archSpec, totalBytes: group.totalBytes, quant: group.quant }, rig, options),
    }))
    .sort((a, b) => b.group.totalBytes - a.group.totalBytes);

  return (
    evaluated.find((x) => x.fit.status === 'FITS') ||
    evaluated.find((x) => x.fit.status === 'TIGHT') ||
    evaluated[evaluated.length - 1] ||
    null
  );
}

/**
 * Compile deterministic 1-click copyable launch commands for llama-server, ollama, vllm, and gguf-fit.
 */
function buildLaunchCommands({
  site = 'huggingface',
  repoSlug = '',
  quant = 'Q4_K_M',
  fit = {},
  ollamaTag = '',
} = {}) {
  const ctx = fit.ctx || 32768;
  const kvQuant = normalizeKvQuant(fit.kvQuant || 'q8_0');
  const ngl = fit.status === 'FITS' || fit.status === 'TIGHT' ? 99 : Math.max(0, fit.ngl ?? 0);
  const kvFlags = kvQuant === 'fp16' ? '' : ` -ctk ${kvQuant} -ctv ${kvQuant}`;
  const ollamaKv = kvQuant === 'fp16' ? 'f16' : kvQuant;

  const targetHf = repoSlug ? `${repoSlug}:${quant}` : `model:${quant}`;
  const llamaServer = `llama-server -hf ${targetHf} -c ${ctx} -ngl ${ngl} --flash-attn on${kvFlags}`;

  const ollamaTarget = site === 'ollama'
    ? (ollamaTag || repoSlug || 'qwen2.5-coder:7b')
    : `hf.co/${targetHf}`;
  const ollama = `OLLAMA_FLASH_ATTENTION=1 OLLAMA_KV_CACHE_TYPE=${ollamaKv} OLLAMA_CONTEXT_LENGTH=${ctx} ollama run ${ollamaTarget}`;

  const vllmKv = kvQuant !== 'fp16' ? ' --kv-cache-dtype fp8' : '';
  const vllmTarget = repoSlug || 'org/model';
  const vllm = `vllm serve ${vllmTarget} --max-model-len ${ctx} --gpu-memory-utilization 0.90${vllmKv}`;

  const ggufFitCli = site === 'huggingface' && repoSlug
    ? `uvx gguf-fit ${repoSlug}`
    : `uvx gguf-fit --ctx ${ctx} --kv ${kvQuant}`;

  return { llamaServer, ollama, vllm, ggufFitCli };
}

/**
 * Build strictly A-layer NodeBudget deep links (zero affiliate redirects).
 */
function buildNodeBudgetUrls(spec = {}, fit = {}) {
  const paramsB = Number(spec.paramsB || 32);
  const isMoE = Boolean(spec.isMoE || fit.isMoE);
  let modelId = 'qwen_32b';
  if (paramsB <= 10) modelId = 'qwen_7b';
  else if (paramsB <= 20) modelId = 'qwen_14b';
  else if (paramsB <= 42) modelId = isMoE ? 'qwen_30b_moe' : 'qwen_32b';
  else if (paramsB <= 90) modelId = 'llama_70b';
  else if (paramsB <= 170) modelId = 'moe_122b';
  else modelId = 'moe_235b';

  const qNorm = normalizeQuantName(fit.quant || spec.quant || 'Q4_K_M');
  const siteQuant = qNorm === 'FP16' || qNorm === 'BF16'
    ? 'fp16'
    : (qNorm === 'Q8_0' || qNorm === 'FP8' ? 'q8_0' : (qNorm === 'Q6_K' ? 'q6_k' : 'q4_k_m'));
  const ctxK = Math.max(4, Math.round((fit.ctx || 32768) / 1024));
  const kvQuant = normalizeKvQuant(fit.kvQuant || 'q8_0');
  const modelClass = paramsB <= 45 ? '32b_dense' : (paramsB <= 90 && !isMoE ? '70b_dense' : '120b_moe');

  const vramParams = new URLSearchParams({
    model: modelId,
    q: siteQuant,
    ctx: String(ctxK),
    kv: kvQuant,
    from: 'ext',
  });
  const breakEvenParams = new URLSearchParams({ mc: modelClass, from: 'ext' });

  return {
    vramCheckerUrl: `https://nodebudget.dev/tools/local-llm-vram-mini-pc-checker/?${vramParams.toString()}`,
    breakEvenUrl: `https://nodebudget.dev/tools/llm-api-vs-local-vs-gpu/?${breakEvenParams.toString()}`,
    strixSpecUrl: 'https://nodebudget.dev/specs/strix-halo-128gb-vs-mac-mini-m4-pro/',
    methodologyUrl: 'https://nodebudget.dev/guides/claude-code-local-llm-vs-gpu-cloud-break-even/',
    mappedModelId: modelId,
    mappedModelClass: modelClass,
  };
}

  // --- Pure DataView GGUF v2/v3 Binary Header Parser & Multi-Shard Grouper (src/gguf-parser.mjs) ---
// Pure vanilla JS DataView binary parser for GGUF v2 & v3 headers (fast-skips tokenizer.* arrays
// by raw byte offset without decoding strings) + multi-shard GGUF filename grouping.

const GGUF_MAGIC = 0x46554747; // "GGUF" little-endian
const SCALAR_SIZES = Object.freeze({
  0: 1, 1: 1, 2: 2, 3: 2, 4: 4, 5: 4, 6: 4, 7: 1, 10: 8, 11: 8, 12: 8,
});

const GGUF_FILE_TYPES = Object.freeze({
  0: 'F32', 1: 'FP16', 2: 'Q4_0', 3: 'Q4_1', 7: 'Q8_0', 8: 'Q5_0', 9: 'Q5_1',
  10: 'Q2_K', 11: 'Q3_K_S', 12: 'Q3_K_M', 13: 'Q3_K_L', 14: 'Q4_K_S', 15: 'Q4_K_M',
  16: 'Q5_K_S', 17: 'Q5_K_M', 18: 'Q6_K', 19: 'IQ2_XXS', 20: 'IQ2_XS', 21: 'Q2_K_S',
  22: 'IQ3_XS', 23: 'IQ3_XXS', 24: 'IQ1_S', 25: 'IQ4_NL', 26: 'IQ3_S', 27: 'IQ3_M',
  28: 'IQ2_S', 29: 'IQ2_M', 30: 'IQ4_XS', 31: 'IQ1_M', 32: 'BF16',
});

const utf8Decoder = new TextDecoder('utf-8');

function readU64(view, offset) {
  if (offset + 8 > view.byteLength) return null;
  return view.getUint32(offset + 4, true) * 4294967296 + view.getUint32(offset, true);
}

function readString(view, bytes, offset) {
  const len = readU64(view, offset);
  if (len === null || offset + 8 + len > view.byteLength) return null;
  return {
    value: utf8Decoder.decode(bytes.subarray(offset + 8, offset + 8 + len)),
    nextOffset: offset + 8 + len,
  };
}

function skipValue(view, type, offset) {
  const scalarSize = SCALAR_SIZES[type];
  if (scalarSize !== undefined) {
    const next = offset + scalarSize;
    return next <= view.byteLength ? next : null;
  }
  if (type === 8) {
    const len = readU64(view, offset);
    if (len === null || offset + 8 + len > view.byteLength) return null;
    return offset + 8 + len;
  }
  if (type === 9) {
    if (offset + 12 > view.byteLength) return null;
    const elemType = view.getUint32(offset, true);
    const count = readU64(view, offset + 4);
    if (count === null) return null;
    let cur = offset + 12;
    const elemScalar = SCALAR_SIZES[elemType];
    if (elemScalar !== undefined) {
      const next = cur + count * elemScalar;
      return next <= view.byteLength ? next : null;
    }
    for (let i = 0; i < count; i++) {
      cur = skipValue(view, elemType, cur);
      if (cur === null) return null;
    }
    return cur;
  }
  return null;
}

function readScalar(view, type, offset) {
  const size = SCALAR_SIZES[type];
  if (size === undefined || offset + size > view.byteLength) return null;
  let value;
  switch (type) {
    case 0: value = view.getUint8(offset); break;
    case 1: value = view.getInt8(offset); break;
    case 2: value = view.getUint16(offset, true); break;
    case 3: value = view.getInt16(offset, true); break;
    case 4: value = view.getUint32(offset, true); break;
    case 5: value = view.getInt32(offset, true); break;
    case 6: value = view.getFloat32(offset, true); break;
    case 7: value = view.getUint8(offset) !== 0; break;
    case 10: value = readU64(view, offset); break;
    case 11: value = Number(view.getBigInt64(offset, true)); break;
    case 12: value = view.getFloat64(offset, true); break;
    default: return null;
  }
  return { value, nextOffset: offset + size };
}

function readNumericArrayAverage(view, offset) {
  if (offset + 12 > view.byteLength) return null;
  const elemType = view.getUint32(offset, true);
  const count = readU64(view, offset + 4);
  const elemSize = SCALAR_SIZES[elemType];
  if (count === null || elemSize === undefined || count === 0 || count > 512) return null;
  const end = offset + 12 + count * elemSize;
  if (end > view.byteLength) return null;
  let sum = 0;
  let cur = offset + 12;
  for (let i = 0; i < count; i++) {
    const r = readScalar(view, elemType, cur);
    if (!r) return null;
    sum += Number(r.value);
    cur = r.nextOffset;
  }
  return { value: sum / count, nextOffset: end };
}

/**
 * Extract canonical architecture spec from parsed GGUF KV metadata.
 */
function extractArchFromGgufMetadata(kv = {}) {
  const arch = String(kv['general.architecture'] || '').trim().toLowerCase();
  if (!arch) return null;

  const getNum = (...suffixes) => {
    for (const s of suffixes) {
      const val = kv[`${arch}.${s}`] ?? kv[s];
      if (Number.isFinite(Number(val)) && Number(val) > 0) return Number(val);
    }
    return 0;
  };

  const numLayers = getNum('block_count');
  const hiddenSize = getNum('embedding_length');
  const numHeads = getNum('attention.head_count');
  const numKvHeads = getNum('attention.head_count_kv') || numHeads;
  const keyLength = getNum('attention.key_length');
  const valueLength = getNum('attention.value_length');
  const maxContext = getNum('context_length') || null;
  const slidingWindow = getNum('attention.sliding_window');
  const kvLoraRank = getNum('attention.kv_lora_rank', 'kv_lora_rank');
  const qkRopeHeadDim = getNum('attention.qk_rope_head_dim', 'rope.dimension_count');
  const expertCount = getNum('expert_count');
  const expertUsedCount = getNum('expert_used_count');
  const fileTypeId = Number(kv['general.file_type']);
  const fileTypeQuant = Number.isFinite(fileTypeId) && GGUF_FILE_TYPES[fileTypeId] ? GGUF_FILE_TYPES[fileTypeId] : null;
  const sizeLabel = typeof kv['general.size_label'] === 'string' ? kv['general.size_label'] : null;

  const hasCoreArch = Boolean(
    numLayers > 0 && (kvLoraRank > 0 || (numHeads > 0 && (keyLength > 0 || hiddenSize > 0))),
  );

  return {
    arch,
    numLayers,
    hiddenSize,
    numHeads,
    numKvHeads,
    keyLength: keyLength || (numHeads > 0 && hiddenSize > 0 ? hiddenSize / numHeads : 0),
    valueLength: valueLength || keyLength || (numHeads > 0 && hiddenSize > 0 ? hiddenSize / numHeads : 0),
    maxContext,
    slidingWindow,
    kvLoraRank,
    qkRopeHeadDim: kvLoraRank > 0 ? qkRopeHeadDim : 0,
    expertCount: expertCount > 1 ? expertCount : 0,
    expertUsedCount: expertCount > 1 && expertUsedCount > 0 ? expertUsedCount : 0,
    fileTypeQuant,
    sizeLabel,
    hasCoreArch,
    source: 'gguf',
  };
}

/**
 * Parse a GGUF v2 or v3 binary header from an ArrayBuffer or Uint8Array.
 * Fast-skips tokenizer.* arrays without decoding strings; reports truncation cleanly.
 */
function parseGgufHeader(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.byteLength < 24) return { ok: false, error: 'buffer_too_small' };
  if (view.getUint32(0, true) !== GGUF_MAGIC) return { ok: false, error: 'invalid_magic' };
  const version = view.getUint32(4, true);
  if (version !== 2 && version !== 3) return { ok: false, error: `unsupported_version_${version}` };
  const tensorCount = readU64(view, 8);
  const kvCount = readU64(view, 16);
  if (tensorCount === null || kvCount === null || kvCount > 100000) {
    return { ok: false, error: 'invalid_counts' };
  }

  const metadata = {};
  let offset = 24;
  let truncated = false;
  let skippedTokenizerKeys = 0;

  for (let i = 0; i < kvCount; i++) {
    const keyRes = readString(view, bytes, offset);
    if (!keyRes) { truncated = true; break; }
    const key = keyRes.value;
    offset = keyRes.nextOffset;
    if (offset + 4 > view.byteLength) { truncated = true; break; }
    const valType = view.getUint32(offset, true);
    offset += 4;

    if (key.startsWith('tokenizer.')) {
      skippedTokenizerKeys += 1;
      const next = skipValue(view, valType, offset);
      if (next === null) { truncated = true; break; }
      offset = next;
      continue;
    }

    if (valType === 8) {
      const strRes = readString(view, bytes, offset);
      if (!strRes) { truncated = true; break; }
      if (strRes.value.length <= 512) metadata[key] = strRes.value;
      offset = strRes.nextOffset;
    } else if (valType === 9) {
      if (key.endsWith('.head_count_kv')) {
        const arrRes = readNumericArrayAverage(view, offset);
        if (arrRes) {
          metadata[key] = arrRes.value;
          offset = arrRes.nextOffset;
          continue;
        }
      }
      const next = skipValue(view, valType, offset);
      if (next === null) { truncated = true; break; }
      offset = next;
    } else {
      const scalarRes = readScalar(view, valType, offset);
      if (!scalarRes) { truncated = true; break; }
      metadata[key] = scalarRes.value;
      offset = scalarRes.nextOffset;
    }
  }

  const archSpec = extractArchFromGgufMetadata(metadata);
  return {
    ok: true,
    version,
    tensorCount,
    kvCount,
    truncated,
    skippedTokenizerKeys,
    bytesParsed: offset,
    hasCoreArch: Boolean(archSpec?.hasCoreArch),
    metadata,
    archSpec,
  };
}

/**
 * Extract canonical GGUF quant token from a filename or folder name.
 */
function extractGgufQuantFromFilename(name) {
  const base = String(name || '').split('/').pop().replace(/\.gguf$/i, '');
  const patterns = [
    /(?:^|[-_.])((?:UD-)?IQ[1-4]_[A-Z]{1,3})(?=$|[-_.])/i,
    /(?:^|[-_.])((?:UD-)?Q[2-8]_K(?:_[SML]|_XL)?)(?=$|[-_.])/i,
    /(?:^|[-_.])(Q[458]_[01])(?=$|[-_.])/i,
    /(?:^|[-_.])(BF16|FP16|F16|F32|FP8)(?=$|[-_.])/i,
  ];
  for (const re of patterns) {
    const m = base.match(re);
    if (m) {
      const raw = m[1].toUpperCase();
      return raw === 'F16' ? 'FP16' : raw;
    }
  }
  return 'Q4_K_M';
}

/**
 * Group Hugging Face tree entries into logical GGUF quant bundles, summing multi-shard byte sizes.
 */
function groupGgufFiles(treeEntries = []) {
  const groupsMap = new Map();
  const byFilePath = new Map();
  const byFolderPath = new Map();

  for (const entry of treeEntries) {
    if (!entry || entry.type !== 'file' || typeof entry.path !== 'string') continue;
    if (!/\.gguf$/i.test(entry.path)) continue;

    const size = Number(entry.lfs?.size ?? entry.size ?? 0) || 0;
    const isMmproj = /(^|\/)mmproj/i.test(entry.path);
    const shardMatch = entry.path.match(/^(.*?)-(\d{5})-of-(\d{5})\.gguf$/i);

    const groupKey = shardMatch ? shardMatch[1] : entry.path.replace(/\.gguf$/i, '');
    const shardIndex = shardMatch ? Number(shardMatch[2]) : 1;
    const shardTotal = shardMatch ? Number(shardMatch[3]) : 1;

    let group = groupsMap.get(groupKey);
    if (!group) {
      const folder = entry.path.includes('/') ? entry.path.slice(0, entry.path.lastIndexOf('/')) : '';
      const displayName = shardMatch
        ? `${groupKey.split('/').pop()}.gguf (${shardTotal} shards)`
        : entry.path.split('/').pop();
      group = {
        id: groupKey,
        displayName,
        quant: extractGgufQuantFromFilename(groupKey),
        totalBytes: 0,
        shardCount: shardTotal,
        shardsFound: 0,
        shard1Path: null,
        folder,
        isMmproj,
        files: [],
      };
      groupsMap.set(groupKey, group);
    }

    group.totalBytes += size;
    group.shardsFound += 1;
    group.files.push({ path: entry.path, size, shardIndex });
    if (shardIndex === 1 || !group.shard1Path) group.shard1Path = entry.path;
    byFilePath.set(entry.path, group);
    if (group.folder && !isMmproj && !byFolderPath.has(group.folder)) {
      byFolderPath.set(group.folder, group);
    }
  }

  const groups = [...groupsMap.values()].sort((a, b) => a.totalBytes - b.totalBytes);
  return { groups, byFilePath, byFolderPath };
}

  // --- Adaptive Range GGUF Fetcher & HF API/Tree/Config Inspector (src/hf-inspector.mjs) ---
// Pure ES module: Adaptive HTTP Range GGUF header fetcher (256 KiB -> 1 MiB -> 4 MiB)
// and same-origin Hugging Face API / tree / config.json / model.safetensors.index.json inspector.



const RANGE_STAGES = [262144, 1048576, 4194304]; // 256 KiB -> 1 MiB -> 4 MiB
const FETCH_TIMEOUT_MS = 4500;

async function timedFetch(url, init = {}, fetchImpl = globalThis.fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function safeFetchJson(url, fetchImpl) {
  try {
    const res = await timedFetch(
      url,
      { credentials: 'omit', headers: { Accept: 'application/json' } },
      fetchImpl,
    );
    if (!res || !res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * Fetch remote GGUF binary header with adaptive Range expansion (256 KiB -> 1 MiB -> 4 MiB).
 */
async function fetchRemoteGgufHeader(resolveUrl, fetchImpl = globalThis.fetch) {
  let lastParsed = null;
  for (const byteLimit of RANGE_STAGES) {
    try {
      const res = await timedFetch(
        resolveUrl,
        {
          method: 'GET',
          credentials: 'omit',
          headers: { Range: `bytes=0-${byteLimit - 1}` },
        },
        fetchImpl,
      );
      if (!res || (!res.ok && res.status !== 206)) return lastParsed;
      const buf = await res.arrayBuffer();
      const parsed = parseGgufHeader(buf);
      if (!parsed.ok) return lastParsed;
      lastParsed = { ...parsed, bytesFetched: buf.byteLength };
      if (!parsed.truncated || parsed.hasCoreArch) {
        return lastParsed;
      }
    } catch {
      return lastParsed;
    }
  }
  return lastParsed;
}

/**
 * Inspect a Hugging Face model repo using same-origin API + tree + Range GGUF shard-1 header,
 * falling back cleanly to config.json and model.safetensors.index.json.
 */
async function inspectHfRepo(owner, repo, fetchImpl = globalThis.fetch, revision = 'main') {
  const encOwner = encodeURIComponent(owner);
  const encRepo = encodeURIComponent(repo);
  const encRev = encodeURIComponent(revision || 'main');
  const base = 'https://huggingface.co';
  const apiUrl = `${base}/api/models/${encOwner}/${encRepo}`;
  const treeRecUrl = `${apiUrl}/tree/${encRev}?recursive=true`;
  const treeUrl = `${apiUrl}/tree/${encRev}`;

  const [apiMeta, recEntries] = await Promise.all([
    safeFetchJson(apiUrl, fetchImpl),
    safeFetchJson(treeRecUrl, fetchImpl),
  ]);
  const treeEntries = Array.isArray(recEntries)
    ? recEntries
    : ((await safeFetchJson(treeUrl, fetchImpl)) || []);

  const ggufIndex = groupGgufFiles(Array.isArray(treeEntries) ? treeEntries : []);
  const modelGroups = ggufIndex.groups.filter((g) => !g.isMmproj && g.totalBytes > 0);
  let archSpec = null;
  let headerBytesFetched = 0;

  if (modelGroups.length > 0) {
    const rep = modelGroups.find((g) => g.quant === 'Q4_K_M') || modelGroups[0];
    const encodedPath = rep.shard1Path.split('/').map(encodeURIComponent).join('/');
    const resolveUrl = `${base}/${encOwner}/${encRepo}/resolve/${encRev}/${encodedPath}`;
    const parsedHeader = await fetchRemoteGgufHeader(resolveUrl, fetchImpl);
    if (parsedHeader?.ok && parsedHeader.hasCoreArch) {
      archSpec = parsedHeader.archSpec;
      headerBytesFetched = parsedHeader.bytesFetched || 0;
    }
  }

  // Fallback to config.json (+ safetensors total bytes) when no GGUF header parsed
  let safetensorsTotalBytes = 0;
  if (!archSpec) {
    const cfgJson = await safeFetchJson(`${base}/${encOwner}/${encRepo}/raw/${encRev}/config.json`, fetchImpl);
    if (cfgJson) archSpec = parseConfigJsonArch(cfgJson);
  }

  if (modelGroups.length === 0) {
    const hasIndex = Array.isArray(treeEntries) && treeEntries.some((e) => e?.path === 'model.safetensors.index.json');
    if (hasIndex) {
      const idxJson = await safeFetchJson(
        `${base}/${encOwner}/${encRepo}/raw/${encRev}/model.safetensors.index.json`,
        fetchImpl,
      );
      safetensorsTotalBytes = Number(idxJson?.metadata?.total_size ?? 0) || 0;
    }
    if (!safetensorsTotalBytes && Array.isArray(treeEntries)) {
      safetensorsTotalBytes = treeEntries
        .filter((e) => e?.type === 'file' && /\.safetensors$/i.test(e.path || ''))
        .reduce((sum, e) => sum + (Number(e.lfs?.size ?? e.size ?? 0) || 0), 0);
    }
  }

  const apiTotalParams = Number(apiMeta?.safetensors?.total ?? apiMeta?.gguf?.total ?? 0) || 0;
  return {
    owner,
    repo,
    revision: revision || 'main',
    apiMeta,
    archSpec,
    ggufIndex,
    modelGroups,
    safetensorsTotalBytes,
    paramsBFromApi: apiTotalParams > 1e8 ? apiTotalParams / 1e9 : null,
    headerBytesFetched,
  };
}

  // --- HF/Ollama Route Filter & Model/Quant Parser (src/model-parser.mjs) ---
// Pure ES module: Hugging Face & Ollama URL route filtering and model/quant spec extraction.


const ALLOWED_HOSTS = Object.freeze(['huggingface.co', 'ollama.com']);

const HF_RESERVED_PREFIXES = new Set([
  'spaces', 'datasets', 'docs', 'settings', 'login', 'join', 'logout', 'models',
  'organizations', 'collections', 'posts', 'papers', 'blog', 'tasks', 'pricing',
  'enterprise', 'inference', 'chat', 'subscribe', 'support', 'search', 'notifications',
  'new', 'new-dataset', 'new-space', 'welcome', 'brand', 'terms-of-service', 'privacy',
  'security', 'changelog', 'languages', 'evaluate', 'hub', 'api', 'oauth', 'avatars', 'front',
]);

const HF_BLOCKED_SUBROUTES = new Set([
  'raw', 'resolve', 'blob', 'commit', 'commits', 'settings',
]);

const KNOWN_FAMILY_FALLBACKS = [
  { re: /\bdeepseek[-_\s]?r1\b/i, paramsB: 671, activeB: 37, isMoE: true },
  { re: /\bdeepseek[-_\s]?v3(?:\.\d+)?\b/i, paramsB: 671, activeB: 37, isMoE: true },
  { re: /\bdeepseek[-_\s]?v2\.5\b/i, paramsB: 236, activeB: 21, isMoE: true },
  { re: /\bdeepseek[-_\s]?v2[-_\s]?lite\b/i, paramsB: 16, activeB: 2.4, isMoE: true },
  { re: /\bkimi[-_\s]?k2\b/i, paramsB: 1000, activeB: 32, isMoE: true },
  { re: /\bllama[-_\s]?4[-_\s]?scout\b/i, paramsB: 109, activeB: 17, isMoE: true },
  { re: /\bllama[-_\s]?4[-_\s]?maverick\b/i, paramsB: 400, activeB: 17, isMoE: true },
  { re: /\bcommand[-_\s]?r[-_\s]?plus\b/i, paramsB: 104, activeB: 104, isMoE: false },
];

function buildSpecDisplayLabel(paramsB, activeB, isMoE) {
  const pStr = Number.isInteger(paramsB) ? String(paramsB) : String(round1(paramsB));
  if (isMoE && activeB && activeB < paramsB * 0.75) {
    const aStr = Number.isInteger(activeB) ? String(activeB) : String(round1(activeB));
    return `${pStr}B-A${aStr}B MoE`;
  }
  return isMoE ? `${pStr}B MoE` : `${pStr}B`;
}

/**
 * Strictly validate and classify a page URL.
 * Only Hugging Face model pages (including /tree/*) and Ollama library model pages are eligible.
 */
function parsePageRoute(urlInput) {
  let url;
  try {
    url = typeof urlInput === 'string' ? new URL(urlInput) : urlInput;
  } catch {
    return { eligible: false, reason: 'invalid_url' };
  }
  if (!url || url.protocol !== 'https:') {
    return { eligible: false, reason: 'unsupported_protocol' };
  }

  const host = url.hostname.toLowerCase();
  const segments = url.pathname
    .split('/')
    .map((s) => {
      try {
        return decodeURIComponent(s);
      } catch {
        return s;
      }
    })
    .filter(Boolean);

  if (host === 'huggingface.co') {
    if (segments.length < 2) {
      return { eligible: false, reason: 'hf_non_model_root' };
    }
    const first = segments[0].toLowerCase();
    if (HF_RESERVED_PREFIXES.has(first)) {
      return { eligible: false, reason: `hf_reserved_${first}` };
    }
    const subroute = segments[2] ? segments[2].toLowerCase() : null;
    if (subroute && HF_BLOCKED_SUBROUTES.has(subroute)) {
      return { eligible: false, reason: `hf_blocked_subroute_${subroute}` };
    }
    const owner = segments[0];
    const repo = segments[1];
    const isTreePage = subroute === 'tree';
    const revision = isTreePage && segments[3] ? segments[3] : 'main';
    const treeSubpath = isTreePage && segments.length > 4 ? segments.slice(4).join('/') : '';
    const encOwner = encodeURIComponent(owner);
    const encRepo = encodeURIComponent(repo);
    const encRev = encodeURIComponent(revision);
    return {
      eligible: true,
      site: 'huggingface',
      owner,
      repo,
      modelSlug: `${owner}/${repo}`,
      tag: null,
      isTreePage,
      revision,
      treeSubpath,
      routeKey: `hf:${owner.toLowerCase()}/${repo.toLowerCase()}`,
      configUrl: `https://huggingface.co/${encOwner}/${encRepo}/raw/${encRev}/config.json`,
    };
  }

  if (host === 'ollama.com') {
    if (segments.length < 2 || segments[0].toLowerCase() !== 'library') {
      return { eligible: false, reason: 'ollama_non_library' };
    }
    const rawTarget = segments[1];
    const colonIdx = rawTarget.indexOf(':');
    const modelName = colonIdx >= 0 ? rawTarget.slice(0, colonIdx) : rawTarget;
    const tag = colonIdx >= 0 ? rawTarget.slice(colonIdx + 1) : null;
    if (!modelName) {
      return { eligible: false, reason: 'ollama_empty_model' };
    }
    return {
      eligible: true,
      site: 'ollama',
      owner: 'library',
      repo: modelName,
      modelSlug: tag ? `${modelName}:${tag}` : modelName,
      modelName,
      tag,
      isTreePage: false,
      revision: null,
      treeSubpath: '',
      routeKey: `ollama:${rawTarget.toLowerCase()}`,
      configUrl: null,
    };
  }

  return { eligible: false, reason: 'unsupported_host' };
}

/**
 * Extract canonical quantization token from text fields (tag -> slug -> title -> badges).
 */
function extractQuantHint(fields = {}) {
  const ordered = [fields.tag, fields.slug, fields.title, fields.badgesText]
    .filter((v) => typeof v === 'string' && v.trim().length > 0);

  const patterns = [
    /(?:^|[^a-z0-9])(iq[1-4][_-]?[a-z]{1,3})(?=$|[^a-z0-9])/i,
    /(?:^|[^a-z0-9])(q[2-8][_-]?k(?:[_-]?[sml]|[_-]?xl)?)(?=$|[^a-z0-9])/i,
    /(?:^|[^a-z0-9])(q[458][_-]?[01])(?=$|[^a-z0-9])/i,
    /(?:^|[^a-z0-9])(bf16|fp16|f16|fp8|awq|gptq|int8|int4)(?=$|[^a-z0-9])/i,
  ];

  for (const text of ordered) {
    for (const re of patterns) {
      const m = text.match(re);
      if (m) {
        const quant = normalizeQuantName(m[1]);
        return { quant, detected: true };
      }
    }
  }

  return { quant: 'Q4_K_M', detected: false };
}

function parseParamsFromText(text) {
  if (!text || typeof text !== 'string') return null;

  // 1. Explicit Active-MoE notation: e.g. 30B-A3B, 235B-A22B, 122B_A11.5B
  const activeMoe = text.match(/(?:^|[^a-z0-9])(\d+(?:\.\d+)?)\s*b[\s_-]+a(\d+(?:\.\d+)?)\s*b(?=$|[^a-z0-9])/i);
  if (activeMoe) {
    const paramsB = Number(activeMoe[1]);
    const activeB = Number(activeMoe[2]);
    if (paramsB >= 0.5 && paramsB <= 2000 && activeB > 0 && activeB <= paramsB) {
      return { paramsB, activeB, isMoE: true, source: 'moe_active_tag' };
    }
  }

  // 2. Expert-count MoE notation: e.g. 8x7B, 8x22B
  const expertMoe = text.match(/(?:^|[^a-z0-9])(\d{1,2})\s*[x×]\s*(\d+(?:\.\d+)?)\s*b(?=$|[^a-z0-9])/i);
  if (expertMoe) {
    const experts = Number(expertMoe[1]);
    const eachB = Number(expertMoe[2]);
    if (experts >= 2 && experts <= 64 && eachB >= 0.5 && eachB <= 100) {
      const paramsB = experts === 8 && eachB === 7
        ? 46.7
        : (experts === 8 && eachB === 22 ? 141 : round1(experts * eachB * 0.83));
      const activeB = experts === 8 && eachB === 7
        ? 12.9
        : (experts === 8 && eachB === 22 ? 39 : round1(Math.min(paramsB, eachB * 1.85)));
      return { paramsB, activeB, isMoE: true, source: 'moe_expert_tag' };
    }
  }

  // 3. Explicit HF safetensors / params badge: e.g. "32.8B params", "671B params"
  const explicitBadge = text.match(/(?:^|[^a-z0-9])(\d+(?:\.\d+)?)\s*b\s*params\b/i);
  if (explicitBadge) {
    const paramsB = Number(explicitBadge[1]);
    if (paramsB >= 0.5 && paramsB <= 2000) {
      return { paramsB, activeB: null, isMoE: false, source: 'params_badge' };
    }
  }

  // 4. General <N>B parameter token (excludes GB/MB/KB/TB/b2b)
  const genericRe = /(?:^|[\s\-_/:(])(\d+(?:\.\d+)?)\s*b(?=$|[\s\-_/:),.])/gi;
  let match;
  while ((match = genericRe.exec(text)) !== null) {
    const paramsB = Number(match[1]);
    if (paramsB >= 0.5 && paramsB <= 2000) {
      return { paramsB, activeB: null, isMoE: false, source: 'param_token' };
    }
  }

  return null;
}

/**
 * Parse parameter size, MoE metadata, and quantization hint from slug/tag/title/badges.
 */
function extractModelSpec(input = {}) {
  const slug = String(input.slug || '').trim();
  const tag = String(input.tag || '').trim();
  const title = String(input.title || '').trim();
  const badgesText = String(input.badgesText || '').trim();
  const combined = [tag, slug, title, badgesText].filter(Boolean).join(' ');

  const moeMentioned = /\b(moe|mixture[\s-]?of[\s-]?experts)\b/i.test(combined);
  const quantInfo = extractQuantHint({ tag, slug, title, badgesText });

  let parsed =
    parseParamsFromText(tag) ||
    parseParamsFromText(slug) ||
    parseParamsFromText(title) ||
    parseParamsFromText(badgesText);

  if (!parsed) {
    for (const fam of KNOWN_FAMILY_FALLBACKS) {
      if (fam.re.test(combined)) {
        parsed = { paramsB: fam.paramsB, activeB: fam.activeB, isMoE: fam.isMoE, source: 'known_family' };
        break;
      }
    }
  } else if (parsed.activeB === null) {
    for (const fam of KNOWN_FAMILY_FALLBACKS) {
      if (fam.re.test(combined) && Math.abs(fam.paramsB - parsed.paramsB) <= fam.paramsB * 0.12) {
        parsed.activeB = fam.activeB;
        parsed.isMoE = fam.isMoE;
        break;
      }
    }
  }

  if (!parsed) return null;

  const isMoE = Boolean(parsed.isMoE || moeMentioned || parsed.paramsB >= 200);
  const activeB = parsed.activeB
    ? parsed.activeB
    : (isMoE ? round1(Math.max(2.5, parsed.paramsB * 0.11)) : parsed.paramsB);

  return {
    paramsB: parsed.paramsB,
    activeB,
    isMoE,
    quant: quantInfo.quant,
    quantDetected: quantInfo.detected,
    source: parsed.source,
    displayLabel: buildSpecDisplayLabel(parsed.paramsB, activeB, isMoE),
  };
}

  // --- Isolated Shadow DOM Stylesheets (src/content-styles.js) ---
// Encapsulated Shadow DOM stylesheets for Top Decision Bar & Inline /tree/main GGUF Row Badges.
// Uses shared constructed CSSStyleSheets (adoptedStyleSheets), color-scheme: light dark,
// light-dark() with prefers-color-scheme fallbacks, accessible focus rings, and reduced motion.

const THEME_TOKENS_CSS = `
:host {
  all: initial;
  color-scheme: light dark;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, system-ui, sans-serif;
  --nb-bg-light: #faf8f4; --nb-surface-light: #ffffff; --nb-ink-light: #14161a;
  --nb-muted-light: #4f5662; --nb-border-light: #d7d1c5; --nb-accent-light: #c93d0b;
  --nb-ok-light: #0a6e54; --nb-ok-bg-light: rgba(10, 110, 84, 0.13);
  --nb-warn-light: #b45309; --nb-warn-bg-light: rgba(180, 83, 9, 0.15);
  --nb-bad-light: #dc2626; --nb-bad-bg-light: rgba(220, 38, 38, 0.14);

  --nb-bg-dark: #131720; --nb-surface-dark: #1b2230; --nb-ink-dark: #f1f3f5;
  --nb-muted-dark: #9aa3b2; --nb-border-dark: #2d3748; --nb-accent-dark: #e65c28;
  --nb-ok-dark: #2dd4bf; --nb-ok-bg-dark: rgba(45, 212, 191, 0.16);
  --nb-warn-dark: #fbbf24; --nb-warn-bg-dark: rgba(251, 191, 36, 0.17);
  --nb-bad-dark: #f87171; --nb-bad-bg-dark: rgba(248, 113, 113, 0.18);

  --nb-bg: var(--nb-bg-light); --nb-surface: var(--nb-surface-light); --nb-ink: var(--nb-ink-light);
  --nb-muted: var(--nb-muted-light); --nb-border: var(--nb-border-light); --nb-accent: var(--nb-accent-light);
  --nb-ok: var(--nb-ok-light); --nb-ok-bg: var(--nb-ok-bg-light);
  --nb-warn: var(--nb-warn-light); --nb-warn-bg: var(--nb-warn-bg-light);
  --nb-bad: var(--nb-bad-light); --nb-bad-bg: var(--nb-bad-bg-light);
}
@media (prefers-color-scheme: dark) {
  :host(:not([data-theme="light"])) {
    --nb-bg: var(--nb-bg-dark); --nb-surface: var(--nb-surface-dark); --nb-ink: var(--nb-ink-dark);
    --nb-muted: var(--nb-muted-dark); --nb-border: var(--nb-border-dark); --nb-accent: var(--nb-accent-dark);
    --nb-ok: var(--nb-ok-dark); --nb-ok-bg: var(--nb-ok-bg-dark);
    --nb-warn: var(--nb-warn-dark); --nb-warn-bg: var(--nb-warn-bg-dark);
    --nb-bad: var(--nb-bad-dark); --nb-bad-bg: var(--nb-bad-bg-dark);
  }
}
:host([data-theme="dark"]) {
  color-scheme: dark;
  --nb-bg: var(--nb-bg-dark); --nb-surface: var(--nb-surface-dark); --nb-ink: var(--nb-ink-dark);
  --nb-muted: var(--nb-muted-dark); --nb-border: var(--nb-border-dark); --nb-accent: var(--nb-accent-dark);
  --nb-ok: var(--nb-ok-dark); --nb-ok-bg: var(--nb-ok-bg-dark);
  --nb-warn: var(--nb-warn-dark); --nb-warn-bg: var(--nb-warn-bg-dark);
  --nb-bad: var(--nb-bad-dark); --nb-bad-bg: var(--nb-bad-bg-dark);
}
:host([data-theme="light"]) { color-scheme: light; }
@supports (color: light-dark(white, black)) {
  :host([data-theme="dark"]), :host([data-theme="light"]) {
    --nb-bg: light-dark(var(--nb-bg-light), var(--nb-bg-dark));
    --nb-surface: light-dark(var(--nb-surface-light), var(--nb-surface-dark));
    --nb-ink: light-dark(var(--nb-ink-light), var(--nb-ink-dark));
    --nb-muted: light-dark(var(--nb-muted-light), var(--nb-muted-dark));
    --nb-border: light-dark(var(--nb-border-light), var(--nb-border-dark));
    --nb-accent: light-dark(var(--nb-accent-light), var(--nb-accent-dark));
    --nb-ok: light-dark(var(--nb-ok-light), var(--nb-ok-dark));
    --nb-ok-bg: light-dark(var(--nb-ok-bg-light), var(--nb-ok-bg-dark));
    --nb-warn: light-dark(var(--nb-warn-light), var(--nb-warn-dark));
    --nb-warn-bg: light-dark(var(--nb-warn-bg-light), var(--nb-warn-bg-dark));
    --nb-bad: light-dark(var(--nb-bad-light), var(--nb-bad-dark));
    --nb-bad-bg: light-dark(var(--nb-bad-bg-light), var(--nb-bad-bg-dark));
  }
}
*, *::before, *::after { box-sizing: border-box; }
`;

const SHADOW_CSS = `${THEME_TOKENS_CSS}
:host { display: block; font-size: 12.5px; line-height: 1.4; }
.nb-bar {
  display: flex; flex-direction: column; gap: 7px; padding: 9px 12px;
  background: var(--nb-bg); color: var(--nb-ink);
  border: 1px solid var(--nb-border); border-left: 3px solid var(--nb-accent);
  border-radius: 10px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}
.nb-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 10px; }
.nb-group, .nb-metrics, .nb-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; min-width: 0; }
.nb-brand { display: inline-flex; align-items: center; gap: 6px; font-weight: 800; font-size: 12.5px; color: var(--nb-ink); white-space: nowrap; }
.nb-mark {
  display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px;
  border-radius: 5px; background: #14161a; color: #f6f4ef; font-size: 9.5px; font-weight: 800;
  border-bottom: 3px solid #c93d0b; flex-shrink: 0;
}
.nb-tag {
  display: inline-flex; align-items: center; padding: 2px 7px; border-radius: 999px;
  background: var(--nb-surface); border: 1px solid var(--nb-border);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; font-weight: 700;
  color: var(--nb-ink); white-space: nowrap;
}
.nb-tag-exact { color: var(--nb-ok); border-color: var(--nb-ok); background: var(--nb-ok-bg); }
.nb-ctrl { display: inline-flex; align-items: center; gap: 4px; }
.nb-ctrl-lbl { font-size: 11px; color: var(--nb-muted); font-weight: 600; }
.nb-select {
  appearance: auto; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px; font-weight: 700; color: var(--nb-ink); background: var(--nb-surface);
  border: 1px solid var(--nb-border); border-radius: 6px; padding: 3px 6px; min-block-size: 24px; cursor: pointer;
}
.nb-item { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; font-size: 12px; }
.nb-sep { color: var(--nb-border); user-select: none; }
.nb-lbl { color: var(--nb-muted); font-weight: 500; }
.nb-val { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 800; color: var(--nb-ink); }
.nb-subval { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: var(--nb-muted); }
.nb-pill {
  display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 999px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; font-weight: 800; white-space: nowrap;
}
.nb-pill-ok { background: var(--nb-ok-bg); color: var(--nb-ok); }
.nb-pill-warn { background: var(--nb-warn-bg); color: var(--nb-warn); }
.nb-pill-bad { background: var(--nb-bad-bg); color: var(--nb-bad); }
.nb-rec-btn {
  display: inline-flex; align-items: center; padding: 2px 8px; min-block-size: 24px; border-radius: 999px;
  border: 1px dashed var(--nb-ok); background: var(--nb-ok-bg); color: var(--nb-ok);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; font-weight: 700; cursor: pointer;
}
.nb-copy-wrap { position: relative; display: inline-flex; align-items: center; }
.nb-copy-btn {
  display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; min-inline-size: 24px; min-block-size: 24px;
  border-radius: 6px; border: 1px solid var(--nb-border); background: var(--nb-surface); color: var(--nb-ink);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; font-weight: 700;
  cursor: pointer; white-space: nowrap; transition: border-color 120ms ease, color 120ms ease;
}
.nb-copy-btn:hover { border-color: var(--nb-accent); color: var(--nb-accent); }
.nb-copy-btn[data-copied] { border-color: var(--nb-ok); color: var(--nb-ok); background: var(--nb-ok-bg); }
.nb-copy-btn[data-failed] { border-color: var(--nb-bad); color: var(--nb-bad); background: var(--nb-bad-bg); }
.nb-copy-cli { border-style: dashed; }
.nb-status-tip {
  position: absolute; inset-block-end: calc(100% + 4px); inset-inline-start: 50%; transform: translateX(-50%);
  padding: 2px 6px; border-radius: 5px; background: #14161a; color: #f6f4ef;
  font-size: 10.5px; font-weight: 700; white-space: nowrap; pointer-events: none; opacity: 0;
  transition: opacity 140ms ease; z-index: 30;
}
.nb-copy-btn[data-copied] + .nb-status-tip, .nb-copy-btn[data-failed] + .nb-status-tip { opacity: 1; }
.nb-link-sub { color: var(--nb-muted); text-decoration: none; font-size: 11.5px; font-weight: 600; white-space: nowrap; }
.nb-link-sub:hover { color: var(--nb-accent); text-decoration: underline; }
.nb-close {
  display: inline-flex; align-items: center; justify-content: center; min-inline-size: 24px; min-block-size: 24px;
  padding: 0; border: 1px solid transparent; border-radius: 6px; background: transparent;
  color: var(--nb-muted); font-size: 16px; line-height: 1; cursor: pointer;
}
.nb-close:hover { color: var(--nb-ink); background: var(--nb-surface); border-color: var(--nb-border); }
.nb-select:focus-visible, .nb-copy-btn:focus-visible, .nb-rec-btn:focus-visible,
.nb-link-sub:focus-visible, .nb-close:focus-visible { outline: 2px solid var(--nb-accent); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .nb-copy-btn, .nb-status-tip { transition: none; } }
@media (max-width: 820px) { .nb-sep { display: none; } }
`;

const SHADOW_BADGE_CSS = `${THEME_TOKENS_CSS}
:host { display: inline-flex; align-items: center; vertical-align: middle; flex-shrink: 0; margin-inline-start: 6px; font-size: 11px; line-height: 1.2; }
.nb-row-badge { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
.nb-row-pill {
  display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border-radius: 999px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10.5px; font-weight: 800; border: 1px solid transparent;
}
.nb-row-pill-ok { background: var(--nb-ok-bg); color: var(--nb-ok); border-color: rgba(10, 110, 84, 0.25); }
.nb-row-pill-warn { background: var(--nb-warn-bg); color: var(--nb-warn); border-color: rgba(180, 83, 9, 0.28); }
.nb-row-pill-bad { background: var(--nb-bad-bg); color: var(--nb-bad); border-color: rgba(220, 38, 38, 0.25); }
.nb-row-copy { position: relative; display: inline-flex; align-items: center; }
.nb-row-copy-btn {
  display: inline-flex; align-items: center; justify-content: center; min-inline-size: 24px; min-block-size: 22px;
  padding: 1px 6px; border-radius: 5px; border: 1px solid var(--nb-border); background: var(--nb-surface);
  color: var(--nb-muted); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; font-weight: 700; cursor: pointer;
}
.nb-row-copy-btn:hover { color: var(--nb-accent); border-color: var(--nb-accent); }
.nb-row-copy-btn[data-copied] { color: var(--nb-ok); border-color: var(--nb-ok); background: var(--nb-ok-bg); }
.nb-row-copy-btn[data-failed] { color: var(--nb-bad); border-color: var(--nb-bad); }
.nb-row-copy-btn:focus-visible { outline: 2px solid var(--nb-accent); outline-offset: 2px; }
.nb-row-tip {
  position: absolute; inset-block-end: calc(100% + 3px); inset-inline-start: 50%; transform: translateX(-50%);
  padding: 1px 5px; border-radius: 4px; background: #14161a; color: #f6f4ef; font-size: 10px; font-weight: 700;
  pointer-events: none; opacity: 0; transition: opacity 120ms ease; z-index: 30;
}
.nb-row-copy-btn[data-copied] + .nb-row-tip, .nb-row-copy-btn[data-failed] + .nb-row-tip { opacity: 1; }
@media (prefers-reduced-motion: reduce) { .nb-row-tip { transition: none; } }
`;

let sharedBarSheet = null;
function getShadowSheet() {
  if (sharedBarSheet) return sharedBarSheet;
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(SHADOW_CSS);
    sharedBarSheet = sheet;
    return sheet;
  } catch {
    return null;
  }
}

let sharedBadgeSheet = null;
function getBadgeSheet() {
  if (sharedBadgeSheet) return sharedBadgeSheet;
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(SHADOW_BADGE_CSS);
    sharedBadgeSheet = sheet;
    return sheet;
  } catch {
    return null;
  }
}

  // --- Shadow DOM Decision Bar Renderer & Copy Feedback (src/bar-view.js) ---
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

  // --- Inline HF /tree/main GGUF File-Table Badges (src/tree-badges.js) ---
// Inline Hugging Face /tree/* GGUF file-table row badge injector.
// Pure DOM construction inside isolated Shadow DOM spans, rAF-batched, zero duplicate injection.
// Expects computeFit, buildLaunchCommands, getBadgeSheet, SHADOW_BADGE_CSS, copyWithFeedback in scope.

const BADGE_HOST_CLASS = 'nb-gguf-row-host';
const BADGE_ATTR = 'data-nb-gguf-key';

function extractRepoFilePathFromHref(href, owner, repo) {
  if (!href || typeof href !== 'string') return null;
  let pathname = href;
  try {
    if (href.startsWith('http://') || href.startsWith('https://')) {
      pathname = new URL(href).pathname;
    }
  } catch {
    return null;
  }
  const parts = pathname.split('/').filter(Boolean).map((s) => {
    try { return decodeURIComponent(s); } catch { return s; }
  });
  if (parts.length < 5) return null;
  if (parts[0].toLowerCase() !== owner.toLowerCase() || parts[1].toLowerCase() !== repo.toLowerCase()) {
    return null;
  }
  const kind = parts[2].toLowerCase();
  if (kind !== 'blob' && kind !== 'tree') return null;
  const relPath = parts.slice(4).join('/');
  return { kind, relPath };
}

function formatBadgeStatusText(fit, group) {
  const shardsNote = group.shardCount > 1 ? ` (${group.shardCount}×)` : '';
  const totalTxt = `${fit.totalGiB.toFixed(1)}G`;
  const tokTxt = `${Math.round(fit.tokPerSec)} t/s`;
  const qTag = group.quant || fit.quant;
  if (fit.status === 'FITS') {
    return `${qTag} · FITS · ${totalTxt} · ~${tokTxt}${shardsNote}`;
  }
  if (fit.status === 'TIGHT') {
    return `${qTag} · TIGHT · ${totalTxt} · ~${tokTxt}${shardsNote}`;
  }
  if (fit.status === 'PARTIAL') {
    return `${qTag} · PARTIAL -ngl ${fit.ngl}/${fit.numLayers} · ${totalTxt}${shardsNote}`;
  }
  return `${qTag} · OOM · ${totalTxt}${shardsNote}`;
}

function renderRowBadgeShadow(shadowRoot, group, fit, cmd, rigLabel) {
  shadowRoot.textContent = '';
  const sheet = getBadgeSheet();
  if (sheet && 'adoptedStyleSheets' in shadowRoot) {
    shadowRoot.adoptedStyleSheets = [sheet];
  } else {
    const styleEl = document.createElement('style');
    styleEl.textContent = SHADOW_BADGE_CSS;
    shadowRoot.append(styleEl);
  }

  const wrap = document.createElement('span');
  wrap.className = 'nb-row-badge';

  const pill = document.createElement('span');
  pill.className = `nb-row-pill nb-row-pill-${fit.tone}`;
  pill.textContent = formatBadgeStatusText(fit, group);
  pill.setAttribute(
    'title',
    `${group.quant} on ${rigLabel}: ${fit.weightsGiB} GiB weights + ${fit.kvGiB} GiB KV (${Math.round(fit.ctx / 1024)}k ${fit.kvQuant.toUpperCase()}) + ${fit.overheadGiB} GiB runtime = ${fit.totalGiB} GiB vs ${fit.usableGiB} GiB usable`,
  );

  const copyWrap = document.createElement('span');
  copyWrap.className = 'nb-row-copy';
  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'nb-row-copy-btn';
  copyBtn.textContent = 'Copy';
  copyBtn.setAttribute('aria-label', `Copy llama-server command for ${group.quant}`);
  copyBtn.setAttribute('title', cmd);

  const tip = document.createElement('span');
  tip.className = 'nb-row-tip';
  tip.setAttribute('role', 'status');

  copyBtn.addEventListener('click', (evt) => {
    evt.preventDefault();
    evt.stopPropagation();
    copyWithFeedback(copyBtn, tip, cmd);
  });

  copyWrap.append(copyBtn, tip);
  wrap.append(pill, copyWrap);
  shadowRoot.append(wrap);
}

function findTreeGgufRows(route, ggufIndex) {
  if (!route?.isTreePage || !ggufIndex) return [];
  const scope = document.querySelector('main') || document.body;
  if (!scope) return [];
  const anchors = scope.querySelectorAll('li a[href]');
  const matched = [];
  const seenContainers = new Set();

  for (const a of anchors) {
    const href = a.getAttribute('href') || '';
    const parsed = extractRepoFilePathFromHref(href, route.owner, route.repo);
    if (!parsed) continue;

    let group = null;
    if (parsed.kind === 'blob' && /\.gguf$/i.test(parsed.relPath)) {
      group = ggufIndex.byFilePath.get(parsed.relPath) || null;
    } else if (parsed.kind === 'tree') {
      group = ggufIndex.byFolderPath.get(parsed.relPath) || null;
    }
    if (!group || group.isMmproj || group.totalBytes <= 0) continue;

    const container = a.parentNode;
    if (!container || seenContainers.has(container)) continue;
    seenContainers.add(container);
    matched.push({ container, anchor: a, group, key: `${group.id}:${parsed.relPath}` });
  }
  return matched;
}

function clearTreeBadges() {
  const existing = document.querySelectorAll(`.${BADGE_HOST_CLASS}`);
  for (const node of existing) node.remove();
}

function syncTreeBadgesTheme(theme) {
  const hosts = document.querySelectorAll(`.${BADGE_HOST_CLASS}`);
  for (const host of hosts) host.setAttribute('data-theme', theme);
}

async function renderTreeBadges(state, theme) {
  if (!state?.route?.isTreePage || !state.repoData?.ggufIndex) {
    clearTreeBadges();
    return;
  }

  const rows = findTreeGgufRows(state.route, state.repoData.ggufIndex);
  if (rows.length === 0) return;

  const archBase = state.activeArch;
  const rig = state.rig;
  const ctx = state.prefs.ctx;
  const kvQuant = state.prefs.kvQuant;

  const BATCH_SIZE = 16;
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);
    await new Promise((resolve) => {
      window.requestAnimationFrame(() => {
        for (const item of batch) {
          const fit = computeFit(
            { ...archBase, totalBytes: item.group.totalBytes, quant: item.group.quant },
            rig,
            { ctx, kvQuant },
          );
          const cmds = buildLaunchCommands({
            site: 'huggingface',
            repoSlug: state.route.modelSlug,
            quant: item.group.quant,
            fit,
          });

          let host = null;
          for (const child of item.container.children || []) {
            if (child.className === BADGE_HOST_CLASS && child.getAttribute?.(BADGE_ATTR) === item.key) {
              host = child;
              break;
            }
          }
          if (!host) {
            host = document.createElement('span');
            host.className = BADGE_HOST_CLASS;
            host.setAttribute(BADGE_ATTR, item.key);
            host.setAttribute('data-theme', theme);
            host.attachShadow({ mode: 'open', delegatesFocus: true });
            item.container.append(host);
          } else {
            host.setAttribute('data-theme', theme);
          }
          renderRowBadgeShadow(host.shadowRoot, item.group, fit, cmds.llamaServer, rig.shortLabel || rig.label);
        }
        resolve();
      });
    });
    if (globalThis.scheduler && typeof globalThis.scheduler.yield === 'function') {
      await globalThis.scheduler.yield();
    }
  }
}

  // --- Shadow DOM Overlay & SPA Lifecycle Controller (src/content-app.js) ---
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
})();
