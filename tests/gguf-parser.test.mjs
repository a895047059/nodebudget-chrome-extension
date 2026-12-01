import test from 'node:test';
import assert from 'node:assert/strict';

import {
  parseGgufHeader,
  extractGgufQuantFromFilename,
  groupGgufFiles,
} from '../src/gguf-parser.mjs';
import {
  fetchRemoteGgufHeader,
  inspectHfRepo,
} from '../src/hf-inspector.mjs';

const encoder = new TextEncoder();

function writeU64(view, offset, value) {
  const lo = value >>> 0;
  const hi = Math.floor(value / 4294967296) >>> 0;
  view.setUint32(offset, lo, true);
  view.setUint32(offset + 4, hi, true);
}

/**
 * Build a spec-compliant synthetic GGUF v2 or v3 binary ArrayBuffer for unit testing.
 * Entries: [key, type, value], where type is GGUF value type (4=u32, 6=f32, 8=str, 9=array).
 */
function buildSyntheticGguf({ version = 3, tensorCount = 120, entries = [] } = {}) {
  const chunks = [];
  const push = (arr) => chunks.push(arr);
  const pushU32 = (v) => {
    const b = new Uint8Array(4);
    new DataView(b.buffer).setUint32(0, v >>> 0, true);
    push(b);
  };
  const pushU64 = (v) => {
    const b = new Uint8Array(8);
    writeU64(new DataView(b.buffer), 0, v);
    push(b);
  };
  const pushStr = (s) => {
    const raw = encoder.encode(s);
    pushU64(raw.byteLength);
    push(raw);
  };

  push(encoder.encode('GGUF'));
  pushU32(version);
  pushU64(tensorCount);
  pushU64(entries.length);

  for (const [key, type, val] of entries) {
    pushStr(key);
    pushU32(type);
    if (type === 4) {
      pushU32(val);
    } else if (type === 6) {
      const b = new Uint8Array(4);
      new DataView(b.buffer).setFloat32(0, val, true);
      push(b);
    } else if (type === 8) {
      pushStr(val);
    } else if (type === 9) {
      // val = { elemType, items }
      pushU32(val.elemType);
      pushU64(val.items.length);
      for (const item of val.items) {
        if (val.elemType === 4) pushU32(item);
        else if (val.elemType === 8) pushStr(item);
      }
    }
  }

  const totalLen = chunks.reduce((s, c) => s + c.byteLength, 0);
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.byteLength;
  }
  return out.buffer;
}

test('parseGgufHeader parses synthetic GGUF v2 & v3 headers and fast-skips giant tokenizer arrays', () => {
  // GGUF v2 dense GQA model
  const v2Buf = buildSyntheticGguf({
    version: 2,
    entries: [
      ['general.architecture', 8, 'llama'],
      ['general.size_label', 8, '8B'],
      ['general.file_type', 4, 15], // Q4_K_M
      ['llama.block_count', 4, 32],
      ['llama.embedding_length', 4, 4096],
      ['llama.attention.head_count', 4, 32],
      ['llama.attention.head_count_kv', 4, 8],
      ['llama.context_length', 4, 131072],
    ],
  });
  const parsedV2 = parseGgufHeader(v2Buf);
  assert.equal(parsedV2.ok, true);
  assert.equal(parsedV2.version, 2);
  assert.equal(parsedV2.truncated, false);
  assert.equal(parsedV2.hasCoreArch, true);
  assert.equal(parsedV2.archSpec.arch, 'llama');
  assert.equal(parsedV2.archSpec.numLayers, 32);
  assert.equal(parsedV2.archSpec.numKvHeads, 8);
  assert.equal(parsedV2.archSpec.keyLength, 128);
  assert.equal(parsedV2.archSpec.fileTypeQuant, 'Q4_K_M');

  // GGUF v3 MoE + huge tokenizer array (15,000 strings) BEFORE architecture keys
  const fakeTokens = Array.from({ length: 15000 }, (_, i) => `tok_${i}`);
  const v3Buf = buildSyntheticGguf({
    version: 3,
    entries: [
      ['general.architecture', 8, 'qwen3moe'],
      ['tokenizer.ggml.tokens', 9, { elemType: 8, items: fakeTokens }],
      ['tokenizer.ggml.scores', 9, { elemType: 4, items: Array.from({ length: 15000 }, () => 1) }],
      ['qwen3moe.block_count', 4, 48],
      ['qwen3moe.embedding_length', 4, 2048],
      ['qwen3moe.attention.head_count', 4, 32],
      ['qwen3moe.attention.head_count_kv', 4, 4],
      ['qwen3moe.attention.key_length', 4, 128],
      ['qwen3moe.attention.value_length', 4, 128],
      ['qwen3moe.expert_count', 4, 128],
      ['qwen3moe.expert_used_count', 4, 8],
    ],
  });
  const parsedV3 = parseGgufHeader(v3Buf);
  assert.equal(parsedV3.ok, true);
  assert.equal(parsedV3.version, 3);
  assert.equal(parsedV3.skippedTokenizerKeys, 2);
  assert.equal(parsedV3.hasCoreArch, true);
  assert.equal(parsedV3.archSpec.keyLength, 128);
  assert.equal(parsedV3.archSpec.expertCount, 128);
  assert.equal(parsedV3.archSpec.expertUsedCount, 8);
  assert.equal(parsedV3.metadata['tokenizer.ggml.tokens'], undefined);
});

test('parseGgufHeader extracts DeepSeek MLA and Gemma 3 SWA + per-layer KV head arrays', () => {
  const dsBuf = buildSyntheticGguf({
    version: 3,
    entries: [
      ['general.architecture', 8, 'deepseek2'],
      ['deepseek2.block_count', 4, 61],
      ['deepseek2.embedding_length', 4, 7168],
      ['deepseek2.attention.head_count', 4, 128],
      ['deepseek2.attention.head_count_kv', 4, 128],
      ['deepseek2.attention.kv_lora_rank', 4, 512],
      ['deepseek2.rope.dimension_count', 4, 64],
      ['deepseek2.expert_count', 4, 256],
      ['deepseek2.expert_used_count', 4, 8],
    ],
  });
  const ds = parseGgufHeader(dsBuf);
  assert.equal(ds.hasCoreArch, true);
  assert.equal(ds.archSpec.kvLoraRank, 512);
  assert.equal(ds.archSpec.qkRopeHeadDim, 64);
  assert.equal(ds.archSpec.expertCount, 256);

  const g3Buf = buildSyntheticGguf({
    version: 3,
    entries: [
      ['general.architecture', 8, 'gemma3'],
      ['gemma3.block_count', 4, 62],
      ['gemma3.embedding_length', 4, 5376],
      ['gemma3.attention.head_count', 4, 32],
      ['gemma3.attention.head_count_kv', 9, { elemType: 4, items: [16, 16, 16, 16] }],
      ['gemma3.attention.key_length', 4, 128],
      ['gemma3.attention.value_length', 4, 128],
      ['gemma3.attention.sliding_window', 4, 1024],
    ],
  });
  const g3 = parseGgufHeader(g3Buf);
  assert.equal(g3.hasCoreArch, true);
  assert.equal(g3.archSpec.slidingWindow, 1024);
  assert.equal(g3.archSpec.numKvHeads, 16);

  // Reject invalid magic / unsupported version
  assert.equal(parseGgufHeader(new Uint8Array([0, 1, 2, 3]).buffer).ok, false);
  const badMagic = new Uint8Array(32);
  assert.equal(parseGgufHeader(badMagic.buffer).error, 'invalid_magic');
});

test('fetchRemoteGgufHeader adaptively expands Range when architecture keys sit past 256 KiB', async () => {
  // Put 22,000 tokenizer strings (~360 KiB) BEFORE arch keys so 256 KiB truncates, 1 MiB succeeds
  const bigTokens = Array.from({ length: 22000 }, (_, i) => `token_${String(i).padStart(5, '0')}`);
  const fullBuf = buildSyntheticGguf({
    version: 3,
    entries: [
      ['general.architecture', 8, 'qwen2'],
      ['tokenizer.ggml.tokens', 9, { elemType: 8, items: bigTokens }],
      ['qwen2.block_count', 4, 28],
      ['qwen2.embedding_length', 4, 3584],
      ['qwen2.attention.head_count', 4, 28],
      ['qwen2.attention.head_count_kv', 4, 4],
    ],
  });
  assert.ok(fullBuf.byteLength > 262144 && fullBuf.byteLength < 1048576);

  const rangesSeen = [];
  const mockFetch = async (_url, init) => {
    const range = init.headers.Range;
    rangesSeen.push(range);
    const m = range.match(/bytes=0-(\d+)/);
    const end = Math.min(fullBuf.byteLength, Number(m[1]) + 1);
    return {
      ok: true,
      status: 206,
      arrayBuffer: async () => fullBuf.slice(0, end),
    };
  };

  const res = await fetchRemoteGgufHeader('https://huggingface.co/org/model/resolve/main/m.gguf', mockFetch);
  assert.deepEqual(rangesSeen, ['bytes=0-262143', 'bytes=0-1048575']);
  assert.equal(res.hasCoreArch, true);
  assert.equal(res.archSpec.numLayers, 28);
  assert.equal(res.archSpec.numKvHeads, 4);
});

test('groupGgufFiles aggregates multi-shard GGUFs, maps folders, filters mmproj, and selects shard 1', () => {
  const tree = [
    { type: 'file', path: 'README.md', size: 1200 },
    { type: 'file', path: 'mmproj-F16.gguf', lfs: { size: 900_000_000 } },
    { type: 'file', path: 'Model-Q4_K_M.gguf', lfs: { size: 4_683_073_504 } },
    { type: 'file', path: 'DeepSeek-R1-Q4_K_M/DeepSeek-R1-Q4_K_M-00002-of-00003.gguf', size: 45_000_000_000 },
    { type: 'file', path: 'DeepSeek-R1-Q4_K_M/DeepSeek-R1-Q4_K_M-00001-of-00003.gguf', size: 46_000_000_000 },
    { type: 'file', path: 'DeepSeek-R1-Q4_K_M/DeepSeek-R1-Q4_K_M-00003-of-00003.gguf', size: 44_000_000_000 },
  ];

  const idx = groupGgufFiles(tree);
  assert.equal(idx.groups.length, 3);
  const mmproj = idx.groups.find((g) => g.isMmproj);
  assert.ok(mmproj);
  const sharded = idx.byFolderPath.get('DeepSeek-R1-Q4_K_M');
  assert.ok(sharded);
  assert.equal(sharded.shardCount, 3);
  assert.equal(sharded.shardsFound, 3);
  assert.equal(sharded.totalBytes, 135_000_000_000);
  assert.equal(sharded.shard1Path, 'DeepSeek-R1-Q4_K_M/DeepSeek-R1-Q4_K_M-00001-of-00003.gguf');
  assert.equal(sharded.quant, 'Q4_K_M');

  assert.equal(extractGgufQuantFromFilename('Qwen3-30B-A3B-UD-Q4_K_XL.gguf'), 'UD-Q4_K_XL');
  assert.equal(extractGgufQuantFromFilename('gemma-3-27b-it-IQ4_XS.gguf'), 'IQ4_XS');
  assert.equal(extractGgufQuantFromFilename('Model-F16.gguf'), 'FP16');
});

test('inspectHfRepo falls back cleanly to config.json and model.safetensors.index.json when repo has no GGUF', async () => {
  const fetched = [];
  const mockFetch = async (url) => {
    fetched.push(url);
    if (url.endsWith('/api/models/Qwen/Qwen2.5-Coder-32B-Instruct')) {
      return { ok: true, json: async () => ({ safetensors: { total: 32_800_000_000 } }) };
    }
    if (url.includes('/tree/main')) {
      return {
        ok: true,
        json: async () => [
          { type: 'file', path: 'config.json', size: 800 },
          { type: 'file', path: 'model.safetensors.index.json', size: 32000 },
        ],
      };
    }
    if (url.endsWith('/raw/main/config.json')) {
      return {
        ok: true,
        json: async () => ({
          model_type: 'qwen2',
          num_hidden_layers: 64,
          num_attention_heads: 40,
          num_key_value_heads: 8,
          hidden_size: 5120,
        }),
      };
    }
    if (url.endsWith('/raw/main/model.safetensors.index.json')) {
      return {
        ok: true,
        json: async () => ({ metadata: { total_size: 65_527_000_000 } }),
      };
    }
    return { ok: false, status: 404 };
  };

  const res = await inspectHfRepo('Qwen', 'Qwen2.5-Coder-32B-Instruct', mockFetch);
  assert.equal(res.modelGroups.length, 0);
  assert.equal(res.archSpec.source, 'config.json');
  assert.equal(res.archSpec.numLayers, 64);
  assert.equal(res.safetensorsTotalBytes, 65_527_000_000);
  assert.equal(res.paramsBFromApi, 32.8);
  assert.ok(fetched.some((u) => u.endsWith('/raw/main/model.safetensors.index.json')));
});
