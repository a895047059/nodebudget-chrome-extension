# NodeBudget: LLM API & Local VRAM Estimator (Chrome Extension · Manifest V3)

Offline, zero-permission Chrome extension for software engineers and AI homelab builders to estimate:
1. **Local LLM VRAM & Mini PC Fit** — Exact model weight + KV-cache GB and Pass/Swap/OOM verdicts across Apple Mac mini M4 Pro (48 GB), AMD Strix Halo (128 GB), Mac Studio M4 Max (128 GB), NVIDIA DGX Spark (128 GB), and Cloud RTX 5090 / L40S GPUs.
2. **Claude Max ($100/$200) vs API & Local Break-Even** — Compare monthly costs across Claude Max 5×/20×, raw pay-as-you-go API, LiteLLM + Progressive MCP VPS, per-second RTX 5090 rentals, and 24-month amortized local workstations.
3. **MCP Tool-Schema Token Overhead** — Calculate static JSON schema token burn across 1–30 attached MCP servers and Progressive MCP Gateway payback days.

## Privacy & Security

- **Zero browser permissions requested** (`permissions` omitted in `manifest.json`).
- **100% offline local calculation** — zero background network calls, zero telemetry, zero remote scripts.
- Privacy Policy: https://nodebudget.dev/privacy/

## Local Install (Unpacked)

1. Open `chrome://extensions` in Chrome or Chromium.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this repository folder.

## Build Clean Chrome Web Store ZIP

```bash
python3 scripts/generate-assets.py
./scripts/package-extension.sh
```

Full companion calculators & Linux 6.8 benchmarks: https://nodebudget.dev/
