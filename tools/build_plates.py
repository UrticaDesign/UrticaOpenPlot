#!/usr/bin/env python3
"""tools/build_plates.py
Lager dataene til «Gamle naturplansjer» fra skannene: core/plates/<id>.js (strekene) og assets/plates/<id>.jpg
(et lite bilde av originalen, som kan vises bak tegningen). Skannene ligger ikke i repoet. De hentes fra
Internet Archive (samme skann som Biodiversity Heritage Library) til en mappe, én fil per kilde:
  <mappe>/<kilde>.jpg   der kilden står i PLATES under. Adressen står i `scan`.

Bruk:  python3 tools/build_plates.py <mappe med skann> [id ...]
"""
import json
import math, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage import measure, morphology
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from trace_plate import trace_fine, ink_mask, outline, trace

IIIF = 'https://iiif.archive.org/iiif/3/{}%24{}/full/max/0/default.jpg'  # (Internet Archive-id, bladnummer - 1)

# kind: 'engraving' = mørke streker på lyst papir · 'light' = lyst motiv på svart bunn (Haeckel)
# 'key' = Haeckels egen strekutgave av tavlen (dekkarket i Smithsonian-eksemplaret): svarte streker, lyst motiv på grå bunn.
#   Strekene er så tynne at utsnittet forstørres til det dobbelte før sporingen. `circle` = (x, y, radius) i utsnittet:
#   bare det som ligger innenfor tas med (nålene til Globigerina går bak nabofigurene, så de ytterste endene mangler).
# mask='ink': motivet finnes der strekene ligger tett (til plansjer der papiret er for ujevnt i fargen til å skilles fra fisken)
# shade: lagre også de svake skyggene (tone), til skravering i eget lag
# skip: rektangler i skannet som ikke hører til motivet
# clean: strekarket har grå, kornet bunn og sylskarpe tagger (Amphicoryna, Lagena): blekket måles mot bunnens median og
#   spores i tre ganger størrelse, og bare streker innenfor skallet tas med, se build_clean(). skip = figurnummeret og nabofigurens nål.
#   open = hvor tykke utstikkere fra skallet som regnes med (lavt tall beholder en tynn pigg).
# needles: kalknåler (bare Globigerina). Verdien er skallets kuler (x, y, radius) i utsnittet; utenfor dem tegnes bare
#   de rette nålene som skannet viser, se needles().
# crop: utsnitt i skannet · rays: også lyse, tynne streker utenfor motivet (kalknåler)
PLATES = {
    'megalops': dict(source='bloch-403', scan=('DMarcusElieserBplatBlocB', 164), kind='engraving', crop=(180, 738, 4003, 2278), low=22, high=36, size=13, fine=True),
    'caranx': dict(source='bloch-340', scan=('DMarcusElieserBplatBlocB', 38), kind='engraving', crop=(165, 526, 4100, 2230), low=22, high=36, size=13, mask='ink', skip=[(130, 1897, 1440, 2240)], fine=True),
    'sphyraena': dict(source='bloch-389', scan=('DMarcusElieserBplatBlocB', 136), kind='engraving', crop=(162, 960, 4135, 1790), low=22, high=36, size=13, mask='ink', fine=True),
    'mugil': dict(source='bloch-396', scan=('DMarcusElieserBplatBlocB', 150), kind='engraving', crop=(230, 700, 4050, 2120), low=22, high=36, size=13, mask='ink', fine=True),
    'exocoetus': dict(source='bloch-398', scan=('DMarcusElieserBplatBlocB', 154), kind='engraving', crop=(300, 800, 4010, 2250), low=22, high=36, size=13, mask='ink', skip=[(700, 1900, 1340, 2500), (3380, 600, 4100, 900)], fine=True),
    'trigla': dict(source='bloch-350', scan=('DMarcusElieserBplatBlocB', 58), kind='engraving', crop=(270, 770, 4000, 2450), low=22, high=36, size=13, skip=[(680, 2000, 1460, 2480), (3500, 600, 4000, 950)], fine=True),
    'bagre': dict(source='bloch-365', scan=('DMarcusElieserBplatBlocB', 88), kind='engraving', crop=(150, 590, 4140, 2350), low=22, high=36, size=13, skip=[(530, 1810, 1270, 2520), (3480, 590, 4180, 860), (1530, 710, 1940, 1090)], fine=True),
    'anarhichas': dict(source='bloch-74', scan=('DMarcusElieserBplatBloc', 154), kind='engraving', crop=(130, 820, 4380, 1975), low=22, high=36, size=13, fine=True, skip=[(380, 1810, 1500, 2460)]),
    'cyclopterus': dict(source='bloch-90', scan=('DMarcusElieserBplatBloc', 186), kind='engraving', crop=(860, 670, 4290, 2310), low=22, high=36, size=13, fine=True, skip=[(3640, 560, 4400, 880)]),
    'lophius': dict(source='bloch-87', scan=('DMarcusElieserBplatBloc', 180), kind='engraving', crop=(320, 370, 4105, 2585), low=22, high=36, size=13, fine=True, skip=[(480, 430, 1900, 1205), (2050, 380, 2450, 500), (3525, 415, 4310, 760), (1220, 1845, 1752, 2420), (2090, 420, 2430, 500)]),
    'gadus': dict(source='bloch-64', scan=('DMarcusElieserBplatBloc', 134), kind='engraving', crop=(190, 690, 4480, 2445), low=22, high=36, size=13, fine=True, skip=[(485, 645, 1430, 1085), (2260, 600, 2680, 700), (3735, 645, 4430, 1065)]),
    'clupea': dict(source='bloch-29', scan=('DMarcusElieserBplatBloc', 64), kind='engraving', crop=(505, 935, 3715, 2115), low=22, high=36, size=13, fine=True, skip=[(2625, 1010, 2815, 1090), (3130, 520, 3875, 1030), (3140, 1990, 3380, 2120), (735, 1980, 1080, 2130)]),
    'esox': dict(source='bloch-32', scan=('DMarcusElieserBplatBloc', 70), kind='engraving', crop=(190, 865, 4180, 2115), low=22, high=36, size=13, fine=True, skip=[(3440, 1900, 3850, 2130), (3690, 560, 4160, 960)]),
    # Eyton: «Osteologia avium» (1867), bind 2. Litografi med krittone: bare strekene, uten omriss rundt hele motivet
    'limosa': dict(source='eyton-121', scan=('OsteologiaaviumIIEyto', 120), kind='engraving', crop=(200, 100, 2650, 3700), low=16, high=28, size=15, mask='ink', outline=False, shade=True, fine=True),
}


def motif_mask(rgb, kind):
    a = np.asarray(rgb).astype(np.float32)
    if kind == 'light':
        g = ndi.gaussian_filter(a.max(axis=2), 1.5)
        m = g > 110
    else:
        paper = np.median(a.reshape(-1, 3), axis=0)
        d = np.abs(a - paper)
        m = (d.max(axis=2) > 26) | (np.abs((a[:, :, 0] - a[:, :, 2]) - (paper[0] - paper[2])) > 16)
        m = ndi.binary_closing(m, iterations=6)
    m = ndi.binary_opening(ndi.binary_fill_holes(ndi.binary_closing(m, iterations=3)), iterations=4)
    lab, n = ndi.label(m)
    if not n:
        return m
    # Motivet er den største sammenhengende flaten som dekker midten av utsnittet
    h, w = m.shape
    sizes = ndi.sum(m, lab, range(1, n + 1))
    mid = lab[h // 2 - h // 8:h // 2 + h // 8, w // 2 - w // 8:w // 2 + w // 8]
    score = [sizes[i] * (1 + 3 * np.any(mid == i + 1)) for i in range(n)]
    return ndi.binary_fill_holes(lab == 1 + int(np.argmax(score)))


def key_mask(rgb, low, high, size):
    """Motivet på strekarket: flaten innenfor den største sammenhengende streken (omrisset), med hullene fylt."""
    ink, blob = ink_mask(rgb, False, low, high, size, speck=160, thick=25, blur=1.6)
    lab, n = ndi.label(ndi.binary_dilation(ink | blob, iterations=3))
    if not n:
        return ink
    big = lab == 1 + int(np.argmax(ndi.sum(ink | blob, lab, range(1, n + 1))))
    return ndi.binary_fill_holes(ndi.binary_closing(np.pad(big, 40), iterations=30))[40:-40, 40:-40]


def ink_flat(small, up):
    """Blekk målt mot medianen av bunnen like ved. Tåler den grå, kornete bunnen på Haeckels strekark, der ink_hat()
    tar med kornene og mister de tynne taggene. Gis i `up` ganger størrelse."""
    g = np.asarray(small).astype(np.float32).min(axis=2)
    d = ndi.median_filter(g, size=17) - g
    big = np.asarray(Image.fromarray(d).resize((small.width * up, small.height * up), Image.BICUBIC))
    return d, ndi.gaussian_filter(big, 1.0)


def build_clean(pid, cfg, scans, root, up=3, high=45):
    """Koordinatorens merknad 27. des.: taggene ble vaklende biter, bakgrunnen og figurnummeret ble tegnet med."""
    from skimage import filters
    low = cfg.get('low', 15)
    small = Image.open(os.path.join(scans, cfg['source'] + '.jpg')).convert('RGB').crop(cfg['crop'])
    rgb = small.resize((small.width * up, small.height * up), Image.BICUBIC)
    d, hat = ink_flat(small, up)
    ink = morphology.remove_small_objects(filters.apply_hysteresis_threshold(ndi.gaussian_filter(d, 0.5), low, high), max_size=16)
    # Skallet: flaten strekene lukker inne. Tynne utstikkere (nabofigurens nåler) forsvinner i åpningen.
    solid = ndi.binary_fill_holes(ndi.binary_closing(np.pad(ink, 60), iterations=30)[60:-60, 60:-60])
    if cfg.get('open', 17):  # 0 = behold også tynne pigger
        solid = ndi.binary_opening(solid, iterations=cfg.get('open', 17))
    lab, n = ndi.label(solid)
    shell = lab == 1 + int(np.argmax(ndi.sum(solid, lab, range(1, n + 1))))
    keep = ndi.binary_dilation(shell, iterations=5)
    for x0, y0, x1, y1 in cfg.get('skip', []):
        keep[y0:y1, x0:x1] = False
        shell[y0:y1, x0:x1] = False
    grow = lambda m: np.asarray(Image.fromarray(m).resize(rgb.size, Image.NEAREST))
    args = dict(far=40 * up, shortest=cfg.get('shortest', 8) * up, tol=0.35 * up, speck=18 * up * up, thick=12 * up,
                snap=3 * up, gap=12 * up, cone=0.5, proof=0.5, groups=True, hat=hat, lonely=(30 * up, 9 * up))
    lines, groups, joins, loose = trace(rgb, False, low, high, 0, grow(keep), **args)
    rims = []
    if cfg.get('pores'):
        # Porene i et gitterskall (koordinatoren 27. des. 22:19): hver pore har en tykk, mørk side i originalen. Den
        # tegnes som en egen buet strek innenfor ringen, der blekket er tykkere enn ringen ellers. De svake kantene av
        # tonen inne i porene ga korte stumper som så ut som feil: de tas bort i en ny sporing.
        from skimage import draw
        ink3 = filters.apply_hysteresis_threshold(hat, low, high)
        half = ndi.distance_transform_edt(ink3)
        inside = np.zeros(hat.shape, bool)
        ringed = []
        for st in lines:
            length = float(np.hypot(*np.diff(st, axis=0).T).sum())
            if len(st) >= 5 and np.hypot(*(st[0] - st[-1])) <= min(0.35 * length, 20 * up) and length < 260 * up:
                rr, cc = draw.polygon(st[:, 1], st[:, 0], hat.shape)
                inside[rr, cc] = True
                ringed.append(st)
        inside = ndi.binary_erosion(inside, iterations=2 * up)
        at = lambda a, x, y: a[np.clip(np.round(y).astype(int), 0, a.shape[0] - 1), np.clip(np.round(x).astype(int), 0, a.shape[1] - 1)]
        faint = lambda arr: bool(at(inside, arr[:, 0], arr[:, 1]).all() and at(hat, arr[:, 0], arr[:, 1]).mean() < cfg['pores'])
        lines, groups, joins, loose = trace(rgb, False, low, high, 0, grow(keep), drop=faint, **args)
        widths = []
        dense = []
        for st in ringed:
            seg = np.hypot(*np.diff(st, axis=0).T)
            t = np.concatenate([[0], np.cumsum(seg)])
            u = np.linspace(0, t[-1], max(8, int(t[-1] / 2)))
            pts = np.column_stack([np.interp(u, t, st[:, 0]), np.interp(u, t, st[:, 1])])
            # halve bredden av blekket på tvers av streken: største verdi like ved
            w = ndi.maximum_filter(half, size=2 * up + 1)[np.clip(pts[:, 1].round().astype(int), 0, hat.shape[0] - 1), np.clip(pts[:, 0].round().astype(int), 0, hat.shape[1] - 1)]
            dense.append((pts, w))
            widths.append(w)
        base = float(np.median(np.concatenate(widths))) if widths else 0
        for pts, w in dense:
            mid = pts.mean(axis=0)
            thick = ndi.binary_closing(ndi.binary_opening(w > 1.3 * base, iterations=2), iterations=3)
            lab, n = ndi.label(thick)
            for k in range(1, n + 1):
                idx = np.nonzero(lab == k)[0]
                if len(idx) < 14:
                    continue
                seg = pts[idx]
                away = mid - seg
                away /= np.maximum(np.hypot(away[:, 0], away[:, 1]), 1e-6)[:, None]
                # tykkelsen avtar mot endene, så den indre streken møter ringen i begge ender
                grow_in = ndi.gaussian_filter1d(np.clip(2 * (w[idx] - base), 0, None), 2)
                grow_in[0] = grow_in[-1] = 0
                rims.append(np.round(measure.approximate_polygon(seg + away * grow_in[:, None], 0.3 * up)).astype(int))
    # En ring som er lukket i skannet, skal være én lukket strek (Urtica: strekene skal møtes). Sporingen mister ofte et
    # lite stykke på den lyse siden av en pore. Små åpninger lukkes, større bare der skannet viser blekk i åpningen.
    for i, st in enumerate(lines):
        length = float(np.hypot(*np.diff(st, axis=0).T).sum())
        gap = float(np.hypot(*(st[0] - st[-1])))
        if len(st) < 4 or gap < 1 or gap > 0.3 * length:
            continue
        xs, ys = np.linspace(st[-1][0], st[0][0], 12), np.linspace(st[-1][1], st[0][1], 12)
        seen = hat[np.clip(ys.round().astype(int), 0, hat.shape[0] - 1), np.clip(xs.round().astype(int), 0, hat.shape[1] - 1)]
        if gap <= 5 * up or (gap <= 16 * up and seen.mean() >= 0.45 * low):
            lines[i] = np.vstack([st, st[:1]])
    tone = tone_grid(rgb, grow(ndi.binary_erosion(shell, iterations=8)), 10 * up + 1) if cfg.get('shade') else None
    # Valget «sammenhengende linjer» (Urtica 27. des. 22:11): hele det ytre omrisset som én lukket strek, tatt fra kanten
    # av skallets tone i skannet (config `silhouette` = hvor mye mørkere enn papiret; bare der motivet står på lyst papir). `edge` er de sporede strekene som ligger langs denne kanten og som omrisset da erstatter,
    # `rings` er nesten lukkede ringer (porer) som da lukkes helt.
    from scipy.spatial import cKDTree
    more = {}
    if cfg.get('silhouette'):
        # Kanten av skallets tone mot papiret: den følger originalen også der blekkstreken er svak eller borte
        a = np.asarray(small).astype(np.float32)
        big = np.asarray(Image.fromarray(a.min(axis=2)).resize(rgb.size, Image.BICUBIC))
        dark = ((np.median(big) - ndi.gaussian_filter(big, 2.0)) > cfg['silhouette']) & grow(ndi.binary_dilation(keep, iterations=4))
        lab, n = ndi.label(dark)
        body = ndi.binary_fill_holes(lab == 1 + int(np.argmax(ndi.sum(dark, lab, range(1, n + 1)))))
        rim = max(measure.find_contours(np.pad(ndi.gaussian_filter(body.astype(float), 1.5), 2), 0.5), key=len)[:, ::-1] - 2
    else:
        rim = None
    contour = np.round(measure.approximate_polygon(rim, 0.3 * up)).astype(int) if rim is not None else None
    tree = cKDTree(rim) if rim is not None else None
    edge, rings = [], []
    for i, st in enumerate(lines):
        seg = np.hypot(*np.diff(st, axis=0).T)
        length = float(seg.sum())
        t = np.concatenate([[0], np.cumsum(seg)])
        u = np.linspace(0, t[-1], max(2, int(t[-1] / 3) + 1))
        dense = np.column_stack([np.interp(u, t, st[:, 0]), np.interp(u, t, st[:, 1])])
        if tree is not None and (tree.query(dense)[0] < 5 * up).mean() >= 0.6:
            edge.append(i)
            continue
        gap = float(np.hypot(*(st[0] - st[-1])))
        if len(st) >= 4 and 1 <= gap <= min(0.35 * length, 20 * up):
            rings.append(i)
    dots = []
    if cfg.get('dots'):
        # Skygge som prikker (forsøk vist til Urtica 27. des. 22:15): prikkene ligger der tonen i skannet er mørk, tettere
        # jo mørkere, slik prikketegning med penn gjøres. Tonen leses uten strekene. Avstanden styres av en Poisson-skive.
        g = np.asarray(small).astype(np.float32).min(axis=2)
        inkd = ndi.binary_dilation(ink, iterations=1)
        near_i = ndi.distance_transform_edt(inkd, return_distances=False, return_indices=True)
        soft = ndi.gaussian_filter(g[near_i[0], near_i[1]], 1.2)
        paper = float(np.median(g[~ndi.binary_dilation(shell, iterations=10)]))
        darkest = float(np.percentile(soft[shell], 3))
        t = np.clip((paper - 6 - soft) / max(paper - 6 - darkest, 1), 0, 1) * ndi.binary_erosion(shell, iterations=1)
        t[inkd] = 0
        rng = np.random.default_rng(5)
        rmin, rmax, cut = 1.3, 6.0, 0.12
        cell = rmin / math.sqrt(2)
        grid = {}
        cand = np.column_stack(np.nonzero(t > cut))
        rng.shuffle(cand)
        for _ in range(3):
            for y, x in cand:
                fx, fy = x + rng.random() - .5, y + rng.random() - .5
                r = rmax - (rmax - rmin) * ((t[y, x] - cut) / (1 - cut)) ** 0.8
                cx, cy, k = int(fx / cell), int(fy / cell), int(r / cell) + 1
                if all((px - fx) ** 2 + (py - fy) ** 2 >= ((r + pr) / 2) ** 2
                       for j in range(cy - k, cy + k + 1) for i in range(cx - k, cx + k + 1) for px, py, pr in grid.get((i, j), ())):
                    grid.setdefault((cx, cy), []).append((fx, fy, r))
                    dots += [int(round(fx * up)), int(round(fy * up))]
    write(pid, cfg, root, rgb, small, [], lines, [], groups, joins, loose, tone, {'dots': dots, 'contour': contour.flatten().tolist() if contour is not None else None, 'edge': edge, 'rings': rings, 'rims': [r.flatten().tolist() for r in rims]})


def build_key(pid, cfg, scans, root):
    if cfg.get('clean'):
        return build_clean(pid, cfg, scans, root)
    small = Image.open(os.path.join(scans, cfg['source'] + '.jpg')).convert('RGB').crop(cfg['crop'])
    rgb = small.resize((small.width * 2, small.height * 2), Image.BICUBIC)
    t = (cfg.get('low', 14), cfg.get('high', 26), cfg.get('size', 21))
    if cfg.get('circle'):
        yy, xx = np.mgrid[:rgb.height, :rgb.width]
        cx, cy, r = (2 * v for v in cfg['circle'])
        near = (xx - cx) ** 2 + (yy - cy) ** 2 < r * r
    else:
        near = ndi.binary_dilation(key_mask(rgb, *t), iterations=14)
    extra, drop = [], None
    if cfg.get('needles'):
        balls = [(2 * x, 2 * y, 2 * r) for x, y, r in cfg['needles']]
        outside = lambda p: all((p[0] - x) ** 2 + (p[1] - y) ** 2 > (r + 12) ** 2 for x, y, r in balls)
        drop = lambda arr: all(outside(p) for p in arr)
        for x0, y0, x1, y1 in needles(small):
            # nålen klippes til sirkelen rundt motivet
            pts = [(2 * (x0 + (x1 - x0) * i / 200), 2 * (y0 + (y1 - y0) * i / 200)) for i in range(201)]
            pts = [p for p in pts if near[min(rgb.height - 1, int(p[1])), min(rgb.width - 1, int(p[0]))]]
            if len(pts) > 20:
                extra.append(np.array([pts[0], pts[-1]], float))
    lines, groups, joins, loose = trace(rgb, False, *t, near, far=80, shortest=cfg.get('shortest', 24), tol=1.2, speck=160, blur=1.6, thick=25, snap=6, gap=cfg.get('gap', 32), cone=0.5, proof=0.5, groups=True, extra=extra, drop=drop)
    rays = []
    region = near if cfg.get('circle') else ndi.binary_erosion(near, iterations=14)
    if cfg.get('shade'):
        # Skyggen skal ikke gå utenfor omrisset: flaten strekene selv lukker inne, litt trukket inn. Har omrisset
        # for store hull til å lukke noe inne, brukes den romsligere flaten.
        ink, blob = ink_mask(rgb, False, *t, speck=160, thick=25, blur=1.6)
        solid = ndi.binary_closing(np.pad(ink | blob, 20), iterations=9)[20:-20, 20:-20]
        inside = ndi.binary_erosion(ndi.binary_fill_holes(solid) & region, iterations=5)
        if inside.sum() > 0.6 * region.sum():
            region = inside
    write(pid, cfg, root, rgb, small, [], lines, rays, groups, joins, loose, tone_grid(rgb, region, 21) if cfg.get('shade') else None)


def needles(rgb, least=60):
    """Kalknålene på Globigerina (Urtica 27. des.: strekene skal møtes, og bare der skannet støtter det). Nålene er
    rette: lyse streker mot den grå bunnen og noen få mørke. Vanlig sporing deler dem i biter. Her finnes rette stykker
    i skannet, og hvert stykke forlenges bare så langt skannet viser streken (høyst 4 bildepunkter uten). Stykker på
    samme linje slås sammen. Gir [(x0, y0, x1, y1)] i utsnittets bildepunkter."""
    from skimage import transform
    g = ndi.gaussian_filter(np.asarray(rgb).astype(np.float32).mean(axis=2), 1.0)
    h, w = g.shape

    def find(resp, high, low):
        sk = morphology.skeletonize(morphology.remove_small_objects(resp > high, max_size=11))
        soft = ndi.gaussian_filter(resp, 0.7)
        found = []
        for (x0, y0), (x1, y1) in transform.probabilistic_hough_line(sk, threshold=20, line_length=least, line_gap=5, theta=np.linspace(-np.pi / 2, np.pi / 2, 720, endpoint=False), rng=1):
            length = math.hypot(x1 - x0, y1 - y0)
            ux, uy = (x1 - x0) / length, (y1 - y0) / length

            def walk(px, py, dx, dy):
                miss, last, step = 0, (px, py), 0
                while miss <= 4:
                    step += 1
                    x, y = px + dx * step, py + dy * step
                    if not (2 <= x < w - 2 and 2 <= y < h - 2):
                        break
                    if max(soft[int(round(y - ux * o)), int(round(x + uy * o))] for o in (-1, 0, 1)) >= low:
                        miss, last = 0, (x, y)
                    else:
                        miss += 1
                return last
            found.append((*walk(x0, y0, -ux, -uy), *walk(x1, y1, ux, uy)))
        return found

    rays = []
    both = find(ndi.white_tophat(g, size=11), 26, 17) + find(ndi.black_tophat(g, size=11), 50, 30)
    for s in sorted(both, key=lambda s: -math.hypot(s[2] - s[0], s[3] - s[1])):
        length = math.hypot(s[2] - s[0], s[3] - s[1])
        ux, uy = (s[2] - s[0]) / length, (s[3] - s[1]) / length
        same = False
        for k in rays:
            lk = math.hypot(k[2] - k[0], k[3] - k[1])
            kx, ky = (k[2] - k[0]) / lk, (k[3] - k[1]) / lk
            if abs(ux * ky - uy * kx) > 0.05:
                continue
            on = 0
            for px, py in ((s[0], s[1]), (s[2], s[3]), ((s[0] + s[2]) / 2, (s[1] + s[3]) / 2)):
                if abs((px - k[0]) * ky - (py - k[1]) * kx) < 4.5 and -4 <= (px - k[0]) * kx + (py - k[1]) * ky <= lk + 4:
                    on += 1
            if on >= 2:
                same = True
                break
        if not same:
            rays.append(s)
    return rays


def tone_grid(rgb, region, size, across=240):
    """De svake skyggene i motivet (Urtica 27. des.): hvor mørk tonen er uten strekene, i forhold til det lyseste i motivet.
    Strekene fjernes med en lukking, så bare den myke tonen står igjen. Utenfor motivet er det ingen skygge."""
    g = ndi.gaussian_filter(np.asarray(rgb).astype(np.float32).min(axis=2), 1.5)
    soft = ndi.gaussian_filter(ndi.grey_closing(g, size=(size, size)), 4)
    light = np.percentile(soft[region], 92) if region.any() else 255
    dark = np.clip((light - soft) / max(light * 0.45, 1), 0, 1) * region
    k = across / max(dark.shape)
    small = np.asarray(Image.fromarray((dark * 255).astype(np.uint8)).resize((max(1, round(dark.shape[1] * k)), max(1, round(dark.shape[0] * k))), Image.BILINEAR))
    return {'w': small.shape[1], 'h': small.shape[0], 'levels': ''.join(str(int(v)) for v in np.minimum(9, small.astype(int) * 10 // 256).flatten())}


SIGNS = ''.join(chr(c) for c in range(33, 127) if chr(c) not in '\'"\\`$<')[:88]


def pack(lines):
    """Strekene som én kort tekst, omtrent en femdel så stor som tallene (formatet er fra skjelett-tråden, pack.py).
    Hver strek starter der den forrige sluttet. Tallene er forskjellen fra punktet før, i siffer med grunntall 44:
    de første 44 tegnene avslutter et tall, de neste 44 betyr at det kommer flere siffer. Et mellomrom skiller strekene.
    unpackLines() i core/tracedPlate.js pakker dem ut igjen."""
    out, x, y = [], 0, 0
    for line in lines:
        word = ''
        for px, py in np.asarray(line).reshape(-1, 2).tolist():
            for v in (px - x, py - y):
                v = 2 * v if v >= 0 else -2 * v - 1
                while v >= 44:
                    word += SIGNS[44 + v % 44]
                    v //= 44
                word += SIGNS[v]
            x, y = px, py
        out.append(word)
    return ' '.join(out)


def write(pid, cfg, root, rgb, picture, edge, lines, rays, groups, joins, loose, tone, more=None):
    flat = lambda group: [s.flatten().tolist() for s in group]
    ids = {}
    data = {'w': rgb.width, 'h': rgb.height, 'outline': flat(edge), 'lines': pack(lines), 'rays': flat(rays), 'groups': [ids.setdefault(g, len(ids)) for g in groups],
            'joins': joins, 'near': loose, 'tone': tone, **(more or {})}
    os.makedirs(os.path.join(root, 'core/plates'), exist_ok=True)
    os.makedirs(os.path.join(root, 'assets/plates'), exist_ok=True)
    with open(os.path.join(root, f'core/plates/{pid}.js'), 'w') as f:
        f.write(f'// core/plates/{pid}.js\n// Laget av tools/build_plates.py fra skannet {IIIF.format(*cfg["scan"])}\n'
                f'// (utsnitt {cfg["crop"]}). lines er pakket som tekst (se pack() i tools/build_plates.py); de andre er [x, y, x, y, …] i bildepunkter, i et rutenett på w × h.\n'
                f'// groups: hvilken sammenhengende gruppe hver strek i lines hører til (streker som møtes).\n'
                f'// joins: forbindelser der skannet viser blekk [x, y, x, y, strek, strek] · near: løse ender som peker mot en strek [.., avstand]\n'
                f'// contour: hele det ytre omrisset som én lukket strek · edge: strekene det erstatter · rings: nesten lukkede ringer (bare noen motiver)\n'
                f'// dots: skygge som prikker [x, y, x, y, …] der tonen i skannet er mørk\n'
                f'// rims: den tykke, mørke siden av hver pore som egen strek innenfor ringen (bare gitterskall)\n'
                f'// tone: de svake skyggene i motivet, et rutenett med ett siffer per rute (0 = lyst, 9 = mørkest). Ikke rediger for hånd.\n'
                f'export default {json.dumps(data, separators=(",", ":"))};\n')
    small = picture.copy()
    small.thumbnail((cfg.get('picture', 1400),) * 2, Image.LANCZOS)
    small.save(os.path.join(root, f'assets/plates/{pid}.jpg'), quality=72, optimize=True)
    print(pid, rgb.size, 'omriss', len(edge), 'streker', len(lines), 'nåler', len(rays), 'grupper', len(ids), 'punkter', sum(len(s) for s in edge + lines + rays))


def ink_region(rgb, cfg):
    """Motivet som den største flaten der strekene ligger tett."""
    ink, blob = ink_mask(rgb, False, cfg.get('low', 16), cfg.get('high', 30), cfg.get('size', 13))
    dense = ndi.gaussian_filter((ink | blob).astype(np.float32), 14) > 0.05
    # Fargeleggingen hjelper der strekene er få (lys rygg): punkter som er tydelig mer eller mindre mettet enn papiret
    a = ndi.gaussian_filter(np.asarray(rgb).astype(np.float32), (4, 4, 0))
    chroma = a.max(axis=2) - a.min(axis=2)
    dense |= ndi.binary_opening(np.abs(chroma - np.median(chroma)) > 28, iterations=8)
    for x0, y0, x1, y1 in cfg.get('skip', []):  # andre figurer på plansjen (øresteinen), i skannets bildepunkter
        cx, cy = cfg['crop'][:2]
        dense[max(0, y0 - cy):max(0, y1 - cy), max(0, x0 - cx):max(0, x1 - cx)] = False
    lab, n = ndi.label(dense)
    if not n:
        return dense
    big = lab == 1 + int(np.argmax(ndi.sum(dense, lab, range(1, n + 1))))
    return ndi.binary_erosion(ndi.binary_fill_holes(ndi.binary_closing(np.pad(big, 30), iterations=20))[30:-30, 30:-30], iterations=12)


def build(pid, cfg, scans, root):
    if cfg['kind'] == 'key':
        return build_key(pid, cfg, scans, root)
    rgb = Image.open(os.path.join(scans, cfg['source'] + '.jpg')).convert('RGB').crop(cfg['crop'])
    mask = ink_region(rgb, cfg) if cfg.get('mask') == 'ink' else motif_mask(rgb, cfg['kind'])
    for x0, y0, x1, y1 in cfg.get('skip', []):  # andre figurer og tekst på plansjen, i skannets bildepunkter
        cx, cy = cfg['crop'][:2]
        mask[max(0, y0 - cy):max(0, y1 - cy), max(0, x0 - cx):max(0, x1 - cx)] = False
    edge = outline(mask) if cfg.get('outline', True) else []
    inside = ndi.binary_erosion(mask, iterations=4)
    grown = ndi.binary_dilation(mask, iterations=6) if cfg['kind'] == 'engraving' else inside
    if cfg.get('fine'):  # alle strekene skal med: se trace_fine()
        lines, groups, joins, loose = trace_fine(rgb, grown, wide=cfg.get('wide', 0.8), gap=cfg.get('gap', 10))
    else:
        lines, groups, joins, loose = trace(rgb, False, cfg.get('low', 16), cfg.get('high', 30), cfg.get('size', 13), ndi.binary_dilation(mask, iterations=6) if cfg['kind'] == 'engraving' else inside, gap=cfg.get('gap', 10), groups=True)
    rays = trace(rgb, True, 18, 34, 11, ~ndi.binary_dilation(mask, iterations=3), shortest=40) if cfg.get('rays') else []
    write(pid, cfg, root, rgb, rgb, edge, lines, rays, groups, joins, loose, tone_grid(rgb, mask, 15) if cfg.get('shade') else None)


if __name__ == '__main__':
    scans = sys.argv[1]
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    for pid in sys.argv[2:] or PLATES:
        build(pid, PLATES[pid], scans, root)
