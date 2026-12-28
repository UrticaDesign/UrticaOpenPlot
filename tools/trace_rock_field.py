"""Sporer svarte figurer på skravert bunn (Montelius' felt) til lukkede omriss, én gruppe per figur.
Bruk: python3 -I trace_field.py side.jpg x0 y0 x1 y1 ut.json"""
import sys, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage import measure, morphology
src, x0, y0, x1, y1, out = sys.argv[1], *map(int, sys.argv[2:6]), sys.argv[6]
g = np.asarray(Image.open(src).convert('L').crop((x0, y0, x1, y1)), dtype=np.float32) / 255
g = ndi.zoom(g, 2, order=1)                                    # dobbel størrelse, så tynne streker tåler åpningen
# Skraveringen i bunnen er korte, løse streker; figurene er sammenhengende svart. En liten åpning kutter
# hårfine broer, og så beholdes bare sammenhengende svart av en viss størrelse. Slik overlever tynne streker
# (solstråler, gevir, årer) når de henger sammen med en figur eller er lange nok selv.
TH = float(sys.argv[7]) if len(sys.argv) > 7 else 0.42
dark = morphology.opening(g < TH, morphology.disk(1))
solid = morphology.remove_small_objects(dark, max_size=int(sys.argv[8]) if len(sys.argv) > 8 else 420)
soft = ndi.gaussian_filter(solid.astype(np.float32), 1.5)
lab, n = ndi.label(ndi.binary_dilation(solid, iterations=12))  # deler som nesten henger sammen = én figur
figs = {}
for c in measure.find_contours(np.pad(soft, 2), 0.5):
    c = c - 2
    area = 0.5 * abs(np.dot(c[:, 1], np.roll(c[:, 0], 1)) - np.dot(c[:, 0], np.roll(c[:, 1], 1)))
    if area < 160: continue
    yy, xx = int(np.clip(c[0, 0], 0, g.shape[0] - 1)), int(np.clip(c[0, 1], 0, g.shape[1] - 1))
    k = int(lab[yy, xx]) or int(lab[max(0, yy - 5):yy + 6, max(0, xx - 5):xx + 6].max())
    c = measure.approximate_polygon(c, 0.9) / 2
    figs.setdefault(k, []).append([[round(float(x), 1), round(float(y), 1)] for y, x in c])
res = []
for k, rings in figs.items():
    xs = [p[0] for r in rings for p in r]; ys = [p[1] for r in rings for p in r]
    res.append({'box': [min(xs), min(ys), max(xs), max(ys)], 'rings': sorted(rings, key=len, reverse=True)})
res.sort(key=lambda f: -(f['box'][2] - f['box'][0]) * (f['box'][3] - f['box'][1]))
json.dump({'w': x1 - x0, 'h': y1 - y0, 'figs': res}, open(out, 'w'))
print(len(res), 'figurer', sum(len(r) for f in res for r in f['rings']), 'punkter')
