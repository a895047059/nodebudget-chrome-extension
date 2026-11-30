// Pure ES module: Exact config.json KV-cache math (GQA/MHA/MLA), VRAM hardware verdicts,
// and A-layer NodeBudget deep-link builder. Zero DOM, zero network, zero affiliate links.

export const QUANT_SPECS = Object.freeze({
  q4_k_m: { id: 'q4_k_m', label: 'Q4_K_M', bpp: 0.61, siteQuant: 'q4_k_m' },
  q5_k_m: { id: 'q5_k_m', label: 'Q5_K_M', bpp: 0.71, siteQuant: 'q6_k' },
  q6_k: { id: 'q6_k', label: 'Q6_K', bpp: 0.82, siteQuant: 'q6_k' },
  fp8: { id: 'fp8', label: 'FP8', bpp: 1.04, siteQuant: 'q8_0' },
  q8_0: { id: 'q8_0', label: 'Q8_0', bpp: 1.06, siteQuant: 'q8_0' },
  fp16: { id: 'fp16', label: 'BF16', bpp: 2.0, siteQuant: 'fp16' },
});

export const KV_SCALES = Object.freeze({
  f16: 1.0,
  q8_0: 0.54,
  q4_0: 0.32,
});

export function round1(n) {
  return Number(n.toFixed(1));
}

export function round2(n) {
  return Number(n.toFixed(2));
}

export function buildSpecDisplayLabel(paramsB, activeB, isMoE) {
  const pStr = Number.isInteger(paramsB) ? String(paramsB) : String(round1(paramsB));
  if (isMoE && activeB && activeB < paramsB * 0.75) {
    const aStr = Number.isInteger(activeB) ? String(activeB) : String(round1(activeB));
    return `${pStr}B-A${aStr}B MoE`;
  }
  return isMoE ? `${pStr}B MoE` : `${pStr}B`;
}

/**
 * Compute exact FP16 & Q8_0 KV-cache MiB per 1,024 tokens from Hugging Face config.json.
 * Supports standard GQA/MHA/MQA, nested VLM text_config, and DeepSeek MLA (kv_lora_rank).
 */
export function computeExactKvMbPer1k(rawConfig) {
  if (!rawConfig || typeof rawConfig !== 'object') return null;
  const cfg = rawConfig.text_config && typeof rawConfig.text_config === 'object'
    ? rawConfig.text_config
    : rawConfig;

  const numLayers = Number(cfg.num_hidden_layers ?? cfg.n_layer ?? cfg.num_layers);
  if (!Number.isFinite(numLayers) || numLayers <= 0 || numLayers > 1000) {
    return null;
  }

  const numExperts = Number(
    cfg.num_local_experts ?? cfg.n_routed_experts ?? cfg.num_experts ?? rawConfig.num_local_experts ?? 0,
  );
  const activeExperts = Number(
    cfg.num_experts_per_tok ?? cfg.num_selected_experts ?? rawConfig.num_experts_per_tok ?? 0,
  );
  const isMoE = Number.isFinite(numExperts) && numExperts > 1;
  const maxContext = Number(cfg.max_position_embeddings ?? cfg.n_positions ?? 0) || null;

  let configQuantKey = null;
  let configQuantLabel = null;
  const qCfg = rawConfig.quantization_config || cfg.quantization_config;
  if (qCfg && typeof qCfg === 'object') {
    const method = String(qCfg.quant_method || '').toLowerCase();
    const bits = Number(qCfg.bits || 0);
    if (method === 'fp8' || method === 'fbgemm_fp8') {
      configQuantKey = 'fp8';
      configQuantLabel = 'FP8';
    } else if (bits === 4 || method === 'awq' || method === 'gptq') {
      configQuantKey = 'q4_k_m';
      configQuantLabel = method ? method.toUpperCase() : '4-BIT';
    } else if (bits === 8) {
      configQuantKey = 'q8_0';
      configQuantLabel = 'INT8';
    }
  }

  // DeepSeek Multi-head Latent Attention (MLA): caches compressed latent vector per layer
  const kvLoraRank = Number(cfg.kv_lora_rank);
  const qkRopeHeadDim = Number(cfg.qk_rope_head_dim);
  if (Number.isFinite(kvLoraRank) && kvLoraRank > 0 && Number.isFinite(qkRopeHeadDim) && qkRopeHeadDim >= 0) {
    const kvMbPer1kFp16 = round2((2 * numLayers * (kvLoraRank + qkRopeHeadDim)) / 1024);
    return {
      kvMbPer1kFp16,
      kvMbPer1kQ8: round2(kvMbPer1kFp16 * KV_SCALES.q8_0),
      attentionType: 'MLA',
      numLayers,
      numKvHeads: null,
      headDim: kvLoraRank + qkRopeHeadDim,
      isMoE,
      numExperts: isMoE ? numExperts : null,
      activeExperts: isMoE && activeExperts > 0 ? activeExperts : null,
      maxContext,
      configQuantKey,
      configQuantLabel,
    };
  }

  const numAttnHeads = Number(cfg.num_attention_heads ?? cfg.n_head ?? cfg.num_heads);
  const hiddenSize = Number(cfg.hidden_size ?? cfg.n_embd ?? cfg.d_model);
  let numKvHeads = Number(cfg.num_key_value_heads ?? cfg.num_kv_heads);
  if (!Number.isFinite(numKvHeads) || numKvHeads <= 0) {
    if (cfg.multi_query === true) {
      numKvHeads = 1;
    } else if (Number.isFinite(numAttnHeads) && numAttnHeads > 0) {
      numKvHeads = numAttnHeads;
    } else {
      return null;
    }
  }

  let headDim = Number(cfg.head_dim);
  if (!Number.isFinite(headDim) || headDim <= 0) {
    if (Number.isFinite(hiddenSize) && hiddenSize > 0 && Number.isFinite(numAttnHeads) && numAttnHeads > 0) {
      headDim = hiddenSize / numAttnHeads;
    } else {
      return null;
    }
  }
  if (!Number.isFinite(headDim) || headDim <= 0 || headDim > 4096) {
    return null;
  }

  // Standard GQA/MHA FP16 KV cache per 1,024 tokens: (4 * L * H_kv * D) / 1024 MiB
  const kvMbPer1kFp16 = round2((4 * numLayers * numKvHeads * headDim) / 1024);
  const attentionType = Number.isFinite(numAttnHeads) && numKvHeads < numAttnHeads ? 'GQA' : 'MHA';

  return {
    kvMbPer1kFp16,
    kvMbPer1kQ8: round2(kvMbPer1kFp16 * KV_SCALES.q8_0),
    attentionType,
    numLayers,
    numKvHeads,
    headDim: round1(headDim),
    isMoE,
    numExperts: isMoE ? numExperts : null,
    activeExperts: isMoE && activeExperts > 0 ? activeExperts : null,
    maxContext,
    configQuantKey,
    configQuantLabel,
  };
}

function estimateFallbackKvMbPer1kFp16(paramsB, isMoE) {
  if (paramsB <= 9) return 130;
  if (paramsB <= 16) return 195;
  if (paramsB <= 36) return isMoE ? 140 : 260;
  if (paramsB <= 80) return isMoE ? 210 : 325;
  if (paramsB <= 150) return isMoE ? 280 : 380;
  if (paramsB <= 300) return isMoE ? 340 : 480;
  return isMoE ? 220 : 640;
}

function classifyHardwareFit(totalGb, usableGb) {
  const headroomGb = round1(usableGb - totalGb);
  if (headroomGb >= 4) return { status: 'PASS', tone: 'ok', headroomGb };
  if (headroomGb >= 0) return { status: 'TIGHT', tone: 'warn', headroomGb };
  return { status: 'OOM', tone: 'bad', headroomGb };
}

function classifyCloudGpu(totalGb) {
  if (totalGb <= 31) {
    return { label: 'Cloud L40S/5090', priceText: '~$0.55–$0.85/hr', tier: 'single_5090_l40s' };
  }
  if (totalGb <= 46) {
    return { label: 'Cloud L40S 48G', priceText: '~$0.85/hr', tier: 'single_l40s' };
  }
  if (totalGb <= 78) {
    return { label: 'Cloud 2×L40S / H100', priceText: '~$1.70–$2.30/hr', tier: 'single_h100' };
  }
  if (totalGb <= 156) {
    return { label: 'Cloud 2×H100', priceText: '~$3.80–$4.80/hr', tier: 'dual_h100' };
  }
  return { label: 'Cloud 4–8×H100', priceText: '~$8.00+/hr', tier: 'multi_h100' };
}

/**
 * Map arbitrary model parameters + quantization to closest NodeBudget A-layer calculator URLs.
 * Pure A-layer tools only — zero affiliate redirects.
 */
export function buildNodeBudgetUrls(spec, estimate) {
  const paramsB = Number(spec?.paramsB || 32);
  const isMoE = Boolean(spec?.isMoE);
  let modelId = 'qwen_32b';
  if (paramsB <= 10) modelId = 'qwen_7b';
  else if (paramsB <= 20) modelId = 'qwen_14b';
  else if (paramsB <= 42) modelId = isMoE ? 'qwen_30b_moe' : 'qwen_32b';
  else if (paramsB <= 90) modelId = 'llama_70b';
  else if (paramsB <= 170) modelId = 'moe_122b';
  else modelId = 'moe_235b';

  const quantSpec = QUANT_SPECS[estimate?.quantKey || spec?.quantKey] || QUANT_SPECS.q4_k_m;
  const ctxK = Number(estimate?.ctxK || 32);
  const kvQuant = estimate?.kvQuant || 'q8_0';
  const modelClass = paramsB <= 45 ? '32b_dense' : paramsB <= 90 && !isMoE ? '70b_dense' : '120b_moe';

  const vramParams = new URLSearchParams({
    model: modelId,
    q: quantSpec.siteQuant,
    ctx: String(ctxK),
    kv: kvQuant,
    from: 'ext',
  });
  const breakEvenParams = new URLSearchParams({ mc: modelClass, from: 'ext' });

  return {
    vramCheckerUrl: `https://nodebudget.dev/tools/local-llm-vram-mini-pc-checker/?${vramParams.toString()}`,
    breakEvenUrl: `https://nodebudget.dev/tools/llm-api-vs-local-vs-gpu/?${breakEvenParams.toString()}`,
    mappedModelId: modelId,
    mappedModelClass: modelClass,
  };
}

/**
 * Calculate total VRAM, hardware verdicts (M4 Pro 48G, Strix Halo 128G, Cloud GPU), and A-layer URLs.
 */
export function estimateModelVram(spec, options = {}) {
  if (!spec || !Number.isFinite(spec.paramsB) || spec.paramsB <= 0) return null;

  const exactKv = options.exactKv || null;
  const isMoE = Boolean(spec.isMoE || exactKv?.isMoE);
  const quantKey =
    options.quantOverride ||
    (spec.quantDetected ? spec.quantKey : exactKv?.configQuantKey || spec.quantKey || 'q4_k_m');
  const quantSpec = QUANT_SPECS[quantKey] || QUANT_SPECS.q4_k_m;
  const quantLabel = options.quantOverride
    ? quantSpec.label
    : spec.quantDetected
      ? spec.quantLabel
      : exactKv?.configQuantLabel || quantSpec.label;

  const ctxK = Number.isFinite(options.ctxK) ? options.ctxK : 32;
  const kvQuant = options.kvQuant && KV_SCALES[options.kvQuant] ? options.kvQuant : 'q8_0';
  const kvScale = KV_SCALES[kvQuant];

  const kvMbPer1kFp16 = exactKv?.kvMbPer1kFp16 ?? estimateFallbackKvMbPer1kFp16(spec.paramsB, isMoE);
  const weightsGb = round1(spec.paramsB * quantSpec.bpp);
  const kvGb = round1((kvMbPer1kFp16 * ctxK * kvScale) / 1024);
  const overheadGb = round1(1.2 + Math.min(2.8, spec.paramsB * 0.015));
  const totalGb = round1(weightsGb + kvGb + overheadGb);

  const m4Pro48 = classifyHardwareFit(totalGb, 37);
  const strixHalo128 = classifyHardwareFit(totalGb, 96);
  const cloudGpu = classifyCloudGpu(totalGb);

  const mergedSpec = { ...spec, isMoE, quantKey, quantLabel };
  const result = {
    paramsB: spec.paramsB,
    activeB: spec.activeB,
    isMoE,
    displayLabel: buildSpecDisplayLabel(spec.paramsB, spec.activeB, isMoE),
    quantKey,
    quantLabel,
    ctxK,
    kvQuant,
    kvSource: exactKv ? 'config.json' : 'heuristic',
    kvMbPer1kFp16,
    kvMbPer1kQ8: round2(kvMbPer1kFp16 * KV_SCALES.q8_0),
    attentionType: exactKv?.attentionType || null,
    weightsGb,
    kvGb,
    overheadGb,
    totalGb,
    m4Pro48,
    strixHalo128,
    cloudGpu,
  };

  result.urls = buildNodeBudgetUrls(mergedSpec, result);
  return result;
}
