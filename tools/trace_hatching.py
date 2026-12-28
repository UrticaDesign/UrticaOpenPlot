# tools/trace_hatching.py
# Sporer pennestrøkene i skraveringsprøvene til Charles D. Maginnis («Pen Drawing», 1903, fig. 12) og skriver
# core/handStrokes.js. Hvert strøk er midtlinjen i ett ekte pennestrøk, og rekkene har de ekte avstandene mellom strøkene.
# Bruk: python3 -I tools/trace_hatching.py <skann av blad 0044 i full størrelse> core/handStrokes.js [kontrollbilde.png]
import json
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from skimage.morphology import remove_small_objects, skeletonize

# Prøvene i det dreide bladet, i andeler av bredde og høyde
SWATCHES = {
    'A': (0.205, 0.218, 0.362, 0.535), 'B': (0.385, 0.222, 0.520, 0.503),
    'E': (0.212, 0.545, 0.368, 0.830), 'H': (0.678, 0.580, 0.780, 0.840),
    'G': (0.548, 0.570, 0.663, 0.835),
}
# Vanlig lengde på et strøk i hver prøve, i punkter i skannet
LENGTH = {'A': 130, 'B': 122, 'E': 100, 'H': 88, 'G': 72}
UP = 3


def neighbours(p, pts):
    y, x = p
    return [q for q in ((y + a, x + b) for a in (-1, 0, 1) for b in (-1, 0, 1) if a or b) if q in pts]


def strokes_of(ink):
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
                        if d > 3 * UP:
                            continue
                        k = min(9 * UP, len(a) - 1, len(b) - 1)
                        u, v = a[-1] - a[-1 - k], b[k] - b[0]
                        c = u @ v / (np.hypot(*u) * np.hypot(*v) + 1e-9)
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


def main(scan, out, check=None):
    page = Image.open(scan).convert('L').rotate(-90, expand=True)
    W, H = page.size
    data = {}
    sheet = Image.new('RGB', (1, 1))
    drawn = []
    for name, (x0, y0, x1, y1) in SWATCHES.items():
        crop = page.crop((int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H)))
        crop = crop.resize((crop.width * UP, crop.height * UP), Image.LANCZOS)
        g = np.asarray(crop, float)
        paper = nd.percentile_filter(g[::6, ::6], 80, size=25)
        paper = nd.zoom(paper, (g.shape[0] / paper.shape[0], g.shape[1] / paper.shape[1]), order=1)
        ink = remove_small_objects(nd.gaussian_filter(g, 1) < paper * 0.62, max_size=30 * UP)
        raw = [q for p in strokes_of(ink) for q in split(p, LENGTH[name] * UP * 0.9) if np.hypot(*(q[-1] - q[0])) > 0.4 * LENGTH[name] * UP]
        # Hovedretningen i prøven legges loddrett, og strøkene leses ovenfra og ned
        d = np.array([p[-1] - p[0] for p in raw])
        d *= np.where(d[:, 1:] < 0, -1, 1)
        th = np.median(np.arctan2(d[:, 1], d[:, 0]))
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
            ok = [k for k in np.nonzero((du > 1.2 * UP) & (np.abs(dv) < 0.45 * np.minimum(ln, ln[i])) & (du < 24 * UP))[0] if k not in used]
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
        data[name] = []
        for r in rows:
            v0 = np.median(mid[r, 1])
            line = []
            for k, i in enumerate(r):
                du = (mid[i, 0] - mid[r[k - 1], 0]) / unit if k else 1
                q = (items[i][1] - [mid[i, 0], v0]) / unit
                line.append([round(float(du), 2), *[round(float(t), 2) for t in q.ravel()]])
            data[name].append(line)
        print(name, len(raw), 'strøk,', len(rows), 'rekker med', sum(map(len, rows)), 'strøk, avstand', round(unit / UP, 1), 'px, lengde', round(float(np.median(ln) / unit), 1))
        if check:
            im = crop.convert('RGB')
            dr = ImageDraw.Draw(im)
            col = ['#e00', '#06f', '#0a0', '#f0a', '#a50', '#0aa']
            for k, r in enumerate(rows):
                for i in r:
                    dr.line([tuple(t) for t in items[i][0]], fill=col[k % 6], width=2)
            drawn.append(im)
    if check:
        sheet = Image.new('RGB', (sum(i.width for i in drawn), max(i.height for i in drawn)), '#fff')
        x = 0
        for i in drawn:
            sheet.paste(i, (x, 0))
            x += i.width
        sheet.save(check)
    with open(out, 'w') as f:
        f.write('// core/handStrokes.js\n// Laget av tools/trace_hatching.py. Ekte pennestrøk, sporet fra skraveringsprøvene A, B, E, G og H i fig. 12 i\n')
        f.write('// Charles D. Maginnis: «Pen Drawing, an illustrated treatise» (1903), https://archive.org/details/pendrawingillust00magiuoft\n')
        f.write('// Hver rekke er strøkene slik de står ved siden av hverandre på bladet: [avstand fra forrige, x0, y0, x1, y1, …],\n// der 1 er den vanlige avstanden mellom strøkene i prøven.\n')
        f.write('export const HAND_ROWS = {\n')
        for k, rows in data.items():
            f.write(f'  {k}: [\n' + ''.join('    ' + json.dumps(r, separators=(',', ':')) + ',\n' for r in rows) + '  ],\n')
        f.write('};\n')


main(*sys.argv[1:])
