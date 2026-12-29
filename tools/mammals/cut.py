"""Finner dyrets kant i et smalt bånd rundt håndomrisset, ut fra tone og strekretning (samme måte som tools/birds/cut.py)."""
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage import morphology

from ink import darkness
from plates import P, p


def cutout(k, scans, inside=20, outside=9):
    im = Image.open(f'{scans}/{k}.jpg').convert('RGB').crop(P[k]['box'])
    d = darkness(im, 1).astype(np.float32)
    G = lambda a, x: cv2.GaussianBlur(a.astype(np.float32), (0, 0), x)
    gx, gy = cv2.Sobel(G(d, .8), cv2.CV_32F, 1, 0), cv2.Sobel(G(d, .8), cv2.CV_32F, 0, 1)
    n = G(gx * gx + gy * gy, 3.2) + 1e-3
    a, b = G(gx * gx - gy * gy, 3.2) / n, G(2 * gx * gy, 3.2) / n
    F = np.dstack([np.clip(G(d, 2.2) * 270, 0, 255), np.clip(127 + a * 70, 0, 255), np.clip(127 + b * 70, 0, 255)]).astype(np.uint8)
    pm = Image.new('L', im.size, 0)
    pen = ImageDraw.Draw(pm)
    for q in P[k]['poly']:
        pen.polygon(q, fill=1)
    for q in P[k].get('hole', []):
        pen.polygon(q, fill=0)
    fine = Image.new('L', im.size, 0)
    for q in P[k].get('fine', []):
        ImageDraw.Draw(fine).line(p(q), fill=1, width=11, joint='curve')
    pm, fine = np.asarray(pm) > 0, np.asarray(fine) > 0
    i, o = ndi.distance_transform_edt(pm), ndi.distance_transform_edt(~pm)
    m = np.where(pm, cv2.GC_PR_FGD, cv2.GC_PR_BGD).astype(np.uint8)
    m[o > outside] = cv2.GC_BGD
    m[i > inside] = cv2.GC_FGD
    leg = pm & ~ndi.binary_dilation(ndi.binary_opening(pm[::3, ::3], morphology.disk(inside // 3)), iterations=2).repeat(3, 0).repeat(3, 1)[:pm.shape[0], :pm.shape[1]]
    m[leg] = cv2.GC_FGD
    r, c = np.zeros(pm.shape, np.float32), np.zeros(pm.shape, np.float32)
    size, (H, W) = 330, pm.shape
    # Ett snitt i hver rute, så dyrets og omgivelsenes tone sammenlignes der de møtes
    for y in range(0, H, size // 2):
        for x in range(0, W, size // 2):
            q = np.s_[y:y + size, x:x + size]
            mm = m[q].copy()
            if min(mm.shape) < 20 or not ((mm == 2) | (mm == 3)).any() or (mm == 1).sum() < 200 or (mm == 0).sum() < 200:
                v = pm[q].astype(np.float32)
            else:
                cv2.setRNGSeed(1)
                cv2.grabCut(F[q].copy(), mm, None, np.zeros((1, 65)), np.zeros((1, 65)), 3, cv2.GC_INIT_WITH_MASK)
                v = ((mm == 1) | (mm == 3)).astype(np.float32)
            h = np.outer(np.hanning(v.shape[0] + 2)[1:-1], np.hanning(v.shape[1] + 2)[1:-1]) + 1e-3
            r[q] += v * h
            c[q] += h
    e = (G(r / c, 2.6) > .5) | leg
    lab, z = ndi.label(e & (o < outside))
    sz = np.bincount(lab.ravel())
    sz[0] = 0
    e = ndi.binary_fill_holes(np.isin(lab, np.nonzero(sz > 400)[0])) & (o < outside) & (pm | e)
    gap = Image.new('L', im.size, 0)
    for q in P[k].get('hole', []):
        ImageDraw.Draw(gap).polygon(q, fill=1)
    e &= ~(np.asarray(gap) > 0)
    if P[k].get('loose'):
        free = Image.new('L', im.size, 0)
        ImageDraw.Draw(free).polygon(P[k]['loose'], fill=1)
        e |= (np.asarray(free) > 0) & (o < 12)
    return im, e, fine


if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    from functools import partial
    with ProcessPoolExecutor(4) as x:
        for k, (im, e, fine) in zip(sys.argv[2:], x.map(partial(cutout, scans=sys.argv[1]), sys.argv[2:])):
            a = np.asarray(im).copy()
            e = e | fine
            a[~e] = (a[~e] * .45 + np.array([255, 110, 110]) * .55).astype(np.uint8)
            Image.fromarray(a).save(f'{sys.argv[1]}/{k}_cut.png')
