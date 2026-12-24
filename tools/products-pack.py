#!/usr/bin/env python3
"""Pack the pictures of tools/products-3d.py for the site: python3 tools/products-pack.py <folder with the PNGs>

assets/3d gets every picture as WebP: <scene>-00..60 for the louvres that turn, <id>-<colour>[-<fabric>][-night] for
the quote builder. Files that are already there and newer are left alone.
"""
import sys
from pathlib import Path

from PIL import Image

src, out = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / "assets" / "3d"
out.mkdir(exist_ok=True)
for f in sorted(src.glob("*.png")):
    to = out / (f.stem + ".webp")
    if not to.exists() or to.stat().st_mtime < f.stat().st_mtime:
        Image.open(f).convert("RGB").save(to, quality=82, method=6)
files = list(out.glob("*.webp"))
print(len(files), "pictures,", round(sum(f.stat().st_size for f in files) / 1e6, 1), "MB")
