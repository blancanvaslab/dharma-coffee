#!/usr/bin/env python3
"""
Turns the MCP-Image coffee cup (on flat magenta) into the transparent hero asset.
The saucer is a true circle seen from above, so it is cut with a fitted, anti-aliased disc:
no key fringe at any zoom. A soft shadow (light from the upper left) is baked in.

Run: python3 scripts/build-cup.py   (needs Pillow and numpy)
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'src/assets/hero'
OUT.mkdir(parents=True, exist_ok=True)

src = Image.open(ROOT / 'assets-src/concept/hero-cup.jpg').convert('RGB')
px = np.asarray(src, float)
r, g, b = px[..., 0], px[..., 1], px[..., 2]
obj = (np.minimum(r, b) - g) < 80          # the backdrop is the only strongly magenta thing
ys, xs = np.nonzero(obj)
cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
radius = ((xs.max() - xs.min()) + (ys.max() - ys.min())) / 4
cx, cy, radius = float(cx), float(cy), float(radius)
print('saucer', cx, cy, radius, 'x/y spread', xs.max() - xs.min(), ys.max() - ys.min())

side = int(round(radius * 2 * 1.14))       # room for the shadow
ox, oy = int(round(cx - side / 2)), int(round(cy - side / 2))
cut = src.crop((ox, oy, ox + side, oy + side))
c = side / 2


def disc(dx, dy, rad, scale=4):
    s = 2
    m = Image.new('L', (side * s, side * s), 0)
    ImageDraw.Draw(m).ellipse([(c + dx - rad) * s, (c + dy - rad) * s, (c + dx + rad) * s, (c + dy + rad) * s], fill=255)
    return m.resize((side, side), Image.LANCZOS)


# the glaze picked up a little of the backdrop (handle edge): pull any magenta cast back out
clean = np.asarray(cut, float).copy()
spill = np.clip(np.minimum(clean[..., 0], clean[..., 2]) - clean[..., 1] - 6, 0, None)
clean[..., 0] -= spill
clean[..., 2] -= spill
alpha = np.asarray(disc(0, 0, radius - 5), float) / 255
wide = np.asarray(disc(radius * 0.035, radius * 0.06, radius * 0.99).filter(ImageFilter.GaussianBlur(radius * 0.05)), float)
tight = np.asarray(disc(radius * 0.01, radius * 0.018, radius * 0.99).filter(ImageFilter.GaussianBlur(radius * 0.012)), float)
shadow = np.clip(wide * 0.24 + tight * 0.22, 0, 255) / 255

a = alpha + shadow * (1 - alpha)
rgb = (clean * alpha[..., None] + np.array((28, 30, 18), float) * (shadow * (1 - alpha))[..., None]) / np.clip(a[..., None], 1e-4, 1)
img = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a * 255]).astype(np.uint8), 'RGBA')
for w in (900, 1600, 2600):
    img.resize((w, w), Image.LANCZOS).save(OUT / f'cup-{w}.webp', quality=82, alpha_quality=92, method=6)

# liquid surface, measured on the source frame (see docs/assets.md)
lx, ly, lr = 2043, 2035, 866
geometry = {
    'liquid': [round((lx - ox) / side, 5), round((ly - oy) / side, 5)],
    'liquidRadius': round(lr / side, 5),
    'saucerRadius': round(radius / side, 5),
}
(OUT / 'geometry.json').write_text(json.dumps(geometry, indent=2) + '\n')
print(geometry)
