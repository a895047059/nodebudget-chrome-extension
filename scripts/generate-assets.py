#!/usr/bin/env python3
"""Generate crisp PNG extension icons (16/48/128), v2.0.0 440x280 promo tile,
and 1280x800 popup store screenshot composited from real Chromium renders."""
import os
import sys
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
        draw.rounded_rectangle([pad, pad, size - pad - 1, size - pad - 1], radius=rad, fill="#14161a")
        inner_pad = max(2, size // 8)
        accent_h = max(3, size // 5)
        draw.rounded_rectangle(
            [inner_pad, size - inner_pad - accent_h, size - inner_pad - 1, size - inner_pad - 1],
            radius=max(1, accent_h // 3),
            fill="#c93d0b",
        )
        font = load_font(int(size * 0.44), bold=True)
        label = "G" if size == 16 else "GF"
        draw.text((size / 2, size * 0.43), label, fill="#f6f4ef", font=font, anchor="mm")
        out = os.path.join(ICONS_DIR, f"icon-{size}.png")
        img.save(out, "PNG")
        print(f"Generated {out} ({size}x{size})")


def build_promo_tile():
    w, h = 440, 280
    img = Image.new("RGB", (w, h), "#131720")
    draw = ImageDraw.Draw(img)
    for x in range(0, w, 28):
        draw.line([(x, 0), (x, h)], fill="#1c2230", width=1)
    for y in range(0, h, 28):
        draw.line([(0, y), (w, y)], fill="#1c2230", width=1)
    draw.rectangle([0, 0, w, 6], fill="#c93d0b")
    icon = Image.open(os.path.join(ICONS_DIR, "icon-48.png")).convert("RGBA")
    img.paste(icon, (24, 24), icon)
    draw.text((84, 30), "Local LLM VRAM &", fill="#ffffff", font=load_font(22, True))
    draw.text((84, 56), "GGUF Fit Checker", fill="#ff6f3c", font=load_font(22, True))
    draw.rounded_rectangle([24, 96, 312, 122], radius=13, fill="#163832", outline="#2dd4bf", width=1)
    draw.text((168, 109), "HUGGING FACE & OLLAMA · ZERO WARNINGS", fill="#2dd4bf", font=load_font(10, True), anchor="mm")
    draw.text((24, 142), "• Real GGUF v2/v3 header & multi-shard fit math", fill="#e2e8f0", font=load_font(13, False))
    draw.text((24, 168), "• Inline /tree/main badges: FITS / TIGHT / -ngl", fill="#e2e8f0", font=load_font(13, False))
    draw.text((24, 194), "• Persistent My Rig (RTX 4090/5090, M4, Strix Halo)", fill="#e2e8f0", font=load_font(13, False))
    draw.text((24, 220), "• 1-click llama-server, ollama & vllm commands", fill="#e2e8f0", font=load_font(13, False))
    draw.text((24, 250), "v2.0 · Chrome & Firefox · Zero Telemetry", fill="#94a3b8", font=load_font(11, True))
    out = os.path.join(ASSETS_DIR, "promo-440x280.png")
    img.save(out, "PNG")
    print(f"Generated {out} ({w}x{h})")


def build_popup_composite(popup_light_path: str, popup_dark_path: str | None = None):
    w, h = 1280, 800
    img = Image.new("RGB", (w, h), "#f6f4ef")
    draw = ImageDraw.Draw(img)
    for x in range(0, w, 32):
        draw.line([(x, 0), (x, h)], fill="#ece8df", width=1)
    for y in range(0, h, 32):
        draw.line([(0, y), (w, y)], fill="#ece8df", width=1)
    draw.rectangle([0, 0, w, 6], fill="#c93d0b")

    icon = Image.open(os.path.join(ICONS_DIR, "icon-48.png")).convert("RGBA")
    img.paste(icon, (60, 56), icon)
    draw.text((120, 62), "Local LLM VRAM & GGUF Fit Checker", fill="#14161a", font=load_font(22, True))
    draw.rounded_rectangle([60, 122, 376, 156], radius=17, fill="#14161a")
    draw.text((218, 139), "ZERO INSTALL WARNINGS · ZERO TELEMETRY", fill="#2dd4bf", font=load_font(12, True), anchor="mm")

    draw.text((60, 184), "Configure Your Rig Once.", fill="#14161a", font=load_font(38, True))
    draw.text((60, 232), "Instant Fit Everywhere.", fill="#c93d0b", font=load_font(38, True))

    bullets = [
        ("11 GPU & Unified Memory Presets + Custom", "RTX 4090 / 5090 / 2×3090, M4 16G–128G, AMD Strix Halo 128G"),
        ("Synced Live Across HF & Ollama Tabs", "Switch Rig, Context (8k–128k), or KV (FP16/Q8/Q4) once"),
        ("Exact MLA, SWA & MoE Decode tok/s", "Matches companion CLI: uvx gguf-fit doctor"),
        ("1-Click llama-server & ollama Flags", "Pre-tuned with exact -ngl layer count and KV cache flags"),
    ]
    by = 308
    for title, desc in bullets:
        draw.rounded_rectangle([60, by, 540, by + 84], radius=10, fill="#ffffff", outline="#d7d1c5", width=1)
        draw.rectangle([60, by + 2, 65, by + 82], fill="#0a6e54")
        draw.text((80, by + 16), title, fill="#14161a", font=load_font(16, True))
        draw.text((80, by + 44), desc, fill="#4f5662", font=load_font(13, False))
        by += 100

    # Right side: real rendered Popup UI (light + optional dark)
    pop_light = Image.open(popup_light_path).convert("RGB")
    target_h = 680
    scale = target_h / pop_light.height
    pl_w = int(pop_light.width * scale)
    pop_light = pop_light.resize((pl_w, target_h), Image.Resampling.LANCZOS)

    if popup_dark_path and os.path.exists(popup_dark_path):
        pop_dark = Image.open(popup_dark_path).convert("RGB")
        pd_h = 610
        pd_w = int(pop_dark.width * (pd_h / pop_dark.height))
        pop_dark = pop_dark.resize((pd_w, pd_h), Image.Resampling.LANCZOS)
        dx, dy = 925, 130
        draw.rounded_rectangle([dx - 4, dy - 4, dx + pd_w + 4, dy + pd_h + 4], radius=14, fill="#1e293b")
        img.paste(pop_dark, (dx, dy))

    lx, ly = 584, 62
    draw.rounded_rectangle([lx + 8, ly + 10, lx + pl_w + 8, ly + target_h + 10], radius=14, fill="#d7d1c5")
    draw.rounded_rectangle([lx - 2, ly - 2, lx + pl_w + 2, ly + target_h + 2], radius=12, fill="#c9c2b4")
    img.paste(pop_light, (lx, ly))

    out = os.path.join(ASSETS_DIR, "screenshot-2-popup-my-rig.png")
    img.save(out, "PNG")
    print(f"Generated {out} ({w}x{h})")


if __name__ == "__main__":
    build_icons()
    build_promo_tile()
    if len(sys.argv) >= 2 and os.path.exists(sys.argv[1]):
        build_popup_composite(sys.argv[1], sys.argv[2] if len(sys.argv) >= 3 else None)
