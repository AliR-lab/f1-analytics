"""Build the link-preview image (Open Graph / Twitter card) of the site.

Output: docs/assets/og/still-point-lab.jpg, 1200 x 630, JPEG under 200 KB.

Layout (night theme, as the site at night):
- background and circuit: the desktop night photo (docs/assets/img/home-desktop-dark.webp),
  scaled so the circuit is about 665 px wide, its right edge 28 px from the image's
  right edge and centred vertically; the photo's own edges fade into its background
  colour, so no cut shows;
- on the left, aligned at 72 px: the pebble logo (night version) with "still point lab"
  (DM Sans 400), the title in three lines (Saira 600, the site's night coral) and
  "stillpoint-lab.com" (Saira 300, light grey: DM Sans has no glyphs for it here).

The fonts are the site's own woff2 files (docs/assets/fonts), converted in memory.

Run from the repository root, without adding anything to the project:
    uv run --with pillow --with fonttools --with brotli python src/make_og_image.py
"""

from io import BytesIO
from pathlib import Path

from fontTools.ttLib import TTFont
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
PHOTO = ROOT / "docs/assets/img/home-desktop-dark.webp"
FONTS = ROOT / "docs/assets/fonts"
OUT = ROOT / "docs/assets/og/still-point-lab.jpg"

W, H = 1200, 630
LEFT = 72  # left margin of the text column

# Night colours of the site (docs/assets/theme.css, :root[data-theme="dark"]).
TEXT = (244, 240, 241)  # --ds-text: off-white
CORAL = (255, 138, 143)  # --ds-accent: the night coral
GREY = (214, 207, 210)  # --ds-text-muted: light grey

# The circuit inside the 3840 x 2160 photo (measured: pixels that differ from the
# photo's plain background), and where it goes in the card.
CIRCUIT = (732, 624, 3268, 1852)  # left, top, right, bottom
CIRCUIT_W = 665  # its width in the card
CIRCUIT_RIGHT_GAP = 28  # from its right edge to the card's right edge
FEATHER = 90  # px over which the photo's edges fade into the background


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    """Load one of the site's woff2 fonts at a given pixel size (decoded in memory)."""
    tt = TTFont(FONTS / name)
    tt.flavor = None  # woff2 -> plain TrueType/OpenType
    buf = BytesIO()
    tt.save(buf)
    buf.seek(0)
    return ImageFont.truetype(buf, size)


def background_colour(photo: Image.Image) -> tuple[int, int, int]:
    """Average of the photo's four corners: its plain background colour."""
    w, h = photo.size
    pts = [(4, 4), (w - 5, 4), (4, h - 5), (w - 5, h - 5)]
    px = [photo.getpixel(p) for p in pts]
    return tuple(sum(c[i] for c in px) // len(px) for i in range(3))


def feathered_mask(size: tuple[int, int], feather: int) -> Image.Image:
    """An opaque rectangle whose edges fade to transparent over `feather` px."""
    w, h = size
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).rectangle([feather, feather, w - feather, h - feather], fill=255)
    return mask.filter(ImageFilter.GaussianBlur(feather / 2.5))


def pebble(size: int) -> Image.Image:
    """The pebble logo, night version (white to #cfcacd radial gradient, soft shadow).

    Same shape as docs/assets/brand/pebble.svg (24 x 24 viewBox), drawn at 8x and
    scaled down for smooth edges.
    """
    k = 8
    s = size * k / 24  # px per viewBox unit
    big = Image.new("RGBA", (size * k, size * k), (0, 0, 0, 0))

    # Shadow: ellipse cx 12.4, cy 21, rx 7, ry 1.6, black at 35%.
    shadow = Image.new("RGBA", big.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).ellipse(
        [(12.4 - 7) * s, (21 - 1.6) * s, (12.4 + 7) * s, (21 + 1.6) * s], fill=(0, 0, 0, 90)
    )
    big = Image.alpha_composite(big, shadow.filter(ImageFilter.GaussianBlur(s * 0.4)))

    # Outline: the SVG path "M12.6 3.2 c4.6.3 8.2 3.9 8 8.7 -.2 4.9 -3.9 8.6 -8.8 8.5
    # -4.7-.1 -8.3-3.7 -8.2-8.6 .1-5 4-8.9 9-8.6z" (relative cubic curves).
    start = (12.6, 3.2)
    curves = [
        ((4.6, 0.3), (8.2, 3.9), (8, 8.7)),
        ((-0.2, 4.9), (-3.9, 8.6), (-8.8, 8.5)),
        ((-4.7, -0.1), (-8.3, -3.7), (-8.2, -8.6)),
        ((0.1, -5), (4, -8.9), (9, -8.6)),
    ]
    pts, (x0, y0) = [], start
    for c1, c2, e in curves:
        p1 = (x0 + c1[0], y0 + c1[1])
        p2 = (x0 + c2[0], y0 + c2[1])
        p3 = (x0 + e[0], y0 + e[1])
        for i in range(24):
            t = i / 24
            u = 1 - t
            pts.append((
                (u**3 * x0 + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0]) * s,
                (u**3 * y0 + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1]) * s,
            ))
        x0, y0 = p3
    shape = Image.new("L", big.size, 0)
    ImageDraw.Draw(shape).polygon(pts, fill=255)

    # Radial gradient: centre at 38% / 32% of the shape's box, radius 75% of it.
    bx0, by0, bx1, by1 = shape.getbbox()
    cx, cy = bx0 + 0.38 * (bx1 - bx0), by0 + 0.32 * (by1 - by0)
    r = 0.75 * max(bx1 - bx0, by1 - by0)
    grad = Image.new("RGBA", big.size)
    gp = grad.load()
    c1, c2 = (255, 255, 255), (207, 202, 205)
    for y in range(by0, by1):
        for x in range(bx0, bx1):
            t = min(1.0, ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5 / r)
            gp[x, y] = tuple(round(c1[i] + (c2[i] - c1[i]) * t) for i in range(3)) + (255,)
    grad.putalpha(ImageChops.multiply(grad.getchannel("A"), shape))
    big = Image.alpha_composite(big, grad)
    return big.resize((size, size), Image.LANCZOS)


def main() -> None:
    photo = Image.open(PHOTO).convert("RGB")
    bg = background_colour(photo)
    card = Image.new("RGB", (W, H), bg)

    # The photo, scaled for the circuit's width and placed for its right edge and
    # vertical centre; its edges fade into the background colour.
    scale = CIRCUIT_W / (CIRCUIT[2] - CIRCUIT[0])
    pw, ph = round(photo.width * scale), round(photo.height * scale)
    small = photo.resize((pw, ph), Image.LANCZOS)
    x = round(W - CIRCUIT_RIGHT_GAP - CIRCUIT[2] * scale)
    y = round(H / 2 - (CIRCUIT[1] + CIRCUIT[3]) / 2 * scale)
    card.paste(small, (x, y), feathered_mask((pw, ph), FEATHER))

    draw = ImageDraw.Draw(card)

    # Top: logo and name, on one line.
    logo = pebble(28)
    brand = font("dm-sans-400.woff2", 27)
    top = 72
    card.paste(logo, (LEFT, top), logo)
    draw.text((LEFT + 28 + 12, top + 14), "still point lab", font=brand, fill=TEXT, anchor="lm")

    # Centre: the title, three lines, centred on the card's middle.
    title = font("saira-600.woff2", 46)
    lines = ["A data analytics lab,", "with Formula 1 as", "its test track"]
    leading = 58
    y0 = H / 2 - leading * (len(lines) - 1) / 2
    for i, line in enumerate(lines):
        draw.text((LEFT, y0 + i * leading), line, font=title, fill=CORAL, anchor="lm")

    # Bottom: the address. In Saira 300: the site's DM Sans file is a subset with only
    # the letters of "still point lab" (no "-", ".", "c" or "m").
    url = font("saira-300.woff2", 24)
    draw.text((LEFT, H - 72), "stillpoint-lab.com", font=url, fill=GREY, anchor="ls")

    OUT.parent.mkdir(parents=True, exist_ok=True)
    # The highest quality that keeps the file under 200 KB.
    for quality in (90, 86, 82, 78, 74, 70):
        card.save(OUT, "JPEG", quality=quality, optimize=True, progressive=True)
        if OUT.stat().st_size < 200_000:
            break
    print(f"{OUT.relative_to(ROOT)}: {W}x{H}, {OUT.stat().st_size / 1000:.0f} KB, quality {quality}")


if __name__ == "__main__":
    main()
