# tools/trace_hatching.py
# Sporer pennestrøkene i skraveringsprøver fra to bøker og skriver core/handStrokes.js. Hvert strøk er midtlinjen i ett
# ekte pennestrøk, og rekkene har de ekte avstandene mellom strøkene. Prikkene er de ekte prikkene i «Spatter».
#   Charles D. Maginnis: «Pen Drawing» (1903), blad 0041 (fig. 10) og 0044 (fig. 12), pendrawingillust00magiuoft
#   Walter Crane: «Line and Form» (1900), blad 0094, 0104, 0241 og 0267, lineandform00cran
# Bruk: python3 -I tools/trace_hatching.py <mappe med skann i full størrelse: 0044.jpg …> core/handStrokes.js [kontrollbilde.png]
import json
import sys
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from skimage.morphology import remove_small_objects, skeletonize

# Prøvene: [skann, omriss i punkter i det dreide bladet, vanlig lengde på et strøk, største brudd i blekket som er samme strøk]
def box(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def part(x0, y0, x1, y1):
    """Prøve hos Maginnis, i andeler av det dreide bladet."""
    return (x0, y0, x1, y1)


SAMPLES = {
    'A': ['0044', part(0.205, 0.218, 0.362, 0.535), 130, 3],
    'B': ['0044', part(0.385, 0.222, 0.520, 0.503), 122, 3],
    'C': ['0044', part(0.557, 0.240, 0.656, 0.495), 106, 3],
    'D': ['0044', part(0.700, 0.250, 0.798, 0.405), 210, 3],
    'E': ['0044', part(0.212, 0.545, 0.368, 0.830), 100, 3],
    'G': ['0044', part(0.548, 0.570, 0.663, 0.835), 72, 3],
    'H': ['0044', part(0.678, 0.580, 0.780, 0.840), 88, 3],
    'K': ['0094', [(1426, 912), (1728, 856), (1728, 1222), (1426, 1322)], 300, 3],
    'R': ['0104', [(255, 1800), (388, 1800), (396, 1940), (416, 2030), (455, 2100), (505, 2180), (560, 2235), (590, 2362), (255, 2362)], 170, 3],
    'F': ['0241', [(1236, 1390), (1410, 1350), (1410, 1900), (1240, 1900)], 160, 5],
    'V': ['0267', box(2052, 272, 2400, 716), 440, 16],
}
# «Spatter» i fig. 10, i andeler av det dreide bladet 0041
DOTS = (0.192, 0.546, 0.408, 0.734)
UP = 3


def neighbours(p, pts):
    y, x = p
    return [q for q in ((y + a, x + b) for a in (-1, 0, 1) for b in (-1, 0, 1) if a or b) if q in pts]


def strokes_of(ink, gap=3):
    """Midtlinjene, delt i kryss og satt sammen igjen der strøket går rett fram."""
    sk = skeletonize(ink)
    pts = set(zip(*map(list, np.nonzero(sk))))
    pts = {(int(a), int(b)) for a, b in pts}
    nodes = {p for p in pts if len(neighbours(p, pts)) != 2}
    seen, parts = set(), []
    for n in nodes:
        for q in neighbours(n, pts):
            if (n, q) in seen:
                continue
            path = [n, q]
            seen.add((n, q))
            while path[-1] not in nodes:
                nx = [r for r in neighbours(path[-1], pts) if r != path[-2] and r not in path[-4:]]
                if not nx:
                    break
                path.append(nx[0])
            seen.add((path[-1], path[-2]))
            parts.append(np.array(path, float)[:, ::-1])
    long = [p for p in parts if len(p) > 5 * UP / 2]
    # Sett sammen deler som møtes i et kryss og fortsetter i samme retning
    merged = True
    while merged:
        merged = False
        best = None
        for i in range(len(long)):
            for j in range(i + 1, len(long)):
                for ei in (0, 1):
                    for ej in (0, 1):
                        a = long[i] if ei else long[i][::-1]
                        b = long[j] if not ej else long[j][::-1]
                        d = np.hypot(*(a[-1] - b[0]))
                        if d > gap * UP:
                            continue
                        k = min(max(9, gap) * UP, len(a) - 1, len(b) - 1)
                        u, v = a[-1] - a[-1 - k], b[k] - b[0]
                        c = u @ v / (np.hypot(*u) * np.hypot(*v) + 1e-9)
                        w = b[0] - a[-1]
                        if d > 3 * UP and min(w @ u / np.hypot(*u), w @ v / np.hypot(*v)) < 0.95 * d:
                            continue
                        if c > 0.965 and (best is None or c > best[0]):
                            best = (c, i, j, np.vstack([a, b]))
        if best:
            _, i, j, m = best
            long = [q for k, q in enumerate(long) if k not in (i, j)] + [m]
            merged = True
    return long


def split(p, typical):
    """Strøk fra to rekker som så vidt berører hverandre, deles der retningen brytes mest."""
    n = round(len(p) / typical)
    if len(p) < 1.45 * typical or n < 2:
        return [p]
    k = 5 * UP
    want = len(p) / n
    best = None
    for i in range(int(want * 0.65), int(min(want * 1.35, len(p) - 0.5 * typical))):
        u, v = p[i] - p[i - k], p[min(i + k, len(p) - 1)] - p[i]
        bend = 1 - u @ v / (np.hypot(*u) * np.hypot(*v) + 1e-9)
        if best is None or bend > best[0]:
            best = (bend, i)
    i = best[1]
    return [p[:i - UP], *split(p[i + UP:], typical)]


def smooth(p, n=9):
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    k = np.linspace(0, s[-1], max(40, len(p)))
    q = np.c_[np.interp(k, s, p[:, 0]), np.interp(k, s, p[:, 1])]
    q = np.c_[nd.gaussian_filter1d(q[:, 0], 1.6 * UP, mode='nearest'), nd.gaussian_filter1d(q[:, 1], 1.6 * UP, mode='nearest')]
    return q[np.linspace(0, len(q) - 1, n).round().astype(int)]


def trace(job):
    folder, name = job
    scan, where, typical, gap = SAMPLES[name]
    page = Image.open(f'{folder}/{scan}.jpg').convert('L')
    if isinstance(where, tuple):
        page = page.rotate(-90, expand=True)
        W, H = page.size
        x0, y0, x1, y1 = [int(v * s) for v, s in zip(where, (W, H, W, H))]
        poly = box(x0, y0, x1, y1)
    else:
        poly = where
        x0, y0 = np.min(poly, 0) - 12
        x1, y1 = np.max(poly, 0) + 12
    crop = page.crop((x0, y0, x1, y1))
    crop = crop.resize((crop.width * UP, crop.height * UP), Image.LANCZOS)
    mask = Image.new('L', crop.size)
    ImageDraw.Draw(mask).polygon([((x - x0) * UP, (y - y0) * UP) for x, y in poly], fill=255)
    g = np.asarray(crop, float)
    paper = nd.percentile_filter(g[::6, ::6], 80, size=25)
    paper = nd.zoom(paper, (g.shape[0] / paper.shape[0], g.shape[1] / paper.shape[1]), order=1)
    ink = remove_small_objects(nd.gaussian_filter(g, 1) < paper * 0.62, max_size=30 * UP) & (np.asarray(mask) > 0)
    raw = [q for p in strokes_of(ink, gap) for q in split(p, typical * UP * 0.9) if np.hypot(*(q[-1] - q[0])) > 0.4 * typical * UP]
    # Hovedretningen i prøven legges loddrett, og strøkene leses ovenfra og ned
    d = np.array([p[-1] - p[0] for p in raw])
    # Linjer har ingen pil, så middelretningen finnes med dobbel vinkel
    a = np.arctan2(d[:, 1], d[:, 0])
    mean = np.arctan2(np.sin(2 * a).sum(), np.cos(2 * a).sum()) / 2 % np.pi
    th = mean + np.median((a - mean + np.pi / 2) % np.pi - np.pi / 2)
    c, s = np.cos(np.pi / 2 - th), np.sin(np.pi / 2 - th)
    R = np.array([[c, -s], [s, c]])
    items = []
    for p in raw:
        q = p @ R.T
        if q[-1, 1] < q[0, 1]:
            p, q = p[::-1], q[::-1]
        e = q[-1] - q[0]
        if abs(np.arctan2(e[0], e[1])) < 0.45:
            items.append((p, smooth(q)))
    mid = np.array([q.mean(0) for _, q in items])
    ln = np.array([q[-1, 1] - q[0, 1] for _, q in items])
    # Neste strøk i rekken: nærmest til høyre, og i omtrent samme høyde
    def after(i, used):
        du, dv = mid[:, 0] - mid[i, 0], mid[:, 1] - mid[i, 1]
        ok = [k for k in np.nonzero((du > 1.2 * UP) & (np.abs(dv) < 0.45 * np.minimum(ln, ln[i])) & (du < 34 * UP))[0] if k not in used]
        return min(ok, key=lambda k: du[k] + 0.35 * abs(dv[k])) if ok else None

    rows, used = [], set()
    for i in np.argsort(mid[:, 0]):
        row = []
        while i is not None and i not in used:
            used.add(i)
            row.append(int(i))
            i = after(i, used)
        rows.append(row)
    rows = [r for r in rows if len(r) >= 5]
    unit = np.median([mid[b, 0] - mid[a, 0] for r in rows for a, b in zip(r, r[1:])])
    data = []
    for r in rows:
        v0 = np.median(mid[r, 1])
        line = []
        for k, i in enumerate(r):
            du = (mid[i, 0] - mid[r[k - 1], 0]) / unit if k else 1
            q = (items[i][1] - [mid[i, 0], v0]) / unit
            line.append([round(float(du), 2), *[round(float(t), 2) for t in q.ravel()]])
        data.append(line)
    print(name, len(raw), 'strøk,', len(rows), 'rekker med', sum(map(len, rows)), 'strøk, avstand', round(unit / UP, 1), 'px, lengde', round(float(np.median(ln) / unit), 1))
    im = crop.convert('RGB')
    dr = ImageDraw.Draw(im)
    col = ['#e00', '#06f', '#0a0', '#f0a', '#a50', '#0aa']
    for k, r in enumerate(rows):
        for i in r:
            dr.line([tuple(t) for t in items[i][0]], fill=col[k % 6], width=2)
    return name, data, im


def dots(folder):
    """Midten og størrelsen på hver prikk, i enheter av den vanlige avstanden mellom dem."""
    page = Image.open(f'{folder}/0041.jpg').convert('L').rotate(-90, expand=True)
    W, H = page.size
    crop = page.crop(tuple(int(v * s) for v, s in zip(DOTS, (W, H, W, H))))
    crop = crop.resize((crop.width * UP, crop.height * UP), Image.LANCZOS)
    g = np.asarray(crop, float)
    lab, n = nd.label(nd.gaussian_filter(g, 0.8) < np.percentile(g, 80) * 0.72)
    size = nd.sum(np.ones_like(g), lab, range(1, n + 1))
    mid = np.array(nd.center_of_mass(np.ones_like(g), lab, range(1, n + 1)))[:, ::-1]
    keep = (size > 4 * UP) & (mid[:, 1] < g.shape[0] - 6 * UP)
    mid, size = mid[keep], size[keep]
    unit = np.sqrt(g.size / len(mid))
    im = crop.convert('RGB')
    dr = ImageDraw.Draw(im)
    for (x, y), a in zip(mid, size):
        r = np.sqrt(a / np.pi) + 1
        dr.ellipse((x - r, y - r, x + r, y + r), outline='#e00')
    print('prikker', len(mid), 'avstand', round(unit / UP, 1), 'px, diameter', round(float(np.median(2 * np.sqrt(size / np.pi))) / UP, 1))
    out = [[round(float(x / unit), 2), round(float(y / unit), 2), round(float(2 * np.sqrt(a / np.pi) / unit), 2)] for (x, y), a in zip(mid, size)]
    # Kanten tas bort, for der er prikker kuttet av rammen, og bladet skal legges ved siden av seg selv
    m = 1.2
    w, h = g.shape[1] / unit - 2 * m, g.shape[0] / unit - 2 * m
    out = [[round(x - m, 2), round(y - m, 2), d] for x, y, d in out if 0 <= x - m < w and 0 <= y - m < h]
    return {'w': round(w, 2), 'h': round(h, 2), 'at': out}, im


def main(folder, out, check=None):
    with Pool() as pool:
        done = pool.map(trace, [(folder, name) for name in SAMPLES], chunksize=1)
    data = {name: rows for name, rows, _ in done}
    spatter, im = dots(folder)
    drawn = [i for _, _, i in done] + [im]
    if check:
        sheet = Image.new('RGB', (sum(i.width for i in drawn), max(i.height for i in drawn)), '#fff')
        x = 0
        for i in drawn:
            sheet.paste(i, (x, 0))
            x += i.width
        sheet.save(check)
    with open(out, 'w') as f:
        f.write('// core/handStrokes.js\n// Laget av tools/trace_hatching.py. Ekte pennestrøk, sporet fra:\n')
        f.write('// A, B, C, D, E, G og H: fig. 12, og prikkene: fig. 10, i Charles D. Maginnis: «Pen Drawing, an illustrated treatise»\n')
        f.write('// (1903), https://archive.org/details/pendrawingillust00magiuoft\n')
        f.write('// K, R, F og V: s. 74, 84, 221 og bladet om billedvev i Walter Crane: «Line and Form» (1900), https://archive.org/details/lineandform00cran\n')
        f.write('// Hver rekke er strøkene slik de står ved siden av hverandre på bladet: [avstand fra forrige, x0, y0, x1, y1, …],\n// der 1 er den vanlige avstanden mellom strøkene i prøven.\n')
        f.write('export const HAND_ROWS = {\n')
        for k, rows in data.items():
            f.write(f'  {k}: [\n' + ''.join('    ' + json.dumps(r, separators=(',', ':')) + ',\n' for r in rows) + '  ],\n')
        f.write('};\n\n// Prikkene: [x, y, diameter], der 1 er den vanlige avstanden mellom dem\n')
        f.write('export const HAND_DOTS = ' + json.dumps(spatter, separators=(',', ':')) + ';\n')



if __name__ == '__main__':
    main(*sys.argv[1:])
