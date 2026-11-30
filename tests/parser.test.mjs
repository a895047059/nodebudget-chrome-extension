import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import {
  parsePageRoute,
  extractModelSpec,
  extractQuantHint,
  computeExactKvMbPer1k,
  estimateModelVram,
  buildNodeBudgetUrls,
} from '../src/model-parser.mjs';
import { generateContentScriptSource } from '../scripts/build-content.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('parsePageRoute strictly accepts HF model pages and skips non-model HF routes', () => {
  const validHf = [
    ['https://huggingface.co/Qwen/Qwen2.5-Coder-32B-Instruct', 'Qwen/Qwen2.5-Coder-32B-Instruct'],
    ['https://huggingface.co/meta-llama/Llama-3.3-70B-Instruct', 'meta-llama/Llama-3.3-70B-Instruct'],
    ['https://huggingface.co/deepseek-ai/DeepSeek-R1', 'deepseek-ai/DeepSeek-R1'],
    ['https://huggingface.co/Qwen/Qwen3-Coder-30B-A3B-Instruct/tree/main', 'Qwen/Qwen3-Coder-30B-A3B-Instruct'],
    ['https://huggingface.co/unsloth/Qwen3-235B-A22B-GGUF/discussions', 'unsloth/Qwen3-235B-A22B-GGUF'],
  ];
  for (const [url, expectedSlug] of validHf) {
    const res = parsePageRoute(url);
    assert.equal(res.eligible, true, `expected eligible: ${url}`);
    assert.equal(res.site, 'huggingface');
    assert.equal(res.modelSlug, expectedSlug);
    assert.equal(res.configUrl, `https://huggingface.co/${expectedSlug}/raw/main/config.json`);
  }

  const skippedHf = [
    'https://huggingface.co/',
    'https://huggingface.co/spaces/Qwen/Qwen3-Demo',
    'https://huggingface.co/datasets/open-thoughts/OpenThoughts-114k',
    'https://huggingface.co/docs/transformers/index',
    'https://huggingface.co/settings/tokens',
    'https://huggingface.co/login',
    'https://huggingface.co/models',
    'https://huggingface.co/Qwen',
    'https://huggingface.co/Qwen/Qwen3-32B/raw/main/config.json',
    'https://huggingface.co/Qwen/Qwen3-32B/resolve/main/model.gguf',
    'https://huggingface.co/Qwen/Qwen3-32B/blob/main/README.md',
    'https://huggingface.co/Qwen/Qwen3-32B/settings',
    'http://huggingface.co/Qwen/Qwen3-32B',
  ];
  for (const url of skippedHf) {
    const res = parsePageRoute(url);
    assert.equal(res.eligible, false, `expected skipped: ${url}`);
  }
});

test('parsePageRoute strictly accepts Ollama library model pages and rejects merchants & non-library routes', () => {
  const r1 = parsePageRoute('https://ollama.com/library/qwen2.5-coder:32b-instruct-q4_K_M');
  assert.equal(r1.eligible, true);
  assert.equal(r1.site, 'ollama');
  assert.equal(r1.modelName, 'qwen2.5-coder');
  assert.equal(r1.tag, '32b-instruct-q4_K_M');
  assert.equal(r1.configUrl, null);

  const r2 = parsePageRoute('https://ollama.com/library/llama3.3');
  assert.equal(r2.eligible, true);
  assert.equal(r2.site, 'ollama');
  assert.equal(r2.modelName, 'llama3.3');
  assert.equal(r2.tag, null);

  const blocked = [
    'https://ollama.com/',
    'https://ollama.com/library',
    'https://ollama.com/library/',
    'https://ollama.com/search?q=qwen',
    'https://www.amazon.com/dp/B0D9XYZ123',
    'https://amazon.com/s?k=mac+mini+m4+pro',
    'https://ultahost.com/vps-hosting',
    'https://racknerd.com/BlackFriday/',
    'https://vast.ai/console/create/',
    'https://huggingface.co.evil.example/Qwen/Qwen3-32B',
  ];
  for (const url of blocked) {
    const res = parsePageRoute(url);
    assert.equal(res.eligible, false, `must reject: ${url}`);
  }
});

test('extractModelSpec parses dense sizes, MoE indicators, and quantization hints', () => {
  const cases = [
    {
      input: { slug: 'Qwen/Qwen2.5-7B-Instruct' },
      paramsB: 7,
      isMoE: false,
      quantKey: 'q4_k_m',
    },
    {
      input: { slug: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-14B' },
      paramsB: 14,
      isMoE: false,
      quantKey: 'q4_k_m',
    },
    {
      input: { slug: 'Qwen/Qwen2.5-Coder-32B-Instruct-GGUF', badgesText: 'Q4_K_M' },
      paramsB: 32,
      isMoE: false,
      quantKey: 'q4_k_m',
      quantLabel: 'Q4_K_M',
    },
    {
      input: { slug: 'meta-llama/Llama-3.3-70B-Instruct', title: 'Llama 3.3 70B Q8_0' },
      paramsB: 70,
      isMoE: false,
      quantKey: 'q8_0',
      quantLabel: 'Q8_0',
    },
    {
      input: { slug: 'Qwen/Qwen2.5-72B-Instruct-FP8' },
      paramsB: 72,
      isMoE: false,
      quantKey: 'fp8',
      quantLabel: 'FP8',
    },
    {
      input: { slug: 'Qwen/Qwen3-Coder-30B-A3B-Instruct' },
      paramsB: 30,
      activeB: 3,
      isMoE: true,
      quantKey: 'q4_k_m',
    },
    {
      input: { slug: 'unsloth/Qwen3-122B-A10B-GGUF' },
      paramsB: 122,
      activeB: 10,
      isMoE: true,
      quantKey: 'q4_k_m',
    },
    {
      input: { slug: 'Qwen/Qwen3-235B-A22B-BF16' },
      paramsB: 235,
      activeB: 22,
      isMoE: true,
      quantKey: 'fp16',
      quantLabel: 'BF16',
    },
    {
      input: { slug: 'deepseek-ai/DeepSeek-R1', badgesText: '671B params' },
      paramsB: 671,
      activeB: 37,
      isMoE: true,
    },
    {
      input: { slug: 'deepseek-ai/DeepSeek-R1' },
      paramsB: 671,
      activeB: 37,
      isMoE: true,
    },
    {
      input: { slug: 'mistralai/Mixtral-8x7B-Instruct-v0.1' },
      paramsB: 46.7,
      activeB: 12.9,
      isMoE: true,
    },
    {
      input: { slug: 'qwen2.5-coder:32b-instruct-q4_K_M', tag: '32b-instruct-q4_K_M' },
      paramsB: 32,
      isMoE: false,
      quantKey: 'q4_k_m',
      quantLabel: 'Q4_K_M',
    },
  ];

  for (const c of cases) {
    const spec = extractModelSpec(c.input);
    assert.ok(spec, `expected spec for ${JSON.stringify(c.input)}`);
    assert.equal(spec.paramsB, c.paramsB, `paramsB mismatch for ${c.input.slug}`);
    assert.equal(spec.isMoE, c.isMoE, `isMoE mismatch for ${c.input.slug}`);
    if (c.activeB !== undefined) assert.equal(spec.activeB, c.activeB);
    if (c.quantKey !== undefined) assert.equal(spec.quantKey, c.quantKey);
    if (c.quantLabel !== undefined) assert.equal(spec.quantLabel, c.quantLabel);
  }

  // Non-LLM / false positives return null
  assert.equal(extractModelSpec({ slug: 'stabilityai/stable-diffusion-xl-base-1.0' }), null);
  assert.equal(extractModelSpec({ slug: 'org/b2b-sales-classifier', title: '16GB RAM tool' }), null);

  // Explicit quant badge detection
  assert.equal(extractQuantHint({ badgesText: 'BF16' }).quantKey, 'fp16');
  assert.equal(extractQuantHint({ badgesText: 'FP8' }).quantKey, 'fp8');
  assert.equal(extractQuantHint({ badgesText: 'Q8_0' }).quantKey, 'q8_0');
  assert.equal(extractQuantHint({ badgesText: 'Q4_K_M' }).quantKey, 'q4_k_m');
});

test('computeExactKvMbPer1k calculates exact GQA, inferred head_dim, VLM text_config, and MLA KV cache', () => {
  // Llama 3.1 8B: 32 layers, 8 KV heads, 128 head_dim => 128 MiB / 1k FP16
  const llama8b = computeExactKvMbPer1k({
    num_hidden_layers: 32,
    num_attention_heads: 32,
    num_key_value_heads: 8,
    head_dim: 128,
  });
  assert.equal(llama8b.kvMbPer1kFp16, 128);
  assert.equal(llama8b.kvMbPer1kQ8, 69.12);
  assert.equal(llama8b.attentionType, 'GQA');

  // Qwen 2.5 32B: hidden_size=5120, num_attention_heads=40 => head_dim=128, 64 layers, 8 KV heads => 256 MiB / 1k FP16
  const qwen32b = computeExactKvMbPer1k({
    num_hidden_layers: 64,
    num_attention_heads: 40,
    num_key_value_heads: 8,
    hidden_size: 5120,
  });
  assert.equal(qwen32b.headDim, 128);
  assert.equal(qwen32b.kvMbPer1kFp16, 256);

  // Qwen 3 30B-A3B MoE: 48 layers, 4 KV heads, 128 head_dim => 96 MiB / 1k FP16
  const qwen30bMoe = computeExactKvMbPer1k({
    num_hidden_layers: 48,
    num_attention_heads: 32,
    num_key_value_heads: 4,
    head_dim: 128,
    num_experts: 128,
    num_experts_per_tok: 8,
  });
  assert.equal(qwen30bMoe.kvMbPer1kFp16, 96);
  assert.equal(qwen30bMoe.isMoE, true);
  assert.equal(qwen30bMoe.numExperts, 128);

  // DeepSeek-V3 / R1 MLA: 61 layers, kv_lora_rank=512, qk_rope_head_dim=64 => 68.63 MiB / 1k FP16 + FP8 quant
  const deepseekR1 = computeExactKvMbPer1k({
    num_hidden_layers: 61,
    kv_lora_rank: 512,
    qk_rope_head_dim: 64,
    n_routed_experts: 256,
    num_experts_per_tok: 8,
    quantization_config: { quant_method: 'fp8' },
  });
  assert.equal(deepseekR1.attentionType, 'MLA');
  assert.equal(deepseekR1.kvMbPer1kFp16, 68.63);
  assert.equal(deepseekR1.isMoE, true);
  assert.equal(deepseekR1.configQuantKey, 'fp8');

  // Nested multimodal text_config
  const vlm = computeExactKvMbPer1k({
    model_type: 'qwen2_5_vl',
    text_config: {
      num_hidden_layers: 28,
      num_attention_heads: 28,
      num_key_value_heads: 4,
      hidden_size: 3584,
    },
  });
  assert.equal(vlm.kvMbPer1kFp16, 56);

  // Invalid / non-LLM configs gracefully return null
  assert.equal(computeExactKvMbPer1k(null), null);
  assert.equal(computeExactKvMbPer1k({ _class_name: 'StableDiffusionPipeline' }), null);
});

test('estimateModelVram & buildNodeBudgetUrls produce accurate hardware verdicts and A-layer links only', () => {
  // 32B Q4_K_M with exact Qwen 32B config.json KV (256 MiB/1k FP16)
  const spec32 = extractModelSpec({ slug: 'Qwen/Qwen2.5-Coder-32B-Instruct' });
  const kv32 = computeExactKvMbPer1k({
    num_hidden_layers: 64,
    num_attention_heads: 40,
    num_key_value_heads: 8,
    hidden_size: 5120,
  });
  const est32 = estimateModelVram(spec32, { exactKv: kv32 });
  assert.equal(est32.kvSource, 'config.json');
  assert.equal(est32.weightsGb, 19.5);
  assert.equal(est32.kvGb, 4.3);
  assert.equal(est32.totalGb, 25.5);
  assert.equal(est32.m4Pro48.status, 'PASS');
  assert.equal(est32.strixHalo128.status, 'PASS');
  assert.equal(est32.cloudGpu.priceText, '~$0.55–$0.85/hr');
  assert.match(est32.urls.vramCheckerUrl, /^https:\/\/nodebudget\.dev\/tools\/local-llm-vram-mini-pc-checker\/\?/);
  assert.match(est32.urls.vramCheckerUrl, /model=qwen_32b/);
  assert.match(est32.urls.vramCheckerUrl, /from=ext/);
  assert.match(est32.urls.breakEvenUrl, /^https:\/\/nodebudget\.dev\/tools\/llm-api-vs-local-vs-gpu\/\?/);
  assert.match(est32.urls.breakEvenUrl, /from=ext/);
  assert.ok(!est32.urls.vramCheckerUrl.includes('/go/'));
  assert.ok(!est32.urls.breakEvenUrl.includes('/go/'));

  // 70B Q4_K_M: M4 Pro 48G OOM, Strix Halo 128G PASS
  const spec70 = extractModelSpec({ slug: 'meta-llama/Llama-3.3-70B-Instruct' });
  const kv70 = computeExactKvMbPer1k({
    num_hidden_layers: 80,
    num_attention_heads: 64,
    num_key_value_heads: 8,
    head_dim: 128,
  });
  const est70 = estimateModelVram(spec70, { exactKv: kv70 });
  assert.equal(est70.m4Pro48.status, 'OOM');
  assert.equal(est70.strixHalo128.status, 'PASS');
  assert.match(est70.urls.vramCheckerUrl, /model=llama_70b/);

  // 122B MoE Q4_K_M: M4 Pro 48G OOM, Strix Halo 128G PASS
  const spec122 = extractModelSpec({ slug: 'unsloth/Qwen3-122B-A10B-GGUF' });
  const est122 = estimateModelVram(spec122);
  assert.equal(est122.m4Pro48.status, 'OOM');
  assert.equal(est122.strixHalo128.status, 'PASS');
  assert.equal(est122.urls.mappedModelId, 'moe_122b');
  assert.equal(est122.urls.mappedModelClass, '120b_moe');

  // 671B DeepSeek-R1 FP8 from config.json: both M4 Pro and Strix Halo OOM
  const spec671 = extractModelSpec({ slug: 'deepseek-ai/DeepSeek-R1' });
  const kv671 = computeExactKvMbPer1k({
    num_hidden_layers: 61,
    kv_lora_rank: 512,
    qk_rope_head_dim: 64,
    n_routed_experts: 256,
    quantization_config: { quant_method: 'fp8' },
  });
  const est671 = estimateModelVram(spec671, { exactKv: kv671 });
  assert.equal(est671.quantKey, 'fp8');
  assert.equal(est671.m4Pro48.status, 'OOM');
  assert.equal(est671.strixHalo128.status, 'OOM');

  // Sanity check buildNodeBudgetUrls directly
  const urls = buildNodeBudgetUrls({ paramsB: 30, isMoE: true, quantKey: 'q4_k_m' }, { ctxK: 32, kvQuant: 'q8_0' });
  assert.match(urls.vramCheckerUrl, /model=qwen_30b_moe/);
});

test('manifest.json & extension bundle obey strict MV3, zero-merchant, and CSP red lines', () => {
  const manifestRaw = fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8');
  const manifest = JSON.parse(manifestRaw);

  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.version, '1.1.0');
  assert.ok(manifest.description.length <= 132, `description too long: ${manifest.description.length}`);
  assert.equal(manifest.permissions, undefined, 'must not request browser permissions');
  assert.equal(manifest.host_permissions, undefined, 'must not request host_permissions');
  assert.equal(manifest.background, undefined, 'must not include background service worker');

  assert.ok(Array.isArray(manifest.content_scripts) && manifest.content_scripts.length === 1);
  const cs = manifest.content_scripts[0];
  assert.deepEqual(cs.matches, ['https://huggingface.co/*', 'https://ollama.com/library/*']);
  assert.deepEqual(cs.js, ['content.js']);
  assert.deepEqual(cs.css, ['content.css']);
  assert.equal(cs.run_at, 'document_idle');

  // Verify zero forbidden hosts or patterns in manifest
  const forbidden = ['<all_urls>', 'amazon.com', 'ultahost.com', 'racknerd.com', 'vast.ai', 'tabs', 'cookies'];
  for (const bad of forbidden) {
    assert.ok(!manifestRaw.toLowerCase().includes(bad), `manifest must not include ${bad}`);
  }

  // Verify all manifest-referenced files exist
  const referenced = [
    manifest.action.default_popup,
    ...Object.values(manifest.icons),
    ...Object.values(manifest.action.default_icon),
    ...cs.js,
    ...cs.css,
  ];
  for (const rel of referenced) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `missing manifest file: ${rel}`);
  }

  // Verify content.js is in sync with src/model-parser.mjs + src/content-app.js and passes syntax/CSP checks
  const contentJs = fs.readFileSync(path.join(ROOT, 'content.js'), 'utf8');
  assert.equal(contentJs, generateContentScriptSource(), 'content.js is out of sync — run node scripts/build-content.mjs');
  assert.doesNotThrow(() => new vm.Script(contentJs), 'content.js must parse cleanly');

  const popupJs = fs.readFileSync(path.join(ROOT, 'popup.js'), 'utf8');
  const popupHtml = fs.readFileSync(path.join(ROOT, 'popup.html'), 'utf8');
  const contentCss = fs.readFileSync(path.join(ROOT, 'content.css'), 'utf8');

  for (const [name, src] of [
    ['content.js', contentJs],
    ['popup.js', popupJs],
  ]) {
    assert.ok(!/\binnerHTML\b/.test(src), `${name} must not use innerHTML`);
    assert.ok(!/\beval\s*\(/.test(src), `${name} must not use eval()`);
    assert.ok(!/\bnew\s+Function\b/.test(src), `${name} must not use new Function`);
    assert.ok(!/\.then\s*\(/.test(src), `${name} must use async/await, not .then()`);
    assert.ok(!src.includes('/go/'), `${name} must not contain /go/ affiliate links`);
    for (const merchant of ['amazon.com', 'ultahost.com', 'racknerd.com', 'vast.ai']) {
      assert.ok(!src.toLowerCase().includes(merchant), `${name} must not reference ${merchant}`);
    }
  }

  assert.ok(contentJs.includes('attachShadow'), 'content.js must isolate UI in Shadow DOM');
  assert.ok(contentCss.includes('#nodebudget-vram-bar-host'), 'content.css must scope styles to host ID');
  assert.ok(!/<script(?![^>]*\bsrc=)/i.test(popupHtml), 'popup.html must have zero inline scripts');
  assert.ok(!/\son[a-z]+\s*=/i.test(popupHtml), 'popup.html must have zero inline event handlers');
  assert.ok(popupHtml.includes('id="pane-vram"') && popupHtml.includes('id="pane-api"') && popupHtml.includes('id="pane-mcp"'));
});
