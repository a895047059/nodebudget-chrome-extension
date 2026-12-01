// Pure ES module: Canonical LLM VRAM, KV-cache (MHA/GQA/MLA/SWA), MoE tok/s, partial-offload
// (-ngl) fit engine, deterministic CLI launch commands, and A-layer NodeBudget URL builder.
// Equations are shared 1:1 with `gguf-fit` (Python) for <= 0.01 GiB / 0.1 tok/s golden-vector parity.

export const GIB = 1024 ** 3;

export const BPP = Object.freeze({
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

export const KV_BYTES = Object.freeze({
  fp16: 2.0,
  q8_0: 1.0625,
  q4_0: 0.5625,
});

export const EFF = Object.freeze({
  cuda: 0.75,
  metal: 0.78,
  rocm: 0.68,
  cpu: 0.55,
});

export function round1(n) {
  return Number(Number(n).toFixed(1));
}

export function round2(n) {
  return Number(Number(n).toFixed(2));
}

export function normalizeQuantName(q) {
  const s = String(q || 'Q4_K_M').trim().toUpperCase().replace(/-/g, '_');
  if (s === 'F16') return 'FP16';
  if (s === 'INT8') return 'Q8_0';
  if (s === 'INT4' || s === 'AWQ' || s === 'GPTQ') return 'Q4_K_M';
  return s || 'Q4_K_M';
}

export function getBppForQuant(q) {
  const norm = normalizeQuantName(q);
  if (BPP[norm] !== undefined) return BPP[norm];
  if (EXTRA_BPP[norm] !== undefined) return EXTRA_BPP[norm];
  for (const key of Object.keys(BPP)) {
    if (norm.includes(key)) return BPP[key];
  }
  return BPP.Q4_K_M;
}

export function normalizeKvQuant(kvQuant) {
  const raw = String(kvQuant || 'q8_0').trim().toLowerCase();
  if (raw === 'f16' || raw === 'fp16') return 'fp16';
  if (raw === 'q4_0' || raw === 'q4') return 'q4_0';
  return 'q8_0';
}

/**
 * Compute usable VRAM/unified-memory budget in GiB for a hardware rig.
 */
export function computeUsableVram(rig = {}) {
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
export function estimateFallbackArch(paramsB, isMoE = false, activeB = null) {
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
export function parseConfigJsonArch(rawConfig) {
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
export function computeFit(model = {}, rig = {}, options = {}) {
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
export function findBestFitQuant(ggufGroups, archSpec, rig, options = {}) {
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
export function buildLaunchCommands({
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
export function buildNodeBudgetUrls(spec = {}, fit = {}) {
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
