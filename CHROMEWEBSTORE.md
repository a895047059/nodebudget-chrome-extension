# Chrome Web Store Listing — NodeBudget: LLM API & Local VRAM Estimator

> **Last Updated:** 2026-11-30
> **Current Version:** 1.1.0
> **Submission Status:** Submitted — `Pending review` (auto-publish on approval, 2026-11-30)
> **Extension ID:** `aggpjlgennkdghljepcnkanmhieiojdg`
> **Store Listing URL (once approved):** https://chromewebstore.google.com/detail/aggpjlgennkdghljepcnkanmhieiojdg
> **Official Website (GSC Verified):** https://nodebudget.dev/
> **Publisher Account:** NodeBudget (`non-trader`, contact `hello@lyq705.com` verified)

---

## Listing Copy

### Extension Name
`NodeBudget: LLM API & Local VRAM Estimator`

### Short Description (122 / 132 chars)
Estimate local LLM VRAM fit on Hugging Face & Ollama model pages, plus offline Claude Max vs API and MCP schema cost math.

### Detailed Description
Check whether any open-weight LLM fits on your Mac mini M4 Pro, AMD Strix Halo, or cloud GPU directly while browsing Hugging Face and Ollama model pages—plus estimate coding-agent API vs subscription costs and MCP tool-schema overhead offline from your browser toolbar.

FEATURES
• In-Page VRAM & Cloud GPU Decision Bar (Hugging Face & Ollama Only) — Automatically detects the model size (7B to 671B dense and Mixture-of-Experts models) and quantization (Q4_K_M, Q6_K, FP8, Q8_0, BF16) on Hugging Face model pages and Ollama library pages, displaying a compact, dismissible VRAM bar right below the model header with 32k Q8 KV-cache memory requirements, Mac mini M4 Pro (48 GB) and AMD Strix Halo (128 GB) Pass/Tight/OOM verdicts, and cloud GPU hourly cost tiers. On Hugging Face model pages, it optionally reads the repository's public config.json to calculate exact KV-cache memory per 1k tokens, falling back silently when unavailable. Works cleanly without affecting host page styles.
• Offline Local LLM VRAM & Mini PC Fit Checker (Popup) — Compare 7B to 235B dense and MoE models across quantization, context length (4k–128k), and KV-cache precision for Mac mini M4 Pro (48 GB), AMD Strix Halo (128 GB), Mac Studio M4 Max (128 GB), DGX Spark (128 GB), and cloud RTX 5090 / L40S GPUs.
• Offline Claude Max ($100/$200) vs API & Local Estimator (Popup) — Adjust weekly coding hours, repository context size, and attached MCP servers to compare monthly outlay across Claude Max 5×, Claude Max 20×, raw pay-as-you-go API, LiteLLM + Progressive MCP VPS routing, on-demand GPU rentals, and local workstations.
• Offline MCP Tool-Schema Tax Auditor (Popup) — Measure how many static JSON schema tokens attached MCP servers inject on every prompt turn and estimate payback days for a Progressive MCP Gateway.
• One-Click Calculator Handoff — Open the full interactive 24-month break-even charts, hardware matrices, and Ollama launch flags on nodebudget.dev pre-filled with the current model parameters.

HOW TO USE
1. Browse any model page on huggingface.co or ollama.com/library/* to see the dismissible NodeBudget VRAM bar right below the model header (switch quantization inline or click × to dismiss).
2. Click the NodeBudget toolbar icon anytime to run offline VRAM Fit, Max vs API, and MCP Tax calculations on any tab.
3. Click "Full Break-Even & Ollama Flags →" to open detailed interactive charts on nodebudget.dev.

PRIVACY
This extension requests zero browser permissions, runs ONLY on Hugging Face model pages and Ollama library pages (never on shopping, affiliate, or any other websites), collects zero personal or browsing data, stores zero cookies or tracking identifiers, and makes zero background or third-party telemetry requests.

SUPPORT
Questions, benchmark corrections, or bug reports: hello@lyq705.com or https://nodebudget.dev/about/

Version 1.1.0 — Added compact, dismissible in-page VRAM & Cloud GPU Decision Bar exclusively on Hugging Face model pages and Ollama library pages with exact Hugging Face config.json KV-cache calculation.

### Category
Developer Tools

### Language
English (United States)

---

## Single Purpose Statement (Dashboard Compliance)
Estimates local LLM VRAM fit, cloud GPU hourly cost tiers, coding-agent API vs subscription break-even, and MCP tool-schema token overhead via an offline toolbar popup and a compact decision bar exclusively on Hugging Face and Ollama model pages.

---

## Permissions Justification

- **Browser `permissions`:** None (`permissions` is omitted from `manifest.json`; no `tabs`, `cookies`, `storage`, `scripting`, or `webRequest`).
- **`host_permissions`:** None (`host_permissions` is omitted from `manifest.json`).
- **Content Script Site Access (`content_scripts.matches` — strictly scoped to 2 developer model registries):**
  1. `https://huggingface.co/*`: Displays a compact, dismissible VRAM & hardware-fit decision bar strictly on Hugging Face model pages (automatically skips `/spaces/*`, `/datasets/*`, `/docs/*`, `/settings/*`, `/login`, organization profile pages, raw file views, and root `/`). Reads only the current model title/badges on the page and optionally fetches the current repository's same-origin `config.json` (credentials omitted, 3-second timeout, silent fallback) to calculate exact KV-cache memory from transformer layer and head counts.
  2. `https://ollama.com/library/*`: Displays the same compact, dismissible VRAM & hardware-fit decision bar on Ollama library model pages using only the visible model slug, tag, and parameter badges on the page.
  - **Strict scope boundary:** Never runs on e-commerce, hosting, cloud billing, or any other third-party domains. Zero `<all_urls>`.

---

## Privacy & Data Use Disclosure

- **Does this extension collect or use user data?** No
- **Privacy Policy URL:** https://nodebudget.dev/privacy/
- **Data Handling Summary:**
  - Zero personal, browsing, or account data is collected, stored, or transmitted off-device.
  - All VRAM, hardware-fit, API cost, and MCP schema math runs locally inside the browser.
  - On Hugging Face model pages, the optional `config.json` read is strictly same-origin to `https://huggingface.co` with credentials omitted and is discarded in memory after computing KV-cache size.
  - Clicking an outbound calculator button opens `https://nodebudget.dev/tools/...` in a new tab with only non-PII numeric model parameters (e.g., model class, quantization, context length).
- **Checkboxes (All Unchecked):** Personally identifiable information, Health, Financial, Authentication, Personal communications, Location, Web history, User activity, Website content.
- **Certifications (All 3 Checked):**
  - I do not sell or transfer user data to third parties.
  - I do not use or transfer user data for purposes unrelated to the item's single purpose.
  - I do not use or transfer user data to determine creditworthiness or for lending purposes.

---

## Store Assets Checklist

| Asset | Dimensions | File | Status |
|---|---|---|---|
| Store Icon | 128×128 PNG | `icons/icon-128.png` | Ready |
| Toolbar Icons | 16×16, 48×48 PNG | `icons/icon-16.png`, `icons/icon-48.png` | Ready |
| Screenshot 1 (Popup VRAM Fit) | 1280×800 PNG | `store-assets/screenshot-1-vram.png` | Ready |
| Screenshot 2 (Popup Max vs API & MCP) | 1280×800 PNG | `store-assets/screenshot-2-api-mcp.png` | Ready |
| Screenshot 3 (HF Model Page Overlay) | 1280×800 PNG | `store-assets/screenshot-3-hf-overlay.png` | Ready |
| Small Promo Tile | 440×280 PNG | `store-assets/promo-440x280.png` | Ready |
| Release ZIP | Clean MV3 bundle | `dist/nodebudget-chrome-extension-v1.1.0.zip` | Ready |

---

## Version History

| Version | Date | Summary |
|---|---|---|
| 1.1.0 | 2026-11-30 | Added isolated, dismissible in-page VRAM & Cloud GPU Decision Bar exclusively on Hugging Face model pages (`https://huggingface.co/*`) and Ollama library pages (`https://ollama.com/library/*`), with exact same-origin `config.json` KV-cache math, inline quantization switch, and pre-filled A-layer deep-links to `nodebudget.dev`. |
| 1.0.0 | 2026-11-30 | Initial release: offline VRAM Fit, Claude Max vs API/Local, and MCP Schema Tax popup calculator (zero permissions). |
