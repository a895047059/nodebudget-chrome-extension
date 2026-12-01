import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GIB,
  BPP,
  KV_BYTES,
  EFF,
  computeUsableVram,
  computeFit,
  findBestFitQuant,
  buildLaunchCommands,
  buildNodeBudgetUrls,
  parseConfigJsonArch,
} from '../src/vram-engine.mjs';
import { RIG_MAP } from '../src/rigs.mjs';

test('canonical constants and usable VRAM formulas match exact specification', () => {
  assert.equal(GIB, 1024 ** 3);
  assert.deepEqual(KV_BYTES, { fp16: 2.0, q8_0: 1.0625, q4_0: 0.5625 });
  assert.deepEqual(EFF, { cuda: 0.75, metal: 0.78, rocm: 0.68, cpu: 0.55 });
  assert.equal(BPP.Q4_K_M, 4.85);
  assert.equal(BPP.Q8_0, 8.5);
  assert.equal(BPP.FP16, 16.0);

  // Discrete CUDA: 0.94
  assert.equal(Number(computeUsableVram(RIG_MAP['rtx-4090']).toFixed(4)), Number((24 * 0.94).toFixed(4)));
  assert.equal(Number(computeUsableVram(RIG_MAP['rtx-5090']).toFixed(4)), Number((32 * 0.94).toFixed(4)));
  // Apple Silicon: < 64 GB -> 0.75, >= 64 GB -> 0.80
  assert.equal(computeUsableVram(RIG_MAP['m4-24g']), 18);
  assert.equal(computeUsableVram(RIG_MAP['m4-pro-48g']), 36);
  assert.equal(computeUsableVram(RIG_MAP['m4-max-64g']), 51.2);
  assert.equal(computeUsableVram(RIG_MAP['m4-max-128g']), 102.4);
  // AMD Strix Halo unified: 0.75
  assert.equal(computeUsableVram(RIG_MAP['strix-halo-128g']), 96);
});

test('computeFit matches exact GQA, MHA, MLA, Gemma 2/3 SWA, and MoE golden equations', () => {
  // 1. GQA dense: Qwen2.5-Coder-7B exact bytes on RTX 4090 @ 32k Q8_0 KV
  const qwen7b = {
    arch: 'qwen2',
    totalBytes: 4683073504,
    quant: 'Q4_K_M',
    numLayers: 28,
    hiddenSize: 3584,
    numHeads: 28,
    numKvHeads: 4,
    keyLength: 128,
    valueLength: 128,
  };
  const fit7b = computeFit(qwen7b, RIG_MAP['rtx-4090'], { ctx: 32768, kvQuant: 'q8_0' });
  const expWt = 4683073504 / GIB;
  const expKv = (28 * 32768 * 4 * 256 * 1.0625) / GIB;
  const expOvh = Math.max(0.5, 0.4 + 0.03 * expWt + 0.06 * expKv);
  const expTot = expWt + expKv + expOvh;
  const expTok = (1008 * 0.75) / (expWt + expKv * 0.5);

  assert.ok(Math.abs(fit7b.weightsGiB - expWt) <= 0.01);
  assert.ok(Math.abs(fit7b.kvGiB - expKv) <= 0.01);
  assert.ok(Math.abs(fit7b.overheadGiB - expOvh) <= 0.01);
  assert.ok(Math.abs(fit7b.totalGiB - expTot) <= 0.01);
  assert.ok(Math.abs(fit7b.tokPerSec - expTok) <= 0.1);
  assert.equal(fit7b.status, 'FITS');
  assert.equal(fit7b.attentionType, 'GQA');

  // 2. DeepSeek MLA + MoE (61 layers, kv_lora_rank=512, qk_rope_head_dim=64, 256 experts / 8 active)
  const dsR1 = {
    arch: 'deepseek2',
    paramsB: 671,
    quant: 'Q4_K_M',
    numLayers: 61,
    hiddenSize: 7168,
    numHeads: 128,
    numKvHeads: 128,
    kvLoraRank: 512,
    qkRopeHeadDim: 64,
    expertCount: 256,
    expertUsedCount: 8,
  };
  const fitDs = computeFit(dsR1, { vramGiB: 512, bwGBs: 800, backend: 'metal', unified: true }, { ctx: 32768, kvQuant: 'fp16' });
  const expDsKv = (61 * 32768 * (512 + 64) * 2.0) / GIB;
  const expDsWt = (671 * 1e9 * 4.85 / 8) / GIB;
  const expDsActive = expDsWt * (0.08 + 0.92 * (8 / 256));
  assert.equal(fitDs.attentionType, 'MLA');
  assert.ok(Math.abs(fitDs.kvGiB - expDsKv) <= 0.01);
  assert.ok(Math.abs(fitDs.activeGiB - expDsActive) <= 0.01);

  // 3. Gemma 2 SWA (1:1 alternating full/sliding) & Gemma 3 SWA (1-in-6 full)
  const gemma2 = {
    arch: 'gemma2',
    paramsB: 27,
    quant: 'Q4_K_M',
    numLayers: 46,
    hiddenSize: 4608,
    numHeads: 32,
    numKvHeads: 16,
    keyLength: 128,
    valueLength: 128,
    slidingWindow: 4096,
  };
  const fitG2 = computeFit(gemma2, RIG_MAP['rtx-4090'], { ctx: 32768, kvQuant: 'fp16' });
  const expG2Tokens = 23 * 32768 + 23 * 4096;
  const expG2Kv = (expG2Tokens * 16 * 256 * 2.0) / GIB;
  assert.equal(fitG2.attentionType, 'SWA');
  assert.ok(Math.abs(fitG2.kvGiB - expG2Kv) <= 0.01);

  const gemma3 = {
    arch: 'gemma3',
    paramsB: 27,
    quant: 'Q4_K_M',
    numLayers: 62,
    hiddenSize: 5376,
    numHeads: 32,
    numKvHeads: 16,
    keyLength: 128,
    valueLength: 128,
    slidingWindow: 1024,
  };
  const fitG3 = computeFit(gemma3, RIG_MAP['rtx-4090'], { ctx: 32768, kvQuant: 'fp16' });
  const expG3Tokens = 10 * 32768 + 52 * 1024;
  const expG3Kv = (expG3Tokens * 16 * 256 * 2.0) / GIB;
  assert.equal(fitG3.attentionType, 'SWA');
  assert.ok(Math.abs(fitG3.kvGiB - expG3Kv) <= 0.01);
});

test('computeFit classifies FITS, TIGHT, PARTIAL (-ngl), and OOM accurately with partial offload tok/s', () => {
  // 32B Q4_K_M (~18.07 GiB weights) on RTX 4090 (22.56 GiB usable):
  // At 8k Q8_0 KV -> ~20.08 GiB <= 20.30 GiB (90%) -> FITS
  // At 24k Q8_0 KV -> ~22.39 GiB (90%..100%) -> TIGHT
  // At 64k FP16 KV -> > 22.56 GiB -> PARTIAL with exact -ngl < 64
  const qwen32 = {
    arch: 'qwen2',
    paramsB: 32,
    quant: 'Q4_K_M',
    numLayers: 64,
    hiddenSize: 5120,
    numHeads: 40,
    numKvHeads: 8,
    keyLength: 128,
    valueLength: 128,
  };
  const rig4090 = RIG_MAP['rtx-4090'];
  const fFits = computeFit(qwen32, rig4090, { ctx: 8192, kvQuant: 'q8_0' });
  const fTight = computeFit(qwen32, rig4090, { ctx: 24576, kvQuant: 'q8_0' });
  const fPartial = computeFit(qwen32, rig4090, { ctx: 65536, kvQuant: 'fp16' });

  assert.equal(fFits.status, 'FITS');
  assert.equal(fTight.status, 'TIGHT');
  assert.equal(fPartial.status, 'PARTIAL');
  assert.ok(fPartial.ngl >= 1 && fPartial.ngl < 64);
  assert.ok(fPartial.tokPerSec < fTight.tokPerSec, 'CPU spill must slow decode tok/s');

  // Extreme OOM (0 layers fit on RTX 3060 12G at huge FP16 KV)
  const fOom = computeFit(qwen32, RIG_MAP['rtx-3060-12g'], { ctx: 131072, kvQuant: 'fp16' });
  assert.equal(fOom.status, 'OOM');
  assert.equal(fOom.ngl, 0);
});

test('findBestFitQuant, buildLaunchCommands, parseConfigJsonArch, and A-layer URLs obey all contracts', () => {
  const arch = parseConfigJsonArch({
    model_type: 'qwen2',
    num_hidden_layers: 28,
    num_attention_heads: 28,
    num_key_value_heads: 4,
    hidden_size: 3584,
  });
  const groups = [
    { id: 'm-Q4_K_M', quant: 'Q4_K_M', totalBytes: 4.7e9, isMmproj: false },
    { id: 'm-Q8_0', quant: 'Q8_0', totalBytes: 8.1e9, isMmproj: false },
    { id: 'm-FP16', quant: 'FP16', totalBytes: 15.2e9, isMmproj: false },
  ];
  const best12g = findBestFitQuant(groups, arch, RIG_MAP['rtx-3060-12g'], { ctx: 32768, kvQuant: 'q8_0' });
  assert.equal(best12g.group.quant, 'Q8_0');
  assert.equal(best12g.fit.status, 'FITS');

  const cmds = buildLaunchCommands({
    site: 'huggingface',
    repoSlug: 'unsloth/Qwen2.5-Coder-7B-Instruct-GGUF',
    quant: 'Q8_0',
    fit: best12g.fit,
  });
  assert.match(cmds.llamaServer, /^llama-server -hf unsloth\/Qwen2\.5-Coder-7B-Instruct-GGUF:Q8_0 -c 32768 -ngl 99 --flash-attn on -ctk q8_0 -ctv q8_0$/);
  assert.match(cmds.ollama, /OLLAMA_CONTEXT_LENGTH=32768 ollama run hf\.co\/unsloth\/Qwen2\.5-Coder-7B-Instruct-GGUF:Q8_0/);
  assert.match(cmds.vllm, /vllm serve unsloth\/Qwen2\.5-Coder-7B-Instruct-GGUF --max-model-len 32768/);
  assert.equal(cmds.ggufFitCli, 'uvx gguf-fit unsloth/Qwen2.5-Coder-7B-Instruct-GGUF');

  const urls = buildNodeBudgetUrls({ paramsB: 7, isMoE: false, quant: 'Q8_0' }, best12g.fit);
  assert.match(urls.vramCheckerUrl, /^https:\/\/nodebudget\.dev\/tools\/local-llm-vram-mini-pc-checker\/\?/);
  assert.match(urls.vramCheckerUrl, /from=ext/);
  assert.ok(!urls.vramCheckerUrl.includes('/go/'));
  assert.ok(!urls.breakEvenUrl.includes('/go/'));
  assert.ok(!urls.strixSpecUrl.includes('/go/'));
});
