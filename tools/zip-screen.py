#!/usr/bin/env python3
"""Build the fabric and bottom bar for the "pull the screen" section.

Everything comes from one real photo, assets/img/zip-4.webp: the strip of fabric
that is already showing gives the light and the weave, and the bottom bar is
unrolled pixel by pixel. js/main.js then draws them back over the photo.

    python3 tools/zip-screen.py      (needs Pillow and numpy)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

IMG = Path(__file__).resolve().parent.parent / "assets" / "img"
A = np.asarray(Image.open(IMG / "zip-4.webp").convert("RGB")).astype(float)

# Measured on the photo. The same numbers are in js/main.js (SCREEN).
X0, X1, Y0, Y1 = 124, 797, 148, 576
TOP = np.poly1d([-2.18249566e-05, -8.58208775e-02, 234.139780])     # under the cassette
BAR = np.poly1d([-1.14252408e-05, -7.43807192e-02, 290.036548])     # top of the bottom bar

xs = np.arange(X0, X1)
rng = np.random.default_rng(7)


def smooth(v, n):
    pad = np.pad(v, n, mode="edge")
    return np.convolve(pad, np.ones(2 * n + 1) / (2 * n + 1), "valid")


# Fabric colour along the width, from the visible strip.
strip = np.array([np.median(A[int(TOP(x)) + 14:int(BAR(x)) - 6, x], axis=0) for x in xs])
strip = np.stack([smooth(strip[:, c], 40) for c in range(3)], 1)
base = strip.mean(0)

h, w = Y1 - Y0, X1 - X0
light = np.repeat((strip.mean(1) / strip.mean())[None], h, 0)
light *= np.linspace(1.0, 1.05, h)[:, None]
grain = np.asarray(Image.fromarray((rng.normal(128, 40, (h, w))).clip(0, 255).astype("uint8")).filter(ImageFilter.GaussianBlur(.8))).astype(float) - 128
drape = np.asarray(Image.fromarray((rng.normal(128, 60, (h, w))).clip(0, 255).astype("uint8")).filter(ImageFilter.GaussianBlur(45))).astype(float)
drape = (drape - drape.mean()) / (abs(drape - drape.mean()).max() + 1e-6)
light = light * (1 + drape * .02) + grain / 128 * .05

# Keep the real pixels where the photo already shows fabric, and fade into ours just above the bar.
real = A[Y0:Y1, X0:X1].mean(2) / base.mean()
yy = np.arange(Y0, Y1)[:, None]
keep = np.clip((BAR(xs)[None] - 5 - yy) / 18, 0, 1)
light = real * keep + light * (1 - keep)

# Brown is this house; grey and red are the fabrics in zip-2 and zip-1, in the same evening shade.
for name, colour in {"kafe": base, "gri": (100, 98, 94), "kuqe": (134, 24, 29)}.items():
    out = (light[..., None] * np.array(colour)).clip(0, 255).astype("uint8")
    Image.fromarray(out).save(IMG / f"shtof-{name}.webp", quality=84, method=6)

rows = 9


def at(x, y):            # between two pixels, so the unrolled bar has no steps
    f = y - int(y)
    return A[int(y), x] * (1 - f) + A[int(y) + 1, x] * f


bar = np.stack([[at(x, BAR(x) - 1 + r) for x in xs] for r in range(rows)])
Image.fromarray(bar.clip(0, 255).astype("uint8")).save(IMG / "shufra-zip.webp", lossless=True, method=6)
print("fabric", base.round(), f"{w}x{h}", "bar", f"{w}x{rows}")
