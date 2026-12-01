// Pure ES module: Adaptive HTTP Range GGUF header fetcher (256 KiB -> 1 MiB -> 4 MiB)
// and same-origin Hugging Face API / tree / config.json / model.safetensors.index.json inspector.

import { parseConfigJsonArch } from './vram-engine.mjs';
import { parseGgufHeader, groupGgufFiles } from './gguf-parser.mjs';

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
export async function fetchRemoteGgufHeader(resolveUrl, fetchImpl = globalThis.fetch) {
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
export async function inspectHfRepo(owner, repo, fetchImpl = globalThis.fetch, revision = 'main') {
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
