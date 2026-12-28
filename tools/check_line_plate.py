"""Måler hvor mye av blekket i skanningen som ingen sporet strek dekker, og lager et bilde der det som mangler, er rødt.
Bruk: python3 -I tools/check_line_plate.py side.jpg x0 y0 x1 y1 plate.json ut.png [INV] [blekkgrense 0.08]
plate.json: {"lines": [[x, y, x, y, ...], ...]} i halve piksler i utsnittet (samme tall som i core/carvingPlates/<id>.js).
x0 = -1: utsnittet finnes ved å legge strekene over siden der de passer best.
Blekket måles med en lavere grense enn sporingen bruker, så tynne streker som sporingen hoppet over, også teller.
Trenger numpy, scipy, scikit-image og Pillow."""
import sys, json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi, signal
from skimage import filters, morphology

src, x0, y0, x1, y1, pj, out = sys.argv[1], *map(int, sys.argv[2:6]), sys.argv[6], sys.argv[7]
rest = sys.argv[8:]
thr = next((float(a) for a in rest if a.replace('.', '').isdigit()), 0.08)
d = json.load(open(pj)); W, H = d['w'] // 2, d['h'] // 2
page = Image.open(src).convert('L')

def raster(scale, w, h, width):
    im = Image.new('L', (w, h), 0); dr = ImageDraw.Draw(im)
    for l in d['lines'] + (d.get('dark') or [[]])[0]:
        dr.line([(l[i] / 2 * scale, l[i + 1] / 2 * scale) for i in range(0, len(l), 2)], fill=255, width=width)
    return np.asarray(im) > 0

if x0 < 0:  # finn utsnittet
    s = 0.25
    g = np.asarray(page.resize((int(page.width * s), int(page.height * s))), dtype=np.float32) / 255
    if 'INV' in rest: g = 1 - g
    dark = (ndi.median_filter(g, 15) - g).clip(0)
    t = raster(s, int(W * s) + 1, int(H * s) + 1, 2).astype(np.float32)
    c = signal.fftconvolve(dark, t[::-1, ::-1], mode='valid')
    iy, ix = np.unravel_index(np.argmax(c), c.shape)
    x0, y0 = int(ix / s), int(iy / s); x1, y1 = x0 + W, y0 + H
    best = (-1, x0, y0)
    gf = np.asarray(page, dtype=np.float32) / 255
    if 'INV' in rest: gf = 1 - gf
    tf = raster(1, W, H, 2)
    for dy in range(-6, 7):
        for dx in range(-6, 7):
            if y0 + dy < 0 or x0 + dx < 0: continue
            v = (1 - gf[y0 + dy:y0 + dy + H, x0 + dx:x0 + dx + W])[tf[:gf.shape[0] - y0 - dy, :gf.shape[1] - x0 - dx]].sum() if True else 0
            if v > best[0]: best = (v, x0 + dx, y0 + dy)
    _, x0, y0 = best; x1, y1 = x0 + W, y0 + H
    print('utsnitt', x0, y0, x1, y1)

Z = 3
im = page.crop((x0, y0, x1, y1)); im = im.resize((im.width * Z, im.height * Z), Image.BICUBIC)
g = filters.gaussian(np.asarray(im, dtype=np.float32) / 255, 0.6)
if 'INV' in rest: g = 1 - g
small = g[::6, ::6]
bg = ndi.zoom(ndi.median_filter(small, 25), 6, order=1)[:g.shape[0], :g.shape[1]]
bg = np.pad(bg, ((0, g.shape[0] - bg.shape[0]), (0, g.shape[1] - bg.shape[1])), mode='edge')
bg = np.maximum(bg, np.percentile(g, 70))
ink = morphology.remove_small_objects(g < bg - thr, max_size=12)
lines = raster(Z, g.shape[1], g.shape[0], 1)
dist = ndi.distance_transform_edt(~lines)
half = ndi.maximum_filter(ndi.distance_transform_edt(ink), size=15)  # halve strekbredden der pikselen ligger
missed = ink & (dist > half + 4)
missed = morphology.remove_small_objects(missed, max_size=20)
pct = 100 * missed.sum() / max(1, ink.sum())
# Brede svarte flater som bare har fått én midtlinje
wide = ink & (ndi.distance_transform_edt(ink) > 9)
print(f'blekk uten strek: {pct:.1f} %   brede svarte flater: {100 * wide.sum() / max(1, ink.sum()):.1f} % av blekket   streker: {len(d["lines"])}')
rgb = np.stack([np.where(ink, 200, 255)] * 3, -1).astype(np.uint8)
rgb[lines] = (0, 0, 0); rgb[missed] = (230, 30, 30)
Image.fromarray(rgb).save(out)
