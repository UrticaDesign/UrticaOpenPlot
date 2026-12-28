#!/usr/bin/env python3
"""tools/trace_plants.py
Lager dataene til plantetegningene: core/plantPlates/<id>.js. Hver plante er sporet strek for strek fra en gammel
strektegning som er fri for opphavsrett (Urtica 27. des. 2026: «Skal alltid være trofast mot originalen og ikke
stilisert»). Ingenting regnes ut: hver strek ligger der tegneren satte den.

Bruk:  python3 tools/trace_plants.py <mappe med skann> [--check <mappe>] [id ...]
  Skannet til en figur lagres som <mappe>/<bok>_<blad>.jpg og hentes fra Internet Archive hvis det mangler.
  --check lagrer et bilde per figur med originalen og sporingen side om side, og blekk som ikke kom med, i rødt.
Programmet skriver også ut hvor mye av blekket i skannet som dekkes av en strek (Urtica 28. des. 2026: «Det er
fortsatt streker som ikke blir med, men som burde bli med»). Trenger numpy, scipy, scikit-image og Pillow.
"""
import json, os, sys, urllib.request
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from trace_lines import trace

FUCHS = 'Dehistoriastirp00Fuch'  # Leonhart Fuchs: De historia stirpium (Basel 1542), Smithsonian Libraries
FITCH = 'illustrationsofb00fitc'  # W. H. Fitch og W. G. Smith: Illustrations of the British Flora (1880)
LEMAOUT = 'generalsystemofb00lema'  # Le Maout og Decaisne: A General System of Botany (1876)
KERNER = 'naturalhistoryof01kernrich'  # Kerner von Marilaun: The Natural History of Plants, bind 1 (1895)

# scan: (Internet Archive-id, blad) · crop: figuren i skannet · up: forstørrelse før sporingen · low/high: hvor mørkt
# blekket må være · skip: rektangler i utsnittet som ikke hører til figuren (tekst, figurnummer, nabofigurer)
# only: rektangler i utsnittet som hører til figuren (alt annet tas bort) · thick: bredeste strek som spores langs midten,
# bredere flekker får omriss · reach: halve bredden av de bredeste strekene i skannet, brukt når dekningen måles
# lonely: (lengde, avstand) korte streker som ligger lenger enn avstanden fra alle andre, er flekker i papiret
PLATES = {
    # Stornesle og smånesle: hele planten med rot, tresnitt hos Fuchs
    'dioicaFuchs': dict(scan=(FUCHS, 141), crop=(560, 240, 2060, 4430), up=2, reach=5, lonely=(30, 25), skip=[(0, 3640, 150, 3860), (1200, 3640, 1500, 3800)]),
    'urensFuchs': dict(scan=(FUCHS, 142), crop=(780, 100, 2800, 4480), up=2, reach=5, lonely=(30, 25), skip=[(1250, 3500, 1680, 3660)]),
    # Skudd med blomster: trestikk etter W. H. Fitch
    'urensFitch': dict(scan=(FITCH, 233), crop=(1155, 1875, 1890, 3000)),
    # Skudd av smånesle og forstørrede blomster og frukt: trestikk hos Le Maout og Decaisne
    'urensLemaout': dict(scan=(LEMAOUT, 683), crop=(120, 1560, 880, 2820)),
    'flowerMale': dict(scan=(LEMAOUT, 683), crop=(870, 1510, 1320, 1810), low=22, high=45),
    'flowerFemale': dict(scan=(LEMAOUT, 683), crop=(1430, 1630, 1670, 2010), low=22, high=45),
    'fruit': dict(scan=(LEMAOUT, 683), crop=(970, 2470, 1380, 2750), low=22, high=45),
    'raceme': dict(scan=(LEMAOUT, 683), crop=(1720, 1970, 1980, 2480), low=22, high=45),
    # Brennhår i snitt gjennom bladet, og den avbrukne tuppen: trestikk hos Kerner
    'hairs': dict(scan=(KERNER, 467), crop=(880, 1130, 1500, 2770), skip=[(270, 150, 330, 210)], thick=5),
    'hairTip': dict(scan=(KERNER, 467), crop=(500, 2390, 660, 2770), skip=[(95, 130, 140, 180)]),
}


def scan_url(book, leaf):
    return f'https://iiif.archive.org/image/iiif/3/{book}%2F{book}_jp2.zip%2F{book}_jp2%2F{book}_{leaf:04d}.jp2/full/max/0/default.jpg'


def ink(small, up, median=31):
    """Blekk målt mot medianen av papiret like ved, i `up` ganger størrelse: tåler gulnet og ujevnt papir."""
    g = np.asarray(small).min(axis=2)
    d = ndi.median_filter(g, size=median).astype(np.float32) - g
    return ndi.gaussian_filter(np.asarray(Image.fromarray(d).resize((small.width * up, small.height * up), Image.BICUBIC)), 0.8)


def coverage(hat, lines, high, reach):
    """Andelen av det tydelige blekket som ligger innen `reach` bildepunkter fra en sporet strek, og masken over resten."""
    solid = hat >= high
    canvas = Image.new('L', (hat.shape[1], hat.shape[0]), 0)
    draw = ImageDraw.Draw(canvas)
    for s in lines:
        draw.line([tuple(p) for p in s.tolist()], fill=255, width=int(2 * reach + 1))
    missed = solid & ~(np.asarray(canvas) > 0)
    return 1 - missed.sum() / max(1, solid.sum()), missed


def build(pid, cfg, scans, root, check=None):
    book, leaf = cfg['scan']
    path = os.path.join(scans, f'{book}_{leaf:04d}.jpg')
    if not os.path.exists(path):
        req = urllib.request.Request(scan_url(book, leaf), headers={'User-Agent': 'plate-fetch/1.0'})
        with urllib.request.urlopen(req, timeout=180) as r, open(path, 'wb') as f:
            f.write(r.read())
    up, low, high = cfg.get('up', 4), cfg.get('low', 38), cfg.get('high', 62)
    small = Image.open(path).convert('RGB').crop(cfg['crop'])
    rgb = small.resize((small.width * up, small.height * up), Image.BICUBIC)
    keep = np.ones((rgb.height, rgb.width), bool)
    if cfg.get('only'):
        keep[:] = False
        for x0, y0, x1, y1 in cfg['only']:
            keep[y0 * up:y1 * up, x0 * up:x1 * up] = True
    for x0, y0, x1, y1 in cfg.get('skip', []):
        keep[y0 * up:y1 * up, x0 * up:x1 * up] = False
    hat = ink(small, up, cfg.get('median', 31))
    lines, groups, joins, near = trace(rgb, False, low, high, 0, keep, far=30 * up, shortest=cfg.get('shortest', 5) * up, tol=0.3 * up,
                                       speck=cfg.get('speck', 10) * up * up, thick=cfg.get('thick', 14) * up, snap=2 * up, gap=7 * up,
                                       cone=0.6, proof=0.6, groups=True, hat=hat, lonely=tuple(v * up for v in cfg.get('lonely', (14, 8))))
    share, missed = coverage(np.where(keep, hat, 0), lines, high, cfg.get('reach', 2.5) * up)
    # Rammen settes tett rundt strekene, så motivet fyller arket likt uansett utsnitt
    pts = np.vstack(lines)
    x0, y0 = pts.min(axis=0) - 2 * up
    x1, y1 = pts.max(axis=0) + 2 * up
    move = lambda rows, n: [[int(v - (x0 if i % 2 == 0 else y0)) if i < n else int(v) for i, v in enumerate(r)] for r in rows]
    ids = {}
    data = {'w': int(x1 - x0), 'h': int(y1 - y0), 'lines': [(s - [x0, y0]).astype(int).flatten().tolist() for s in lines],
            'groups': [ids.setdefault(g, len(ids)) for g in groups], 'joins': move(joins, 4), 'near': move(near, 4)}
    head = (f'// core/plantPlates/{pid}.js\n// Laget av tools/trace_plants.py fra skannet {scan_url(book, leaf)}\n'
            f'// (utsnitt {cfg["crop"]}, sporet i {up} ganger størrelse). Hver linje er [x, y, x, y, …] i et rutenett på w × h. Lengste først.\n'
            '// groups: gruppen hver strek hører til (streker som møtes) · joins: forbindelser der skannet viser blekk [x, y, x, y, strek, strek]\n'
            '// near: løse ender som peker mot en strek like ved [x, y, x, y, strek, strek, avstand]\n')
    os.makedirs(os.path.join(root, 'core', 'plantPlates'), exist_ok=True)
    with open(os.path.join(root, 'core', 'plantPlates', pid + '.js'), 'w') as f:
        f.write(head + 'export default ' + json.dumps(data, separators=(',', ':')) + ';\n')
    print(pid, len(lines), 'streker,', sum(len(s) for s in lines), 'punkter,', len(joins), 'forbindelser,', len(near), 'løse ender,',
          f'{share * 100:.1f} % av blekket dekket')
    if check:
        os.makedirs(check, exist_ok=True)
        right = Image.new('RGB', rgb.size, 'white')
        draw = ImageDraw.Draw(right)
        for s in lines:
            draw.line([tuple(p) for p in s.tolist()], fill=(20, 20, 20), width=max(2, up))
        a = np.asarray(right).copy()
        a[ndi.binary_dilation(missed, iterations=up)] = (230, 0, 0)
        both = Image.new('RGB', (rgb.width * 2 + 20, rgb.height), 'white')
        both.paste(rgb, (0, 0))
        both.paste(Image.fromarray(a), (rgb.width + 20, 0))
        both.save(os.path.join(check, pid + '.jpg'), quality=88)


if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    args = sys.argv[1:]
    check = None
    if '--check' in args:
        i = args.index('--check')
        check = args[i + 1]
        del args[i:i + 2]
    for pid in args[1:] or PLATES:
        build(pid, PLATES[pid], args[0], root, check)
