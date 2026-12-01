#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# Keep unminified content.js deterministically in sync with src/*
node scripts/build-content.mjs
node --check content.js
node --check popup.js

VERSION=$(node -p "require('./manifest.json').version")
mkdir -p dist

CHROME_ZIP="dist/local-llm-vram-gguf-fit-chrome-v${VERSION}.zip"
FIREFOX_ZIP="dist/local-llm-vram-gguf-fit-firefox-v${VERSION}.zip"
rm -f "$CHROME_ZIP" "$FIREFOX_ZIP"

RUNTIME_FILES=(
  popup.html
  popup.css
  popup.js
  content.js
  content.css
  src/rigs.mjs
  src/vram-engine.mjs
  icons/icon-16.png
  icons/icon-48.png
  icons/icon-128.png
)

# 1. Chrome MV3 package
zip -r "$CHROME_ZIP" manifest.json "${RUNTIME_FILES[@]}"
echo "Packaged Chrome MV3 bundle: $CHROME_ZIP ($(du -h "$CHROME_ZIP" | cut -f1))"

# 2. Clean unminified Firefox AMO MV3 package with browser_specific_settings.gecko
STAGE_DIR="$(mktemp -d)"
trap 'rm -rf "$STAGE_DIR"' EXIT

for rel in "${RUNTIME_FILES[@]}"; do
  mkdir -p "$STAGE_DIR/$(dirname "$rel")"
  cp "$rel" "$STAGE_DIR/$rel"
done

node -e '
const fs = require("node:fs");
const m = JSON.parse(fs.readFileSync("manifest.json", "utf8"));
m.browser_specific_settings = {
  gecko: {
    id: "gguf-vram-fit@nodebudget.dev",
    strict_min_version: "109.0",
    data_collection_permissions: {
      required: ["none"]
    }
  }
};
fs.writeFileSync(process.argv[1], JSON.stringify(m, null, 2) + "\n", "utf8");
' "$STAGE_DIR/manifest.json"

(cd "$STAGE_DIR" && zip -r "$ROOT/$FIREFOX_ZIP" .)
echo "Packaged Firefox AMO MV3 bundle: $FIREFOX_ZIP ($(du -h "$FIREFOX_ZIP" | cut -f1))"
