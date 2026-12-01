// Pure ES module: Hugging Face & Ollama URL route filtering and model/quant spec extraction.

import { round1, normalizeQuantName } from './vram-engine.mjs';

export const ALLOWED_HOSTS = Object.freeze(['huggingface.co', 'ollama.com']);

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

export function buildSpecDisplayLabel(paramsB, activeB, isMoE) {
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
export function parsePageRoute(urlInput) {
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
export function extractQuantHint(fields = {}) {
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
export function extractModelSpec(input = {}) {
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
