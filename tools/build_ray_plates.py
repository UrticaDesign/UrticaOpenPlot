#!/usr/bin/env python3
"""tools/build_ray_plates.py
Fiskene fra de to plansjene «Fishes lately discovered on the coasts of Cornwal by the Reverend Mr George Jago» i
John Ray, «Synopsis methodica avium & piscium» (London 1713), stukket av Sutton Nicholls. Skann: Wellcome Collection
i Internet Archive (b30535165, Public Domain Mark), bilde 0397 og 0399.

Hver plansje spores én gang med trace_fine() (tools/trace_plate.py). Fiskene ligger tett og dels over hverandre, så
hver fisk har et grovt omriss tegnet for hånd her (FISH), som vokser ut til fiskens eget blekk og deles mot naboene
etter hvem som er nærmest. Tekst og målestreker klippes bort (TEXT). En strek hører til fisken som midten ligger i.
Stående fisker legges ned, med hodet mot høyre: bare kvarte omdreininger, så ingenting tegnes om.

Bruk:  python3 -I tools/build_ray_plates.py <mappe med r_b30535165_0397.jpg og r_b30535165_0399.jpg> [id …]
Trenger numpy, scipy, scikit-image og Pillow.
"""
import json
import os
import pickle
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_plates import IIIF, pack  # noqa: E402
from trace_plate import trace_fine  # noqa: E402

BOOK = 'b30535165'
# id: (plansje, kvarte omdreininger med klokka, grovt omriss i skannets bildepunkter)
FISH = {
    'rayKitt': ('0397', 0, [(30, 800), (450, 780), (900, 950), (1250, 560), (1800, 270), (2500, 230), (3200, 330), (3500, 560), (3640, 600), (3640, 800), (3900, 950), (4150, 1300), (4000, 1600), (3600, 1850), (3000, 2200), (2400, 2330), (1900, 2300), (1500, 2100), (1250, 1650), (900, 1500), (500, 1400), (30, 1450)]),
    'rayCook': ('0397', 3, [(480, 1480), (900, 1480), (900, 1900), (1000, 2200), (1100, 2100), (1150, 2500), (1280, 3000), (1250, 3400), (1050, 3800), (1000, 4200), (900, 4600), (750, 4700), (600, 4550), (400, 4200), (300, 3800), (100, 3100), (100, 3000), (300, 3000), (250, 2300), (450, 2050), (500, 1800)]),
    'rayGoldsinny': ('0397', 0, [(1250, 3350), (1400, 3150), (1800, 2900), (2200, 2550), (2600, 2400), (2900, 2380), (2930, 2500), (2750, 2700), (2600, 2850), (2450, 3050), (2100, 3250), (1950, 3500), (1750, 3500), (1700, 3350), (1450, 3700), (1250, 3500)]),
    'rayWhiff': ('0397', 1, [(3550, 2150), (3750, 2250), (4000, 2100), (4150, 2250), (3950, 3000), (3850, 3200), (3950, 4100), (3750, 4300), (3500, 4700), (3350, 5100), (2900, 5500), (2250, 5620), (2050, 5900), (2050, 6500), (1300, 6200), (1250, 6100), (1750, 5600), (1750, 5450), (1700, 4800), (1800, 4200), (2000, 3650), (2600, 3000), (3200, 2620), (3400, 2400)]),
    'rayPoorCod': ('0397', 3, [(1400, 3950), (1750, 4150), (1500, 4350), (1400, 4600), (1450, 4900), (1300, 5200), (1200, 5600), (1150, 5900), (800, 6200), (600, 6500), (400, 6600), (250, 6500), (120, 5950), (350, 5800), (450, 5400), (500, 5100), (900, 4900), (900, 4600), (1250, 4450), (1350, 4200)]),
    'rayComber': ('0397', 1, [(3900, 4200), (4050, 4150), (4080, 4500), (3950, 4900), (3900, 5100), (3950, 5300), (3850, 5600), (3800, 5800), (3500, 5900), (3450, 6300), (3300, 6550), (3050, 6500), (3000, 6300), (3200, 6000), (3150, 5600), (3250, 5000), (3450, 4650), (3700, 4350)]),
    'rayGurnard': ('0399', 1, [(350, 500), (900, 400), (1050, 500), (1050, 1000), (1450, 1200), (1480, 1450), (1050, 1300), (1300, 1700), (1150, 2300), (950, 2700), (850, 3100), (700, 3250), (1050, 4050), (350, 4100), (620, 3250), (520, 3000), (150, 2500), (150, 2050), (120, 1600), (400, 1000)]),
    'rayForkbeard': ('0399', 1, [(1650, 1150), (2000, 1150), (2300, 1200), (2250, 1350), (2400, 1700), (2450, 2100), (2700, 2300), (2850, 2800), (2700, 2900), (2650, 3400), (2700, 4000), (2600, 4800), (2400, 5400), (2200, 5800), (2300, 6100), (2200, 6450), (1900, 6500), (1850, 6100), (1900, 5800), (1700, 5600), (1500, 4800), (1250, 3400), (800, 3250), (1300, 2650), (1500, 2500), (1500, 1600)]),
    'rayTadpoleFish': ('0399', 1, [(2950, 450), (3250, 380), (3500, 500), (3450, 1000), (3950, 1150), (3900, 1350), (3400, 1200), (3450, 2000), (3200, 2900), (3200, 3250), (3000, 3300), (2950, 2950), (2850, 2400), (2850, 1500), (2900, 900)]),
    'rayRockling': ('0399', 1, [(2750, 3250), (2900, 3450), (3200, 3300), (3150, 3600), (3250, 3900), (3450, 4000), (3400, 4200), (3200, 4250), (3250, 5000), (3300, 5600), (3250, 6100), (3250, 6500), (3000, 6550), (2950, 6100), (2750, 5400), (2700, 4500), (2750, 4000)]),
    'raySandeel': ('0399', 1, [(3700, 1750), (3850, 1850), (3950, 2500), (4000, 3200), (4050, 4400), (4000, 5400), (3900, 5900), (4050, 6350), (3600, 6350), (3700, 5900), (3500, 4800), (3450, 3500), (3550, 2400)]),
    'rayShanny': ('0399', 1, [(900, 4450), (1150, 4450), (1250, 4700), (1300, 5000), (1450, 5200), (1500, 5700), (1600, 6300), (1400, 6450), (1250, 6000), (1100, 5600), (900, 5350), (750, 4950), (900, 4800)]),
}
# Figuren merket «A» nederst til venstre på den andre plansjen er ikke med: det er ikke funnet hvilken art den er.
OTHER = {'0399': [[(280, 4600), (400, 4600), (550, 5500), (800, 5700), (1150, 5700), (1150, 6000), (950, 6200), (900, 6500), (650, 6600), (500, 6200), (150, 6150), (130, 5850), (450, 5800), (350, 5200)]]}
# Tekst, figurnummer og målestreker, i skannets bildepunkter
TEXT = {
    '0397': [(0, 100, 1350, 560), (1650, 150, 1960, 300), (2350, 130, 3700, 250), (380, 660, 1000, 860), (3700, 560, 4220, 880), (60, 3750, 420, 4130), (520, 4440, 640, 4600),
             (100, 4700, 700, 5000), (100, 6250, 260, 6450), (2150, 5650, 2750, 5830), (3480, 5850, 4220, 6200), (3800, 4050, 4080, 4170), (2900, 2330, 3050, 2460), (3900, 2180, 4050, 2330),
             (2800, 2560, 2920, 2700), (3985, 2640, 4080, 2960), (300, 6600, 560, 6700), (0, 0, 25, 6774)],
    '0399': [(780, 250, 1300, 420), (3740, 1700, 4150, 1860), (2230, 5750, 2700, 5950), (850, 6500, 1000, 6650), (60, 3050, 530, 3350),
             (1005, 480, 1070, 880), (2280, 1220, 2330, 1530), (3460, 560, 3530, 800), (3232, 4200, 3300, 4520), (3915, 2230, 3990, 2545), (840, 5320, 985, 5540)],
}
S = 4  # maskene regnes i kvart størrelse
HALF = 2  # strekene lagres i halv størrelse: skannet er over fire tusen punkter bredt


def masks(rgb, plate, grow=220):
    """Hver fisks flate på plansjen: omrisset, vokst ut til blekket som henger sammen med det, delt mot naboene."""
    small = rgb.resize((rgb.width // S, rgb.height // S), Image.LANCZOS)
    grey = np.asarray(small.convert('L')).astype(np.float32)
    ink = (ndi.grey_closing(grey, size=21) - grey) > 40
    dense = ndi.gaussian_filter(ink.astype(np.float32), 2.5) > 0.10
    for x0, y0, x1, y1 in TEXT[plate]:
        dense[y0 // S:y1 // S, x0 // S:x1 // S] = False
    names = [pid for pid, f in FISH.items() if f[0] == plate]
    shapes = [FISH[pid][2] for pid in names] + OTHER.get(plate, [])
    inside, far = [], []
    for shape in shapes:
        m = Image.new('L', small.size, 0)
        ImageDraw.Draw(m).polygon([(x / S, y / S) for x, y in shape], fill=255)
        inside.append(np.asarray(m) > 0)
        far.append(ndi.distance_transform_edt(~inside[-1]))
    far = np.array(far)
    nearest, least = far.argmin(0), far.min(0)
    out = {}
    for i, pid in enumerate(names):
        zone = (nearest == i) & (least < grow / S) & dense
        lab, _ = ndi.label(zone | (inside[i] & dense))
        hit = np.unique(lab[inside[i]])
        out[pid] = ndi.binary_fill_holes(np.isin(lab, hit[hit > 0]))
    return out


def turn(points, quarters, w, h):
    """Punkter dreid et antall kvarte omdreininger med klokka, i et bilde på w × h."""
    x, y = points[:, 0], points[:, 1]
    for _ in range(quarters % 4):
        x, y, w, h = h - y, x, h, w
    return np.stack([x, y], 1)


def build(scans, root, only):
    for plate in ('0397', '0399'):
        names = [pid for pid, f in FISH.items() if f[0] == plate and (not only or pid in only)]
        if not names:
            continue
        rgb = Image.open(os.path.join(scans, f'r_{BOOK}_{plate}.jpg')).convert('RGB')
        cache = os.path.join(scans, f'ray_{plate}.pkl')
        if os.path.exists(cache):
            lines, groups, joins, near = pickle.load(open(cache, 'rb'))
        else:
            lines, groups, joins, near = trace_fine(rgb, np.ones((rgb.height, rgb.width), bool), up=1)
            pickle.dump((lines, groups, joins, near), open(cache, 'wb'))
        lines = [np.asarray(s).reshape(-1, 2) for s in lines]
        mid = np.array([s[len(s) // 2] for s in lines])
        area = masks(rgb, plate)
        for pid in names:
            m = area[pid].copy()
            for tx0, ty0, tx1, ty1 in TEXT[plate]:
                m[ty0 // S:ty1 // S, tx0 // S:tx1 // S] = False
            at = m[np.clip(mid[:, 1] // S, 0, m.shape[0] - 1).astype(int), np.clip(mid[:, 0] // S, 0, m.shape[1] - 1).astype(int)]
            ys, xs = np.nonzero(m)
            x0, y0, x1, y1 = max(0, xs.min() * S - 20), max(0, ys.min() * S - 20), min(rgb.width, xs.max() * S + 24), min(rgb.height, ys.max() * S + 24)
            w, h, q = x1 - x0, y1 - y0, FISH[pid][1]
            new, kept = {}, []
            for i in np.nonzero(at)[0]:
                p = turn(lines[i] - (x0, y0), q, w, h) // HALF
                p = p[np.r_[True, np.any(np.diff(p, axis=0) != 0, axis=1)]]
                if len(p) > 1:
                    new[i] = len(kept)
                    kept.append(p.astype(int))
            place = lambda xy: (turn(np.array([xy], float) - (x0, y0), q, w, h)[0] / HALF).round(1).tolist()
            move = lambda rows: [place(j[:2]) + place(j[2:4]) + [int(new[int(j[4])]), int(new[int(j[5])])] + [round(float(v) / HALF, 1) for v in j[6:]] for j in rows if int(j[4]) in new and int(j[5]) in new]
            ids = {}
            tw, th = (h, w) if q % 2 else (w, h)
            data = {'w': int(tw // HALF), 'h': int(th // HALF), 'outline': [], 'lines': pack(kept), 'rays': [], 'groups': [ids.setdefault(int(groups[i]), len(ids)) for i in new],
                    'joins': move(joins), 'near': move(near), 'tone': None}
            with open(os.path.join(root, f'core/plates/{pid}.js'), 'w') as f:
                f.write(f'// core/plates/{pid}.js\n// Laget av tools/build_ray_plates.py fra skannet {IIIF.format(BOOK, int(plate) - 1)}\n'
                        f'// (utsnitt {(int(x0), int(y0), int(x1), int(y1))}, dreid {q} kvarte omdreininger, halv størrelse). lines er pakket som tekst (se pack() i tools/build_plates.py).\n'
                        f'// groups: hvilken gruppe av streker som møtes hver strek hører til · joins: forbindelser der skannet viser blekk [x, y, x, y, strek, strek]\n'
                        f'// near: løse ender som peker mot en strek [.., avstand]. Ikke rediger for hånd.\n'
                        f'export default {json.dumps(data, separators=(",", ":"))};\n')
            picture = rgb.crop((int(x0), int(y0), int(x1), int(y1)))
            picture = picture.rotate(-90 * q, expand=True) if q else picture
            picture.thumbnail((1400, 1400), Image.LANCZOS)
            picture.save(os.path.join(root, f'assets/plates/{pid}.jpg'), quality=72, optimize=True)
            print(pid, (data['w'], data['h']), 'streker', len(kept), 'grupper', len(ids), flush=True)


if __name__ == '__main__':
    build(sys.argv[1], os.path.dirname(os.path.dirname(os.path.abspath(__file__))), sys.argv[2:])
