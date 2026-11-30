# NodeBudget: LLM API & Local VRAM Estimator (Chrome Extension · Manifest V3)

Zero-permission Manifest V3 Chrome extension for software engineers and AI homelab builders:

1. **In-Page Contextual VRAM & Cloud GPU Decision Bar (v1.1.0)** — Automatically injects a compact, dismissible Shadow DOM bar below the model header strictly on **Hugging Face model pages** (`https://huggingface.co/*`, skipping `/spaces`, `/datasets`, `/docs`, `/settings`, `/login`, and `/`) and **Ollama library pages** (`https://ollama.com/library/*`). Detects dense & MoE parameter sizes (`7B`–`671B`, `30B-A3B`, `235B-A22B`) and quantization hints (`Q4_K_M`, `Q8_0`, `FP8`, `BF16`), optionally reads same-origin `config.json` on Hugging Face for exact KV-cache MiB/1k math (GQA / MHA / MLA), and displays instant verdicts for Mac mini M4 Pro (48 GB), AMD Strix Halo (128 GB), and Cloud GPU hourly tiers.
2. **Offline Local LLM VRAM & Mini PC Fit Popup** — Exact model weight + KV-cache GB and Pass/Swap/OOM verdicts across Apple Mac mini M4 Pro (48 GB), AMD Strix Halo (128 GB), Mac Studio M4 Max (128 GB), NVIDIA DGX Spark (128 GB), and Cloud RTX 5090 / L40S GPUs.
3. **Offline Claude Max ($100/$200) vs API & Local Break-Even Popup** — Compare monthly costs across Claude Max 5×/20×, raw pay-as-you-go API, LiteLLM + Progressive MCP VPS, per-second RTX 5090 rentals, and 24-month amortized local workstations.
4. **Offline MCP Tool-Schema Token Overhead Popup** — Calculate static JSON schema token burn across 1–30 attached MCP servers and Progressive MCP Gateway payback days.

## Privacy & Security

- **Zero browser permissions requested** (`permissions` and `host_permissions` omitted in `manifest.json`).
- **Strictly scoped content script** — runs ONLY on `https://huggingface.co/*` and `https://ollama.com/library/*`; never touches e-commerce, hosting, or affiliate sites.
- **Zero telemetry or data collection** — zero cookies, zero tracking beacons, zero remote scripts, zero `innerHTML` injection.
- Privacy Policy: https://nodebudget.dev/privacy/

## Local Install (Unpacked)

1. Open `chrome://extensions` in Chrome or Chromium.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this repository folder.

## Test, Build & Package Clean Chrome Web Store ZIP

```bash
node scripts/build-content.mjs
node --test tests/parser.test.mjs
python3 scripts/generate-assets.py
./scripts/package-extension.sh
```

Full companion calculators & Linux 6.8 benchmarks: https://nodebudget.dev/
