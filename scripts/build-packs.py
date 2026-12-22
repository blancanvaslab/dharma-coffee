#!/usr/bin/env python3
"""
Builds the CONCEPT packaging mockups for the coffee showcase (client preview only).

One blank master bag, photographed straight-on (MCP-Image, on flat magenta), is keyed out, then recoloured and "printed"
three times in code, so silhouette, camera, light, folds and branding placement are identical.

Run: python3 scripts/build-packs.py   (needs Pillow and numpy)
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets-src'
OUT = ROOT / 'src/assets/concept-packs'
OUT.mkdir(parents=True, exist_ok=True)

GREEN, CREAM, OLIVE = (7, 63, 57), (248, 234, 204), (88, 109, 50)
FRAUNCES = str(ROOT / 'node_modules/@fontsource-variable/fraunces/files/fraunces-latin-opsz-normal.woff2')
FRAUNCES_I = str(ROOT / 'node_modules/@fontsource-variable/fraunces/files/fraunces-latin-opsz-italic.woff2')
SANS = str(ROOT / 'node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-opsz-normal.woff2')

# Printable panel of the front face, in master pixels: top-left, top-right, bottom-right, bottom-left
# (a true rectangle: the camera is perpendicular to the panel, so nothing is skewed)
W, H = 900, 2000                      # flat artwork canvas mapped onto QUAD
CX, TOP, SCALE = 856, 478, 0.86
QUAD = [(CX - W * SCALE / 2, TOP), (CX + W * SCALE / 2, TOP),
        (CX + W * SCALE / 2, TOP + H * SCALE), (CX - W * SCALE / 2, TOP + H * SCALE)]
NAME_BOX = (50, 1545, 850, 1815)      # left clean for the product name, set live in HTML


def font(path, size, weight):
    f = ImageFont.truetype(path, size)
    opsz = 144 if size > 90 else 36
    f.set_variation_by_axes([min(opsz, 40) if 'dm-sans' in path else opsz, weight])
    return f


def tracked(d, text, f, y, gap):
    widths = [d.textlength(c, font=f) for c in text]
    x = (W - sum(widths) - gap * (len(text) - 1)) / 2
    for c, w in zip(text, widths):
        d.text((x, y), c, font=f, fill=255, anchor='ls')
        x += w + gap


def ink_mask(img):
    """Black-on-white engraving to an alpha mask, trimmed."""
    a = np.clip((232 - np.asarray(img.convert('L'), float)) / 190 * 255, 0, 255)
    m = Image.fromarray(a.astype(np.uint8))
    return m.crop(m.point(lambda v: 255 if v > 24 else 0).getbbox())


def artwork(name, motif):
    art = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(art)
    d.text((W / 2, 200), 'Dharma', font=font(FRAUNCES, 232, 700), fill=255, anchor='ms')
    tracked(d, 'BOUTIQUE ROASTERY', font(SANS, 46, 700), 290, 9)
    d.line((60, 350, W - 60, 350), fill=255, width=5)
    d.line((60, 368, W - 60, 368), fill=255, width=2)

    box_w, box_h = 700, 760
    s = min(box_w / motif.width, box_h / motif.height)
    m = motif.resize((round(motif.width * s), round(motif.height * s)), Image.LANCZOS)
    art.paste(255, ((W - m.width) // 2, 420 + (box_h - m.height) // 2), m)

    d.text((W / 2, 1385), name, font=font(FRAUNCES_I, 190, 400), fill=255, anchor='ms')
    d.line((60, 1480, W - 60, 1480), fill=255, width=2)
    d.line((60, 1870, W - 60, 1870), fill=255, width=2)
    tracked(d, 'SEMARANG', font(SANS, 44, 700), 1955, 14)
    return art


def coeffs(dst, src):
    """PIL perspective coefficients: maps output (dst) points back to input (src) points."""
    rows, vals = [], []
    for (x, y), (u, v) in zip(dst, src):
        rows.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); vals.append(u)
        rows.append([0, 0, 0, x, y, 1, -v * x, -v * y]); vals.append(v)
    return np.linalg.solve(np.array(rows, float), np.array(vals, float))


# ---- key out the magenta: bag pixels are neutral, so green holds the light and R/B - G the coverage
px = np.asarray(Image.open(SRC / 'concept/pack-master-front.jpg').convert('RGB'), float)
r, g, b = px[..., 0], px[..., 1], px[..., 2]
alpha = np.clip(1 - (np.minimum(r, b) - g) / 255, 0, 1)
alpha = np.clip((alpha - 0.08) / 0.86, 0, 1)
# pull the edge in by a pixel so no magenta fringe survives, then soften
am = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(0.8))
alpha = np.asarray(am, float) / 255
lum = np.where(alpha > 0.02, g / np.clip(1 - (np.minimum(r, b) - g) / 255, 0.35, 1), 0)
ref = np.median(lum[900:1900, 560:1150])
shade = lum / ref
grain = np.random.default_rng(14).normal(0, 0.012, shade.shape)
shade = shade + grain

ys, xs = np.nonzero(alpha > 0.5)
pad = 40
crop = (xs.min() - pad - 60, ys.min() - pad, xs.max() + pad + 60, ys.max() + pad)
cw, ch = crop[2] - crop[0], crop[3] - crop[1]

# ---- contact shadow from the base of the bag
base = [(418, 2290), (1296, 2290), (1296, 2312), (418, 2312)]
sh = Image.new('L', (px.shape[1], px.shape[0]), 0)
ImageDraw.Draw(sh).polygon([(x, y + 6) for x, y in base], fill=150)
soft = sh.filter(ImageFilter.GaussianBlur(16))
tight = sh.filter(ImageFilter.GaussianBlur(7))
shadow = np.clip(np.asarray(soft, float) * 0.8 + np.asarray(tight, float) * 0.7, 0, 190) / 255

motifs = {
    'arabica': ink_mask(Image.open(SRC / 'botanical-mark.jpg')),
    'robusta': ink_mask(Image.open(SRC / 'roast-stages.jpg').crop((1980, 220, 3040, 1240))),
    'special': ink_mask(Image.open(SRC / 'concept/pack-heritage.jpg')),
}
VARIANTS = {
    'arabica': ('Arabica', CREAM, GREEN),
    'robusta': ('Robusta', OLIVE, CREAM),
    'special': ('Special', GREEN, CREAM),
}
for key, (name, body, ink) in VARIANTS.items():
    art = artwork(name, motifs[key])
    big = art.transform((px.shape[1] * 2, px.shape[0] * 2), Image.PERSPECTIVE,
                        tuple(coeffs([(x * 2, y * 2) for x, y in QUAD], [(0, 0), (W, 0), (W, H), (0, H)])), Image.BICUBIC)
    mask = np.asarray(big.resize((px.shape[1], px.shape[0]), Image.LANCZOS), float)[..., None] / 255 * 0.96
    colour = np.array(body, float) * (1 - mask) + np.array(ink, float) * mask
    dark = sum(body) < 400
    s = shade[..., None]
    rgb = colour * np.clip(s, 0, 1.0) ** (1.9 if dark else 1.5)
    # dark papers read volume through their highlights, pale papers through their shadows
    rgb = rgb + (70 if dark else 90) * np.clip(s - (0.93 if dark else 1.0), 0, 0.2)
    rgb = np.clip(rgb, 0, 255)

    a = alpha + shadow * (1 - alpha)
    out = (rgb * alpha[..., None] + np.array((2, 22, 19), float) * (shadow * (1 - alpha))[..., None]) / np.clip(a[..., None], 1e-4, 1)
    img = Image.fromarray(np.dstack([np.clip(out, 0, 255), a * 255]).astype(np.uint8), 'RGBA').crop(crop)
    for h in (760, 1400):
        img.resize((round(cw * h / ch), h), Image.LANCZOS).save(OUT / f'{key}-{h}.webp', quality=84, alpha_quality=90, method=6)
    print(key, img.size)

# where the live product name goes, as fractions of the exported image
x0, y0, x1, y1 = NAME_BOX
geometry = {
    'width': int(round(cw * 1400 / ch)), 'height': 1400,
    'name': {
        'left': round((QUAD[0][0] + x0 * SCALE - crop[0]) / cw, 5),
        'top': round((TOP + y0 * SCALE - crop[1]) / ch, 5),
        'width': round((x1 - x0) * SCALE / cw, 5),
        'height': round((y1 - y0) * SCALE / ch, 5),
    },
}
geometry = json.loads(json.dumps(geometry, default=float))
(OUT / 'geometry.json').write_text(json.dumps(geometry, indent=2) + '\n')
print(geometry)
