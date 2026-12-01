import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  parsePageRoute,
  extractModelSpec,
  extractQuantHint,
} from '../src/model-parser.mjs';
import {
  RIG_PRESETS,
  RIG_MAP,
  normalizePrefs,
  resolveRig,
  loadUserPrefs,
  saveUserPrefs,
  subscribeUserPrefs,
} from '../src/rigs.mjs';
import { generateContentScriptSource } from '../scripts/build-content.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('parsePageRoute strictly accepts HF model & /tree/* pages and skips non-model HF routes', () => {
  const validHf = [
    ['https://huggingface.co/Qwen/Qwen2.5-Coder-32B-Instruct', 'Qwen/Qwen2.5-Coder-32B-Instruct', false],
    ['https://huggingface.co/unsloth/Qwen2.5-Coder-7B-Instruct-GGUF/tree/main', 'unsloth/Qwen2.5-Coder-7B-Instruct-GGUF', true],
    ['https://huggingface.co/unsloth/DeepSeek-R1-GGUF/tree/main/DeepSeek-R1-Q4_K_M', 'unsloth/DeepSeek-R1-GGUF', true],
    ['https://huggingface.co/unsloth/Qwen3-235B-A22B-GGUF/discussions', 'unsloth/Qwen3-235B-A22B-GGUF', false],
  ];
  for (const [url, expectedSlug, expectTree] of validHf) {
    const res = parsePageRoute(url);
    assert.equal(res.eligible, true, `expected eligible: ${url}`);
    assert.equal(res.site, 'huggingface');
    assert.equal(res.modelSlug, expectedSlug);
    assert.equal(res.isTreePage, expectTree);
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
    assert.equal(parsePageRoute(url).eligible, false, `expected skipped: ${url}`);
  }
});

test('parsePageRoute strictly accepts Ollama library pages and rejects merchants & non-library routes', () => {
  const r1 = parsePageRoute('https://ollama.com/library/qwen2.5-coder:32b-instruct-q4_K_M');
  assert.equal(r1.eligible, true);
  assert.equal(r1.site, 'ollama');
  assert.equal(r1.modelName, 'qwen2.5-coder');
  assert.equal(r1.tag, '32b-instruct-q4_K_M');

  const blocked = [
    'https://ollama.com/',
    'https://ollama.com/library',
    'https://ollama.com/search?q=qwen',
    'https://www.amazon.com/dp/B0D9XYZ123',
    'https://ultahost.com/vps-hosting',
    'https://vast.ai/console/create/',
    'https://huggingface.co.evil.example/Qwen/Qwen3-32B',
  ];
  for (const url of blocked) {
    assert.equal(parsePageRoute(url).eligible, false, `must reject: ${url}`);
  }
});

test('extractModelSpec & extractQuantHint parse dense sizes, MoE indicators, and GGUF quant hints', () => {
  assert.equal(extractModelSpec({ slug: 'Qwen/Qwen2.5-7B-Instruct' }).paramsB, 7);
  const moe30 = extractModelSpec({ slug: 'Qwen/Qwen3-Coder-30B-A3B-Instruct' });
  assert.equal(moe30.paramsB, 30);
  assert.equal(moe30.activeB, 3);
  assert.equal(moe30.isMoE, true);
  const ds = extractModelSpec({ slug: 'deepseek-ai/DeepSeek-R1' });
  assert.equal(ds.paramsB, 671);
  assert.equal(ds.isMoE, true);
  assert.equal(extractModelSpec({ slug: 'stabilityai/stable-diffusion-xl-base-1.0' }), null);

  assert.equal(extractQuantHint({ badgesText: 'IQ4_XS' }).quant, 'IQ4_XS');
  assert.equal(extractQuantHint({ badgesText: 'Q8_0' }).quant, 'Q8_0');
  assert.equal(extractQuantHint({ badgesText: 'BF16' }).quant, 'BF16');
});

test('rigs.mjs exposes all 11 canonical presets, custom rig clamping, and cross-browser storage sync', async () => {
  const requiredIds = [
    'rtx-4090', 'rtx-5090', 'dual-3090', 'rtx-4060-ti-16g', 'rtx-3060-12g',
    'm4-16g', 'm4-24g', 'm4-pro-48g', 'm4-max-64g', 'm4-max-128g', 'strix-halo-128g',
  ];
  assert.equal(RIG_PRESETS.length, 11);
  for (const id of requiredIds) {
    assert.ok(RIG_MAP[id], `missing rig preset: ${id}`);
  }

  // Mock chrome.storage.local
  const store = {};
  const listeners = [];
  globalThis.chrome = {
    storage: {
      local: {
        get: async (k) => ({ [k]: store[k] }),
        set: async (obj) => {
          const changes = {};
          for (const [k, v] of Object.entries(obj)) {
            changes[k] = { oldValue: store[k], newValue: v };
            store[k] = v;
          }
          for (const fn of listeners) fn(changes, 'local');
        },
      },
      onChanged: {
        addListener: (fn) => listeners.push(fn),
        removeListener: (fn) => {
          const i = listeners.indexOf(fn);
          if (i >= 0) listeners.splice(i, 1);
        },
      },
    },
  };

  try {
    let observed = null;
    const unsub = subscribeUserPrefs((next) => { observed = next; });
    await saveUserPrefs({ rigId: 'm4-max-128g', ctx: 65536, kvQuant: 'q4_0' });
    const loaded = await loadUserPrefs();
    assert.equal(loaded.rigId, 'm4-max-128g');
    assert.equal(loaded.ctx, 65536);
    assert.equal(loaded.kvQuant, 'q4_0');
    assert.equal(observed?.rigId, 'm4-max-128g');
    unsub();

    const custom = resolveRig(normalizePrefs({
      rigId: 'custom',
      customRig: { vramGiB: 96, bwGBs: 900, backend: 'cuda', unified: false },
    }));
    assert.equal(custom.vramGiB, 96);
    assert.equal(custom.bwGBs, 900);
    assert.equal(custom.kind, 'discrete');
  } finally {
    delete globalThis.chrome;
  }
});

test('manifest.json, source files, and Chrome + Firefox ZIPs obey v2.0.0 permissions, CSP, zero-affiliate & line limits', () => {
  const manifestRaw = fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8');
  const manifest = JSON.parse(manifestRaw);

  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.name, 'Local LLM VRAM & GGUF Fit Checker');
  assert.equal(manifest.version, '2.0.0');
  assert.ok(manifest.description.length <= 132, `description too long: ${manifest.description.length}`);
  assert.deepEqual(manifest.permissions, ['storage'], 'permissions must be ONLY ["storage"]');
  assert.equal(manifest.host_permissions, undefined, 'must not declare host_permissions');
  assert.equal(manifest.background, undefined, 'must not declare background worker');
  assert.deepEqual(manifest.content_scripts[0].matches, ['https://huggingface.co/*', 'https://ollama.com/library/*']);

  const forbiddenManifest = ['<all_urls>', 'tabs', 'scripting', 'cookies', 'amazon.com', 'vast.ai', '/go/'];
  for (const bad of forbiddenManifest) {
    assert.ok(!manifestRaw.toLowerCase().includes(bad), `manifest must not include ${bad}`);
  }

  // Every source file cleanly < 450 lines
  for (const rel of [
    'src/rigs.mjs', 'src/vram-engine.mjs', 'src/gguf-parser.mjs', 'src/hf-inspector.mjs',
    'src/model-parser.mjs', 'src/content-styles.js', 'src/bar-view.js', 'src/tree-badges.js',
    'src/content-app.js', 'popup.html', 'popup.css', 'popup.js', 'content.css',
  ]) {
    const lines = fs.readFileSync(path.join(ROOT, rel), 'utf8').split('\n').length;
    assert.ok(lines < 450, `${rel} exceeds 450 lines (${lines})`);
  }

  // Verify content.js is deterministically in sync with src/* and passes syntax/CSP/zero-affiliate checks
  const contentJs = fs.readFileSync(path.join(ROOT, 'content.js'), 'utf8');
  assert.equal(contentJs, generateContentScriptSource(), 'content.js is out of sync — run node scripts/build-content.mjs');
  assert.doesNotThrow(() => new vm.Script(contentJs), 'content.js must parse cleanly');

  const popupJs = fs.readFileSync(path.join(ROOT, 'popup.js'), 'utf8');
  const popupHtml = fs.readFileSync(path.join(ROOT, 'popup.html'), 'utf8');

  for (const [name, src] of [['content.js', contentJs], ['popup.js', popupJs]]) {
    assert.ok(!/\binnerHTML\b/.test(src), `${name} must not use innerHTML`);
    assert.ok(!/\beval\s*\(/.test(src), `${name} must not use eval()`);
    assert.ok(!/\bnew\s+Function\b/.test(src), `${name} must not use new Function`);
    assert.ok(!/\.then\s*\(/.test(src), `${name} must use async/await, not .then()`);
    assert.ok(!src.includes('/go/'), `${name} must not contain /go/ affiliate links`);
    for (const merchant of ['amazon.com', 'ultahost.com', 'racknerd.com', 'vast.ai']) {
      assert.ok(!src.toLowerCase().includes(merchant), `${name} must not reference ${merchant}`);
    }
  }

  assert.ok(!/<script(?![^>]*\bsrc=)/i.test(popupHtml), 'popup.html must have zero inline scripts');
  assert.ok(!/\son[a-z]+\s*=/i.test(popupHtml), 'popup.html must have zero inline event handlers');

  // Verify BOTH Chrome and Firefox v2.0.0 ZIPs exist & Firefox manifest has gecko settings
  const chromeZip = path.join(ROOT, 'dist/local-llm-vram-gguf-fit-chrome-v2.0.0.zip');
  const firefoxZip = path.join(ROOT, 'dist/local-llm-vram-gguf-fit-firefox-v2.0.0.zip');
  assert.ok(fs.existsSync(chromeZip), 'Chrome v2.0.0 ZIP missing');
  assert.ok(fs.existsSync(firefoxZip), 'Firefox v2.0.0 ZIP missing');

  const ffManifestJson = execFileSync('unzip', ['-p', firefoxZip, 'manifest.json'], { encoding: 'utf8' });
  const ffManifest = JSON.parse(ffManifestJson);
  assert.equal(ffManifest.browser_specific_settings?.gecko?.id, 'gguf-vram-fit@nodebudget.dev');
  assert.equal(ffManifest.browser_specific_settings?.gecko?.strict_min_version, '109.0');
  assert.deepEqual(ffManifest.permissions, ['storage']);
});
