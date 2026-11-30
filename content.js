// GENERATED FILE — run `node scripts/build-content.mjs` after editing src/*
// NodeBudget Manifest V3 Contextual VRAM & Cloud GPU Decision Bar (Hugging Face & Ollama ONLY)
// Zero tracking, zero telemetry, zero remote code, zero affiliate links.
(function nodebudgetOverlay() {
  'use strict';

  // --- KV-Cache Math, Hardware Verdicts & A-Layer URL Builder (src/vram-engine.mjs) ---
// Pure ES module: Exact config.json KV-cache math (GQA/MHA/MLA), VRAM hardware verdicts,
// and A-layer NodeBudget deep-link builder. Zero DOM, zero network, zero affiliate links.

const QUANT_SPECS = Object.freeze({
  q4_k_m: { id: 'q4_k_m', label: 'Q4_K_M', bpp: 0.61, siteQuant: 'q4_k_m' },
  q5_k_m: { id: 'q5_k_m', label: 'Q5_K_M', bpp: 0.71, siteQuant: 'q6_k' },
  q6_k: { id: 'q6_k', label: 'Q6_K', bpp: 0.82, siteQuant: 'q6_k' },
  fp8: { id: 'fp8', label: 'FP8', bpp: 1.04, siteQuant: 'q8_0' },
  q8_0: { id: 'q8_0', label: 'Q8_0', bpp: 1.06, siteQuant: 'q8_0' },
  fp16: { id: 'fp16', label: 'BF16', bpp: 2.0, siteQuant: 'fp16' },
});

const KV_SCALES = Object.freeze({
  f16: 1.0,
  q8_0: 0.54,
  q4_0: 0.32,
});

function round1(n) {
  return Number(n.toFixed(1));
}

function round2(n) {
  return Number(n.toFixed(2));
}

function buildSpecDisplayLabel(paramsB, activeB, isMoE) {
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
function computeExactKvMbPer1k(rawConfig) {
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
function buildNodeBudgetUrls(spec, estimate) {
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
function estimateModelVram(spec, options = {}) {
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

  // --- HF/Ollama Route Filter & Model/Quant Parser (src/model-parser.mjs) ---
// Pure ES module: Hugging Face & Ollama URL route filtering and model/quant spec extraction.
// Re-exports KV & VRAM helpers from ./vram-engine.mjs for a single clean public module boundary.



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

/**
 * Strictly validate and classify a page URL.
 * Only Hugging Face model pages and Ollama library model pages are eligible.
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
    if (segments.length >= 3 && HF_BLOCKED_SUBROUTES.has(segments[2].toLowerCase())) {
      return { eligible: false, reason: `hf_blocked_subroute_${segments[2].toLowerCase()}` };
    }
    const owner = segments[0];
    const repo = segments[1];
    return {
      eligible: true,
      site: 'huggingface',
      owner,
      repo,
      modelSlug: `${owner}/${repo}`,
      tag: null,
      routeKey: `hf:${owner.toLowerCase()}/${repo.toLowerCase()}`,
      configUrl: `https://huggingface.co/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/raw/main/config.json`,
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
      routeKey: `ollama:${rawTarget.toLowerCase()}`,
      configUrl: null,
    };
  }

  return { eligible: false, reason: 'unsupported_host' };
}

/**
 * Extract quantization hint from text fields (tag -> slug -> title -> badges).
 */
function extractQuantHint(fields = {}) {
  const ordered = [fields.tag, fields.slug, fields.title, fields.badgesText]
    .filter((v) => typeof v === 'string' && v.trim().length > 0);

  const patterns = [
    { re: /(?:^|[^a-z0-9])(iq4[_-]?xs|q4[_-]?k[_-]?[msl]|q4[_-]?0|awq|gptq|int4|4[\s-]?bit)(?=$|[^a-z0-9])/i, key: 'q4_k_m', label: (m) => m.toUpperCase().replace(/-/g, '_') },
    { re: /(?:^|[^a-z0-9])(q5[_-]?k[_-]?[ms]|q5[_-]?0)(?=$|[^a-z0-9])/i, key: 'q5_k_m', label: (m) => m.toUpperCase().replace(/-/g, '_') },
    { re: /(?:^|[^a-z0-9])(q6[_-]?k)(?=$|[^a-z0-9])/i, key: 'q6_k', label: () => 'Q6_K' },
    { re: /(?:^|[^a-z0-9])(fp8|e4m3)(?=$|[^a-z0-9])/i, key: 'fp8', label: () => 'FP8' },
    { re: /(?:^|[^a-z0-9])(q8[_-]?0|int8|8[\s-]?bit)(?=$|[^a-z0-9])/i, key: 'q8_0', label: (m) => (/q8/i.test(m) ? 'Q8_0' : 'INT8') },
    { re: /(?:^|[^a-z0-9])(bf16|fp16|f16)(?=$|[^a-z0-9])/i, key: 'fp16', label: (m) => m.toUpperCase() },
  ];

  for (const text of ordered) {
    for (const p of patterns) {
      const m = text.match(p.re);
      if (m) {
        return { quantKey: p.key, quantLabel: p.label(m[1]), detected: true };
      }
    }
  }

  return { quantKey: 'q4_k_m', quantLabel: 'Q4_K_M', detected: false };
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
        : experts === 8 && eachB === 22
          ? 141
          : round1(experts * eachB * 0.83);
      const activeB = experts === 8 && eachB === 7
        ? 12.9
        : experts === 8 && eachB === 22
          ? 39
          : round1(Math.min(paramsB, eachB * 1.85));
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
  const quant = extractQuantHint({ tag, slug, title, badgesText });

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
    : isMoE
      ? round1(Math.max(2.5, parsed.paramsB * 0.11))
      : parsed.paramsB;

  return {
    paramsB: parsed.paramsB,
    activeB,
    isMoE,
    quantKey: quant.quantKey,
    quantLabel: quant.quantLabel,
    quantDetected: quant.detected,
    source: parsed.source,
    displayLabel: buildSpecDisplayLabel(parsed.paramsB, activeB, isMoE),
  };
}

  // --- Isolated Shadow DOM Stylesheet (src/content-styles.js) ---
// Encapsulated Shadow DOM stylesheet for NodeBudget VRAM & Cloud GPU Decision Bar.
// Uses adoptedStyleSheets (shared constructed CSSStyleSheet) with light/dark color-scheme adaptation.

const SHADOW_CSS = `
:host {
  all: initial;
  display: block;
  color-scheme: light dark;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, system-ui, sans-serif;
  font-size: 12.5px;
  line-height: 1.4;
  --nb-bg-light: #faf8f4;
  --nb-surface-light: #ffffff;
  --nb-ink-light: #14161a;
  --nb-muted-light: #525965;
  --nb-border-light: #d7d1c5;
  --nb-accent-light: #c93d0b;
  --nb-accent-hover-light: #a83208;
  --nb-ok-light: #0a6e54;
  --nb-ok-bg-light: rgba(10, 110, 84, 0.13);
  --nb-warn-light: #b45309;
  --nb-warn-bg-light: rgba(180, 83, 9, 0.15);
  --nb-bad-light: #dc2626;
  --nb-bad-bg-light: rgba(220, 38, 38, 0.14);

  --nb-bg-dark: #131720;
  --nb-surface-dark: #1a202c;
  --nb-ink-dark: #f1f3f5;
  --nb-muted-dark: #9aa3b2;
  --nb-border-dark: #2c3648;
  --nb-accent-dark: #df5320;
  --nb-accent-hover-dark: #ff6f3c;
  --nb-ok-dark: #2dd4bf;
  --nb-ok-bg-dark: rgba(45, 212, 191, 0.15);
  --nb-warn-dark: #fbbf24;
  --nb-warn-bg-dark: rgba(251, 191, 36, 0.17);
  --nb-bad-dark: #f87171;
  --nb-bad-bg-dark: rgba(248, 113, 113, 0.17);

  --nb-bg: var(--nb-bg-light);
  --nb-surface: var(--nb-surface-light);
  --nb-ink: var(--nb-ink-light);
  --nb-muted: var(--nb-muted-light);
  --nb-border: var(--nb-border-light);
  --nb-accent: var(--nb-accent-light);
  --nb-accent-hover: var(--nb-accent-hover-light);
  --nb-ok: var(--nb-ok-light);
  --nb-ok-bg: var(--nb-ok-bg-light);
  --nb-warn: var(--nb-warn-light);
  --nb-warn-bg: var(--nb-warn-bg-light);
  --nb-bad: var(--nb-bad-light);
  --nb-bad-bg: var(--nb-bad-bg-light);
}

@media (prefers-color-scheme: dark) {
  :host(:not([data-theme="light"])) {
    --nb-bg: var(--nb-bg-dark);
    --nb-surface: var(--nb-surface-dark);
    --nb-ink: var(--nb-ink-dark);
    --nb-muted: var(--nb-muted-dark);
    --nb-border: var(--nb-border-dark);
    --nb-accent: var(--nb-accent-dark);
    --nb-accent-hover: var(--nb-accent-hover-dark);
    --nb-ok: var(--nb-ok-dark);
    --nb-ok-bg: var(--nb-ok-bg-dark);
    --nb-warn: var(--nb-warn-dark);
    --nb-warn-bg: var(--nb-warn-bg-dark);
    --nb-bad: var(--nb-bad-dark);
    --nb-bad-bg: var(--nb-bad-bg-dark);
  }
}

:host([data-theme="dark"]) {
  color-scheme: dark;
  --nb-bg: var(--nb-bg-dark);
  --nb-surface: var(--nb-surface-dark);
  --nb-ink: var(--nb-ink-dark);
  --nb-muted: var(--nb-muted-dark);
  --nb-border: var(--nb-border-dark);
  --nb-accent: var(--nb-accent-dark);
  --nb-accent-hover: var(--nb-accent-hover-dark);
  --nb-ok: var(--nb-ok-dark);
  --nb-ok-bg: var(--nb-ok-bg-dark);
  --nb-warn: var(--nb-warn-dark);
  --nb-warn-bg: var(--nb-warn-bg-dark);
  --nb-bad: var(--nb-bad-dark);
  --nb-bad-bg: var(--nb-bad-bg-dark);
}

:host([data-theme="light"]) {
  color-scheme: light;
}

*, *::before, *::after { box-sizing: border-box; }

.nb-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding: 8px 12px;
  background: var(--nb-bg);
  color: var(--nb-ink);
  border: 1px solid var(--nb-border);
  border-left: 3px solid var(--nb-accent);
  border-radius: 10px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.nb-group, .nb-metrics {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;
  min-width: 0;
}

.nb-brand {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 800;
  font-size: 12.5px;
  letter-spacing: -0.01em;
  color: var(--nb-ink);
  white-space: nowrap;
}

.nb-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 5px;
  background: #14161a;
  color: #f6f4ef;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: -0.02em;
  border-bottom: 3px solid #c93d0b;
  flex-shrink: 0;
}

.nb-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--nb-surface);
  border: 1px solid var(--nb-border);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  font-weight: 700;
  color: var(--nb-ink);
  white-space: nowrap;
}

.nb-tag-exact {
  color: var(--nb-ok);
  border-color: var(--nb-ok);
  background: var(--nb-ok-bg);
}

.nb-quant-select {
  appearance: auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  font-weight: 700;
  color: var(--nb-ink);
  background: var(--nb-surface);
  border: 1px solid var(--nb-border);
  border-radius: 6px;
  padding: 2px 6px;
  cursor: pointer;
}

.nb-metrics { font-size: 12px; }
.nb-item { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
.nb-sep { color: var(--nb-border); user-select: none; }
.nb-lbl { color: var(--nb-muted); font-weight: 500; }
.nb-val { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-weight: 800; color: var(--nb-ink); }

.nb-pill {
  display: inline-flex;
  align-items: center;
  padding: 1px 7px;
  border-radius: 999px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.02em;
}
.nb-pill-ok { background: var(--nb-ok-bg); color: var(--nb-ok); }
.nb-pill-warn { background: var(--nb-warn-bg); color: var(--nb-warn); }
.nb-pill-bad { background: var(--nb-bad-bg); color: var(--nb-bad); }

.nb-actions {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

.nb-link-sub {
  color: var(--nb-muted);
  text-decoration: none;
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
}
.nb-link-sub:hover { color: var(--nb-accent); text-decoration: underline; }

.nb-cta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 11px;
  border-radius: 7px;
  background: var(--nb-accent);
  color: #ffffff;
  text-decoration: none;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
  transition: background-color 120ms ease;
}
.nb-cta:hover { background: var(--nb-accent-hover); }

.nb-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--nb-muted);
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
}
.nb-close:hover { color: var(--nb-ink); background: var(--nb-surface); border-color: var(--nb-border); }

.nb-cta:focus-visible,
.nb-link-sub:focus-visible,
.nb-quant-select:focus-visible,
.nb-close:focus-visible {
  outline: 2px solid var(--nb-accent);
  outline-offset: 2px;
}

@media (max-width: 820px) {
  .nb-sep { display: none; }
  .nb-actions { margin-left: 0; width: 100%; justify-content: flex-end; }
}
`;

let sharedSheet = null;
function getShadowSheet() {
  if (sharedSheet) return sharedSheet;
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(SHADOW_CSS);
    sharedSheet = sheet;
    return sheet;
  } catch {
    return null;
  }
}

  // --- Shadow DOM Overlay Controller (src/content-app.js) ---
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
})();
