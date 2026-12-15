"""Build the web images of the "Cara a cara" (head-to-head) page.

Source: the reference folder outside the repo (read only), by default
~/still-point-ref/cara-a-cara, with:
- pilots/<id>_face.png and pilots/<id>_body.png (27 drivers, transparent PNG),
- backgrounds/helmets-{desktop,mobile}-{day,night}.webp,
- icons/icon-{street,permanent}-{day,night}.png.

Output: docs/head-to-head/img/
- faces/<id>.webp and faces/<id>@2x.webp: square, 64 and 128 px (largest face
  in the mockup is shown at 54 px),
- bodies/<id>.webp and bodies/<id>@2x.webp: 360 and 720 px tall (largest
  figure in the mockup is 360 px tall, on desktop),
- bg/helmets-<device>-<theme>.webp: desktop 1920 px wide, mobile 860 px wide
  (430 CSS px phone at 2x),
- icons/icon-<kind>-<theme>.webp and @2x: 36 and 72 px tall (shown at 36 px max).

Each run rebuilds the folders it makes (faces, bodies, bg, icons) from the
sources. Other folders in img/ are not touched (img/flags/ comes from
flag-icons and is copied by hand).

Run from the repository root, without adding anything to the project:
    uv run --with pillow python src/make_head_to_head_images.py [source_dir] [--only bg ...]
--only: rebuild only some folders (faces, bodies, bg, icons); default: all.
"""

import argparse
import shutil
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SRC = Path.home() / "still-point-ref/cara-a-cara"
OUT = ROOT / "docs/head-to-head/img"

FACE_PX = 64  # 1x size of the square face
BODY_PX = 360  # 1x height of the body figure
ICON_PX = 36  # 1x height of the circuit-type icon
BG_WIDTH = {"desktop": 1920, "mobile": 860}

# WebP quality: drawings with alpha keep more detail. Backgrounds start at Q_BG
# and step down until the file is under BG_MAX_KB (they sit behind glass).
Q_SPRITE = 82
Q_BG = 82
Q_BG_MIN = 40
BG_MAX_KB = 200
FOLDERS = ("faces", "bodies", "bg", "icons")


def resize_to_height(img: Image.Image, height: int) -> Image.Image:
    """Scale keeping the aspect ratio so the image is `height` px tall."""
    width = round(img.width * height / img.height)
    return img.resize((width, height), Image.LANCZOS)


def save_webp(img: Image.Image, path: Path, quality: int) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    # method=6: slowest encoder setting, smallest files.
    img.save(path, "WEBP", quality=quality, method=6)


def save_1x_2x(img: Image.Image, folder: Path, name: str, height: int) -> None:
    """Save `name`.webp at `height` px and `name`@2x.webp at double height."""
    for scale, suffix in ((1, ""), (2, "@2x")):
        out = resize_to_height(img, height * scale)
        save_webp(out, folder / f"{name}{suffix}.webp", Q_SPRITE)


def save_bg(img: Image.Image, path: Path) -> int:
    """Save a background, lowering the quality until it is under BG_MAX_KB."""
    quality = Q_BG
    while True:
        save_webp(img, path, quality)
        if path.stat().st_size <= BG_MAX_KB * 1024 or quality <= Q_BG_MIN:
            return quality
        quality -= 4


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("source", nargs="?", default=str(DEFAULT_SRC))
    parser.add_argument("--only", nargs="+", choices=FOLDERS, default=list(FOLDERS))
    args = parser.parse_args()
    src = Path(args.source).expanduser()
    if not src.is_dir():
        sys.exit(f"Source folder not found: {src}")

    # Start clean, but only in the folders being rebuilt (never img/flags/).
    for folder in args.only:
        shutil.rmtree(OUT / folder, ignore_errors=True)

    # Drivers: faces and bodies. The id is the file name before "_face".
    ids = sorted(p.name.removesuffix("_face.png") for p in (src / "pilots").glob("*_face.png"))
    for driver_id in ids:
        if "faces" in args.only:
            face = Image.open(src / "pilots" / f"{driver_id}_face.png").convert("RGBA")
            save_1x_2x(face, OUT / "faces", driver_id, FACE_PX)
        if "bodies" in args.only:
            body = Image.open(src / "pilots" / f"{driver_id}_body.png").convert("RGBA")
            save_1x_2x(body, OUT / "bodies", driver_id, BODY_PX)

    # Backgrounds: one size each, scaled down by width (no alpha needed).
    # Only the files directly in backgrounds/ (older versions live in backgrounds/v1).
    if "bg" in args.only:
        for path in sorted((src / "backgrounds").glob("helmets-*.webp")):
            device = path.stem.split("-")[1]  # "desktop" or "mobile"
            img = Image.open(path).convert("RGB")
            width = BG_WIDTH[device]
            if img.width > width:
                img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
            q = save_bg(img, OUT / "bg" / path.name)
            kb = (OUT / "bg" / path.name).stat().st_size / 1024
            print(f"  bg/{path.name}: {img.width}x{img.height}, quality {q}, {kb:.0f} KB")

    # Circuit-type icons.
    if "icons" in args.only:
        for path in sorted((src / "icons").glob("icon-*.png")):
            icon = Image.open(path).convert("RGBA")
            save_1x_2x(icon, OUT / "icons", path.stem, ICON_PX)

    # Short report: file count and total size.
    files = [p for p in OUT.rglob("*") if p.is_file()]
    total_kb = sum(p.stat().st_size for p in files) / 1024
    print(f"{len(ids)} drivers, {len(files)} files, {total_kb:.0f} KB in {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
