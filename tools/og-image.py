#!/usr/bin/env python3
"""Build og-image.png (1200x630), the link preview image for every page.

Needs Pillow built with Raqm (for Arabic shaping), a Noto Arabic font and
DejaVu Sans for the Latin line. Run from the repo root:

    python3 tools/og-image.py

The colours are the site's own palette from style.css.
"""
import json
import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "og-image.png"

GREEN_DEEP = "#104536"
GREEN = "#185746"
BORDER = "#cbded4"
WHITE = "#ffffff"

KUFI = "/usr/share/fonts/truetype/noto/NotoKufiArabic-Bold.ttf"
SANS = "/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf"
LATIN = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

W, H = 1200, 630
MARGIN = 96
BAND = 92

db = json.loads((ROOT / "data.json").read_text(encoding="utf-8"))
title = db["title"]["ar"]
lead, tail = "دليل التقديم", f'{len(db["institutions"])} فرصة'
domain = "m-m-scholarships.github.io"


def fit(path, text, size, max_width, floor=24):
    """Largest size, counting down from `size`, that keeps `text` in max_width."""
    while size > floor:
        font = ImageFont.truetype(path, size)
        if font.getlength(text) <= max_width:
            return font
        size -= 2
    return ImageFont.truetype(path, floor)


img = Image.new("RGB", (W, H), GREEN_DEEP)
d = ImageDraw.Draw(img)

# Bottom band and a hairline along the right edge (the reading edge in Arabic).
d.rectangle([0, H - BAND, W, H], fill = GREEN)
d.rectangle([0, H - BAND - 2, W, H - BAND], fill=BORDER)
d.rectangle([W - 8, 0, W, H - BAND - 2], fill=BORDER)

right = W - MARGIN
max_width = W - 2 * MARGIN - 40

title_font = fit(KUFI, title, 108, max_width)
lead_font = fit(SANS, lead, 34, max_width // 2)
tail_font = lead_font

def box(font, text, y, x=0):
    """Ink box of a right-anchored Arabic run whose anchor sits at (x, y)."""
    return d.textbbox((x, y), text, font=font, direction="rtl", language="ar", anchor="ra")


# Lay the block out from y=0 first, then centre it in the space above the band.
lead_box = box(lead_font, lead, 0)
title_y = lead_box[3] + 22
title_box = box(title_font, title, title_y)
rule_y = title_box[3] + 80
block_bottom = rule_y + 6
top = round((H - BAND - block_bottom) / 2)

lead_box = box(lead_font, lead, top)
title_box = box(title_font, title, title_y + top)
d.text((right, top), lead, font=lead_font, fill=BORDER, direction="rtl", language="ar", anchor="ra")
lead_w = lead_font.getlength(lead)
mid = (lead_box[1] + lead_box[3]) / 2
dot_r, gap = 5, 22
dot_x = right - lead_w - gap
d.ellipse([dot_x - dot_r, mid - dot_r, dot_x + dot_r, mid + dot_r], fill=BORDER)
d.text((dot_x - gap - dot_r, top), tail, font=tail_font, fill=BORDER, direction="rtl", language="ar", anchor="ra")

d.text((right, title_y + top), title, font=title_font, fill=WHITE, direction="rtl", language="ar", anchor="ra")
d.rectangle([right - 168, rule_y + top, right, rule_y + top + 6], fill=BORDER)

latin = ImageFont.truetype(LATIN, 22)
d.text((MARGIN, H - BAND / 2), domain, font=latin, fill=BORDER, direction="ltr", anchor="lm")

img.save(OUT, "PNG", optimize=True)
print(f"wrote {OUT} ({OUT.stat().st_size} bytes) title={title_font.size}px")
