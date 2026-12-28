"""Skriver sporingen av fuglene til core/birds/<fugl>.js, og et lite bilde av originalen til assets/plates/bird-<fugl>.jpg.

python3 tools/birds/export.py <mappe med .pk3> <mappe med skann> [fugl …]
"""
import json
import pickle
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import convolve, gaussian_filter1d

# Sider der baksidens tekst skinner så sterkt gjennom at den gir prikker i de tomme feltene
SHOW_THROUGH = {'sparrow', 'chaffinch', 'bullfinch', 'starling', 'swallow', 'woodpecker', 'crow', 'magpie'}
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from build_plates import pack  # noqa: E402

ROOT = HERE.parent.parent


def flat(line):
    return np.round(np.asarray(line)).astype(int).ravel().tolist()


def pick(part, ok, dark):
    """Bare strekene der ok er sann, og forbindelsene mellom dem."""
    new = np.cumsum(ok) - 1
    keep = lambda values: [v for v, o in zip(values, ok) if o]
    return dict(lines=keep(part['lines']), groups=keep(part['groups']), dark=[[q for q in r if dark(q)] for r in part['dark']],
                joins=[(*j[:4], int(new[j[4]]), int(new[j[5]])) for j in part['joins'] if ok[j[4]] and ok[j[5]]])


def trim(part, w, h, rim=15):
    """Uten restene av nabostreker og skygge som ligger helt inne i den ytterste kanten av utsnittet."""
    def inside(q):
        x, y = np.asarray(q).T
        return x.max() >= rim and y.max() >= rim and x.min() <= w - rim and y.min() <= h - rim
    return pick(part, [inside(q) for q in part['lines']], inside)


def specks(ground, bird, w, h, cell=180):
    """Uten løse prikker der baksidens tekst skinner gjennom papiret: korte streker som ligger nesten alene."""
    grid = np.zeros((h // cell + 3, w // cell + 3))
    def cells(q):
        return (np.asarray(q)[:, 1] // cell).astype(int) + 1, (np.asarray(q)[:, 0] // cell).astype(int) + 1
    long = lambda q: np.hypot(*np.diff(np.asarray(q, float), axis=0).T).sum()
    everything = [q for part in (ground, bird) for q in part['lines'] + [q for r in part['dark'] for q in r]]
    for q in everything:
        y, x = cells(q)
        np.add.at(grid, (y, x), long(q) / len(y))
    around = convolve(grid, np.ones((3, 3)))
    def alone(q):
        y, x = cells(q)
        return around[y[0], x[0]] < 9 * cell * 1.1
    total = np.bincount(ground['groups'], [long(q) for q in ground['lines']], minlength=len(ground['lines']) + 1)
    ok = [total[g] > cell * 0.7 or not alone(q) for q, g in zip(ground['lines'], ground['groups'])]
    return pick(ground, ok, lambda q: long(q) > cell * 0.7 or not alone(q))


def region(part):
    """Fuglen eller omgivelsene. Et hull som er smalere enn halve pennen, synes ikke på papiret og trenger ingen forbindelse."""
    joins = [list(map(int, j)) for j in part['joins'] if np.hypot(j[2] - j[0], j[3] - j[1]) > 2]
    dark = [r for r in part['dark'] if r]
    # Rundene innenfor den sjette er noen få små ringer i store svarte flater
    dark = dark[:6] + ([[q for r in dark[6:] for q in r]] if len(dark) > 6 else [])
    # Gruppenumrene ligger to og to i én lang «strek», og hver forbindelse har strekene den møter i en egen liste
    groups = part['groups'] + [0] * (len(part['groups']) % 2)
    return dict(lines=pack([flat(q) for q in part['lines']]), groups=pack([groups]), joins=pack([j[:4] for j in joins]), ends=pack([[v for j in joins for v in j[4:]]]), dark=[pack([flat(q) for q in r]) for r in dark])


def edge(line, bird):
    """Kanten av en hvit buk: jevnet, og begge endene føres fram til nærmeste strek på fuglen."""
    q = np.asarray(line, float)
    along = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]
    t = np.linspace(0, along[-1], max(12, int(along[-1] / 40)))
    q = np.c_[np.interp(t, along, q[:, 0]), np.interp(t, along, q[:, 1])]
    q = gaussian_filter1d(q, 3, axis=0, mode='nearest')
    ink = np.vstack([np.asarray(s, float) for s in bird['lines']])
    near = lambda p: ink[np.argmin(np.hypot(*(ink - p).T))]
    return np.vstack([near(q[0]), q, near(q[-1])])


def export(name, traces, scans):
    _, _, d = pickle.load(open(traces / f'{name}.pk3', 'rb'))
    bird, ground = (trim(d[part], d['w'], d['h']) for part in ('bird', 'ground'))
    if name in SHOW_THROUGH:
        ground = specks(ground, bird, d['w'], d['h'])
    data = dict(w=d['w'], h=d['h'], penPx=d['penPx'], outline=[flat(edge(q, d['bird'])) for q in d['outline']], **region(bird), ground=region(ground))
    out = ROOT / 'core/birds' / f'{name}.js'
    out.parent.mkdir(exist_ok=True)
    out.write_text(f'// Laget av tools/birds/export.py\nexport default {json.dumps(data, separators=(",", ":"))};\n')
    box = json.loads((HERE / 'box.json').read_text())[name]
    im = Image.open(scans / f'{name}.jpg').convert('RGB').crop(box)
    im.thumbnail((1000, 1000), Image.LANCZOS)
    im.save(ROOT / 'assets/plates' / f'bird-{name}.jpg', quality=72)
    print(name, out.stat().st_size // 1000, 'kB', {k: (len(json.dumps(v)) // 1000) for k, v in data.items()})


if __name__ == '__main__':
    traces, scans = Path(sys.argv[1]), Path(sys.argv[2])
    for name in sys.argv[3:] or sorted(p.stem for p in traces.glob('*.pk3')):
        export(name, traces, scans)
