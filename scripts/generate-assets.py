#!/usr/bin/env python3
"""Generate crisp PNG extension icons (16/48/128) and Chrome Web Store graphic assets."""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ICONS_DIR = os.path.join(ROOT, "icons")
ASSETS_DIR = os.path.join(ROOT, "store-assets")
os.makedirs(ICONS_DIR, exist_ok=True)
os.makedirs(ASSETS_DIR, exist_ok=True)


def load_font(size: int, bold: bool = True):
    candidates = [
        "/System/Library/Fonts/SFNS.ttf",
        "/System/Library/Fonts/HelveticaNeue.ttc",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf" if bold else "/System/Library/Fonts/Supplemental/Arial.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                pass
    return ImageFont.load_default()


def build_icons():
    for size in (16, 48, 128):
        img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        draw = ImageDraw.Draw(img)
        pad = max(1, size // 16)
        rad = max(3, size // 4)
        # Signature NodeBudget warm dark slate + burnt orange brand mark
        draw.rounded_rectangle([pad, pad, size - pad - 1, size - pad - 1], radius=rad, fill="#14161a")
        inner_pad = max(2, size // 8)
        accent_h = max(3, size // 5)
        draw.rounded_rectangle(
            [inner_pad, size - inner_pad - accent_h, size - inner_pad - 1, size - inner_pad - 1],
            radius=max(1, accent_h // 3),
            fill="#c93d0b",
        )
        font = load_font(int(size * 0.46), bold=True)
        label = "N" if size == 16 else "NB"
        draw.text((size / 2, size * 0.43), label, fill="#f6f4ef", font=font, anchor="mm")
        out = os.path.join(ICONS_DIR, f"icon-{size}.png")
        img.save(out, "PNG")
        print(f"Generated {out} ({size}x{size})")


def build_promo_tile():
    w, h = 440, 280
    img = Image.new("RGB", (w, h), "#14161a")
    draw = ImageDraw.Draw(img)
    # Subtle grid
    for x in range(0, w, 28):
        draw.line([(x, 0), (x, h)], fill="#1e232c", width=1)
    for y in range(0, h, 28):
        draw.line([(0, y), (w, y)], fill="#1e232c", width=1)
    draw.rectangle([0, 0, w, 6], fill="#c93d0b")
    icon = Image.open(os.path.join(ICONS_DIR, "icon-48.png")).convert("RGBA")
    img.paste(icon, (26, 26), icon)
    draw.text((88, 36), "NodeBudget", fill="#f6f4ef", font=load_font(22, True))
    draw.text((88, 63), "100% OFFLINE · ZERO PERMISSIONS", fill="#2dd4bf", font=load_font(11, True))
    draw.text((26, 108), "LLM API & Local VRAM", fill="#ffffff", font=load_font(28, True))
    draw.text((26, 144), "Instant Estimator", fill="#ff6f3c", font=load_font(28, True))
    draw.text((26, 194), "• Check 7B–235B VRAM fit (M4 Pro / Strix Halo / GPUs)", fill="#cbd5e1", font=load_font(13, False))
    draw.text((26, 218), "• Compare Claude Max $100/$200 vs API & LiteLLM VPS", fill="#cbd5e1", font=load_font(13, False))
    draw.text((26, 242), "• Audit MCP tool-schema token bloat in one click", fill="#cbd5e1", font=load_font(13, False))
    out = os.path.join(ASSETS_DIR, "promo-440x280.png")
    img.save(out, "PNG")
    print(f"Generated {out} ({w}x{h})")


def build_store_screenshots():
    # Crisp 1280x800 Chrome Web Store screenshots faithfully presenting both primary popup modes
    specs = [
        (
            "screenshot-1-vram.png",
            "Local LLM VRAM & Mini PC Fit Checker",
            "Check exact model weight + KV-cache GB and Pass / Swap / OOM verdicts offline.",
            "122B Coding MoE · Q4_K_M · 32k Context · Q8_0 KV",
            "Total VRAM Needed: 81.8 GB  (74.4 GB Weights + 4.7 GB KV)",
            [
                ("Apple Mac mini M4 Pro (48 GB)", "37 GB usable", "OOM", "#dc2626"),
                ("AMD Strix Halo EVO-X2 (128 GB)", "96 GB usable · ~24 tok/s", "PASS", "#0a6e54"),
                ("Apple Mac Studio M4 Max (128 GB)", "96 GB usable · ~56 tok/s", "PASS", "#0a6e54"),
                ("NVIDIA DGX Spark GB10 (128 GB)", "118 GB usable · ~29 tok/s", "PASS", "#0a6e54"),
                ("Cloud RTX 5090 (32 GB · $0.55/hr)", "31 GB discrete", "OOM", "#dc2626"),
                ("Cloud NVIDIA L40S (48 GB · $0.85/hr)", "46 GB discrete", "OOM", "#dc2626"),
            ],
        ),
        (
            "screenshot-2-api-mcp.png",
            "Claude Max vs API & MCP Schema Tax Auditor",
            "Spot silent MCP JSON schema bloat and compare monthly coding-agent costs offline.",
            "25 hrs/week · 48k Repo Context · 6–15 MCP Servers",
            "Winner: LiteLLM + Progressive MCP VPS ($58/mo vs $245/mo raw API)",
            [
                ("LiteLLM + Progressive MCP VPS ($8/mo)", "$58 / mo", "LOWEST", "#0a6e54"),
                ("On-Demand Cloud RTX 5090 (59h/mo)", "$33 / mo (open weights)", "FASTEST", "#0a6e54"),
                ("Local Strix Halo 128 GB (24m amort.)", "$96 / mo (zero cloud)", "NDA SAFE", "#0284c7"),
                ("Claude Max 5x Subscription", "$100 / mo (quota cap)", "CAPPED", "#b45309"),
                ("Claude Max 20x Subscription", "$200 / mo (flat rate)", "HIGHER", "#b45309"),
                ("Raw Pay-As-You-Go Frontier API", "$245 / mo (unfiltered)", "HIGHEST", "#dc2626"),
            ],
        ),
    ]
    for fname, title, sub, pill_text, summary, rows in specs:
        w, h = 1280, 800
        img = Image.new("RGB", (w, h), "#f6f4ef")
        draw = ImageDraw.Draw(img)
        for x in range(0, w, 32):
            draw.line([(x, 0), (x, h)], fill="#ece8df", width=1)
        for y in range(0, h, 32):
            draw.line([(0, y), (w, y)], fill="#ece8df", width=1)
        # Left editorial panel (strictly wrapped to stay clear of right card at x=690)
        icon = Image.open(os.path.join(ICONS_DIR, "icon-48.png")).convert("RGBA")
        img.paste(icon, (72, 78), icon)
        draw.text((134, 88), "NodeBudget", fill="#14161a", font=load_font(28, True))
        draw.rounded_rectangle([72, 152, 368, 188], radius=18, fill="#14161a")
        draw.text((92, 162), "ZERO PERMISSIONS · 100% OFFLINE", fill="#2dd4bf", font=load_font(14, True))

        # Wrap headline and subtitle cleanly within x <= 640
        def draw_wrapped(text, x, y, font, fill, max_w, line_h):
            words = text.split()
            lines, cur = [], ""
            for w_tok in words:
                cand = f"{cur} {w_tok}".strip()
                if draw.textlength(cand, font=font) <= max_w or not cur:
                    cur = cand
                else:
                    lines.append(cur)
                    cur = w_tok
            if cur:
                lines.append(cur)
            for idx_l, ln in enumerate(lines):
                draw.text((x, y + idx_l * line_h), ln, fill=fill, font=font)
            return y + len(lines) * line_h

        y_after_h = draw_wrapped(title, 72, 212, load_font(36, True), "#14161a", 570, 44)
        y_after_s = draw_wrapped(sub, 72, y_after_h + 10, load_font(19, False), "#4f5662", 570, 28)

        card_y = max(368, y_after_s + 24)
        draw.rounded_rectangle([72, card_y, 642, card_y + 106], radius=12, fill="#ffffff", outline="#d7d1c5", width=2)
        draw.rectangle([72, card_y, 78, card_y + 106], fill="#c93d0b")
        draw.text((98, card_y + 16), "MODELED SCENARIO", fill="#c93d0b", font=load_font(13, True))
        draw.text((98, card_y + 40), pill_text, fill="#14161a", font=load_font(17, True))
        draw.text((98, card_y + 70), summary, fill="#4f5662", font=load_font(14, False))

        bul_y = card_y + 140
        draw.text((72, bul_y), "✓ Zero network calls or browsing history access", fill="#0a6e54", font=load_font(17, True))
        draw.text((72, bul_y + 36), "✓ Pre-fills full charts & Ollama flags on nodebudget.dev", fill="#0a6e54", font=load_font(17, True))
        draw.text((72, bul_y + 72), "✓ Works completely offline on any tab", fill="#0a6e54", font=load_font(17, True))

        # Right simulated extension popup card
        px, py, pw, ph = 690, 64, 520, 672
        draw.rounded_rectangle([px + 8, py + 12, px + pw + 8, py + ph + 12], radius=18, fill="#dfd9cd")
        draw.rounded_rectangle([px, py, px + pw, py + ph], radius=16, fill="#ffffff", outline="#c9c2b4", width=2)
        draw.rounded_rectangle([px, py, px + pw, py + 68], radius=16, fill="#14161a")
        draw.rectangle([px, py + 50, px + pw, py + 68], fill="#14161a")
        draw.text((px + 24, py + 22), "NodeBudget Estimator", fill="#ffffff", font=load_font(22, True))
        draw.rounded_rectangle([px + pw - 134, py + 20, px + pw - 20, py + 48], radius=14, outline="#2dd4bf", width=2)
        draw.text((px + pw - 118, py + 27), "100% OFFLINE", fill="#2dd4bf", font=load_font(12, True))

        ry = py + 94
        for name, detail, tag, color in rows:
            draw.rounded_rectangle([px + 20, ry, px + pw - 20, ry + 72], radius=10, fill="#f6f4ef", outline="#d7d1c5", width=1)
            draw.text((px + 36, ry + 14), name, fill="#14161a", font=load_font(16, True))
            draw.text((px + 36, ry + 40), detail, fill="#525965", font=load_font(14, False))
            draw.rounded_rectangle([px + pw - 122, ry + 20, px + pw - 34, ry + 50], radius=14, fill=color)
            draw.text((px + pw - 78, ry + 35), tag, fill="#ffffff", font=load_font(12, True), anchor="mm")
            ry += 84

        draw.rounded_rectangle([px + 20, py + ph - 64, px + pw - 20, py + ph - 20], radius=10, fill="#c93d0b")
        draw.text((px + pw / 2, py + ph - 42), "Open Full Interactive Matrix on nodebudget.dev →", fill="#ffffff", font=load_font(15, True), anchor="mm")

        out = os.path.join(ASSETS_DIR, fname)
        img.save(out, "PNG")
        print(f"Generated {out} ({w}x{h})")


def build_hf_overlay_screenshot():
    """Generate 3rd crisp 1280x800 screenshot showing the inline VRAM bar on a Hugging Face model page."""
    w, h = 1280, 800
    img = Image.new("RGB", (w, h), "#ffffff")
    draw = ImageDraw.Draw(img)

    # 1. Clean Browser Chrome Bar (y: 0..52)
    draw.rectangle([0, 0, w, 52], fill="#14161a")
    for idx, col in enumerate(("#ef4444", "#f59e0b", "#22c55e")):
        cx = 24 + idx * 20
        draw.ellipse([cx - 6, 20, cx + 6, 32], fill=col)

    # URL address bar
    draw.rounded_rectangle([104, 10, 1110, 42], radius=16, fill="#222732", outline="#343d4d", width=1)
    draw.text((126, 18), "https://huggingface.co/Qwen/Qwen2.5-Coder-32B-Instruct", fill="#e5e7eb", font=load_font(14, False))
    draw.rounded_rectangle([1012, 15, 1100, 37], radius=11, fill="#163832")
    draw.text((1056, 26), "ACTIVE", fill="#2dd4bf", font=load_font(11, True), anchor="mm")

    # Toolbar pinned NB extension icon
    icon16 = Image.open(os.path.join(ICONS_DIR, "icon-48.png")).convert("RGBA").resize((26, 26), Image.Resampling.LANCZOS)
    img.paste(icon16, (1134, 13), icon16)
    draw.text((1170, 19), "v1.1.0", fill="#9aa3b2", font=load_font(13, True))

    # 2. Simulated Hugging Face Top Nav (y: 52..100)
    draw.rectangle([0, 52, w, 100], fill="#ffffff")
    draw.line([(0, 100), (w, 100)], fill="#e5e7eb", width=1)
    draw.rounded_rectangle([40, 64, 68, 88], radius=7, fill="#ffd21e")
    draw.text((54, 76), "HF", fill="#14161a", font=load_font(12, True), anchor="mm")
    draw.text((78, 68), "Hugging Face", fill="#111827", font=load_font(17, True))
    draw.rounded_rectangle([226, 63, 520, 89], radius=13, fill="#f3f4f6", outline="#e5e7eb", width=1)
    draw.text((242, 69), "Search models, datasets, users...", fill="#6b7280", font=load_font(13, False))
    nav_x = 840
    for item in ("Models", "Datasets", "Spaces", "Docs"):
        draw.text((nav_x, 69), item, fill="#374151" if item != "Models" else "#111827", font=load_font(14, item == "Models"))
        nav_x += 92

    # 3. Simulated Hugging Face Model Header (y: 101..232)
    draw.rectangle([0, 101, w, 232], fill="#f8fafc")
    draw.line([(0, 232), (w, 232)], fill="#e2e8f0", width=1)

    draw.text((48, 120), "Qwen", fill="#4b5563", font=load_font(24, False))
    draw.text((118, 120), "/", fill="#9ca3af", font=load_font(24, False))
    draw.text((134, 120), "Qwen2.5-Coder-32B-Instruct", fill="#111827", font=load_font(25, True))

    # Right stats pills in HF header
    draw.rounded_rectangle([1018, 122, 1114, 150], radius=8, fill="#ffffff", outline="#d1d5db", width=1)
    draw.text((1066, 136), "like  1.9k", fill="#374151", font=load_font(12, True), anchor="mm")
    draw.rounded_rectangle([1126, 122, 1232, 150], radius=8, fill="#ffffff", outline="#d1d5db", width=1)
    draw.text((1179, 136), "Follow Qwen", fill="#374151", font=load_font(12, True), anchor="mm")

    # HF metadata tag pills (y: 162..188)
    tags = [
        ("Text Generation", "#eef2ff", "#3730a3"),
        ("Transformers", "#f3f4f6", "#374151"),
        ("Safetensors", "#f3f4f6", "#374151"),
        ("32.8B params", "#ecfdf5", "#065f46"),
        ("qwen2", "#f3f4f6", "#374151"),
        ("Apache 2.0", "#f3f4f6", "#374151"),
    ]
    tx = 48
    for label, bg_c, fg_c in tags:
        tw = int(draw.textlength(label, font=load_font(12, True))) + 22
        draw.rounded_rectangle([tx, 160, tx + tw, 186], radius=13, fill=bg_c, outline="#d1d5db", width=1)
        draw.text((tx + tw / 2, 173), label, fill=fg_c, font=load_font(12, True), anchor="mm")
        tx += tw + 10

    # HF sub-navigation tabs (y: 202..232)
    tab_x = 48
    for t_label, is_act in (("Model card", True), ("Files and versions", False), ("Community", False)):
        draw.text((tab_x, 203), t_label, fill="#111827" if is_act else "#6b7280", font=load_font(14, is_act))
        tw = int(draw.textlength(t_label, font=load_font(14, is_act)))
        if is_act:
            draw.rectangle([tab_x, 229, tab_x + tw, 232], fill="#111827")
        tab_x += tw + 30

    # 4. HERO: Injected NodeBudget Contextual VRAM & Cloud GPU Decision Bar (y: 248..378)
    bx, by, bw, bh = 48, 248, 1184, 130
    draw.rounded_rectangle([bx + 4, by + 6, bx + bw + 4, by + bh + 6], radius=12, fill="#e7e3da")
    draw.rounded_rectangle([bx, by, bx + bw, by + bh], radius=12, fill="#faf8f4", outline="#d7d1c5", width=2)
    draw.rectangle([bx, by + 2, bx + 6, by + bh - 2], fill="#c93d0b")

    # Top row inside decision bar (y: 262..298)
    icon_nb = Image.open(os.path.join(ICONS_DIR, "icon-48.png")).convert("RGBA").resize((28, 28), Image.Resampling.LANCZOS)
    img.paste(icon_nb, (bx + 20, by + 14), icon_nb)
    draw.text((bx + 56, by + 19), "NodeBudget", fill="#14161a", font=load_font(17, True))

    # Detected model + quant + exact KV badges
    draw.rounded_rectangle([bx + 174, by + 16, bx + 236, by + 40], radius=12, fill="#ffffff", outline="#d7d1c5", width=1)
    draw.text((bx + 205, by + 28), "32B", fill="#14161a", font=load_font(12, True), anchor="mm")

    draw.rounded_rectangle([bx + 246, by + 16, bx + 340, by + 40], radius=8, fill="#ffffff", outline="#c9c2b4", width=1)
    draw.text((bx + 293, by + 28), "Q4_K_M ▾", fill="#14161a", font=load_font(12, True), anchor="mm")

    draw.rounded_rectangle([bx + 350, by + 16, bx + 538, by + 40], radius=12, fill="#dcfce7", outline="#0a6e54", width=1)
    draw.text((bx + 444, by + 28), "Exact KV · config.json", fill="#0a6e54", font=load_font(12, True), anchor="mm")

    # Right CTA cluster on top row
    draw.text((bx + 762, by + 22), "Cloud vs Local ↗", fill="#525965", font=load_font(13, True))
    draw.rounded_rectangle([bx + 886, by + 12, bx + 1126, by + 44], radius=8, fill="#c93d0b")
    draw.text((bx + 1006, by + 28), "Full Break-Even & Ollama Flags →", fill="#ffffff", font=load_font(13, True), anchor="mm")
    draw.rounded_rectangle([bx + 1138, by + 14, bx + 1166, by + 42], radius=7, fill="#ffffff", outline="#d7d1c5", width=1)
    draw.text((bx + 1152, by + 28), "×", fill="#525965", font=load_font(17, True), anchor="mm")

    # Bottom row inside decision bar: 4 clean non-overlapping metric cards (y: 306..364)
    cards = [
        ("EST. VRAM (32K Q8 KV)", "25.5 GB", "19.5 GB weights + 4.3 GB KV", None, None),
        ("MAC MINI M4 PRO (48G)", "37 GB usable", "+11.5 GB spare headroom", "PASS", "#0a6e54"),
        ("STRIX HALO (128G)", "96 GB usable", "+70.5 GB spare headroom", "PASS", "#0a6e54"),
        ("CLOUD L40S / RTX 5090", "~$0.55–$0.85/hr", "Fits single 32G & 48G GPU", "FITS", "#0284c7"),
    ]
    cw = 276
    gap = 14
    cx = bx + 20
    cy = by + 56
    ch = 60
    for lbl, primary, sub_txt, pill_txt, pill_col in cards:
        draw.rounded_rectangle([cx, cy, cx + cw, cy + ch], radius=8, fill="#ffffff", outline="#dfd9cd", width=1)
        draw.text((cx + 12, cy + 8), lbl, fill="#6b7280", font=load_font(10, True))
        draw.text((cx + 12, cy + 23), primary, fill="#14161a", font=load_font(15, True))
        draw.text((cx + 12, cy + 43), sub_txt, fill="#525965", font=load_font(11, False))
        if pill_txt:
            draw.rounded_rectangle([cx + cw - 72, cy + 16, cx + cw - 12, cy + 42], radius=13, fill=pill_col)
            draw.text((cx + cw - 42, cy + 29), pill_txt, fill="#ffffff", font=load_font(11, True), anchor="mm")
        cx += cw + gap

    # 5. Below-bar Hugging Face Model Card Preview (left) + Side Metadata & 70B Comparison Preview (right)
    # Left Model Card column (x: 48..770, y: 400..700)
    draw.rounded_rectangle([48, 400, 770, 704], radius=10, fill="#ffffff", outline="#e5e7eb", width=1)
    draw.text((70, 420), "Qwen2.5-Coder-32B-Instruct", fill="#111827", font=load_font(20, True))
    draw.line([(70, 452), (748, 452)], fill="#f3f4f6", width=1)
    draw.text((70, 468), "Introduction", fill="#111827", font=load_font(15, True))
    draw.text((70, 494), "Qwen2.5-Coder is the latest series of code-specific Qwen open-weight models", fill="#4b5563", font=load_font(13, False))
    draw.text((70, 514), "delivering strong code generation, reasoning, and repository editing at 32k–128k.", fill="#4b5563", font=load_font(13, False))

    # Second mini live preview inside model card showing how OOM verdict renders on 70B
    draw.rounded_rectangle([70, 554, 748, 682], radius=10, fill="#f6f4ef", outline="#d7d1c5", width=1)
    draw.text((88, 568), "EXAMPLE ON LARGER MODELS (e.g., meta-llama/Llama-3.3-70B-Instruct · Q4_K_M)", fill="#c93d0b", font=load_font(11, True))
    draw.rounded_rectangle([88, 594, 730, 662], radius=8, fill="#ffffff", outline="#d7d1c5", width=1)
    draw.rectangle([88, 595, 93, 661], fill="#c93d0b")
    draw.text((108, 608), "70B · Q4_K_M · Exact KV", fill="#14161a", font=load_font(13, True))
    draw.text((108, 632), "Est. VRAM (32k Q8 KV): 50.4 GB", fill="#525965", font=load_font(13, True))

    draw.text((344, 620), "M4 Pro 48G:", fill="#525965", font=load_font(12, True))
    draw.rounded_rectangle([424, 614, 480, 638], radius=12, fill="#dc2626")
    draw.text((452, 626), "OOM", fill="#ffffff", font=load_font(11, True), anchor="mm")

    draw.text((496, 620), "Strix Halo 128G:", fill="#525965", font=load_font(12, True))
    draw.rounded_rectangle([600, 614, 660, 638], radius=12, fill="#0a6e54")
    draw.text((630, 626), "PASS", fill="#ffffff", font=load_font(11, True), anchor="mm")

    # Right Hugging Face Sidebar (x: 794..1232, y: 400..704)
    draw.rounded_rectangle([794, 400, 1232, 704], radius=10, fill="#f8fafc", outline="#e5e7eb", width=1)
    draw.text((818, 420), "Safetensors & Architecture Metadata", fill="#111827", font=load_font(15, True))
    draw.line([(818, 448), (1208, 448)], fill="#e5e7eb", width=1)
    meta_rows = [
        ("Parameters", "32.8B params (Dense)"),
        ("Layers / KV Heads", "64 layers · 8 GQA KV heads"),
        ("Head Dim", "128 (hidden 5120 / 40 heads)"),
        ("Exact KV / 1k tok", "256 MiB FP16 · 138.2 MiB Q8"),
        ("Also Supported", "ollama.com/library/* pages"),
    ]
    my = 466
    for k_lbl, v_lbl in meta_rows:
        draw.text((818, my), k_lbl, fill="#6b7280", font=load_font(12, False))
        draw.text((954, my), v_lbl, fill="#111827", font=load_font(12, True))
        my += 32

    draw.rounded_rectangle([818, 634, 1208, 684], radius=8, fill="#14161a")
    draw.text((836, 646), "ISOLATED STYLES · ZERO TRACKING", fill="#2dd4bf", font=load_font(11, True))
    draw.text((836, 664), "Skips /spaces, /datasets, /docs & non-model pages", fill="#e5e7eb", font=load_font(12, False))

    # 6. Bottom Editorial Highlight Strip (y: 726..800)
    draw.rectangle([0, 726, w, h], fill="#14161a")
    draw.rectangle([0, 726, w, 730], fill="#c93d0b")
    draw.text((48, 752), "NodeBudget v1.1.0 — Instant VRAM & Cloud GPU Decision Bar on Hugging Face & Ollama", fill="#ffffff", font=load_font(17, True))
    draw.text((898, 755), "Zero permissions · No data collected", fill="#2dd4bf", font=load_font(14, True))

    out = os.path.join(ASSETS_DIR, "screenshot-3-hf-overlay.png")
    img.save(out, "PNG")
    print(f"Generated {out} ({w}x{h})")


if __name__ == "__main__":
    build_icons()
    build_promo_tile()
    build_store_screenshots()
    build_hf_overlay_screenshot()
