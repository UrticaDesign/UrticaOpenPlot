"""Pakker sporingen av skjellene til core/shellPlates/<skjell>.js, med et lite bilde av originalen i assets/plates/shell-<skjell>.jpg.

python3 -I tools/export_shell_plates.py <mappe med rådata fra build_shell_plates.py> <mappe med skannene> [skjell,skjell …]

Tallene er tredeler av et bildepunkt i skannet, så avrundingen ikke synes. Hver strek får nummeret til gruppen den hører
til (streker som møtes), og et hull mellom to streker får en forbindelse bare der skannet viser blekk hele veien.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from scipy import ndimage as ndi  # noqa: E402
from scipy.sparse import coo_matrix  # noqa: E402
from scipy.sparse.csgraph import connected_components  # noqa: E402
from scipy.spatial import cKDTree  # noqa: E402
from skimage.measure import approximate_polygon, find_contours  # noqa: E402
from build_plates import pack  # noqa: E402
from build_shell_plates import B  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
Z = 3  # deler per bildepunkt


def dense(q):
    """Punkter langs streken med høyst et halvt bildepunkt mellom."""
    out = [q[:1]]
    for a, b in zip(q[:-1], q[1:]):
        n = max(1, int(np.ceil(np.hypot(*(b - a)) / 0.5)))
        out.append(a + (b - a) * np.arange(1, n + 1)[:, None] / n)
    return np.vstack(out)


def meetings(lines, im, touch=1.6, reach=5.0, straight=0.85, ink=0.1):
    """Gruppen til hver strek, og forbindelsene (x, y, x, y, strek, strek) over små hull med blekk."""
    pts = [dense(q) for q in lines]
    owner = np.repeat(np.arange(len(pts)), [len(p) for p in pts])
    every = np.vstack(pts)
    tree = cKDTree(every)
    rgb = np.asarray(im.convert('L'), float) / 255
    paper = ndi.gaussian_filter(ndi.maximum_filter(rgb, 15), 15)
    dark = np.clip(paper - rgb, 0, 1)
    pairs, gaps = [], []
    for i, q in enumerate(lines):
        for e, back in ((q[0], q[min(3, len(q) - 1)]), (q[-1], q[max(0, len(q) - 4)])):
            near = tree.query_ball_point(e, reach)
            near = np.array([k for k in near if owner[k] != i], int)
            if not len(near):
                continue
            off = every[near] - e
            far = np.hypot(*off.T)
            if far.min() <= touch:
                pairs += [(i, owner[k]) for k in near[far <= touch]]
                continue
            way = e - back
            way = way / max(np.hypot(*way), 1e-9)
            ok = off @ way / far >= straight
            if not ok.any():
                continue
            k = np.argmin(np.where(ok, far, np.inf))
            line = e + off[k] * np.linspace(0, 1, 9)[:, None]
            if ndi.map_coordinates(dark, line.T[::-1], order=1, mode='nearest').min() >= ink:
                gaps.append((*e, *every[near[k]], i, int(owner[near[k]])))
                pairs.append((i, owner[near[k]]))
    n = len(lines)
    a = np.array(pairs or [(0, 0)])
    _, group = connected_components(coo_matrix((np.ones(len(a)), a.T), shape=(n, n)), directed=False)
    return group.tolist(), gaps


def silhouette(lines, w, h, near=9):
    """Kanten rundt hele skjellet, der de ytterste strekene slutter. Den trengs når mange av strekene er tatt bort."""
    pad = 3 * near
    ink = np.zeros((h + 2 * pad, w + 2 * pad), bool)
    x, y = np.round(np.vstack([dense(q) for q in lines])).astype(int).T + pad
    ok = (x >= 0) & (y >= 0) & (x < ink.shape[1]) & (y < ink.shape[0])
    ink[y[ok], x[ok]] = True
    grown = ndi.binary_fill_holes(ndi.distance_transform_edt(~ink) <= near)
    solid = ndi.binary_fill_holes(ndi.distance_transform_edt(grown) > near - 0.5)
    solid = ndi.distance_transform_edt(~(ndi.distance_transform_edt(solid) > 5)) <= 5  # uten løse trevler på kanten
    names, n = ndi.label(solid)
    solid = names == 1 + np.argmax(ndi.sum(solid, names, range(1, n + 1)))
    ring = max(find_contours(ndi.gaussian_filter(solid.astype(float), 2), 0.5), key=len)
    return ring[:, ::-1] - pad


def flat(q, tol):
    q = approximate_polygon(q, tol)
    return np.round(q * Z).astype(int).ravel().tolist()


def export(raw, scans, key):
    d = json.load(open(f'{raw}/{key}.json'))
    page, box = B[key]
    im = Image.open(f'{scans}/p{page}.jpg').convert('RGB').crop(box)
    lines = [np.asarray(q, float) for q in d['lines'] if len(q) > 1]
    groups, joins = meetings(lines, im)
    dark = [r for r in ([np.asarray(q, float) for q in g] for g in d['dark']) if r]
    edge = silhouette(lines + dark[0], d['w'], d['h'])
    data = dict(w=d['w'] * Z, h=d['h'] * Z, penPx=round(d.get('penPx', 1.8) * Z, 1), outline=pack([flat(edge, 0.5)]),
                lines=pack([flat(q, 0.18) for q in lines]), groups=pack([groups + [0] * (len(groups) % 2)]),
                joins=pack([[int(round(v * Z)) for v in j[:4]] for j in joins]), ends=pack([[v for j in joins for v in j[4:]]]),
                dark=[pack([flat(q, 0.25) for q in r]) for r in dark])
    path = f'{ROOT}/core/shellPlates/{key}.js'
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w') as f:
        f.write(f'// Laget av tools/export_shell_plates.py\nexport default {json.dumps(data, separators=(",", ":"))};\n')
    im.thumbnail((900, 900), Image.LANCZOS)
    im.save(f'{ROOT}/assets/plates/shell-{key}.jpg', quality=62)
    print(key, os.path.getsize(path) // 1000, 'kB', len(lines), 'streker', len(set(groups)), 'grupper', len(joins), 'forbindelser', flush=True)


if __name__ == '__main__':
    keys = sys.argv[3].split(',') if len(sys.argv) > 3 else [k for k in B if os.path.exists(f'{sys.argv[1]}/{k}.json')]
    for k in keys:
        export(sys.argv[1], sys.argv[2], k)
