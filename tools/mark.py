#!/usr/bin/env python3
"""Build the برّة mark: an open door, the one that gets you outside.

The mark is a doorway seen head on: a frame, the leaf swung open inside it so a
wedge of light shows between leaf and jamb, a handle, and a threshold line under
the whole thing. The threshold and the frame are what keep it from reading as a
bare vertical stroke (the Arabic letter alef) when it sits beside the word.

One geometry, three outputs: the SVG used in the header, the PNG icons, and the
sprite the cover pastes in. Coordinates live in a 32x32 grid, the size the mark
has to survive, and everything is drawn supersampled then reduced so the small
sizes stay clean.

The word برّة is set as text next to the mark, never inside it: the header
already prints the name, and a mark that repeats it would print it twice.

    python3 tools/mark.py            # writes logo-mark.svg + icons
    python3 tools/mark.py --sheet    # also a contact sheet for eyeballing
"""
import json
import math
import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
GRID = 32.0
SS = 32  # supersample factor: draw at 32x, reduce with LANCZOS

GREEN_DEEP = (16, 69, 54)
CREAM = (250, 241, 223)
PAPER = (255, 255, 255)


def hexc(c):
    return "#%02x%02x%02x" % c


def rect(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def disc(cx, cy, r, n=20):
    return [(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n))
            for i in range(n)]


def shapes(post=2.6, leaf=8.8, top=3.4, floor=27.4, thr=2.1, knob=True,
           x0=8.0, x1=24.0, reach=2.6):
    """Every polygon of the mark, in draw order, in the 32 grid.

    post   thickness of the frame
    leaf   how far the leaf reaches from the hinged jamb into the opening
    thr    thickness of the threshold line under the door
    reach  how much shorter the leaf's free edge is than its hinged edge,
           which is what gives the open leaf its perspective
    knob   the handle, punched out of the leaf so the page shows through
    """
    polys = [rect(x0 - 5.2, floor, x1 + 5.2, floor + thr)]  # threshold
    polys += [
        rect(x0, top, x1, top + post),                                     # lintel
        rect(x0, top, x0 + post, floor),                                   # hinged jamb
        rect(x1 - post, top, x1, floor),                                   # far jamb
    ]
    hinge = x0 + post
    free = min(hinge + leaf, x1 - post - 1.4)
    polys.append([(hinge, top + post), (hinge, floor),
                  (free, floor - reach), (free, top + post + reach)])
    holes = []
    if knob:
        holes.append(disc(free - 1.9, (top + floor) / 2 + 0.6, 0.85))
    return polys, holes


def draw(size, bg=None, pad=0.0, ink=GREEN_DEEP, **kw):
    """A PNG of the mark. The interior of the doorway stays transparent, so the
    mark sits on cream, on white or on the cover's green without a light patch."""
    inner = int(round(size - 2 * pad))
    px = int(round(inner * SS))
    scale = px / GRID
    mask = Image.new("L", (px, px), 0)
    d = ImageDraw.Draw(mask)
    polys, holes = shapes(**kw)
    for poly in polys:
        d.polygon([(x * scale, y * scale) for x, y in poly], fill=255)
    for hole in holes:
        d.polygon([(x * scale, y * scale) for x, y in hole], fill=0)
    mask = mask.resize((inner, inner), Image.LANCZOS)
    im = Image.new("RGBA", (inner, inner), ink + (0,))
    im.putalpha(mask)
    if pad or bg is not None:
        canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0) if bg is None else bg + (255,))
        canvas.paste(im, (int(round(pad)), int(round(pad))), im)
        return canvas
    return im


def tile(size, bg=PAPER, ink=GREEN_DEEP, word=None):
    """The mark with the name under it, for the app tile and the home screen.

    The door sits above the word, both centred, on a solid ground: a tile is
    seen at a glance next to other tiles, so it carries the name the site is
    called. The word is set from the same font as the header, with raqm doing
    the Arabic shaping, so the shadda sits over the ر the way it does on the
    page. Sizes too small for the word keep the door alone; see TILE_WORD_MIN.
    """
    from PIL import ImageFont
    word = word or json.loads((ROOT / "data.json").read_text(encoding="utf-8"))["name"]["ar"]
    im = Image.new("RGB", (size, size), bg)
    d = ImageDraw.Draw(im)

    door_h = int(round(size * 0.38))
    door = draw(int(round(door_h * 1.6)), ink=ink)
    door = door.crop(door.getbbox())
    door = door.resize((round(door.width * door_h / door.height), door_h), Image.LANCZOS)
    dx = (size - door.width) // 2
    dy = int(round(size * 0.13))
    im.paste(door, (dx, dy), door)

    fsize = max(8, int(round(size * 0.27)))
    font = ImageFont.truetype(str(ROOT / "fonts" / "Cairo-ExtraBold.ttf"), fsize)
    while font.getlength(word, direction="rtl") > size * 0.80 and fsize > 8:
        fsize -= 1
        font = ImageFont.truetype(str(ROOT / "fonts" / "Cairo-ExtraBold.ttf"), fsize)
    box = d.textbbox((0, 0), word, font=font, direction="rtl", language="ar")
    w, h = box[2] - box[0], box[3] - box[1]
    x = (size - w) // 2 - box[0]
    y = size - int(round(size * 0.11)) - h - box[1]
    d.text((x, y), word, font=font, fill=ink, direction="rtl", language="ar")
    return im


def svg(**kw):
    """The same polygons as an inline-able SVG, sized in the 32 grid."""
    polys, holes = shapes(**kw)
    body = "".join('<polygon points="%s"/>' % " ".join(f"{x:.2f},{y:.2f}" for x, y in p)
                   for p in polys)
    mask = ""
    attr = ""
    if holes:
        mask = ('<mask id="b-knob" maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32">'
                '<rect width="32" height="32" fill="#fff"/>'
                + "".join('<polygon points="%s" fill="#000"/>' % " ".join(f"{x:.2f},{y:.2f}" for x, y in h)
                          for h in holes)
                + "</mask>")
        attr = ' mask="url(#b-knob)"'
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" '
        'aria-hidden="true" focusable="false"><defs>' + mask + "</defs>"
        f'<g fill="{hexc(GREEN_DEEP)}"{attr}>' + body + "</g></svg>"
    )


def sheet(path, variants):
    """A contact sheet: each variant at 128 and at 32/24/16 on cream."""
    cell = 168
    im = Image.new("RGB", (cell * len(variants), cell * 2), CREAM)
    d = ImageDraw.Draw(im)
    font = ImageFont.truetype(str(ROOT / "fonts" / "Cairo-SemiBold.ttf"), 15)
    for i, (label, kw) in enumerate(variants):
        big = draw(128, **kw)
        im.paste(big, (cell * i + (cell - 128) // 2, 8), big)
        x = cell * i + 14
        for s in (32, 24, 16):
            ic = draw(s, **kw)
            im.paste(ic, (x, 152 + (32 - s) // 2), ic)
            x += s + 10
        d.text((cell * i + 14, 196), label, font=font, fill=GREEN_DEEP)
    im.save(path)
    return path


SMALL = dict(post=3.4, leaf=7.2, knob=False, reach=1.8)

if __name__ == "__main__":
    import sys

    if "--sheet" in sys.argv:
        variants = [
            ("A standard", dict()),
            ("B thin frame", dict(post=2.2, leaf=9.6)),
            ("C wide open", dict(post=2.6, leaf=10.4, reach=3.2)),
            ("D 16px cut", SMALL),
        ]
        print(sheet("/downloads/mark-sheet.png", variants))
        for name, kw in variants:
            draw(128, **kw).save(f"/downloads/mark-{name.split()[0]}.png")
    else:
        (ROOT / "logo-mark.svg").write_text(svg(), encoding="utf-8")
        draw(32).save(ROOT / "favicon-32.png", "PNG", optimize=True)
        # 16px gets its own drawing: heavier frame, shorter leaf, no handle, so
        # the doorway still reads after the drop to 16 pixels.
        draw(16, **SMALL).save(ROOT / "favicon-16.png", "PNG", optimize=True)
        draw(64).save(ROOT / "logo-mark.png", "PNG", optimize=True)
        # the tile carries the name: a home-screen icon is read next to other
        # icons, and the site is known by the word. The favicons stay the door
        # alone, because at 16 and 32 pixels the word is a smudge.
        tile(180).save(ROOT / "apple-touch-icon.png", "PNG", optimize=True)
        tile(192).save(ROOT / "icon-192.png", "PNG", optimize=True)
        tile(512).save(ROOT / "icon-512.png", "PNG", optimize=True)
        print("wrote logo-mark.svg, favicon-32.png, favicon-16.png, logo-mark.png, "
              "apple-touch-icon.png, icon-192.png, icon-512.png")
