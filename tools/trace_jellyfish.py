#!/usr/bin/env python3
"""tools/trace_jellyfish.py
Lager dataene til «Maneter»: core/jellyfishPlates/<id>.js. Hver manet er sporet strek for strek fra en gammel
pennetegning som er fri for opphavsrett (Urtica 27. des. 2026: tegninger av dyr skal følge en ekte original og ikke
være stilisert). Ingenting regnes ut: hver strek ligger der tegneren satte den.

Kilden er «Nordisches Plankton» (Kiel og Leipzig, Lipsius & Tischer): Ernst Vanhöffen, «XI. Acraspede Medusen» (1906)
og «XI. Ctenophoren» (1903). Skannene hentes fra Internet Archive, én side per figur, se PLATES.

Bruk:  python3 tools/trace_jellyfish.py <mappe med skann> [id ...]
  Skannet til en figur lagres som <mappe>/<bok>_<blad>.jpg og hentes fra adressen i scan_url() hvis det mangler.
Trenger numpy, scipy, scikit-image og Pillow, og tools/trace_plate.py slik den er i «Gamle naturplansjer»
(med `hat`, `lonely` og forbindelsene `joins` og `near`).
"""
import json, os, sys, urllib.request
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from trace_plate import trace

ACRASPEDA, CTENOPHORA = 'nordisches-plankton_1889-11_5', 'nordisches-plankton_1902_2'

# Tersklene er satt lavt med vilje: også de svakeste strekene i originalen skal med (målt: under 1 % av blekket
# i skannet er uten strek). Enkeltkorn i papiret tas av `speck`, og av `lonely`: bare helt korte streker som ligger langt fra alle andre.
# scan: (Internet Archive-id, blad) · crop: figuren i skannet · up: forstørrelse før sporingen (tynne dobbeltstreker
# skilles først da) · low/high: hvor mørkt blekket må være · skip: rektangler i utsnittet som ikke hører til figuren
PLATES = {
    'aurelia': dict(scan=(ACRASPEDA, 55), crop=(60, 380, 1060, 1000)),
    'aureliaUnder': dict(scan=(ACRASPEDA, 55), crop=(0, 1078, 1140, 2112)),
    'cyanea': dict(scan=(ACRASPEDA, 46), crop=(540, 1380, 1640, 2440), low=14, high=30),
    'rhizostoma': dict(scan=(ACRASPEDA, 57), crop=(0, 950, 1130, 2078), skip=[(1010, 380, 1130, 760)]),
    'periphylla': dict(scan=(ACRASPEDA, 36), crop=(600, 1330, 2180, 2725), low=14, high=30),
    'pleurobrachia': dict(scan=(CTENOPHORA, 5), crop=(1290, 1090, 1860, 1730), up=5, low=14, high=30),
}


def scan_url(book, leaf):
    return f'https://iiif.archive.org/image/iiif/3/{book}%2F{book}_jp2.zip%2F{book}_jp2%2F{book}_{leaf:04d}.jp2/full/max/0/default.jpg'


def ink(small, up, median=31):
    """Blekk målt mot medianen av papiret like ved, i `up` ganger størrelse: tåler gulnet og ujevnt papir."""
    g = np.asarray(small).astype(np.float32).min(axis=2)
    d = ndi.median_filter(g, size=median) - g
    return ndi.gaussian_filter(np.asarray(Image.fromarray(d).resize((small.width * up, small.height * up), Image.BICUBIC)), 0.8)


def build(pid, cfg, scans, root):
    book, leaf = cfg['scan']
    path = os.path.join(scans, f'{book}_{leaf:04d}.jpg')
    if not os.path.exists(path):
        req = urllib.request.Request(scan_url(book, leaf), headers={'User-Agent': 'plate-fetch/1.0'})
        with urllib.request.urlopen(req, timeout=180) as r, open(path, 'wb') as f:
            f.write(r.read())
    up, low, high = cfg.get('up', 4), cfg.get('low', 20), cfg.get('high', 40)
    small = Image.open(path).convert('RGB').crop(cfg['crop'])
    rgb = small.resize((small.width * up, small.height * up), Image.BICUBIC)
    keep = np.ones((rgb.height, rgb.width), bool)
    for x0, y0, x1, y1 in cfg.get('skip', []):
        keep[y0 * up:y1 * up, x0 * up:x1 * up] = False
    lines, groups, joins, near = trace(rgb, False, low, high, 0, keep, far=30 * up, shortest=3 * up, tol=0.3 * up, speck=5 * up * up, thick=14 * up,
                                       snap=2 * up, gap=7 * up, cone=0.6, proof=0.6, groups=True, hat=ink(small, up), lonely=(8 * up, 14 * up))
    # Rammen settes tett rundt strekene, så motivet fyller arket likt uansett utsnitt
    pts = np.vstack(lines)
    x0, y0 = pts.min(axis=0) - 2 * up
    x1, y1 = pts.max(axis=0) + 2 * up
    move = lambda rows, n: [[int(v - (x0 if i % 2 == 0 else y0)) if i < n else int(v) for i, v in enumerate(r)] for r in rows]
    ids = {}
    data = {'w': int(x1 - x0), 'h': int(y1 - y0), 'lines': [(s - [x0, y0]).astype(int).flatten().tolist() for s in lines],
            'groups': [ids.setdefault(g, len(ids)) for g in groups], 'joins': move(joins, 4), 'near': move(near, 4)}
    head = (f'// core/jellyfishPlates/{pid}.js\n// Laget av tools/trace_jellyfish.py fra skannet {scan_url(book, leaf)}\n'
            f'// (utsnitt {cfg["crop"]}, sporet i {up} ganger størrelse). Hver linje er [x, y, x, y, …] i et rutenett på w × h. Lengste først.\n'
            '// groups: gruppen hver strek hører til (streker som møtes) · joins: forbindelser der skannet viser blekk [x, y, x, y, strek, strek]\n'
            '// near: løse ender som peker mot en strek like ved [x, y, x, y, strek, strek, avstand]\n')
    with open(os.path.join(root, 'core', 'jellyfishPlates', pid + '.js'), 'w') as f:
        f.write(head + 'export default ' + json.dumps(data, separators=(',', ':')) + ';\n')
    print(pid, len(lines), 'streker,', sum(len(s) for s in lines), 'punkter,', len(joins), 'forbindelser,', len(near), 'løse ender')


if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    for pid in sys.argv[2:] or PLATES:
        build(pid, PLATES[pid], sys.argv[1], root)
