#!/usr/bin/env python3
"""Fetch Cairo (headings) and Tajawal (body) from Google Fonts and self-host them.

Writes the woff2 subsets into fonts/ and prints the @font-face block for
style.css. Only the Arabic and Latin-basic subsets are kept: the site has no
Latin-extended text, and a page should never reach out to a font CDN.

    python3 tools/fonts.py > /tmp/faces.css
"""
import re
import pathlib
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONTS = ROOT / "fonts"
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")

WANTED = {
    "Cairo": [600, 700, 800],
    "Tajawal": [400, 500, 700],
}

BLOCK = re.compile(
    r"/\* (?P<subset>[\w-]+) \*/\s*@font-face \{(?P<body>.*?)\}", re.S)


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    return urllib.request.urlopen(req, timeout=30).read()


def main():
    out = []
    for family, weights in WANTED.items():
        url = ("https://fonts.googleapis.com/css2?"
               + "&".join(f"family={family}:wght@{';'.join(map(str, weights))}"
                          for _ in [0])
               + "&display=swap")
        css = get(url).decode()
        for m in BLOCK.finditer(css):
            subset = m.group("subset")
            if subset not in ("arabic", "latin"):
                continue
            body = m.group("body")
            weight = int(re.search(r"font-weight: (\d+)", body).group(1))
            src = re.search(r"url\((https://[^)]+)\)", body).group(1)
            rng = re.search(r"unicode-range: ([^;]+);", body).group(1).strip()
            name = f"{family.lower()}-{subset}-{weight}.woff2"
            path = FONTS / name
            path.write_bytes(get(src))
            out.append(
                '@font-face{font-family:"%s";font-style:normal;font-weight:%d;'
                'font-display:swap;src:url("fonts/%s") format("woff2");'
                "unicode-range:%s}" % (family, weight, name, rng))
            print(f"{name} {path.stat().st_size}", file=__import__("sys").stderr)
    print("\n".join(out))


main()
