#!/usr/bin/env node
// Zero-dependency builder: combines modular src/* files into a readable, non-obfuscated MV3 content.js
// Guarantees content.js stays strictly in sync with unit-tested ESM parser & VRAM engine modules.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outPath = path.join(ROOT, 'content.js');

function stripModuleSyntax(src) {
  return src
    .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^export\s+\{[\s\S]*?\};?\s*$/gm, '')
    .replace(/^export\s+(?=(?:const|function|let|var)\s)/gm, '')
    .trim();
}

export function generateContentScriptSource() {
  const parts = [
    ['src/vram-engine.mjs', 'KV-Cache Math, Hardware Verdicts & A-Layer URL Builder'],
    ['src/model-parser.mjs', 'HF/Ollama Route Filter & Model/Quant Parser'],
    ['src/content-styles.js', 'Isolated Shadow DOM Stylesheet'],
    ['src/content-app.js', 'Shadow DOM Overlay Controller'],
  ];

  const blocks = parts.map(([rel, title]) => {
    const raw = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    return `  // --- ${title} (${rel}) ---\n${stripModuleSyntax(raw)}`;
  });

  return [
    '// GENERATED FILE — run `node scripts/build-content.mjs` after editing src/*',
    '// NodeBudget Manifest V3 Contextual VRAM & Cloud GPU Decision Bar (Hugging Face & Ollama ONLY)',
    '// Zero tracking, zero telemetry, zero remote code, zero affiliate links.',
    '(function nodebudgetOverlay() {',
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
