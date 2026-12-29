"""Sporer sjøstjerner, havdyr og alger strek for strek fra gamle tresnitt, og skriver core/seaPlates/<id>.js.
Ingenting regnes ut: hver linje ligger der blekket ligger i skanningen.
Tynne streker får midtlinjen sin. Brede svarte flater (skygger i tresnitt) får flere streker ved siden av hverandre,
helt til pennen har dekket blekket: midtlinjen spores, det pennen dekker trekkes fra, og resten spores på nytt.
Små blekkflekker som ingen strek dekker, blir prikker.

Bruk: python3 -I tools/trace_sea_plates.py <mappe med skann> [id ...]
Skannene hentes fra Internet Archive og legges i mappa som <bok>_<blad med fire sifre>.jpg:
  https://iiif.archive.org/image/iiif/3/<bok>%2F<bok>_jp2.zip%2F<bok>_jp2%2F<bok>_NNNN.jp2/full/max/0/default.jpg
Bøkene: historyofbritish00forb_0 (Edward Forbes: «A History of British Starfishes», 1841) og
seasidebookbeing00harv_0 (William Henry Harvey: «The Sea-side Book», 1849) og skjoldkrebs00step
(K. Stephensen: «Skjoldkrebs», Danmarks Fauna 9, 1910). Alle er fri for opphavsrett.

Innstillinger per motiv (MOTIFS):
  thr   blekkgrense mot papiret rundt          minlen  korteste løse strek (piksler i skanningen)
  Z     forstørring før sporing                T       forenkling av strekene
  S     minste blekkflekk                      H       lyse prikker mindre enn dette fylles
  G     utjevning                              passes  antall runder i brede svarte flater
  far   blekk lenger enn dette (piksler) fra større blekkflater er støv og tas ikke med (0 = av)
  skips rektangler i skanningen som hoppes over (figurnummer og tekst)
Koordinatene i datafilene er halve piksler i skanningen. Trenger numpy, scipy, scikit-image og Pillow."""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage import filters, morphology, measure

REACH = 0.6
N8 = [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)]


def ink_mask(im, Z, thr, G, inv=False):
    im = im.resize((im.width * Z, im.height * Z), Image.BICUBIC)
    g = filters.gaussian(np.asarray(im, dtype=np.float32) / 255, G)
    if inv: g = 1 - g
    small = g[::6, ::6]
    bg = ndi.zoom(ndi.median_filter(small, 25), 6, order=1)[:g.shape[0], :g.shape[1]]
    bg = np.pad(bg, ((0, g.shape[0] - bg.shape[0]), (0, g.shape[1] - bg.shape[1])), mode='edge')
    bg = np.maximum(bg, np.percentile(g, 70))
    return g < bg - thr


def polylines(sk, minlen, T):
    """Skjelettet som streker. Løse stumper kortere enn minlen tas ikke med."""
    pts = set(zip(*np.nonzero(sk)))
    nb = {p: [(p[0] + a, p[1] + b) for a, b in N8 if (p[0] + a, p[1] + b) in pts] for p in pts}
    nodes = {p for p in pts if len(nb[p]) != 2}
    used = set(); lines = []

    def walk(a, b):
        path = [a, b]; used.add((a, b)); used.add((b, a))
        while path[-1] not in nodes:
            c = path[-1]; nx = [q for q in nb[c] if q != path[-2]]
            if not nx: break
            used.add((c, nx[0])); used.add((nx[0], c)); path.append(nx[0])
            if nx[0] == path[0]: break
        return path

    for n in nodes:
        for q in nb[n]:
            if (n, q) not in used: lines.append(walk(n, q))
    seen = set(p for l in lines for p in l)
    for p in pts:  # lukkede ringer uten knutepunkt
        if p not in seen and p not in nodes and nb[p]:
            l = walk(p, nb[p][0]); lines.append(l); seen.update(l)
    res = []
    for l in lines:
        a = np.array(l, dtype=float)
        ln = np.hypot(*np.diff(a, axis=0).T).sum()
        free = (l[0] in nodes and len(nb[l[0]]) == 1) or (l[-1] in nodes and len(nb[l[-1]]) == 1)
        if ln < (minlen if free else 3): continue
        res.append(measure.approximate_polygon(a, T))
    return res


def trace(im, thr=0.2, minlen=8, Z=4, T=0.5, S=30, H=6, G=0.8, passes=3, pen=0, inv=False, skips=(), origin=(0, 0), far=0, far_size=400):
    ink = ink_mask(im, Z, thr, G, inv)
    for sx0, sy0, sx1, sy1 in skips:  # figurnummer og signaturer
        ink[max(0, (sy0 - origin[1]) * Z):max(0, (sy1 - origin[1]) * Z), max(0, (sx0 - origin[0]) * Z):max(0, (sx1 - origin[0]) * Z)] = False
    ink = morphology.remove_small_objects(ink, max_size=S)
    if far:  # støv og gjennomslag langt fra tegningen
        big = morphology.remove_small_objects(ink, max_size=far_size)
        ink &= ndi.distance_transform_edt(~big) < far * Z
    ink = morphology.remove_small_holes(ink, max_size=H)
    sk = morphology.skeletonize(ink)
    dist = ndi.distance_transform_edt(ink)
    pw = pen * Z if pen else 2 * float(np.median(dist[sk]))  # pennens bredde = vanlig strekbredde
    out = polylines(sk, minlen * Z, T)
    covered = sk
    for _ in range(passes - 1):
        # Det pennen ikke har dekket ennå. Smale kanter langs en strek som bare er litt bredere enn pennen, teller ikke.
        rest = ink & (ndi.distance_transform_edt(~covered) > pw * REACH)
        rest = morphology.opening(rest, morphology.disk(max(1, int(pw * 0.22))))
        rest = morphology.remove_small_objects(rest, max_size=int(pw * pw * 0.6))
        if not rest.any(): break
        sk2 = morphology.skeletonize(rest)
        out += polylines(sk2, pw * 0.5, T)
        covered = covered | sk2
    # Prikker og korte tykke flekker som ikke har fått noen strek: en kort strek langs flekken
    lab, n = ndi.label(ink)
    hit = np.zeros(n + 1, bool); hit[np.unique(lab[covered])] = True
    dots = 0
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        if hit[i]: continue
        ys, xs = np.nonzero(lab[sl] == i)
        if len(ys) < S: continue
        c = np.array([ys.mean(), xs.mean()]); d = np.stack([ys, xs], 1) - c
        w, v = np.linalg.eigh(np.cov(d.T) + np.eye(2) * 1e-6)
        t = d @ v[:, 1]; half = max(0.6, (t.max() - t.min()) / 2 - pw / 2)
        a = c + np.array([sl[0].start, sl[1].start])
        out.append(np.array([a - v[:, 1] * half, a + v[:, 1] * half])); dots += 1
    lines = [[round(float(v) * 2 / Z, 1) for y, x in a for v in (x, y)] for a in out]  # halve piksler i skanningen
    lines.sort(key=len, reverse=True)
    return lines, pw / Z

FORBES, HARVEY, STEPHENSEN = 'historyofbritish00forb_0', 'seasidebookbeing00harv_0', 'skjoldkrebs00step'
COMMON = dict(thr=0.22, minlen=1.5, Z=4, T=0.6, S=14, H=6, G=0.8, passes=4, far=14)
FINE = dict(Z=5, thr=0.18, far=0, S=10)  # de små, tynne figurene hos Harvey
# id: (bok, blad, utsnitt x0 y0 x1 y1, egne innstillinger)
MOTIFS = {
    'asterias': (FORBES, 107, (220, 620, 2140, 2270), {}),
    'crossaster': (FORBES, 136, (340, 565, 1960, 2140), {}),
    'astropecten': (FORBES, 154, (320, 600, 2120, 2100), {}),
    'luidia': (FORBES, 159, (100, 548, 2140, 2320), {}),
    'ophiothrix': (FORBES, 84, (340, 620, 2140, 2260), {}),
    'gorgonocephalus': (FORBES, 91, (180, 760, 2060, 2420), {}),
    'echinus': (FORBES, 173, (580, 552, 1780, 1340), {}),
    'antedonYoung': (HARVEY, 146, (190, 1130, 845, 2540), FINE),
    'thyone': (HARVEY, 161, (70, 330, 1530, 1350), FINE),
    'virgularia': (HARVEY, 164, (110, 280, 800, 2470), FINE),
    'serpula': (HARVEY, 140, (110, 640, 800, 2150), {**FINE, 'skips': [(110, 1390, 180, 1460)]}),
    # Krepsdyrene: rene strektegninger i teksten hos Stephensen. «skips» er figurnummer og delfigurer som står inntil dyret.
    'cancer': (STEPHENSEN, 61, (1080, 470, 1840, 1085), FINE),
    'liocarcinus': (STEPHENSEN, 58, (347, 769, 1334, 1499), {**FINE, 'skips': [(1149, 892, 1171, 914), (621, 987, 643, 1019), (375, 1170, 397, 1193), (803, 1309, 1017, 1485), (639, 1336, 696, 1407), (782, 1359, 820, 1389), (908, 1440, 933, 1465)]}),
    'corystes': (STEPHENSEN, 56, (330, 870, 970, 1770), FINE),
    'hyas': (STEPHENSEN, 71, (853, 1542, 1660, 2184), {**FINE, 'skips': [(1353, 1894, 1375, 1916), (1261, 2078, 1310, 2137)]}),
    'macropodia': (STEPHENSEN, 69, (386, 752, 1654, 1383), {**FINE, 'skips': [(943, 817, 1116, 912), (995, 1205, 1033, 1251), (688, 1308, 714, 1328)]}),
    'pagurus': (STEPHENSEN, 93, (1166, 1452, 1877, 2330), {**FINE, 'skips': [(1785, 1618, 1902, 2016), (1753, 1700, 1785, 2016), (1723, 1995, 1897, 2271), (1152, 1672, 1279, 1895), (1152, 1643, 1235, 1672), (1262, 1842, 1335, 1909), (1137, 1903, 1281, 2330), (1344, 2226, 1403, 2292), (1792, 2278, 1841, 2330)]}),
    'galathea': (STEPHENSEN, 88, (380, 700, 1200, 1622), {**FINE, 'skips': [(380, 700, 501, 1065), (1072, 700, 1200, 1031), (1124, 1013, 1200, 1089), (380, 1067, 436, 1137), (380, 1264, 503, 1604), (1075, 1295, 1200, 1600), (896, 1392, 1037, 1473), (1022, 1525, 1088, 1596), (474, 1529, 545, 1604)]}),
    'nephrops': (STEPHENSEN, 74, (360, 1230, 1050, 2530), {**FINE, 'skips': [(650, 1420, 720, 1480), (460, 2150, 610, 2380), (780, 2150, 945, 2385)]}),
    'pandalus': (STEPHENSEN, 113, (940, 540, 1930, 1085), {**FINE, 'skips': [(1100, 740, 1172, 785), (1192, 726, 1240, 760), (1150, 868, 1214, 908), (1222, 996, 1294, 1042), (1420, 980, 1494, 1030), (1500, 836, 1570, 876), (940, 1040, 1720, 1085)]}),
    'bryopsis': (HARVEY, 73, (880, 1420, 1530, 2410), FINE),
    'cladophora': (HARVEY, 74, (320, 1380, 930, 2190), FINE),
    'corallina': (HARVEY, 88, (330, 460, 940, 1290), FINE),
    'griffithsia': (HARVEY, 84, (270, 440, 880, 1240), FINE),
    'deltalsia': (HARVEY, 85, (940, 490, 1470, 1340), FINE),
    'laminaria': (HARVEY, 65, (130, 780, 1570, 1730), FINE),
}

A = [chr(c) for c in range(35, 127) if c != 92]
N = len(A)  # 91


def two(v):
    v = max(0, min(N * N - 1, int(v)))
    return A[v // N] + A[v % N]


def pack(lines):
    out = []
    for l in lines:
        s = two(l[0]) + two(l[1])
        for i in range(2, len(l), 2):
            dx, dy = l[i] - l[i - 2], l[i + 1] - l[i - 1]
            if dx == 0 and dy == 0: continue
            s += A[dx + 45] + A[dy + 45] if -45 <= dx <= 45 and -45 <= dy <= 45 else '!' + two(l[i]) + two(l[i + 1])
        if len(s) > 4: out.append(s)
    return ' '.join(out)


def write_js(path, name, w, h, pen, lines):
    body = pack(lines)
    js = (f"// core/seaPlates/{name}.js\n// Laget av tools/trace_sea_plates.py. Endres ikke for hånd.\n"
          f"export default {{ w: {w}, h: {h}, pen: {pen}, s: \"{body}\" }};\n")
    open(path, 'w').write(js)
    return len(js)


if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    scans = sys.argv[1]
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'core', 'seaPlates')
    for name in (sys.argv[2:] or MOTIFS):
        book, leaf, crop, extra = MOTIFS[name]
        im = Image.open(os.path.join(scans, f'{book}_{leaf:04d}.jpg')).convert('L').crop(crop)
        lines, pw = trace(im, origin=crop[:2], **{**COMMON, **extra})
        lines = [[round(v) for v in l] for l in lines]
        size = write_js(os.path.join(out, name + '.js'), name, (crop[2] - crop[0]) * 2, (crop[3] - crop[1]) * 2, round(pw * 2, 1), lines)
        print(name, len(lines), 'streker,', size // 1024, 'KB', flush=True)
