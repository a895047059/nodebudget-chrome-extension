# Chrome Web Store & Firefox AMO Listing — Local LLM VRAM & GGUF Fit Checker

> **Last Updated:** 2026-12-01
> **Current Version:** 2.0.0
> **Chrome Web Store Extension ID:** `aggpjlgennkdghljepcnkanmhieiojdg` (Live listing, upgrading v1.1.0 → v2.0.0)
> **Chrome Web Store URL:** https://chromewebstore.google.com/detail/aggpjlgennkdghljepcnkanmhieiojdg
> **Firefox AMO Add-on ID:** `gguf-vram-fit@nodebudget.dev` (`strict_min_version: 109.0`)
> **Official Website (GSC Verified):** https://nodebudget.dev/
> **Publisher Account:** NodeBudget (`non-trader`, contact `hello@lyq705.com` verified)

---

## Listing Copy

### Extension Name
`Local LLM VRAM & GGUF Fit Checker`

### Short Description (128 / 132 chars)
Check GGUF VRAM fit & tok/s on Hugging Face & Ollama for your GPU/Mac. Real GGUF headers, /tree/main badges & 1-click CLI flags.

### Detailed Description
Instantly check whether any open-weight LLM or GGUF quantization fits your GPU or Apple Silicon Mac—complete with KV-cache memory, estimated decode tok/s, partial offload layer counts (-ngl), and 1-click launch commands—directly while browsing Hugging Face and Ollama model pages.

FEATURES
• Real GGUF Header Inspection (Zero Full Downloads) — Reads GGUF v2 and v3 headers from Hugging Face repositories (aggregating multi-shard GGUF sets automatically) to calculate exact weights, KV-cache memory (GQA, MHA, DeepSeek MLA, and Gemma 2/3 sliding-window attention), and MoE active-parameter decode speed without downloading gigabyte model files. Falls back cleanly to public config.json and safetensors metadata on non-GGUF repositories.
• Inline Hugging Face File-Table Badges (/tree/main) — Annotates every .gguf file and sharded quant folder directly in Hugging Face's file list with FITS, TIGHT, PARTIAL (-ngl), or OOM badges, total GiB, estimated tok/s, and a 1-click Copy llama-server command button. Adapts automatically to light and dark mode without affecting host page styles.
• Persistent "My Rig" Hardware Profile — Choose from 11 popular hardware presets (RTX 4090, RTX 5090, 2× RTX 3090, RTX 4060 Ti 16G, RTX 3060 12G, Apple M4 16/24G, M4 Pro 48G, M4 Max 64/128G, AMD Strix Halo 128G) or configure custom VRAM, memory bandwidth, and backend. Your rig, default context window (8k–128k), and KV-cache precision (FP16 / Q8_0 / Q4_0) stay saved locally and update live across open tabs.
• 1-Click Launch Commands & Best-Fit Quant Suggestion — Copy ready-to-run llama-server, ollama, vllm, and companion gguf-fit CLI commands tuned to your hardware's exact -ngl layer count and KV settings. When a selected quant overflows your VRAM, jump to the highest-quality quantization that fits in one click.
• Quick GGUF Fit Estimator Popup — Click the toolbar icon anytime to update your hardware rig, test reference 7B–671B architectures offline, or copy companion `uvx gguf-fit doctor` local runtime audit commands.

HOW TO USE
1. Click the toolbar icon to select your GPU or Mac under "My Rig" (or enter custom VRAM and memory bandwidth).
2. Browse any model page or `/tree/main` file list on huggingface.co or ollama.com/library/* to see instant VRAM fit, tok/s, and inline GGUF row badges.
3. Adjust Context (8k–128k) or KV Cache (FP16 / Q8_0 / Q4_0) inline, then click Copy llama-server, Copy ollama, or Copy vllm to run locally.

PRIVACY
Requests only local browser storage to remember your selected hardware profile and context defaults—zero browser install warning banners, zero browsing history access, zero cookies, zero tracking or analytics, and zero affiliate redirects. Runs exclusively on Hugging Face model pages and Ollama library pages.

SUPPORT
Questions, architecture corrections, or bug reports: hello@lyq705.com or https://nodebudget.dev/about/

### Category
Developer Tools

### Language
English (United States)

---

## Single Purpose Statement (Dashboard Compliance)
Checks local LLM VRAM, KV-cache memory, and decode throughput fit for the user's configured GPU or Mac hardware on Hugging Face and Ollama model pages (including inline GGUF file-table badges) and via an offline toolbar popup, generating copyable local inference launch commands.

---

## Permissions Justification

- **`permissions: ["storage"]`**: Used solely to persist the user's local hardware rig selection ("My Rig" preset or custom VRAM/bandwidth/backend) and preferred default context length / KV-cache quantization on-device via `storage.local`, and to keep open Hugging Face / Ollama tabs in sync when the user updates their rig in the popup. Zero personal data is stored or synced off-device.
- **`host_permissions`:** None (`host_permissions` is omitted from `manifest.json`).
- **Content Script Site Access (`content_scripts.matches` — strictly scoped to 2 developer model registries):**
  1. `https://huggingface.co/*`: Displays a dismissible VRAM & GGUF fit decision bar on Hugging Face model pages and annotates `.gguf` file rows on `/tree/*` pages (automatically skips `/spaces/*`, `/datasets/*`, `/docs/*`, `/settings/*`, `/login`, organization profile pages, raw file views, and root `/`). Fetches public repository file metadata and the first 256 KiB–4 MiB binary header slice of a single GGUF shard (credentials omitted) to compute exact model architecture and KV-cache requirements, falling back to public `config.json` when no GGUF files exist.
  2. `https://ollama.com/library/*`: Displays the same dismissible VRAM fit bar and copyable `ollama` launch command on Ollama library model pages using only visible page metadata.
  - **Strict scope boundary:** Never runs on shopping, hosting, cloud billing, or any other third-party websites. Zero `<all_urls>`, zero `tabs`, zero `scripting`, zero `cookies`.

---

## Privacy & Data Use Disclosure

- **Does this extension collect or use user data?** No
- **Privacy Policy URL:** https://nodebudget.dev/privacy/
- **Data Handling Summary:**
  - Zero personal, account, or browsing history data is collected or transmitted off-device.
  - Hardware profile preferences (`rigId`, custom VRAM/bandwidth, context length, KV quant) remain strictly on-device in `storage.local` (never `storage.sync`).
  - Public Hugging Face metadata and partial GGUF header reads use `credentials: 'omit'` and are discarded in memory after computing VRAM fit.
  - Clicking the optional "VRAM Matrix ↗" link opens `https://nodebudget.dev/tools/local-llm-vram-mini-pc-checker/` in a new tab with only non-PII numeric model parameters (model class, quant, context length, KV precision). Zero affiliate links.
- **Checkboxes (All Unchecked):** Personally identifiable information, Health, Financial, Authentication, Personal communications, Location, Web history, User activity, Website content.
- **Certifications (All 3 Checked):**
  - I do not sell or transfer user data to third parties.
  - I do not use or transfer user data for purposes unrelated to the item's single purpose.
  - I do not use or transfer user data to determine creditworthiness or for lending purposes.

---

## Firefox AMO Notes

- Package: `dist/local-llm-vram-gguf-fit-firefox-v2.0.0.zip`
- Clean **unminified** JavaScript throughout (`popup.js`, `src/rigs.mjs`, `src/vram-engine.mjs`, and deterministic unminified `content.js` generated via `node scripts/build-content.mjs` — zero build obfuscation or bundler artifacts).
- Manifest declares `browser_specific_settings.gecko: { id: "gguf-vram-fit@nodebudget.dev", strict_min_version: "109.0", data_collection_permissions: { required: ["none"] } }`.
- Validated with `npx --yes web-ext lint` (0 errors).

---

## Store Assets Checklist

| Asset | Dimensions | File | Status |
|---|---|---|---|
| Store Icon | 128×128 PNG | `icons/icon-128.png` | Ready |
| Toolbar Icons | 16×16, 48×48 PNG | `icons/icon-16.png`, `icons/icon-48.png` | Ready |
| Screenshot 1 (Live HF `/tree/main` Light Mode + Inline GGUF Badges) | 1280×800 PNG | `store-assets/screenshot-1-hf-tree-badges.png` | Ready |
| Screenshot 2 (Popup "My Rig" + Quick GGUF Fit Estimator) | 1280×800 PNG | `store-assets/screenshot-2-popup-my-rig.png` | Ready |
| Screenshot 3 (Live HF `/tree/main` Dark Mode + Inline Badges) | 1280×800 PNG | `store-assets/screenshot-3-hf-dark-mode.png` | Ready |
| Small Promo Tile | 440×280 PNG | `store-assets/promo-440x280.png` | Ready |
| Chrome MV3 Release ZIP | Clean MV3 bundle | `dist/local-llm-vram-gguf-fit-chrome-v2.0.0.zip` | Ready |
| Firefox AMO MV3 Release ZIP | Unminified MV3 bundle | `dist/local-llm-vram-gguf-fit-firefox-v2.0.0.zip` | Ready |

---

## Version History

| Version | Date | Summary |
|---|---|---|
| 2.0.0 | 2026-12-01 | Major v2.0.0 upgrade & keyword-first rename (`Local LLM VRAM & GGUF Fit Checker`): added real GGUF v2/v3 HTTP Range binary header parser with multi-shard aggregation, inline Hugging Face `/tree/main` GGUF file-table badges (`FITS/TIGHT/PARTIAL/OOM` + `tok/s` + 1-click Copy), persistent `"My Rig"` hardware profile (`storage` permission only, 11 GPU/Mac/Strix Halo presets + Custom + passive WebGPU hint), interactive Context (`8k–128k`) & KV Cache (`FP16/Q8_0/Q4_0`) toggles, 1-click `llama-server` / `ollama` / `vllm` / `uvx gguf-fit` command copy, and clean unminified Firefox AMO MV3 cross-build (`gguf-vram-fit@nodebudget.dev`). |
| 1.1.0 | 2026-11-30 | Added isolated, dismissible in-page VRAM & Cloud GPU Decision Bar exclusively on Hugging Face model pages and Ollama library pages with exact same-origin `config.json` KV-cache math. |
| 1.0.0 | 2026-11-30 | Initial release: offline VRAM Fit, Claude Max vs API/Local, and MCP Schema Tax popup calculator. |
