#!/usr/bin/env python3
"""Build the برة mark: a plane climbing out of an open book.

One geometry, three outputs: the SVG used in the header, the PNG icons, and the
sprite the OG image pastes in. Coordinates live in a 32x32 grid, the size the
mark has to survive, and everything is drawn supersampled then reduced so the
small sizes stay clean.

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
GREEN = (24, 87, 70)
CREAM = (250, 241, 223)
PAPER = (255, 255, 255)


def hexc(c):
    return "#%02x%02x%02x" % c


def rot(pts, deg, cx, cy):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    return [((x - cx) * c - (y - cy) * s + cx, (x - cx) * s + (y - cy) * c + cy) for x, y in pts]


# --- the plane: the preview image's airliner, redrawn with fewer parts -------
# Local box, nose to the right, before scaling and tilting.
PLANE_PARTS = [
    [(1.2, 2.4), (0.4, 0.6), (2.4, 1.5), (3.0, 2.5)],            # tail fin
    [(4.8, 4.3), (1.0, 7.4), (4.0, 7.6), (7.8, 5.0)],            # wing
    [(0.8, 2.1), (9.8, 1.3), (13.8, 3.2), (9.8, 5.1), (0.8, 4.3)],  # fuselage
]


def plane_shapes(width=20.0, angle=-24.0, cx=17.2, cy=8.9):
    """Plane polygons in the 32 grid, nose up and to the right."""
    pts_all = [p for part in PLANE_PARTS for p in part]
    x0 = min(p[0] for p in pts_all)
    x1 = max(p[0] for p in pts_all)
    y0 = min(p[1] for p in pts_all)
    y1 = max(p[1] for p in pts_all)
    mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    k = width / (x1 - x0)
    out = []
    for part in PLANE_PARTS:
        local = [((p[0] - mx) * k, (p[1] - my) * k) for p in part]
        out.append(rot(local, angle, 0, 0))
    # place: centre the rotated bounding box on (cx, cy)
    flat = [p for part in out for p in part]
    bx0, bx1 = min(p[0] for p in flat), max(p[0] for p in flat)
    by0, by1 = min(p[1] for p in flat), max(p[1] for p in flat)
    dx = cx - (bx0 + bx1) / 2
    dy = cy - (by0 + by1) / 2
    return [[(x + dx, y + dy) for x, y in part] for part in out]


# --- the book: an open book seen from the front, two pages meeting at a spine --
# The cover is one solid shape; the pages are cut out of it, so the dark cover and
# the dark spine stay visible and the book never collapses into a chevron.
BOOK_LEFT, BOOK_RIGHT = 1.4, 30.6      # outer edges of the cover
BOOK_TOP_OUT, BOOK_TOP_MID = 17.0, 20.9
BOOK_BOT_OUT, BOOK_BOT_MID = 26.2, 29.6


def _edge(x, out, mid):
    t = 1 - abs(x - 16.0) / 14.6
    return out + (mid - out) * t


def book_shapes(inset=1.7, spine=1.6):
    """Cover plus two page panels; inset is the cover margin, spine the half-gap."""
    cover = [(BOOK_LEFT, BOOK_TOP_OUT), (16, BOOK_TOP_MID), (BOOK_RIGHT, BOOK_TOP_OUT),
             (BOOK_RIGHT, BOOK_BOT_OUT), (16, BOOK_BOT_MID), (BOOK_LEFT, BOOK_BOT_OUT)]
    pages = []
    for side in (-1, 1):
        x_out = 16 + side * (16 - BOOK_LEFT - inset)
        x_in = 16 + side * spine
        top = [(x_out, _edge(x_out, BOOK_TOP_OUT, BOOK_TOP_MID) + inset * 0.95),
               (x_in, _edge(x_in, BOOK_TOP_OUT, BOOK_TOP_MID) + inset * 0.95)]
        bottom = [(x_in, _edge(x_in, BOOK_BOT_OUT, BOOK_BOT_MID) - inset * 0.95),
                  (x_out, _edge(x_out, BOOK_BOT_OUT, BOOK_BOT_MID) - inset * 0.95)]
        pages.append(top + bottom)
    return cover, pages


def shapes(width=20.0, angle=-24.0, cx=17.2, cy=8.9, halo=0, inset=1.7, spine=1.6):
    """Every polygon of the mark, in draw order, in the 32 grid."""
    cover, pages = book_shapes(inset, spine)
    out = [(cover, GREEN_DEEP)] + [(p, CREAM) for p in pages]
    plane = plane_shapes(width, angle, cx, cy)
    if halo:
        out += [(p, CREAM, halo) for p in plane]
    out += [(p, GREEN_DEEP) for p in plane]
    return out


def draw(size, bg=None, pad=0.0, **kw):
    inner = int(round(size - 2 * pad))
    px = int(round(inner * SS))
    scale = px / GRID
    im = Image.new("RGBA", (px, px), (0, 0, 0, 0) if bg is None else bg + (255,))
    d = ImageDraw.Draw(im)
    for item in shapes(**kw):
        poly, colour = item[0], item[1]
        pts = [(x * scale, y * scale) for x, y in poly]
        if len(item) > 2 and item[2]:
            d.line(pts + [pts[0]], fill=colour + (255,), width=int(round(item[2] * 2 * scale)), joint="curve")
        d.polygon(pts, fill=colour + (255,))
    im = im.resize((inner, inner), Image.LANCZOS)
    if pad or bg is not None:
        canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0) if bg is None else bg + (255,))
        canvas.paste(im, (int(round(pad)), int(round(pad))), im)
        return canvas
    return im


def svg(**kw):
    """The same polygons as an inline-able SVG, sized in the 32 grid."""
    body = []
    for item in shapes(**kw):
        poly, colour = item[0], item[1]
        pts = " ".join(f"{x:.2f},{y:.2f}" for x, y in poly)
        stroke = f' stroke="{hexc(colour)}" stroke-width="{item[2]*2:.2f}" stroke-linejoin="round"' if len(item) > 2 and item[2] else ""
        body.append(f'<polygon points="{pts}" fill="{hexc(colour)}"{stroke}/>')
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" '
        'aria-hidden="true" focusable="false">' + "".join(body) + "</svg>"
    )


def sheet(path, variants):
    """A contact sheet: each variant at 128, 32, 24 and 16 px on cream."""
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
        d.text((cell * i + 14, 148 + 44), label, font=font, fill=GREEN_DEEP)
    im.save(path)
    return path


if __name__ == "__main__":
    import sys

    if "--sheet" in sys.argv:
        variants = [
            ("E w21 a-24 y9.8", dict(width=21.0, angle=-24.0, cx=17.2, cy=9.8)),
            ("F w19 a-24 y10.2", dict(width=19.0, angle=-24.0, cx=17.0, cy=10.2, halo=2.0)),
            ("G w22 a-20 y9.4", dict(width=22.0, angle=-20.0, cx=17.6, cy=9.4)),
            ("H w21 a-30 y9.6", dict(width=21.0, angle=-30.0, cx=17.0, cy=9.6)),
        ]
        print(sheet("/downloads/mark-sheet.png", variants))
        for name, kw in variants:
            draw(128, **kw).save(f"/downloads/mark-{name.split()[0]}.png")
    else:
        (ROOT / "logo-mark.svg").write_text(svg(), encoding="utf-8")
        draw(32).save(ROOT / "favicon-32.png", "PNG", optimize=True)
        # 16px gets its own reduced drawing: a wider page area and a thinner cover, so
        # the two pages and the spine survive the drop to 16 pixels.
        draw(16, inset=1.1, spine=1.2).save(ROOT / "favicon-16.png", "PNG", optimize=True)
        draw(64).save(ROOT / "logo-mark.png", "PNG", optimize=True)
        draw(180, bg=PAPER, pad=18).save(ROOT / "apple-touch-icon.png", "PNG", optimize=True)
        print("wrote logo-mark.svg, favicon-32.png, favicon-16.png, logo-mark.png, apple-touch-icon.png")
