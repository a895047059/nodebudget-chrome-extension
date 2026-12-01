#!/usr/bin/env node
// Zero-dependency builder: combines modular src/* files into a readable, unminified MV3 content.js.
// Guarantees content.js stays strictly in sync with unit-tested ESM modules for Chrome & Firefox AMO.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outPath = path.join(ROOT, 'content.js');

function stripModuleSyntax(src) {
  return src
    .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^export\s+\{[\s\S]*?\};?\s*$/gm, '')
    .replace(/^export\s+(?=(?:async\s+function|const|function|let|var)\s)/gm, '')
    .trim();
}

export function generateContentScriptSource() {
  const parts = [
    ['src/rigs.mjs', 'Persistent "My Rig" Presets & Cross-Browser Storage Sync'],
    ['src/vram-engine.mjs', 'Canonical VRAM, KV-Cache (MHA/GQA/MLA/SWA), MoE tok/s & Launch Commands'],
    ['src/gguf-parser.mjs', 'Pure DataView GGUF v2/v3 Binary Header Parser & Multi-Shard Grouper'],
    ['src/hf-inspector.mjs', 'Adaptive Range GGUF Fetcher & HF API/Tree/Config Inspector'],
    ['src/model-parser.mjs', 'HF/Ollama Route Filter & Model/Quant Parser'],
    ['src/content-styles.js', 'Isolated Shadow DOM Stylesheets'],
    ['src/bar-view.js', 'Shadow DOM Decision Bar Renderer & Copy Feedback'],
    ['src/tree-badges.js', 'Inline HF /tree/main GGUF File-Table Badges'],
    ['src/content-app.js', 'Shadow DOM Overlay & SPA Lifecycle Controller'],
  ];

  const blocks = parts.map(([rel, title]) => {
    const raw = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    return `  // --- ${title} (${rel}) ---\n${stripModuleSyntax(raw)}`;
  });

  return [
    '// GENERATED FILE — run `node scripts/build-content.mjs` after editing src/*',
    '// Local LLM VRAM & GGUF Fit Checker v2.0.0 (Hugging Face & Ollama ONLY)',
    '// Unminified readable MV3 source — zero telemetry, zero remote code, zero affiliate links.',
    '(function localLlmGgufFitOverlay() {',
    "  'use strict';",
    '',
    blocks.join('\n\n'),
    '})();',
    '',
  ].join('\n');
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const output = generateContentScriptSource();
  fs.writeFileSync(outPath, output, 'utf8');
  console.log(`Built ${path.relative(ROOT, outPath)} (${Buffer.byteLength(output, 'utf8')} bytes)`);
}
