// Pure vanilla JS DataView binary parser for GGUF v2 & v3 headers (fast-skips tokenizer.* arrays
// by raw byte offset without decoding strings) + multi-shard GGUF filename grouping.

const GGUF_MAGIC = 0x46554747; // "GGUF" little-endian
const SCALAR_SIZES = Object.freeze({
  0: 1, 1: 1, 2: 2, 3: 2, 4: 4, 5: 4, 6: 4, 7: 1, 10: 8, 11: 8, 12: 8,
});

export const GGUF_FILE_TYPES = Object.freeze({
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
export function extractArchFromGgufMetadata(kv = {}) {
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
export function parseGgufHeader(buffer) {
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
export function extractGgufQuantFromFilename(name) {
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
export function groupGgufFiles(treeEntries = []) {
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
