"""Sporer dyrene. python3 tools/insects/trace.py <mappe med skann, <bok>_<blad>.jpg> [dyr …] skriver <dyr>.pk3 og bilder ved siden av originalen (<dyr>_o.png og <dyr>_a.png)."""
import os
import pickle
import shutil
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage import graph

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / 'mammals')]
import wash  # noqa: E402
import build  # noqa: E402
from build import part  # noqa: E402
from cut import cutout  # noqa: E402
from ink import cov, darkness, draw, mask  # noqa: E402
from plates import P  # noqa: E402


def follow(d, points):
    """Kantstreken gjennom punktene: den mørkeste veien fra det ene til det neste."""
    h, w = d.shape
    at = []
    for x, y in points:
        y0, x0 = max(y - 4, 0), max(x - 4, 0)
        s = d[y0:y + 5, x0:x + 5]
        i, j = np.unravel_index(s.argmax(), s.shape)
        at.append((min(y0 + i, h - 1), min(x0 + j, w - 1)))
    cost = np.exp(-5 * np.clip(d, 0, 1)) + .01
    out = []
    for a, b in zip(at[:-1], at[1:]):
        way, _ = graph.route_through_array(cost, a, b, fully_connected=True, geometric=True)
        out += way
    return [(x, y) for y, x in out]


def winged(k, scans, rim=2.4):
    """Utsnittet av dyret, der vingene følger sin egen kantstrek helt nøyaktig."""
    im, e, fine = cutout(k, scans)
    d = ndi.gaussian_filter(darkness(im, 1), .7)
    e = e.copy()
    inside, near = np.zeros_like(e), np.zeros_like(e)
    aways = P[k].get('away', [16] * len(P[k].get('wings', [])))
    for points, away in zip(P[k].get('wings', []), aways):
        way = follow(d, points)
        m, l = Image.new('L', im.size, 0), Image.new('L', im.size, 0)
        ImageDraw.Draw(m).polygon(way, fill=1)
        ImageDraw.Draw(m).polygon(points, fill=1)
        ImageDraw.Draw(l).line(way, fill=1)
        line = np.asarray(l) > 0
        inside |= (np.asarray(m) > 0) | (ndi.distance_transform_edt(~line) < rim)
        # Nær vingeroten er kroppen med; der fjernes ingenting
        yy, xx = np.mgrid[:im.height, :im.width]
        root = np.minimum(np.hypot(xx - way[0][0], yy - way[0][1]), np.hypot(xx - way[-1][0], yy - way[-1][1])) < 45
        near |= (ndi.distance_transform_edt(~line) < away) & ~root
    e &= ~near
    for x0, y0, x1, y1 in P[k].get('erase', []):
        e[y0:y1, x0:x1] = False
    e |= inside
    for points in P[k].get('strands', []):
        l = Image.new('L', im.size, 0)
        ImageDraw.Draw(l).line(follow(d, points), fill=1)
        e |= ndi.distance_transform_edt(~(np.asarray(l) > 0)) < 4
    return im, e, fine


build.cutout = winged


def pen_width(w, h):
    """0,3 mm på A4 i bildepunkter i skannet. Små originaler blir forstørret, så pennen er smal der, og tykke streker fylles med flere runder."""
    return float(np.clip(.3 / max(min(270 / w, 190 / h), min(190 / w, 270 / h)), .85, 2.6))


build.pen_width = pen_width


def trace(k, scans, Z=3):
    o = P[k]
    shutil.copy(f'{scans}/{o["book"]}_{o["leaf"]}.jpg', f'{scans}/{k}.jpg')
    if o.get('scene'):
        return build.build(k, scans, Z)
    t0 = time.time()
    im = Image.open(f'{scans}/{k}.jpg').convert('RGB').crop(o['box'])
    w = o.get('pen') or pen_width(*im.size)
    M, d = wash.mask(im, Z, **o['wash']) if 'wash' in o else mask(im, Z, **{'deep': 0, 'line': 3.5, **o.get('ink', {})})
    if 'wash' in o:
        d = np.clip(1 - d, 0, 1)
    keep = Image.new('L', M.shape[::-1], 0 if 'poly' in o else 1)
    pen = ImageDraw.Draw(keep)
    for q in o.get('poly', []):
        pen.polygon([(x * Z, y * Z) for x, y in q], fill=1)
    for a in o.get('erase', []):
        pen.rectangle([v * Z for v in a], fill=0)
    keep = np.asarray(keep) > 0
    M = wash.tidy(M & keep, Z, far=o.get('far', 9), whole=True)
    D = dict(w=im.width * Z, h=im.height * Z, penPx=round(w * Z, 2), outline=[], animal=part(M, d, Z, w, (9, 1)), ground=dict(lines=[], groups=[], joins=[], dark=[]))
    pickle.dump((im.size, Z, D), open(f'{scans}/{k}.pk3', 'wb'))
    al = [np.asarray(q) / Z for q in D['animal']['lines'] + [q for r in D['animal']['dark'] for q in r]]
    c = cov(M.shape, [q * Z for q in al], (w + 1.6) * Z)
    ink = (ndi.gaussian_filter(d, .35 * Z) > .45) & keep if 'wash' not in o else M
    print(k, 'penn %.2f' % w, len(D['animal']['lines']), [len(r) for r in D['animal']['dark']], 'forbindelser', len(D['animal']['joins']),
          'uten strek %.2f %%' % (100 * (ink & ~c).sum() / ink.sum()), '%.0f s' % (time.time() - t0), flush=True)
    im.save(f'{scans}/{k}_o.png')
    draw(im.size, al, w, 3, 1).save(f'{scans}/{k}_a.png')


if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    from functools import partial
    with ProcessPoolExecutor(3) as x:
        list(x.map(partial(trace, scans=os.path.abspath(sys.argv[1])), sys.argv[2:] or list(P)))
