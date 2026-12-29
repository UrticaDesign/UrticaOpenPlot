"""Gjør omrissene fra tools/trace_rock_field.py om til core/rockPlates/<id>.js.
Hver figur blir flater: ytterkant først, så hullene i den. Tall er halve piksler i skanningen.
Bruk: python3 -I tools/build_rock_plate.py sporet.json id"""
import sys, json
src, name = sys.argv[1], sys.argv[2]
d = json.load(open(src))

def inside(pt, ring):
    x, y = pt; c = False
    for i in range(len(ring)):
        (x1, y1), (x2, y2) = ring[i], ring[i - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c

figs = []
for f in d['figs']:
    rings = f['rings']
    depth = [sum(inside(r[0], o) for j, o in enumerate(rings) if j != i) for i, r in enumerate(rings)]
    regions = []
    for i, r in enumerate(rings):
        if depth[i] % 2: continue
        holes = [h for j, h in enumerate(rings) if depth[j] == depth[i] + 1 and inside(h[0], r)]
        regions.append([[round(v * 2) for p in ring for v in p] for ring in [r, *holes]])
    figs.append(regions)
js = f"// core/rockPlates/{name}.js\n// Laget av tools/build_rock_plate.py. Endres ikke for hånd.\nexport default {json.dumps({'w': d['w'] * 2, 'h': d['h'] * 2, 'figs': figs}, separators=(',', ':'))};\n"
open(f'core/rockPlates/{name}.js', 'w').write(js)
print(len(figs), 'figurer', sum(len(r) for f in figs for r in f), 'flater', len(js) // 1024, 'KB')
