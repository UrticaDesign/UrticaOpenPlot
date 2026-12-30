"""Sporer dyrene og omgivelsene hver for seg. python3 build.py <mappe med skann> [dyr …] skriver <dyr>.pk3 og et bilde ved siden av originalen."""
import os
import pickle
import sys
import time

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage import measure, morphology

import trace_plate as T
from cut import cutout
from ink import L, cov, darkness, draw, mask
from paths2 import paths2
from plates import P, p


def pen_width(w, h):
    """0,3 mm på liggende A4, i bildepunkter i skannet."""
    return float(np.clip(.3 / max(min(270 / w, 190 / h), min(190 / w, 270 / h)), 1.6, 2.6))


def whiskers(M, k, fine, Z):
    """Bare streker som går samme vei som værhåret, så himmelens streker på tvers ikke følger med."""
    out = np.zeros_like(M)
    for q in P[k].get('fine', []):
        q = np.array(p(q), float) * Z
        for a, b in zip(q[:-1], q[1:]):
            v = (b - a) / np.hypot(*(b - a))
            n = 8 * Z
            line = np.zeros((2 * n + 1, 2 * n + 1), np.uint8)
            cv2.line(line, tuple(int(x) for x in n - v * n * .8), tuple(int(x) for x in n + v * n * .8), 1, 1)
            x0, y0 = np.maximum(np.minimum(a, b) - 8 * Z, 0).astype(int)
            x1, y1 = (np.maximum(a, b) + 8 * Z).astype(int)
            s = np.s_[y0:y1, x0:x1]
            out[s] |= cv2.morphologyEx(M[s].astype(np.uint8), cv2.MORPH_OPEN, line) > 0
    return ndi.binary_dilation(out, iterations=2) & M & fine


def edges(pm, animal, ground, Z, least=22):
    """Der dyret er lyst mot mørke omgivelser, er kanten bare der omgivelsenes sverte begynner. Den kanten følges som omriss."""
    out = []
    near = ndi.distance_transform_edt(~ndi.binary_dilation(animal, iterations=1))
    ink = ndi.binary_opening(ground, iterations=1)
    size = np.array(pm.shape[::-1]) - 1
    at = lambda a, q: a[tuple(np.clip(np.round(q), 0, size).astype(int).T[::-1])]
    for c in measure.find_contours(np.pad(ndi.gaussian_filter(pm.astype(float), 2 * Z), 1), .5):
        q = c[:, ::-1] - 1
        l = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]
        if l[-1] < 100 * Z:
            continue
        t = np.arange(0, l[-1], Z)
        q = np.c_[np.interp(t, l, q[:, 0]), np.interp(t, l, q[:, 1])]
        v = ndi.gaussian_filter1d(np.gradient(q, axis=0), 5, axis=0, mode='wrap')
        v /= np.hypot(*v.T)[:, None] + 1e-9
        n = np.c_[v[:, 1], -v[:, 0]]
        if at(pm, q + n * 6 * Z).mean() > at(pm, q - n * 6 * Z).mean():
            n = -n
        reach = np.arange(-7 * Z, 9 * Z)
        hit = np.array([at(ink, q + n * r) for r in reach])
        D = np.where(hit.any(0), reach[hit.argmax(0)], np.nan)
        known = ~np.isnan(D)
        # Omgivelsenes streker ligger tett nok til å vise en kant
        close = ndi.uniform_filter1d(known.astype(float), 25, mode='wrap') > .45
        if known.sum() < 30:
            continue
        D = np.interp(np.arange(len(q)), np.nonzero(known)[0], D[known])
        D = ndi.gaussian_filter1d(ndi.percentile_filter(D, 30, size=17, mode='wrap'), 5, mode='wrap')
        q = q + n * D[:, None]
        bare = ndi.binary_opening((at(near, q) > 2.2 * Z) & close, np.ones(least))
        bare = ndi.binary_dilation(ndi.binary_closing(bare, np.ones(9)), iterations=3)
        lab, m = ndi.label(bare)
        for i in range(1, m + 1):
            s = q[lab == i]
            out.append(measure.approximate_polygon(ndi.gaussian_filter1d(s, 2.5, axis=0, mode='nearest'), .3 * Z))
    return out


def rims(k, lines, Z):
    box = P[k].get('edge')
    if not box:
        return [] if box is None else lines
    x0, y0, x1, y1 = np.array(box) * Z
    out = []
    for q in lines:
        lab, n = ndi.label(((q >= (x0, y0)) & (q <= (x1, y1))).all(1))
        out += [q[lab == i] for i in range(1, n + 1) if (lab == i).sum() > 1]
    return out


def part(m, d, Z, w, clean):
    g = ndi.gaussian_filter(d, .35 * Z)
    a, rs = paths2(morphology.remove_small_objects(m, max_size=int(3 * Z * Z)), Z, w=w, d=d)
    a, rs = [np.asarray(q, float) * Z for q in a], [[np.asarray(q, float) * Z for q in r] for r in rs]
    a.sort(key=L, reverse=True)
    a, gr, j, _ = T.meet(a, g * 100, 24, snap=1.2 * Z, gap=4 * Z, cone=.8, proof=.85, far=5 * Z)
    # Løse korn i papiret er ikke streker: små øyer langt fra alt annet tas bort
    dk = [q for r in rs for q in r]
    lab, n = ndi.label(cov(m.shape, a + dk, 2 * clean[0] * Z))
    at = lambda q: lab[int(np.clip(q[0][1], 0, m.shape[0] - 1)), int(np.clip(q[0][0], 0, m.shape[1] - 1))]
    tot = np.zeros(n + 1)
    for q in a + dk:
        tot[at(q)] += L(q)
    fine = lambda q: tot[at(q)] >= clean[1] * Z
    ok = [fine(q) and L(q) > 1.5 * Z for q in a]
    new = np.cumsum(ok) - 1
    ids = {}
    return dict(lines=[q for q, o in zip(a, ok) if o], groups=[ids.setdefault(x, len(ids)) for x, o in zip(gr, ok) if o],
                joins=[(*[int(round(v)) for v in t[:4]], int(new[t[4]]), int(new[t[5]])) for t in j if ok[t[4]] and ok[t[5]]],
                dark=[[q for q in r if fine(q)] for r in rs])


def build(k, scans, Z=3):
    t0 = time.time()
    im, e, fine = cutout(k, scans)
    w = P[k].get('pen') or pen_width(*im.size)
    M, d = mask(im, Z, **{'deep': 0, 'line': 3.5, **P[k].get('ink', {})})
    big = lambda a: np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize(M.shape[::-1], Image.BICUBIC)) > 127
    pm, hairs = big(e), whiskers(M, k, big(fine), Z)
    # Omgivelsenes streker som bare streifer kanten, hører ikke til dyret
    bm = M & pm
    lab, n = ndi.label(bm)
    inner = ndi.binary_erosion(pm, iterations=3 * Z)
    keep = np.bincount(lab[inner], minlength=n + 1) > 0
    size = np.bincount(lab.ravel(), minlength=n + 1)
    slim = np.bincount(lab[~pm | (ndi.binary_dilation(M & ~pm, iterations=2) & bm)], minlength=n + 1) > 0
    bad = slim & ~keep & (size < 60 * Z * Z)
    bad[0] = False
    bm &= ~bad[lab]
    bm |= hairs
    if P[k].get('keep'):
        free = np.zeros(M.shape, np.uint8)
        cv2.fillPoly(free, [np.array(P[k]['keep']) * Z], 1)
        bm |= M & (free > 0)
    D = dict(w=im.width * Z, h=im.height * Z, penPx=round(w * Z, 2), outline=rims(k, edges(pm, bm, M & ~bm, Z), Z), animal=part(bm, d, Z, w, (9, 25)), ground=part(M & ~bm, d, Z, w, (9, 70)))
    pickle.dump((im.size, Z, D), open(f'{scans}/{k}.pk3', 'wb'))
    fl = lambda x: [np.asarray(q) / Z for q in x['lines'] + [q for r in x['dark'] for q in r]]
    al = fl(D['animal']) + [q / Z for q in D['outline']]
    g = ndi.gaussian_filter(d, .35 * Z)
    ink = (g > .45) & pm
    c = cov(M.shape, [q * Z for q in al], (w + 1.6) * Z)
    print(k, 'penn %.2f' % w, [len(D[x]['lines']) for x in ('animal', 'ground')], [len(r) for r in D['animal']['dark']], 'omriss', len(D['outline']), 'forbindelser', len(D['animal']['joins']),
          'uten strek %.2f %%' % (100 * (ink & ~c).sum() / ink.sum()), '%.0f s' % (time.time() - t0), flush=True)
    im.save(f'{scans}/{k}_o.png')
    draw(im.size, al, w, 3, 1).save(f'{scans}/{k}_a.png')
    draw(im.size, al + fl(D['ground']), w, 3, 1).save(f'{scans}/{k}_d.png')


if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    from functools import partial
    with ProcessPoolExecutor(4) as x:
        list(x.map(partial(build, scans=os.path.abspath(sys.argv[1])), sys.argv[2:] or list(P)))
