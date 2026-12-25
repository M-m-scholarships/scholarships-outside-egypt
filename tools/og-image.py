#!/usr/bin/env python3
"""Build og-image.png (1200x630), the link preview image for every page.

The composition uses the site's own palette (style.css) and the Cairo family
the site self-hosts in fonts/. Run from the repo root:

    python3 tools/og-image.py

Needs Pillow built with Raqm (for Arabic shaping and bidi). The Cairo files in
fonts/ are static instances (Regular, SemiBold, ExtraBold) of the same OFL
font the pages load, subset to Arabic + Latin so they stay small.
"""
import json
import pathlib

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "og-image.png"
FONTS = ROOT / "fonts"

# The site's palette, from style.css.
GREEN_DEEP = (16, 69, 54)      # --green-deep
GREEN = (24, 87, 70)           # --green
BORDER = (203, 222, 212)       # --green-border
CREAM = (250, 241, 223)        # --gold-bg
SAND = (245, 240, 235)         # --sand
WHITE = (255, 255, 255)

W, H = 1200, 630
MARGIN = 72
BAND = 72
RIGHT = W - MARGIN             # right edge of the type block: the reading edge
MEDALLION = (256, 300)         # centre of the count medallion
MEDALLION_R = 148

EXTRA = FONTS / "Cairo-ExtraBold.ttf"
SEMI = FONTS / "Cairo-SemiBold.ttf"
REGULAR = FONTS / "Cairo-Regular.ttf"

db = json.loads((ROOT / "data.json").read_text(encoding="utf-8"))
count = len(db["institutions"])

AR = dict(direction="rtl", language="ar")


def layer():
    """A transparent layer, so translucent shapes blend instead of overwrite."""
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)


def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def fit(path, text, size, max_width, floor=20):
    """Largest size, counting down from `size`, that keeps `text` inside max_width."""
    while size > floor:
        font = ImageFont.truetype(str(path), size)
        if font.getlength(text) <= max_width:
            return font
        size -= 2
    return ImageFont.truetype(str(path), floor)


# --- background: a green field, a faint grid, and a soft light behind the type
base = Image.new("RGB", (W, H), GREEN_DEEP)
d = ImageDraw.Draw(base)
for y in range(H):
    d.line([(0, y), (W, y)], fill=mix(GREEN, GREEN_DEEP, y / (H - 1)))

grid, gd = layer()
for x in range(0, W + 1, 60):
    gd.line([(x, 0), (x, H)], fill=WHITE + (11,))
for y in range(0, H + 1, 60):
    gd.line([(0, y), (W, y)], fill=WHITE + (11,))
base = Image.alpha_composite(base.convert("RGBA"), grid)

glow, gd = layer()
gd.ellipse([RIGHT - 640, 90, RIGHT + 120, H - 90], fill=WHITE + (16,))
base = Image.alpha_composite(base, glow.filter(ImageFilter.GaussianBlur(120)))

# --- the count medallion, left of the type block
disc, dd = layer()
cx, cy = MEDALLION
box = [cx - MEDALLION_R, cy - MEDALLION_R, cx + MEDALLION_R, cy + MEDALLION_R]
dd.ellipse(box, fill=WHITE + (10,))
dd.ellipse(box, outline=BORDER + (135,), width=3)
dd.ellipse([box[0] + 13, box[1] + 13, box[2] - 13, box[3] - 13], outline=BORDER + (45,), width=1)
base = Image.alpha_composite(base, disc)

d = ImageDraw.Draw(base)


def line(text, font, ink_top, fill, anchor="ra", x=RIGHT, **kw):
    """Draw `text` so its ink starts at ink_top; return the ink height."""
    opts = {**AR, **kw}
    box = d.textbbox((x, 0), text, font=font, anchor=anchor, **opts)
    d.text((x, ink_top - box[1]), text, font=font, fill=fill, anchor=anchor, **opts)
    return box[3] - box[1]


num_font = ImageFont.truetype(str(EXTRA), 116)
word_font = ImageFont.truetype(str(SEMI), 34)
def ink_box(text, font, **kw):
    box = d.textbbox((0, 0), text, font=font, anchor="mm", **kw)
    return box[1], box[3] - box[1]


GAP = 20
num_top, num_h = ink_box(str(count), num_font, direction="ltr")
word_top, word_h = ink_box("فرصة", word_font, **AR)
cursor = cy - (num_h + GAP + word_h) / 2
d.text((cx, cursor - num_top), str(count), font=num_font, fill=SAND + (255,), anchor="mm", direction="ltr")
d.text((cx, cursor + num_h + GAP - word_top), "فرصة", font=word_font, fill=BORDER + (240,), anchor="mm", **AR)

# --- the type block, right aligned
eyebrow_font = ImageFont.truetype(str(SEMI), 30)
title_font = fit(EXTRA, "منح ومدارس", 96, RIGHT - 560)
sub_font = ImageFont.truetype(str(REGULAR), 28)

cursor = 104
d.rectangle([RIGHT - 120, cursor, RIGHT, cursor + 3], fill=BORDER + (120,))
cursor += 24

eyebrow = "دليل التقديم للطلبة المصريين"
eb_h = line(eyebrow, eyebrow_font, cursor, BORDER + (255,), x=RIGHT - 30)
eb_mid = cursor + eb_h / 2
d.rectangle([RIGHT - 12, eb_mid - 6, RIGHT, eb_mid + 6], fill=CREAM + (255,))
cursor += eb_h + 30

for i, text in enumerate(["منح ومدارس", "برة مصر"]):
    h = line(text, title_font, cursor, WHITE + (255,))
    cursor += h + (6 if i == 0 else 0)

cursor += 44
d.rectangle([RIGHT - 480, cursor, RIGHT, cursor + 3], fill=BORDER + (150,))
cursor += 32

line("الديدلاينز والمتطلبات واللينك الرسمي لكل فرصة", sub_font, cursor, BORDER + (240,))

# --- the footer band: domain and research date
band, bd = layer()
bd.rectangle([0, H - BAND, W, H], fill=(11, 44, 35, 235))
bd.rectangle([0, H - BAND, W, H - BAND + 2], fill=BORDER + (55,))
base = Image.alpha_composite(base, band)

d = ImageDraw.Draw(base)
domain_font = ImageFont.truetype(str(REGULAR), 23)
date_font = ImageFont.truetype(str(REGULAR), 23)
d.text((MARGIN, H - BAND / 2), "m-m-scholarships.github.io", font=domain_font,
       fill=BORDER + (235,), anchor="lm", direction="ltr")
d.text((RIGHT, H - BAND / 2), "تاريخ البحث: 25 ديسمبر 2026", font=date_font,
       fill=BORDER + (215,), anchor="rm", **AR)

base.convert("RGB").save(OUT, "PNG", optimize=True)
print(f"wrote {OUT} ({OUT.stat().st_size} bytes) title={title_font.size}px count={count}")
