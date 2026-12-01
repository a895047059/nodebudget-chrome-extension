# Local LLM VRAM & GGUF Fit Checker (Chrome & Firefox MV3 · v2.0.0)

Instant local LLM VRAM, KV-cache, and decode `tok/s` checker directly on **Hugging Face** (including inline `/tree/main` GGUF file-table badges) and **Ollama** model pages, powered by real **GGUF v2/v3 binary header inspection** over HTTP `Range` requests — zero gigabyte downloads, zero browser install warnings, zero telemetry.

## Key Features

1. **Real GGUF v2 & v3 Header Inspection (No Full Download)** — Parses remote `.gguf` binary headers over HTTP `Range` (typically 256 KiB, fast-skipping tokenizer arrays) and aggregates multi-shard GGUF bundles (`*-00001-of-0000N.gguf`) from Hugging Face's `/tree/main` API. Falls back cleanly to `config.json` and `model.safetensors.index.json` on non-GGUF repos.
2. **Exact Architectural KV-Cache & MoE Throughput Math** — Supports GQA, MHA, DeepSeek MLA (`kv_lora_rank` + `rope.dimension_count`), Sliding Window Attention (Gemma 2 1:1 & Gemma 3 1:6), MoE active-parameter memory-bandwidth `tok/s`, and exact partial GPU offload layer counts (`-ngl K/L`) across CUDA, Apple Metal unified memory, and AMD ROCm / Strix Halo.
3. **Inline Hugging Face `/tree/main` GGUF Row Badges** — Annotates every `.gguf` file (and sharded quant folder) directly inside Hugging Face's file table with `FITS / TIGHT / PARTIAL / OOM`, total GiB, estimated `tok/s`, and a 1-click Copy `llama-server` command button. Adapts automatically to light and dark mode inside isolated Shadow DOM.
4. **Persistent "My Rig" Profile** — Pick from 11 hardware presets (`RTX 4090`, `RTX 5090`, `2× RTX 3090`, `RTX 4060 Ti 16G`, `RTX 3060 12G`, `Apple M4 16/24G`, `M4 Pro 48G`, `M4 Max 64/128G`, `AMD Strix Halo 128G`) or enter custom VRAM + bandwidth + backend. Saved locally via `storage.local` and synced live across open Hugging Face and Ollama tabs.
5. **1-Click Launch Commands & Companion CLI** — Copy deterministic `llama-server`, `ollama`, `vllm`, and `uvx gguf-fit <repo>` commands pre-configured with your rig's `-ngl`, context (`8k / 32k / 64k / 128k`), and KV cache quantization (`FP16 / Q8_0 / Q4_0`).

## Privacy & Zero-Warning Permissions

- **Minimal permissions**: requests ONLY `"storage"` (to save your selected hardware rig, default context length, and KV cache preference locally on your device — zero browser install warning prompt).
- **Zero host permissions, zero `<all_urls>`, zero `tabs`, zero `cookies`, zero `scripting`.**
- **Strictly scoped content scripts**: runs ONLY on `https://huggingface.co/*` (skipping `/spaces`, `/datasets`, `/docs`, `/settings`, `/login`, and `/`) and `https://ollama.com/library/*`.
- **Zero telemetry, zero tracking, zero affiliate links.**
- Privacy Policy: https://nodebudget.dev/privacy/

## Companion CLI & MCP Server (`gguf-fit`)

Need live local GPU / Apple Silicon wired-memory detection, Ollama silent `num_ctx` truncation auditing, or an MCP tool inside Claude Code / Cursor?

```bash
uvx gguf-fit unsloth/Qwen2.5-Coder-7B-Instruct-GGUF
uvx gguf-fit doctor
```

## Build, Test & Package (Chrome MV3 + Firefox AMO MV3)

Zero runtime dependencies, clean unminified ES modules + deterministic readable `content.js`:

```bash
node scripts/build-content.mjs
./scripts/package-extension.sh
node --test tests/*.test.mjs
npx --yes web-ext lint -s dist/local-llm-vram-gguf-fit-firefox-v2.0.0.zip
```

Outputs:
- Chrome Web Store MV3 ZIP: `dist/local-llm-vram-gguf-fit-chrome-v2.0.0.zip`
- Firefox AMO MV3 ZIP (unminified, `gecko.id: gguf-vram-fit@nodebudget.dev`): `dist/local-llm-vram-gguf-fit-firefox-v2.0.0.zip`

## Local Install (Unpacked)

- **Chrome / Chromium**: Open `chrome://extensions` → enable **Developer mode** → **Load unpacked** → select this repository directory.
- **Firefox**: Open `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on** → select `dist/local-llm-vram-gguf-fit-firefox-v2.0.0.zip`.

Full interactive VRAM matrices & local-vs-cloud TCO methodology: https://nodebudget.dev/tools/local-llm-vram-mini-pc-checker/
