// Pure ES module: Persistent "My Rig" hardware presets, cross-browser storage.local sync
// (Chrome + Firefox MV3), and passive WebGPU adapter hint. Zero permissions beyond "storage".

export const STORAGE_KEY = 'nb_v2_prefs';

export const RIG_PRESETS = Object.freeze([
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

export const RIG_MAP = Object.freeze(
  Object.fromEntries(RIG_PRESETS.map((r) => [r.id, r])),
);

export const DEFAULT_CUSTOM_RIG = Object.freeze({
  vramGiB: 24,
  bwGBs: 500,
  backend: 'cuda',
  unified: false,
  label: 'Custom Rig',
});

export const DEFAULT_PREFS = Object.freeze({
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

export function normalizePrefs(raw) {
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

export function resolveRig(prefs) {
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

export async function loadUserPrefs() {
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

export async function saveUserPrefs(patch) {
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

export function subscribeUserPrefs(onChange) {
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
export async function detectWebGpuHint() {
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
