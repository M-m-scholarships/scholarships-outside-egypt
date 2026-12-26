#!/usr/bin/env python3
"""Build og-image.png (1200x630), the link preview image for every page.

The subject is a plane taking off from an open book: the picture says
"study abroad" before any text is read. Palette and type come from the site
(style.css and the IBM Plex Sans Arabic the pages load). Run from the repo root:

    python3 tools/og-image.py

Needs Pillow built with Raqm (for Arabic shaping and bidi). The IBM Plex Sans
Arabic files in fonts/ are the same OFL family the pages load. The cover carries
no numbers on purpose: a count of opportunities would go stale the moment an
entry is added, and a link preview can sit in a chat cache for months.
"""
import json
import pathlib

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "og-cover.png"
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
BAND = 68
RIGHT = W - MARGIN

BOLD = FONTS / "IBMPlexSansArabic-Bold.ttf"
SEMI = FONTS / "IBMPlexSansArabic-SemiBold.ttf"
REGULAR = FONTS / "IBMPlexSansArabic-Regular.ttf"

db = json.loads((ROOT / "data.json").read_text(encoding="utf-8"))
NAME = db["name"]["ar"]
DESCRIPTOR = db["descriptor"]["ar"]

AR = dict(direction="rtl", language="ar")


def layer(size=(W, H)):
    im = Image.new("RGBA", size, (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)


def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def fit(path, text, size, max_width, floor=20):
    while size > floor:
        font = ImageFont.truetype(str(path), size)
        if font.getlength(text) <= max_width:
            return font
        size -= 2
    return ImageFont.truetype(str(path), floor)


def draw_plane(scale=1.0):
    """A side-view airliner, nose to the right, on its own transparent canvas."""
    w, h = int(320 * scale), int(150 * scale)
    im, d = layer((w, h))

    def poly(points, fill=CREAM + (255,)):
        d.polygon([(x * scale, y * scale) for x, y in points], fill=fill)

    poly([(52, 70), (34, 30), (52, 34), (76, 70)])                 # tail fin
    poly([(46, 84), (8, 92), (10, 102), (54, 94)])                 # tail plane
    poly([(168, 80), (104, 120), (124, 128), (186, 88)])           # wing
    d.rounded_rectangle([152 * scale, 88 * scale, 182 * scale, 103 * scale], radius=7 * scale, fill=CREAM + (255,))
    poly([(40, 66), (250, 60), (288, 72), (250, 84), (40, 90)])    # fuselage
    for x in range(112, 246, 22):                                  # cabin windows
        d.ellipse([x * scale, 70 * scale, (x + 9) * scale, 79 * scale], fill=GREEN + (255,))
    return im


def draw_book():
    """An open book, seen from the front, pages fanned to both sides."""
    w, h = 460, 180
    im, d = layer((w, h))
    cx = w / 2
    top, bottom = 24, 164
    left_x, right_x = 14, w - 14
    d.polygon([(cx, top + 8), (6, top + 26), (6, bottom - 14), (cx, bottom - 30),
               (w - 6, bottom - 14), (w - 6, top + 26)], fill=(9, 40, 31, 255))
    for side in (-1, 1):
        x = left_x if side < 0 else right_x
        d.polygon([(cx, top), (x, top + 18), (x, bottom - 26), (cx, bottom - 44)], fill=CREAM + (255,))
        a = (cx, top); b = (x, top + 18); c = (x, bottom - 26); e = (cx, bottom - 44)
        for i in range(4):
            t = 0.18 + i * 0.19
            p0 = (a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t)
            p1 = (b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t)
            inset = 0.12
            q0 = (p0[0] + (p1[0] - p0[0]) * inset, p0[1] + (p1[1] - p0[1]) * inset)
            q1 = (p1[0] - (p1[0] - p0[0]) * inset, p1[1] - (p1[1] - p0[1]) * inset)
            d.line([q0, q1], fill=(120, 150, 138, 210), width=3)
    d.line([(cx, top + 2), (cx, bottom - 44)], fill=(16, 69, 54, 70), width=5)
    return im


def paste_rotated(base, sprite, centre, angle):
    rot = sprite.rotate(angle, resample=Image.BICUBIC, expand=True)
    box = rot.getbbox()
    rot = rot.crop(box)
    x = round(centre[0] - rot.width / 2)
    y = round(centre[1] - rot.height / 2)
    base.alpha_composite(rot, (x, y))
    return (x, y, rot.width, rot.height)


# --- background: deep green, a slow vertical gradient, a soft light low-left
base = Image.new("RGB", (W, H), GREEN_DEEP)
d = ImageDraw.Draw(base)
for y in range(H):
    d.line([(0, y), (W, y)], fill=mix(GREEN, GREEN_DEEP, y / (H - 1)))
base = base.convert("RGBA")

glow, gd = layer()
gd.ellipse([-160, 210, 760, 700], fill=WHITE + (14,))
base = Image.alpha_composite(base, glow.filter(ImageFilter.GaussianBlur(120)))

# --- the subject: book below, plane climbing out of it
book = draw_book()
paste_rotated(base, book, (330, 476), 3)
plane = draw_plane(1.12)
px, py, pw, ph = paste_rotated(base, plane, (470, 214), -26)

# --- the type block, right aligned
d = ImageDraw.Draw(base)


def line(text, font, ink_top, fill, anchor="ra", x=RIGHT, **kw):
    opts = {**AR, **kw}
    box = d.textbbox((x, 0), text, font=font, anchor=anchor, **opts)
    d.text((x, ink_top - box[1]), text, font=font, fill=fill, anchor=anchor, **opts)
    return box[3] - box[1]


title_font = fit(BOLD, NAME, 150, RIGHT - 640)
desc_font = fit(SEMI, DESCRIPTOR, 36, RIGHT - 640)

# Two lines only, centred in the space above the footer band: nothing here can
# go out of date.
def ink_height(text, font):
    box = d.textbbox((RIGHT, 0), text, font=font, anchor="ra", **AR)
    return box[3] - box[1]

GAP = 16
block = ink_height(NAME, title_font) + GAP + ink_height(DESCRIPTOR, desc_font)
cursor = max(90, (H - BAND - block) // 2)
cursor += line(NAME, title_font, cursor, WHITE + (255,)) + GAP
line(DESCRIPTOR, desc_font, cursor, SAND + (255,))

# --- footer: the domain, nothing else
band, bd = layer()
bd.rectangle([0, H - BAND, W, H], fill=(11, 44, 35, 235))
bd.rectangle([0, H - BAND, W, H - BAND + 2], fill=BORDER + (50,))
base = Image.alpha_composite(base, band)
d = ImageDraw.Draw(base)
d.text((MARGIN, H - BAND / 2), "m-m-scholarships.github.io", font=ImageFont.truetype(str(REGULAR), 22),
       fill=BORDER + (230,), anchor="lm", direction="ltr")

base.convert("RGB").save(OUT, "PNG", optimize=True)
print(f"wrote {OUT} ({OUT.stat().st_size} bytes) title={title_font.size}px")
