#!/usr/bin/env python3
"""Build the برة mark: an open door, the one that gets you outside.

One geometry, three outputs: the SVG used in the header, the PNG icons, and the
sprite the cover pastes in. Coordinates live in a 32x32 grid, the size the mark
has to survive, and everything is drawn supersampled then reduced so the small
sizes stay clean.

The word برة is set as text next to the mark, never inside it: the header
already prints the name, and a mark that repeats it would print it twice.

    python3 tools/mark.py            # writes logo-mark.svg + icons
    python3 tools/mark.py --sheet    # also a contact sheet for eyeballing
"""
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


def shapes(post=2.6, leaf_out=5.4, knob=True, lift=0.0, inward=False, ink=GREEN_DEEP):
    """Every polygon of the mark, in draw order, in the 32 grid.

    post      thickness of the door frame
    leaf_out  how far the open leaf reaches past the frame
    knob      the handle, a cream dot on the leaf
    lift      nudges the whole mark up so it sits optically centred
    inward    swings the leaf inside the opening instead of out of it
    """
    y0, y1 = 3.4 - lift, 29.0 - lift      # frame top and floor
    x_left = 13.4                          # outer face of the hinged post
    x_right = 24.8                         # outer face of the far post
    out = [
        (rect(x_left, y0, x_right, y0 + post), ink),            # lintel
        (rect(x_left, y0, x_left + post, y1), ink),             # hinged post
        (rect(x_right - post, y0, x_right, y1), ink),           # far post
    ]
    # The leaf is swung toward the reader, hinged on the left post: its free edge
    # is taller than its hinged edge, which is what makes it read as open rather
    # than as a rectangle beside a rectangle.
    hx = x_left + post * 0.5
    hinge_top, hinge_bottom = y0 + post, y1
    if inward:
        fx = hx + (x_right - x_left) * 0.42
        free_top, free_bottom = hinge_top + 1.6, hinge_bottom - 1.4
    else:
        fx = hx - leaf_out
        free_top, free_bottom = hinge_top - 1.0, hinge_bottom + 0.6
    out.append(([(hx, hinge_top), (fx, free_top), (fx, free_bottom), (hx, hinge_bottom)],
                ink))
    if knob:
        knob_colour = CREAM if ink == GREEN_DEEP else GREEN_DEEP
        kx = fx + (2.0 if not inward else -2.0)
        ky = (free_top + free_bottom) / 2
        r = 0.8
        out.append(([(kx + r * math.cos(a * math.pi / 8), ky + r * math.sin(a * math.pi / 8))
                     for a in range(16)], knob_colour))
    return out


def draw(size, bg=None, pad=0.0, **kw):
    inner = int(round(size - 2 * pad))
    px = int(round(inner * SS))
    scale = px / GRID
    im = Image.new("RGBA", (px, px), (0, 0, 0, 0) if bg is None else bg + (255,))
    d = ImageDraw.Draw(im)
    for poly, colour in shapes(**kw):
        d.polygon([(x * scale, y * scale) for x, y in poly], fill=colour + (255,))
    im = im.resize((inner, inner), Image.LANCZOS)
    if pad or bg is not None:
        canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0) if bg is None else bg + (255,))
        canvas.paste(im, (int(round(pad)), int(round(pad))), im)
        return canvas
    return im


def svg(**kw):
    """The same polygons as an inline-able SVG, sized in the 32 grid."""
    body = []
    for poly, colour in shapes(**kw):
        pts = " ".join(f"{x:.2f},{y:.2f}" for x, y in poly)
        body.append(f'<polygon points="{pts}" fill="{hexc(colour)}"/>')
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
        d.text((cell * i + 14, 196), label, font=font, fill=GREEN_DEEP)
    im.save(path)
    return path


if __name__ == "__main__":
    import sys

    if "--sheet" in sys.argv:
        variants = [
            ("A out 6.0", dict()),
            ("B out 7.2", dict(leaf_out=7.2)),
            ("C inward", dict(inward=True)),
            ("D out 6.0 thin", dict(post=2.3, leaf_out=6.0)),
        ]
        print(sheet("/downloads/mark-sheet.png", variants))
        for name, kw in variants:
            draw(128, **kw).save(f"/downloads/mark-{name.split()[0]}.png")
    else:
        (ROOT / "logo-mark.svg").write_text(svg(), encoding="utf-8")
        draw(32).save(ROOT / "favicon-32.png", "PNG", optimize=True)
        # 16px gets its own drawing: a thicker frame, a shorter leaf, no knob, so
        # the door still reads as a door after the drop to 16 pixels.
        draw(16, post=3.4, leaf_out=4.6, knob=False).save(ROOT / "favicon-16.png", "PNG", optimize=True)
        draw(64).save(ROOT / "logo-mark.png", "PNG", optimize=True)
        draw(180, bg=PAPER, pad=18).save(ROOT / "apple-touch-icon.png", "PNG", optimize=True)
        print("wrote logo-mark.svg, favicon-32.png, favicon-16.png, logo-mark.png, apple-touch-icon.png")
