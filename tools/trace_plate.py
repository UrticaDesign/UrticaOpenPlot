#!/usr/bin/env python3
"""tools/trace_plate.py
Sporer strekene i en gammel plansje (kobberstikk eller litografi) til linjer, for «Gamle naturplansjer».
Hver strek i trykket blir én linje midt i streken, så tegningen følger originalen og ikke er stilisert.

Bruk:  python3 tools/trace_plate.py skann.jpg ut.json --crop x0,y0,x1,y1 [--light] [--low 20 --high 34]
  --crop   utsnittet med motivet, i bildepunkter i skannet
  --light  motivet er lyst på mørk bunn (Haeckels tavler); ellers mørke streker på lyst papir
  --keep   maske (PNG, hvit = behold) i samme størrelse som utsnittet
Trenger numpy, scipy, scikit-image og Pillow. Resultatet: {"w","h","lines":[[x,y,x,y,...],...]}, lengste strek først.
"""
import argparse, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage import filters, measure, morphology

N8 = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def ink_mask(rgb, light, low, high, size, keep=None, speck=40, thick=11, blur=0.8):
    a = np.asarray(rgb).astype(np.float32)
    g = a.max(axis=2) if light else a.min(axis=2)
    if light:
        g = 255 - g
    g = ndi.gaussian_filter(g, blur)
    # Hvor mye mørkere et punkt er enn omgivelsene: tynne streker står igjen, fargelagte flater forsvinner
    bg = ndi.grey_closing(g, size=(size, size))
    hat = (bg - g) * 255 / (bg + 60)  # i forhold til bunnen, så streker i mørke partier også kommer med
    ink = filters.apply_hysteresis_threshold(hat, low, high)
    if keep is not None:
        ink &= keep
    ink = morphology.remove_small_objects(ink, max_size=speck)
    # Der strekene har grodd sammen til en flekk, ville midtlinjene blitt et nett. Flekken får et omriss i stedet.
    blob = ndi.binary_opening(ink, structure=np.ones((thick, thick), bool))
    blob = morphology.remove_small_objects(blob, max_size=thick * thick * 3)
    blob = ndi.binary_dilation(blob, iterations=3) & ink
    return ink & ~blob, blob


def skeleton_paths(ink):
    sk = morphology.skeletonize(ink)
    h, w = sk.shape
    pad = np.zeros((h + 2, w + 2), bool)
    pad[1:-1, 1:-1] = sk
    deg = sum(pad[1 + dy:h + 1 + dy, 1 + dx:w + 1 + dx] for dy, dx in N8) * sk
    on = lambda y, x: 0 <= y < h and 0 <= x < w and sk[y, x]
    nb = lambda p: [(p[0] + dy, p[1] + dx) for dy, dx in N8 if on(p[0] + dy, p[1] + dx)]
    nodes = set(zip(*np.nonzero(sk & (deg != 2))))
    nodes = {(int(y), int(x)) for y, x in nodes}
    used, paths = set(), []
    edge = lambda a, b: (a, b) if a < b else (b, a)

    def walk(a, b):
        path, prev, cur = [a, b], a, b
        while cur not in nodes:
            nxt = [q for q in nb(cur) if q != prev and edge(cur, q) not in used]
            if not nxt:
                break
            nxt.sort(key=lambda q: abs(q[0] - cur[0]) + abs(q[1] - cur[1]))
            used.add(edge(cur, nxt[0]))
            prev, cur = cur, nxt[0]
            path.append(cur)
        return path

    for n in nodes:
        for q in nb(n):
            if edge(n, q) not in used:
                used.add(edge(n, q))
                paths.append(walk(n, q))
    seen = np.zeros_like(sk)
    for p in paths:
        for y, x in p:
            seen[y, x] = True
    for y, x in zip(*np.nonzero(sk & ~seen)):  # lukkede ringer uten kryss
        p = (int(y), int(x))
        if seen[p]:
            continue
        q = nb(p)
        if not q:
            continue
        used.add(edge(p, q[0]))
        path = walk(p, q[0])
        for yy, xx in path:
            seen[yy, xx] = True
        paths.append(path + [path[0]] if len(path) > 8 else path)
    return paths


def join_straight(paths, straight=-0.7):
    """I et kryss fortsetter en strek i den biten som går rettest videre."""
    def heading(i, end):
        p = paths[i]
        a = np.array(p[-1] if end else p[0], float)
        b = np.array(p[max(-len(p), -8)] if end else p[min(len(p) - 1, 7)], float)
        d = a - b
        n = np.linalg.norm(d)
        return d / n if n else d

    at = {}
    for i, p in enumerate(paths):
        at.setdefault(p[0], []).append((i, 0))
        at.setdefault(p[-1], []).append((i, 1))
    mate = {}
    for ends in at.values():
        if len(ends) < 2:
            continue
        pairs = sorted((float(np.dot(heading(*a), heading(*b))), a, b) for k, a in enumerate(ends) for b in ends[k + 1:] if a[0] != b[0])
        for c, a, b in pairs:
            if c > straight:
                break
            if a not in mate and b not in mate:
                mate[a], mate[b] = b, a
    done, out = set(), []
    for i in range(len(paths)):
        if i in done:
            continue
        # gå bakover til starten av kjeden
        cur, end = i, 0
        guard = 0
        while (cur, end) in mate and guard < len(paths):
            cur, e2 = mate[(cur, end)]
            end = 1 - e2
            guard += 1
            if cur == i:
                break
        line, first = [], True
        end = 1 - end  # vi går ut gjennom den andre enden
        while cur not in done:
            done.add(cur)
            seg = paths[cur] if end == 1 else paths[cur][::-1]
            line += seg if first else seg[1:]
            first = False
            if (cur, end) not in mate:
                break
            cur, e2 = mate[(cur, end)]
            end = 1 - e2
        out.append(line)
    return out


def outline(mask, smooth=2.0, tol=0.9, least=200):
    """Omrisset av motivet (en maske), som lukkede linjer."""
    rings = measure.find_contours(ndi.gaussian_filter(mask.astype(float), smooth), 0.5)
    return [np.round(measure.approximate_polygon(c[:, ::-1], tol)).astype(int) for c in rings if len(c) >= least]


def trace(rgb, light=False, low=20, high=34, size=15, keep=None, shortest=9, tol=0.9, speck=40, blur=0.8, thick=11):
    """Tynne streker (2–3 bildepunkter) blir hele først når bildet er forstørret til det dobbelte før sporingen:
    forstørr `rgb` og `keep` selv, og gi `blur` 1.6, `speck` rundt 120 og `thick` rundt 25."""
    ink, blob = ink_mask(rgb, light, low, high, size, keep, speck=speck, blur=blur, thick=thick)
    paths = join_straight(skeleton_paths(ink))
    rings = [[(int(round(y)), int(round(x))) for y, x in c] for c in measure.find_contours(ndi.gaussian_filter(blob.astype(float), 1.2), 0.5) if len(c) > 30]
    paths += rings
    out = []
    for p in paths:
        arr = np.array([(x, y) for y, x in p], float)
        if len(arr) < 2:
            continue
        length = float(np.hypot(*np.diff(arr, axis=0).T).sum())
        if length < shortest:
            continue
        if len(arr) > 5:  # glatter trappetrinnene fra bildepunktene
            k = np.ones(5) / 5
            sm = arr.copy()
            sm[2:-2, 0] = np.convolve(arr[:, 0], k, 'valid')
            sm[2:-2, 1] = np.convolve(arr[:, 1], k, 'valid')
            arr = sm
        out.append((length, np.round(measure.approximate_polygon(arr, tol)).astype(int)))
    out.sort(key=lambda t: -t[0])
    return [s for _, s in out]


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('scan')
    ap.add_argument('out')
    ap.add_argument('--crop')
    ap.add_argument('--light', action='store_true')
    ap.add_argument('--low', type=float, default=20)
    ap.add_argument('--high', type=float, default=34)
    ap.add_argument('--size', type=int, default=15)
    ap.add_argument('--keep')
    ap.add_argument('--shortest', type=float, default=9)
    a = ap.parse_args()
    im = Image.open(a.scan).convert('RGB')
    if a.crop:
        im = im.crop(tuple(int(v) for v in a.crop.split(',')))
    keep = np.asarray(Image.open(a.keep).convert('L').resize(im.size)) > 127 if a.keep else None
    lines = trace(im, a.light, a.low, a.high, a.size, keep, a.shortest)
    json.dump({'w': im.width, 'h': im.height, 'lines': [s.flatten().tolist() for s in lines]}, open(a.out, 'w'), separators=(',', ':'))
    print(len(lines), 'streker,', sum(len(s) for s in lines), 'punkter')
