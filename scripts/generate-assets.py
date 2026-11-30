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


if __name__ == "__main__":
    build_icons()
    build_promo_tile()
    build_store_screenshots()
