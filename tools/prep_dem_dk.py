#!/usr/bin/env python3
"""Lager assets/maps/<id>.dem.png for de danske områdene fra Danmarks Højdemodel (DHM/Terræn).
Kilde: Klimadatastyrelsen, CC BY 4.0, hentet som åpne fliser fra Mapterhorn (https://mapterhorn.com/attribution).
Bruk: python3 tools/prep_dem_dk.py <id> [<id> …]     (trenger Pillow og numpy)
DHM har ingen havdybder. Der DHM er 0, beholdes dybdene fra den gamle filen (Terrain Tiles, ETOPO1)."""
import gzip, io, struct, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

BASE = 'https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/mapterhorn/mapterhorn/'
# id: (zoom for den ferdige filen i 256 px-fliser, x0, y0, bredde, høyde, zoom på flisene som hentes, trinn i meter)
AREAS = {
    'livo': (14, 2202102, 1286328, 1822, 1836, 14, 0.125),
    'anholt': (13, 1114860, 644476, 2174, 2192, 13, 0.25),
    'laeso': (12, 555356, 318724, 2118, 2132, 13, 0.25),
    'samso': (12, 554188, 326236, 1950, 1966, 13, 0.25),
    'kobenhavn': (13, 1120908, 655510, 1766, 1778, 13, 0.25),
}

def read_range(url, start, length):
    req = urllib.request.Request(url, headers={'Range': f'bytes={start}-{start + length - 1}'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()

def varints(b):
    p = 0
    while p < len(b):
        value = shift = 0
        while True:
            c = b[p]; p += 1
            value |= (c & 127) << shift; shift += 7
            if c < 128: break
        yield value

def directory(raw):
    v = varints(gzip.decompress(raw))
    n = next(v)
    ids, last = [], 0
    for _ in range(n):
        last += next(v); ids.append(last)
    runs = [next(v) for _ in range(n)]
    lengths = [next(v) for _ in range(n)]
    offsets = []
    for i in range(n):
        o = next(v)
        offsets.append(offsets[-1] + lengths[i - 1] if o == 0 and i else o - 1)
    return list(zip(ids, runs, lengths, offsets))

def tile_id(z, x, y):
    d, s = (4 ** z - 1) // 3, 1 << (z - 1)
    while s:
        rx, ry = int(bool(x & s)), int(bool(y & s))
        d += s * s * ((3 * rx) ^ ry)
        if not ry:
            if rx: x, y = (1 << z) - 1 - x, (1 << z) - 1 - y
            x, y = y, x
        s >>= 1
    return d

class Archive:
    """PMTiles v3, lest med delvise forespørsler (samme format som core/pmtiles.js)."""
    def __init__(self, name):
        self.url = f'{BASE}{name}.pmtiles'
        head = read_range(self.url, 0, 16384)
        self.root, n, _, _, self.leaf, _, self.data = struct.unpack('<7Q', head[8:64])
        self.dir, self.leaves = directory(head[self.root:self.root + n]), {}

    def get(self, z, x, y):
        t, d = tile_id(z, x, y), self.dir
        for _ in range(4):
            hit = None
            for e in d:
                if e[0] > t: break
                hit = e
            if not hit: return None
            start, run, length, offset = hit
            if run: return read_range(self.url, self.data + offset, length) if t < start + run else None
            if offset not in self.leaves: self.leaves[offset] = directory(read_range(self.url, self.leaf + offset, length))
            d = self.leaves[offset]

def heights(img):
    r = np.asarray(img.convert('RGB')).astype('f4')
    return r[..., 0] * 256 + r[..., 1] + r[..., 2] / 256 - 32768

def main(pid):
    zoom, x0, y0, w, h, tz, step = AREAS[pid]
    n = 2 ** (tz + 1 - zoom)  # flisene er 512 px, altså ett zoomnivå finere enn 256 px-fliser
    X, Y, W, H = x0 * n, y0 * n, w * n, h * n
    jobs = [(a, b) for a in range(X // 512, (X + W - 1) // 512 + 1) for b in range(Y // 512, (Y + H - 1) // 512 + 1)]
    archives = {k: Archive(k) for k in {f'6-{a >> (tz - 6)}-{b >> (tz - 6)}' for a, b in jobs}}
    fine = np.zeros((H, W), 'f4')
    def fetch(job):
        a, b = job
        return job, archives[f'6-{a >> (tz - 6)}-{b >> (tz - 6)}'].get(tz, a, b)
    with ThreadPoolExecutor(6) as ex:
        for (a, b), raw in ex.map(fetch, jobs):
            if not raw: continue
            tile = heights(Image.open(io.BytesIO(raw)))
            gx, gy = a * 512 - X, b * 512 - Y
            xa, ya, xb, yb = max(0, gx), max(0, gy), min(W, gx + 512), min(H, gy + 512)
            fine[ya:yb, xa:xb] = tile[ya - gy:yb - gy, xa - gx:xb - gx]
    land = fine.reshape(h, n, w, n).mean(axis=(1, 3))
    path = f'assets/maps/{pid}.dem.png'
    old = Image.fromarray(heights(Image.open(path)), 'F').resize((w, h), Image.BILINEAR)
    depth = np.minimum(np.round(np.asarray(old)), 0)
    out = np.where(land == 0, depth, np.round(land / step) * step) + 32768
    whole = np.floor(out).astype('i4')
    rgb = np.dstack([whole >> 8, whole & 255, np.round((out - whole) * 256).astype('i4')]).astype('u1')
    Image.fromarray(rgb, 'RGB').save(path, optimize=True)
    print(pid, w, h, 'høyest', land.max())

if __name__ == '__main__':
    for pid in sys.argv[1:]:
        main(pid)
