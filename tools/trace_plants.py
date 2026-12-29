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
from skimage import morphology
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from trace_lines import trace

FUCHS = 'Dehistoriastirp00Fuch'  # Leonhart Fuchs: De historia stirpium (Basel 1542), Smithsonian Libraries
FITCH = 'illustrationsofb00fitc'  # W. H. Fitch og W. G. Smith: Illustrations of the British Flora (1880)
LEMAOUT = 'generalsystemofb00lema'  # Le Maout og Decaisne: A General System of Botany (1876)
# Flora Danica (Icones plantarum …), bind 1–4, 1761–1777, uten farge. Wellcome Library, Public Domain Mark
FD1, FD2, FD3, FD4 = 'b30457051_0001', 'b30457051_0002', 'b30457051_0003', 'b30457051_0004'
KERNER = 'naturalhistoryof01kernrich'  # Kerner von Marilaun: The Natural History of Plants, bind 1 (1895)

# scan: (Internet Archive-id, blad) · crop: figuren i skannet · up: forstørrelse før sporingen · low/high: hvor mørkt
# blekket må være · skip: rektangler i utsnittet som ikke hører til figuren (tekst, figurnummer, nabofigurer)
# only: rektangler i utsnittet som hører til figuren (alt annet tas bort) · thick: bredeste strek som spores langs midten,
# bredere flekker får omriss · reach: halve bredden av de bredeste strekene i skannet, brukt når dekningen måles
# lonely: (lengde, avstand) korte streker som ligger lenger enn avstanden fra alle andre, er flekker i papiret
# Små trestikk: lave terskler og smal rygg så den fine skraveringen kommer med, og to ekstra pennestrøk i tykke streker
FINE = dict(ridge=0.5, ridgeSize=2.5, low=15, high=32, passes=2, pen=2.0, shortest=3)

PLATES = {
    # Stornesle og smånesle: hele planten med rot, tresnitt hos Fuchs
    'dioicaFuchs': dict(scan=(FUCHS, 141), crop=(560, 240, 2060, 4430), up=2, reach=5, lonely=(30, 25), skip=[(0, 3640, 150, 3860), (1200, 3640, 1500, 3800)]),
    'urensFuchs': dict(scan=(FUCHS, 142), crop=(780, 100, 2800, 4480), up=2, reach=5, lonely=(30, 25), skip=[(1250, 3500, 1680, 3660)]),
    # Skudd med blomster: trestikk etter W. H. Fitch
    'urensFitch': dict(scan=(FITCH, 233), crop=(1155, 1875, 1890, 3000), skip=[(630, 470, 665, 530), (590, 1105, 620, 1125), (675, 1050, 700, 1070), (715, 995, 735, 1020)], **FINE),
    # Skudd av smånesle og forstørrede blomster og frukt: trestikk hos Le Maout og Decaisne
    'urensLemaout': dict(scan=(LEMAOUT, 683), crop=(120, 1560, 880, 2820), skip=[(745, 180, 760, 230)], **FINE),
    'flowerMale': dict(scan=(LEMAOUT, 683), crop=(870, 1510, 1320, 1810), low=22, high=45),
    'flowerFemale': dict(scan=(LEMAOUT, 683), crop=(1430, 1630, 1670, 2010), low=22, high=45),
    'fruit': dict(scan=(LEMAOUT, 683), crop=(970, 2470, 1380, 2750), low=22, high=45),
    'raceme': dict(scan=(LEMAOUT, 683), crop=(1720, 1970, 1980, 2480), low=22, high=45),
    # Brennhår i snitt gjennom bladet, og den avbrukne tuppen: trestikk hos Kerner
    'hairs': dict(scan=(KERNER, 467), crop=(880, 1130, 1500, 2770), skip=[(270, 150, 330, 210)], thick=5),
    'hairTip': dict(scan=(KERNER, 467), crop=(500, 2390, 660, 2770), skip=[(95, 130, 140, 180)]),
    # Svartsøtvier og slyngsøtvier
    'nigrumFuchs': dict(scan=(FUCHS, 720), crop=(0, 360, 2850, 4500), up=2, reach=5, lonely=(30, 25), skip=[(190, 2790, 800, 2950), (2228, 2745, 2660, 2865)]),
    'nigrumFitch': dict(scan=(FITCH, 187), crop=(175, 1845, 945, 3025), **FINE),
    'dulcamaraFitch': dict(scan=(FITCH, 187), crop=(1085, 265, 1835, 1385), **FINE),
    # Hestehov, svarthyll, filtkongslys og mørkkongslys: tresnitt hos Fuchs
    'tussilagoFuchs': dict(scan=(FUCHS, 174), crop=(330, 600, 2767, 4450), up=2, reach=5, lonely=(40, 25), skip=[(0, 2940, 690, 3140), (1530, 2950, 1920, 3130)]),
    'sambucusFuchs': dict(scan=(FUCHS, 98), crop=(60, 90, 2853, 4600), up=2, reach=5, lonely=(30, 25), skip=[(330, 430, 430, 510), (250, 3690, 850, 3840), (1810, 3780, 2080, 3900)]),
    'thapsusFuchs': dict(scan=(FUCHS, 880), crop=(250, 200, 2751, 4700), up=2, reach=5, lonely=(40, 25), skip=[(0, 400, 90, 560), (0, 3365, 690, 3560), (1740, 3380, 2501, 3540)]),
    'verbascumNigrumFuchs': dict(scan=(FUCHS, 882), crop=(100, 300, 2806, 4680), up=2, reach=5, lonely=(30, 25), skip=[(370, 150, 520, 230), (2100, 1610, 2706, 1950)]),
    # Flere vanlige planter: tresnitt hos Fuchs
    # Flora Danica: kobberstikk med tett skravering. Små figurer forstørres tre ganger, store to
    'rubusChamaemorusFD': dict(scan=(FD1, 23), crop=(428, 320, 2708, 4576), up=2, skip=[(1620, 0, 2280, 140)], lonely=(30, 25), **FINE),
    'cornusSuecicaFD': dict(scan=(FD1, 31), crop=(384, 1164, 2656, 3996), up=3, lonely=(30, 25), **FINE),
    'vacciniumVitisIdaeaFD': dict(scan=(FD1, 101), crop=(216, 1188, 2208, 3548), up=3, lonely=(30, 25), **FINE),
    'geraniumSylvaticumFD': dict(scan=(FD1, 291), crop=(176, 1372, 2468, 3604), up=3, lonely=(30, 25), **FINE),
    'parisQuadrifoliaFD': dict(scan=(FD1, 321), crop=(256, 832, 2408, 4112), up=2, lonely=(30, 25), **FINE),
    'vacciniumUliginosumFD': dict(scan=(FD2, 121), crop=(132, 1332, 2312, 3532), up=3, lonely=(30, 25), **FINE),
    'epilobiumFD': dict(scan=(FD2, 247), crop=(152, 828, 2436, 4232), up=2, lonely=(30, 25), **FINE),
    'maianthemumFD': dict(scan=(FD2, 251), crop=(708, 1172, 1872, 3932), up=3, lonely=(30, 25), **FINE),
    'callaFD': dict(scan=(FD3, 151), crop=(200, 1076, 2356, 4064), up=3, skip=[(1206, 0, 2214, 24)], lonely=(30, 25), **FINE),
    'veronicaChamaedrysFD': dict(scan=(FD3, 203), crop=(292, 288, 2280, 4524), up=2, lonely=(30, 25), **FINE),
    'irisPseudacorusFD': dict(scan=(FD3, 303), crop=(40, 240, 2588, 4624), up=2, skip=[(1734, 0, 2548, 4)], lonely=(30, 25), **FINE),
    'anemoneNemorosaFD': dict(scan=(FD4, 33), crop=(112, 1016, 2332, 3996), up=2, lonely=(30, 25), **FINE),
    'rosaCaninaFD': dict(scan=(FD4, 45), crop=(392, 872, 2432, 3968), up=3, lonely=(30, 25), **FINE),
    'lychnisFD': dict(scan=(FD4, 115), crop=(852, 528, 1944, 4436), up=3, lonely=(30, 25), **FINE),
    'taraxacumFuchs': dict(scan=(FUCHS, 714), crop=(40, 150, 2780, 4550), up=2, reach=5, lonely=(40, 25), skip=[(220, 3200, 840, 3370), (1620, 3200, 2120, 3370), (360, 330, 540, 430)]),
    'plantagoMajorFuchs': dict(scan=(FUCHS, 71), crop=(0, 250, 2700, 4330), up=2, reach=5, lonely=(40, 25), skip=[(2120, 0, 2260, 110), (90, 2810, 670, 3040), (1820, 2810, 2340, 2975), (2200, 3370, 2320, 3490)]),
    'plantagoLanceolataFuchs': dict(scan=(FUCHS, 72), crop=(250, 300, 2650, 4260), up=2, reach=5, lonely=(40, 25), skip=[(70, 1920, 680, 2170), (2000, 1940, 2400, 2170)]),
    'bellisFuchs': dict(scan=(FUCHS, 181), crop=(0, 1150, 2200, 3560), up=2, reach=5, lonely=(40, 25)),
    'callunaFuchs': dict(scan=(FUCHS, 289), crop=(0, 150, 2650, 4130), up=2, reach=5, lonely=(40, 25), skip=[(2240, 290, 2390, 370), (410, 2880, 760, 3010), (1430, 2880, 1770, 3010)]),
    'fragariaFuchs': dict(scan=(FUCHS, 887), crop=(80, 560, 2500, 3540), up=2, reach=5, lonely=(40, 25), skip=[(2300, 40, 2420, 170)]),
    'papaverFuchs': dict(scan=(FUCHS, 549), crop=(30, 20, 2863, 4560), up=2, reach=5, lonely=(40, 25), skip=[(2110, 2930, 2833, 3290), (2262, 670, 2352, 745)]),
    'cyanusFuchs': dict(scan=(FUCHS, 462), crop=(500, 40, 2722, 4560), up=2, reach=5, lonely=(40, 25), skip=[(120, 3490, 640, 3640), (1340, 3570, 1870, 3680)]),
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
    full = ink(small, up, cfg.get('median', 31))
    hat = full
    if cfg.get('ridge'):  # tette, parallelle streker: bare ryggen av hver strek regnes som blekk, ikke dalen mellom to
        hat = np.where(full > cfg['ridge'] * ndi.maximum_filter(full, size=int(cfg.get('ridgeSize', 4) * up) | 1), full, 0).astype(np.float32)
    run = lambda h, shortest=cfg.get('shortest', 5), speck=cfg.get('speck', 10): trace(rgb, False, low, high, 0, keep, far=30 * up, shortest=shortest * up, tol=0.3 * up,
                          speck=speck * up * up, thick=cfg.get('thick', 14) * up, snap=2 * up, gap=7 * up,
                          cone=0.6, proof=0.6, groups=True, hat=h, lonely=tuple(v * up for v in cfg.get('lonely', (14, 8))) if shortest > 2 else None)
    lines, groups, joins, near = run(hat)
    # Tykke, svarte streker: pennen dekker bare en smal stripe. Det blekket pennen ikke har dekket, spores på nytt,
    # så en tykk strek i originalen blir flere streker side om side og beholder tyngden sin (små trestikk).
    pen = cfg.get('pen', 2.5) * up
    for _ in range(cfg.get('passes', 0)):
        canvas = Image.new('L', (rgb.width, rgb.height), 0)
        draw = ImageDraw.Draw(canvas)
        for st in lines:
            draw.line([tuple(q) for q in st.tolist()], fill=255, width=int(round(pen)))
        rest = (full >= high) & keep & ~(np.asarray(canvas) > 0)
        rest = ndi.binary_opening(rest, structure=morphology.disk(max(1, int(round(pen * 0.3)))))
        rest = morphology.remove_small_objects(rest, max_size=int(pen * pen * 1.5))
        if not rest.any():
            break
        try:
            more, g2, j2, n2 = run(np.where(ndi.binary_dilation(rest, iterations=1), np.maximum(full, high + 1), 0).astype(np.float32), 1.5, 2)
        except ValueError:  # ingen streker igjen
            break
        n0, g0 = len(lines), (max(groups) + 1 if groups else 0)
        lines += more
        groups += [g + g0 for g in g2]
        joins += [list(r[:4]) + [r[4] + n0, r[5] + n0] + list(r[6:]) for r in j2]
        near += [list(r[:4]) + [r[4] + n0, r[5] + n0] + list(r[6:]) for r in n2]
    share, missed = coverage(np.where(keep, full, 0), lines, high, cfg.get('reach', 2.5) * up)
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
