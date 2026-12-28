"""Sporer en ren strektegning strek for strek (midtlinjen i hver strek) og skriver core/carvingPlates/<id>.js.
Passer til tegninger uten tett skravering. Ingenting regnes ut: hver linje ligger der blekket ligger i skanningen.
Bruk: python3 -I tools/trace_line_plate.py side.jpg x0 y0 x1 y1 id [blekkgrense 0.14] [korteste løse strek px 12] [R=9] [L=0.05] [H=150] [T=1.5] [RIDGE] [INV] [x0,y0,x1,y1 som hoppes over ...]
Omriss av brede svarte flater (R=) skrives for seg i dark[0], slik core/tracedPlate.js venter det.
Trenger numpy, scipy, scikit-image og Pillow."""
import sys, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage import filters, morphology, measure

src, x0, y0, x1, y1, name = sys.argv[1], *map(int, sys.argv[2:6]), sys.argv[6]
thr = float(sys.argv[7]) if len(sys.argv) > 7 else 0.14
minlen = float(sys.argv[8]) if len(sys.argv) > 8 else 12
rest = sys.argv[9:]
R = next((int(a[2:]) for a in rest if a.startswith('R=')), 0)  # R=8: svarte flater bredere enn dette får kanten sporet
HOLE = next((int(a[2:]) for a in rest if a.startswith('H=')), 12)
T = next((float(a[2:]) for a in rest if a.startswith('T=')), 0.8)  # T=1.5: grovere forenkling, mindre fil
LOW = next((float(a[2:]) for a in rest if a.startswith('L=')), 0)  # L=0.05: svakt blekk kommer med der det henger sammen med tydelig blekk, så streker ikke brytes
skips = [tuple(map(int, a.split(','))) for a in rest if ',' in a]
RIDGE = 'RIDGE' in rest  # RIDGE: strekene finnes som mørke rygger i 4x størrelse. Holder tette, tynne streker fra hverandre og hele, der blekkgrensen smelter dem sammen eller bryter dem
Z = 4 if RIDGE else 3
BLUR = next((float(a[2:]) for a in rest if a.startswith('B=')), 0.8)  # B=0.8: utjevning før ryggene finnes (bare RIDGE)
im = Image.open(src).convert('L').crop((x0, y0, x1, y1))
im = im.resize((im.width * Z, im.height * Z), Image.LANCZOS if RIDGE else Image.BICUBIC)
raw = np.asarray(im, dtype=np.float32) / 255
g = filters.gaussian(raw, 0.6)
if 'INV' in rest: g, raw = 1 - g, 1 - raw  # hvite streker på svart bunn
# Blekk måles mot papiret rundt (lokal median), så tynne, grå streker også kommer med
small = g[::6, ::6]
bg = ndi.zoom(ndi.median_filter(small, 25), 6, order=1)[:g.shape[0], :g.shape[1]]
bg = np.pad(bg, ((0, g.shape[0] - bg.shape[0]), (0, g.shape[1] - bg.shape[1])), mode='edge')
bg = np.maximum(bg, np.percentile(g, 70))
ink = filters.apply_hysteresis_threshold(bg - g, LOW, thr) if LOW else g < bg - thr
for sx0, sy0, sx1, sy1 in skips:  # figurnummer og signaturer
    ink[max(0, (sy0 - y0) * Z):max(0, (sy1 - y0) * Z), max(0, (sx0 - x0) * Z):max(0, (sx1 - x0) * Z)] = False
ink = morphology.remove_small_objects(ink, max_size=40)
ink = morphology.remove_small_holes(ink, max_size=HOLE)  # små lyse prikker i en svart flate er ikke ringer i tegningen
edges = []
if R:
    # En svart flate (skygge) får bare omrisset sporet. Den finnes ved at blekket tåler en rund pensel med radius R.
    if RIDGE:
        # Bare helt svart blekk teller som flate, og en flate følges så langt den er minst halvparten så bred. Da blir en stilk ett omriss, ikke korte biter.
        dark = morphology.remove_small_holes(g < bg - max(thr, 0.3), max_size=HOLE)
        wide = morphology.binary_opening(dark, morphology.disk(R // 2))
        lab, _ = ndi.label(wide)
        keep = np.unique(lab[morphology.binary_opening(dark, morphology.disk(R)) & (lab > 0)])
        patch = np.isin(lab, keep) & (lab > 0)
        patch = morphology.binary_dilation(patch, morphology.disk(3)) & ink
    else:
        core = morphology.remove_small_objects(morphology.binary_opening(ink, morphology.disk(R)), max_size=200)
        patch = morphology.binary_dilation(core, morphology.disk(R + 2)) & ink
    for c in measure.find_contours(filters.gaussian(patch.astype(float), 1.5), 0.5):
        if len(c) >= 40: edges.append([int(round(v * 2 / Z)) for y, x in measure.approximate_polygon(c, T) for v in (x, y)])
    ink = ink & ~morphology.binary_dilation(patch, morphology.disk(1 if RIDGE else 3))
if RIDGE:
    ridge = filters.apply_hysteresis_threshold(filters.sato(filters.gaussian(raw, BLUR), sigmas=(1.6, 2.4), black_ridges=True), LOW or 0.022, 0.055)
    # bare rygger som henger sammen med tydelig blekk, så papirkorn ikke blir streker
    rl, _ = ndi.label(ridge, np.ones((3, 3)))
    ink = morphology.remove_small_objects(np.isin(rl, np.unique(rl[ink])) & (rl > 0), max_size=60)
    ink = morphology.remove_small_holes(ink, max_size=160)  # tykt blekk gir ellers små løkker som ikke finnes i tegningen
sk = morphology.skeletonize(ink)
pts = set(zip(*np.nonzero(sk)))
N8 = [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)]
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

def length(l): return sum(np.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) for i in range(1, len(l)))

res = []
for l in lines:
    free = (l[0] in nodes and len(nb[l[0]]) == 1) or (l[-1] in nodes and len(nb[l[-1]]) == 1)
    if length(l) < (minlen if free else 3): continue
    a = np.array(l, dtype=float)
    if RIDGE and len(a) >= 7:
        # Skjelettet går i trappetrinn fra piksel til piksel. Hvert punkt flyttes til snittet av naboene, endene står stille.
        closed = l[0] == l[-1]
        k = np.ones(7) / 7
        pad = np.concatenate([a[-4:-1], a, a[1:4]]) if closed else np.concatenate([np.repeat(a[:1], 3, 0), a, np.repeat(a[-1:], 3, 0)])
        sm = np.stack([np.convolve(pad[:, 0], k, 'valid'), np.convolve(pad[:, 1], k, 'valid')], 1)
        if not closed: sm[0], sm[-1] = a[0], a[-1]
        a = sm
    a = measure.approximate_polygon(a, T)
    res.append([int(round(v * 2 / Z)) for y, x in a for v in (x, y)])  # halve piksler i skanningen
res.sort(key=len, reverse=True)
edges.sort(key=len, reverse=True)
js = f"// core/carvingPlates/{name}.js\n// Laget av tools/trace_line_plate.py. Endres ikke for hånd.\nexport default {json.dumps({'w': (x1 - x0) * 2, 'h': (y1 - y0) * 2, 'lines': res, **({'dark': [edges]} if edges else {})}, separators=(',', ':'))};\n"
open(f'core/carvingPlates/{name}.js', 'w').write(js)
print(len(res) + len(edges), 'streker', len(js) // 1024, 'KB')
