#!/usr/bin/env python3
"""Tar bort flekker fra papiret i en sporet tegning (core/plantPlates/<id>.js fra tools/trace_plants.py).

En strek blir stående når gruppen den hører til (streker som møtes) er lang, eller når den ligger inne i eller
like ved motivet. Løse småstreker ute på det tomme papiret tas bort. Ingen strek flyttes eller legges til.
Filen får også `outline`: omrisset av formen strekene fyller i originalen, til valget «Bare omriss».
(Urtica 29. des. 2026 om plantene fra Flora Danica: «mye støy i bakgrunnen».)

Bruk: python3 tools/clean_plate.py core/plantPlates/anemoneNemorosaFD.js [flere filer]
"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from skimage import measure

LONG = 0.02   # en gruppe regnes som en del av motivet når strekene i den til sammen er så lange (andel av lengste side)
NEAR = 0.004  # så nær motivet kan en løs småstrek ligge og fortsatt høre med
CLOSE = 0.0022  # hull og mellomrom mellom streker som er smalere enn to slike, regnes som fylt (andel av lengste side)
SHORT = 0.03  # omriss kortere enn dette er småhull i skraveringen og tas ikke med
MARK = '// Flekker fra papiret er tatt bort med tools/clean_plate.py: løse småstreker som ligger utenfor motivet.\n'


def outline(lines, w, h):
    """Omrisset av formen strekene fyller: flaten lukkes over mellomrommene i skraveringen, og kanten følges."""
    side, k = max(w, h), 2
    im = Image.new('L', (w // k + 8, h // k + 8), 0)
    dr = ImageDraw.Draw(im)
    for s in lines:
        dr.line([v / k + 4 for v in s], fill=255, width=2)
    r = CLOSE * side / k
    body = ndimage.distance_transform_edt(np.array(im) == 0) <= r
    body = ndimage.distance_transform_edt(body) > r
    soft = ndimage.gaussian_filter(body.astype(float), 2.5)
    out = []
    for c in measure.find_contours(soft, 0.5):
        if np.hypot(*np.diff(c, axis=0).T).sum() * k < SHORT * side:
            continue
        c = measure.approximate_polygon(c, 0.5)
        out.append([int(round((v - 4) * k)) for y, x in c for v in (x, y)])
    return sorted(out, key=len, reverse=True)


def clean(d):
    w, h = d['w'], d['h']
    side = max(w, h)
    lines, groups = d['lines'], d['groups']
    own = [float(np.hypot(*np.diff(np.array(s, float).reshape(-1, 2), axis=0).T).sum()) for s in lines]
    total = {}
    for g, o in zip(groups, own):
        total[g] = total.get(g, 0) + o
    big = [total[g] >= LONG * side for g in groups]
    k = 4  # masken tegnes i fjerdedels størrelse
    im = Image.new('L', (w // k + 1, h // k + 1), 0)
    dr = ImageDraw.Draw(im)
    for s, b in zip(lines, big):
        if b:
            dr.line([v / k for v in s], fill=255, width=1)
    near = ndimage.distance_transform_edt(np.array(im) == 0) <= NEAR * side / k
    keep = []
    for s, b in zip(lines, big):
        m = (len(s) // 4) * 2
        keep.append(b or bool(near[min(near.shape[0] - 1, int(s[m + 1] / k)), min(near.shape[1] - 1, int(s[m] / k))]))
    kept_lines = [s for s, kp in zip(lines, keep) if kp]
    new = {}
    for i, kp in enumerate(keep):
        if kp:
            new[i] = len(new)
    ids = {}
    move = lambda rows: [r[:4] + [new[r[4]], new[r[5]]] + r[6:] for r in rows if r[4] in new and r[5] in new]
    return {'w': w, 'h': h, 'lines': kept_lines,
            'groups': [ids.setdefault(g, len(ids)) for g, kp in zip(groups, keep) if kp],
            'joins': move(d['joins']), 'near': move(d['near']), 'outline': outline(kept_lines, w, h)}, len(lines) - len(new)


for path in sys.argv[1:]:
    text = open(path, encoding='utf-8').read()
    head, body = text.split('export default ', 1)
    d, gone = clean(json.loads(body.rstrip().rstrip(';')))
    if MARK not in head:
        head += MARK
    open(path, 'w', encoding='utf-8').write(head + 'export default ' + json.dumps(d, separators=(',', ':')) + ';\n')
    print(path.split('/')[-1], len(d['lines']), 'streker,', gone, 'flekker tatt bort')
