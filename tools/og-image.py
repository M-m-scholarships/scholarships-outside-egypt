#!/usr/bin/env python3
"""Build bareh-cover.png (1200x630), the link preview image for every page.

The lockup is the site's own: the open door beside the word برّة, cream on the
deep green, with the descriptor under the name. It carries no numbers, because a
count of opportunities goes stale the moment an entry is added and a link
preview can sit in a chat cache for months, and no domain, because the host can
change. Run from the repo root:

    python3 tools/og-image.py
"""
import json
import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "bareh-cover.png"
FONTS = ROOT / "fonts"

GREEN_DEEP = (16, 69, 54)
GREEN = (24, 87, 70)
CREAM = (250, 241, 223)
SAND = (240, 228, 202)

W, H = 1200, 630

BOLD = FONTS / "Cairo-ExtraBold.ttf"
SEMI = FONTS / "Cairo-SemiBold.ttf"

db = json.loads((ROOT / "data.json").read_text(encoding="utf-8"))
NAME = db["name"]["ar"]
DESCRIPTOR = db["descriptor"]["ar"]

AR = dict(direction="rtl", language="ar")

import sys
sys.path.insert(0, str(ROOT / "tools"))
import mark  # noqa: E402  the same geometry the header uses


def ink_height(d, text, font, anchor="ra", x=0):
    box = d.textbbox((x, 0), text, font=font, anchor=anchor, **AR)
    return box[3] - box[1]


def fit(path, text, size, max_width, floor=18):
    while size > floor:
        font = ImageFont.truetype(str(path), size)
        if font.getlength(text) <= max_width:
            return font
        size -= 2
    return ImageFont.truetype(str(path), floor)


# --- background: deep green, lit very slightly from the left
base = Image.new("RGB", (W, H), GREEN_DEEP)
d = ImageDraw.Draw(base)
for y in range(H):
    t = y / (H - 1)
    d.line([(0, y), (W, y)], fill=tuple(round(GREEN[i] + (GREEN_DEEP[i] - GREEN[i]) * t) for i in range(3)))
base = base.convert("RGBA")

# --- the door, drawn from the same polygons as the header mark
# drawn large, cropped to its own ink, then sized: the 32 grid leaves a margin
# around the door, and on the cover the door has to stand as tall as the name
sprite = mark.draw(400, ink=CREAM)
sprite = sprite.crop(sprite.getbbox())
door_h = 214
door = sprite.resize((round(sprite.width * door_h / sprite.height), door_h), Image.LANCZOS)
door_px = door.width

name_font = fit(BOLD, NAME, 210, 520)
desc_font = fit(SEMI, DESCRIPTOR, 38, 760)

tmp = ImageDraw.Draw(base)
name_w = tmp.textlength(NAME, font=name_font, direction="rtl")
desc_w = tmp.textlength(DESCRIPTOR, font=desc_font, direction="rtl")

GAP = 54
group_w = door_px + GAP + name_w
left = (W - group_w) / 2

name_ink = ink_height(tmp, NAME, name_font)
desc_ink = ink_height(tmp, DESCRIPTOR, desc_font)
STACK_GAP = 40
block_h = name_ink + STACK_GAP + desc_ink
top = (H - block_h) / 2

# the name, right aligned at the right edge of the group
name_right = left + group_w
box = tmp.textbbox((name_right, 0), NAME, font=name_font, anchor="ra", **AR)
tmp.text((name_right, top - box[1]), NAME, font=name_font, fill=CREAM + (255,), anchor="ra", **AR)

# the door, standing on the name's baseline
door_bottom = top + name_ink
base.alpha_composite(door, (round(left), round(door_bottom - door_h)))

# the descriptor, centred under the lockup
desc_top = top + name_ink + STACK_GAP
box = tmp.textbbox((0, 0), DESCRIPTOR, font=desc_font, anchor="ma", **AR)
tmp.text((W / 2, desc_top - box[1]), DESCRIPTOR, font=desc_font, fill=SAND + (255,), anchor="ma", **AR)

base.convert("RGB").save(OUT, "PNG", optimize=True)
print(f"wrote {OUT} ({OUT.stat().st_size} bytes) name={name_font.size}px door={door_px}px")
