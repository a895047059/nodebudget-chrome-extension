#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# Keep content.js deterministically in sync with src/model-parser.mjs + src/content-app.js
node scripts/build-content.mjs

VERSION=$(node -p "require('./manifest.json').version")
mkdir -p dist
OUT="dist/nodebudget-chrome-extension-v${VERSION}.zip"
rm -f "$OUT"
zip -r "$OUT" \
  manifest.json \
  popup.html \
  popup.css \
  popup.js \
  content.js \
  content.css \
  icons/icon-16.png \
  icons/icon-48.png \
  icons/icon-128.png
echo "Packaged clean MV3 bundle: $OUT ($(du -h "$OUT" | cut -f1))"
unzip -l "$OUT"
