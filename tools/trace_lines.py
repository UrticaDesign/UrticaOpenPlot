#!/usr/bin/env python3
"""tools/trace_lines.py
Sporer strekene i en gammel strektegning til linjer midt i hver strek. Brukt av tools/trace_plants.py.
Dette er tools/trace_plate.py slik den er i «Gamle naturplansjer» (med `hat`, `lonely`, `joins` og `near`), lagt i
en egen fil så planteverktøyene ikke er avhengige av rekkefølgen de to kommer inn i. Trenger numpy, scipy,
scikit-image og Pillow.
"""
import argparse, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage import filters, measure, morphology

N8 = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def ink_hat(rgb, light, size, blur=0.8):
    """Hvor mye mørkere hvert punkt er enn omgivelsene (0–255): tynne streker står igjen, fargelagte flater forsvinner."""
    a = np.asarray(rgb).astype(np.float32)
    g = a.max(axis=2) if light else a.min(axis=2)
    if light:
        g = 255 - g
    g = ndi.gaussian_filter(g, blur)
    bg = ndi.grey_closing(g, size=(size, size))
    return (bg - g) * 255 / (bg + 60)  # i forhold til bunnen, så streker i mørke partier også kommer med


def ink_mask(rgb, light, low, high, size, keep=None, speck=40, thick=11, blur=0.8, hat=None):
    hat = ink_hat(rgb, light, size, blur) if hat is None else hat
    ink = filters.apply_hysteresis_threshold(hat, low, high)
    if keep is not None:
        ink &= keep
    ink = morphology.remove_small_objects(ink, max_size=speck)
    # Der strekene har grodd sammen til en flekk, ville midtlinjene blitt et nett. Flekken får et omriss i stedet.
    blob = ndi.binary_opening(ink, structure=np.ones((thick, thick), bool))
    blob = morphology.remove_small_objects(blob, max_size=thick * thick * 3)
    blob = ndi.binary_dilation(blob, iterations=3) & ink
    return ink & ~blob, blob


def skeleton_paths(ink):
    """Midtlinjene i blekket som stier av (y, x). Kryss og ender er knuter; punkter som ligger inntil hverandre i et
    kryss, regnes som én knute med ett felles punkt. Hver bit mellom to knuter blir én sti, så ingen del av
    skjelettet faller ut (Urtica 28. des. 2026: alle strekene i originalen skal med)."""
    sk = morphology.skeletonize(ink)
    h, w = sk.shape
    pad = np.zeros((h + 2, w + 2), bool)
    pad[1:-1, 1:-1] = sk
    deg = sum(pad[1 + dy:h + 1 + dy, 1 + dx:w + 1 + dx] for dy, dx in N8) * sk
    eight = np.ones((3, 3), bool)
    knot, nk = ndi.label(sk & (deg != 2), structure=eight)
    centre = ndi.center_of_mass(np.ones_like(knot), knot, range(1, nk + 1)) if nk else []
    centre = [(int(round(y)), int(round(x))) for y, x in centre]
    limb, nl = ndi.label(sk & (deg == 2), structure=eight)
    knots_at = lambda y, x: [knot[y + dy, x + dx] for dy, dx in N8 if 0 <= y + dy < h and 0 <= x + dx < w and knot[y + dy, x + dx]]
    paths = []
    spans = ndi.find_objects(limb)
    for i, sl in enumerate(spans, 1):
        ys, xs = np.nonzero(limb[sl] == i)
        cells = {(int(y) + sl[0].start, int(x) + sl[1].start) for y, x in zip(ys, xs)}
        inside = lambda p: [(p[0] + dy, p[1] + dx) for dy, dx in N8 if (p[0] + dy, p[1] + dx) in cells]
        tips = [p for p in cells if len(inside(p)) <= 1]
        start = min(tips) if tips else min(cells)
        path, seen = [start], {start}
        while True:
            nxt = [q for q in inside(path[-1]) if q not in seen]
            if not nxt:
                break
            cur = path[-1]
            nxt.sort(key=lambda q: abs(q[0] - cur[0]) + abs(q[1] - cur[1]))
            path.append(nxt[0])
            seen.add(nxt[0])
        first = knots_at(*path[0])
        last = [k for k in knots_at(*path[-1])]
        if len(path) == 1 and len(set(first)) > 1:
            first, last = first[:1], [k for k in last if k != first[0]]
        if not tips and not first and len(path) > 8:  # lukket ring uten kryss
            path.append(path[0])
        if first:
            path.insert(0, centre[first[0] - 1])
        if last:
            path.append(centre[last[0] - 1])
        if len(path) > 1:
            paths.append(path)
    return paths


def reach_tips(paths, ink, count, back=6, far=40):
    """Midtlinjen i en strek stopper en halv strekbredde før streken slutter. Hver løse ende føres rett fram så langt
    blekket i skannet rekker, så spisser og tagger blir hele. Ender som møter andre streker, røres ikke."""
    h, w = ink.shape
    out = []
    for p in paths:
        p = list(p)
        if len(p) > 2 and p[0] != p[-1]:
            for end in (0, -1):
                tip = p[end]
                if count.get(tip, 0) != 1:
                    continue
                ref = p[min(back, len(p) - 1)] if end == 0 else p[max(-back - 1, -len(p))]
                d = np.array(tip, float) - np.array(ref, float)
                n = np.linalg.norm(d)
                if n < 2:
                    continue
                d /= n
                last = None
                for k in range(1, far + 1):
                    y, x = int(round(tip[0] + d[0] * k)), int(round(tip[1] + d[1] * k))
                    if not (0 <= y < h and 0 <= x < w and ink[y, x]):
                        break
                    last = (y, x)
                if last and last != tip:
                    if end == 0:
                        p.insert(0, last)
                    else:
                        p.append(last)
        out.append(p)
    return out


def join_straight(paths, straight=-0.7):
    """I et kryss fortsetter en strek i den biten som går rettest videre."""
    def heading(i, end):
        p = paths[i]
        a = np.array(p[-1] if end else p[0], float)
        b = np.array(p[max(-len(p), -8)] if end else p[min(len(p) - 1, 7)], float)
        d = a - b
        n = np.linalg.norm(d)
        return d / n if n else d

    at = {}
    for i, p in enumerate(paths):
        at.setdefault(p[0], []).append((i, 0))
        at.setdefault(p[-1], []).append((i, 1))
    mate = {}
    for ends in at.values():
        if len(ends) < 2:
            continue
        pairs = sorted((float(np.dot(heading(*a), heading(*b))), a, b) for k, a in enumerate(ends) for b in ends[k + 1:] if a[0] != b[0])
        for c, a, b in pairs:
            if c > straight:
                break
            if a not in mate and b not in mate:
                mate[a], mate[b] = b, a
    done, out = set(), []
    for i in range(len(paths)):
        if i in done:
            continue
        # gå bakover til starten av kjeden
        cur, end = i, 0
        guard = 0
        while (cur, end) in mate and guard < len(paths):
            cur, e2 = mate[(cur, end)]
            end = 1 - e2
            guard += 1
            if cur == i:
                break
        line, first = [], True
        end = 1 - end  # vi går ut gjennom den andre enden
        while cur not in done:
            done.add(cur)
            seg = paths[cur] if end == 1 else paths[cur][::-1]
            line += seg if first else seg[1:]
            first = False
            if (cur, end) not in mate:
                break
            cur, e2 = mate[(cur, end)]
            end = 1 - e2
        out.append(line)
    return out


def outline(mask, smooth=2.0, tol=0.9, least=200):
    """Omrisset av motivet (en maske), som lukkede linjer."""
    rings = measure.find_contours(ndi.gaussian_filter(mask.astype(float), smooth), 0.5)
    return [np.round(measure.approximate_polygon(c[:, ::-1], tol)).astype(int) for c in rings if len(c) >= least]


def meet(strokes, hat, low, snap=2.0, gap=10.0, cone=0.8, proof=0.85, far=40.0):
    """Løse ender skal møte en annen strek, ende mot ende eller ende mot strek (Urtica 27. des.).
    En ende som ligger nærmere enn `snap` bildepunkter fra en annen strek, flyttes inntil den. En ende som peker mot
    en strek innen `gap`, får en forbindelse dit (i `joins`, strekene selv endres ikke: Urtica 27. des. vil kunne velge),
    men bare når skannet viser blekk i mellomrommet (`hat`): en skravering som
    står for seg selv i originalen, blir stående for seg selv.
    `cone` er hvor rett fram enden må peke (cosinus), `proof` hvor mye blekk som kreves, som andel av terskelen `low`.
    Ender som fortsatt er løse, men peker mot en strek innen `far`, kommer i `near` med avstanden: de kan lukkes
    etter valg, uten at skannet viser blekk der. Gir strekene, gruppen hver strek er i, joins og near.
    joins: (x, y, x, y, strek, strek) · near: (x, y, x, y, strek, strek, avstand)."""
    from scipy.spatial import cKDTree
    n = len(strokes)
    parent = list(range(n))

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a

    pts, owner, along = [], [], []
    total = []
    for k, st in enumerate(strokes):
        seg = np.hypot(*np.diff(st, axis=0).T)
        cum = np.concatenate([[0], np.cumsum(seg)])
        total.append(cum[-1])
        for a in range(len(st) - 1):
            m = max(1, int(np.ceil(seg[a] / 1.5)))
            t = np.arange(m)[:, None] / m
            pts.append(st[a] + (st[a + 1] - st[a]) * t)
            owner.append(np.full(m, k))
            along.append(cum[a] + seg[a] * t[:, 0])
        pts.append(st[-1:])
        owner.append([k])
        along.append([cum[-1]])
    pts, owner, along = np.vstack(pts), np.concatenate(owner), np.concatenate(along)
    tree = cKDTree(pts)
    h, w = hat.shape

    def inked(a, b):
        m = max(2, int(np.hypot(*(b - a))))
        q = a + (b - a) * (np.arange(1, m)[:, None] / m)
        v = hat[np.clip(np.round(q[:, 1]).astype(int), 0, h - 1), np.clip(np.round(q[:, 0]).astype(int), 0, w - 1)]
        return len(v) == 0 or (v.mean() >= proof * low and v.min() >= 0.6 * proof * low)

    joins, free = [], []
    for k, st in enumerate(strokes):
        if len(st) > 2 and np.hypot(*(st[0] - st[-1])) < 1.5:  # lukket ring
            continue
        for end in (0, -1):
            e = st[end].copy()
            back = st[1] if end == 0 else st[-2]
            for b in (st[min(3, len(st) - 1)] if end == 0 else st[max(-4, -len(st))],):
                back = b if np.hypot(*(e - b)) > 1 else back
            d = e - back
            d = d / (np.hypot(*d) or 1)
            here = 0.0 if end == 0 else total[k]
            best = wide = None
            for i in tree.query_ball_point(e, max(gap, far)):
                o = owner[i]
                if o == k and abs(along[i] - here) < 3 * max(gap, far):
                    continue
                v = pts[i] - e
                dist = float(np.hypot(*v))
                ahead = (v @ d) / dist if dist else 1.0
                if dist <= gap and (dist <= snap or ahead >= cone) and (best is None or dist < best[0]):
                    best = (dist, i)
                if ahead >= 0.7 and (wide is None or dist < wide[0]):
                    wide = (dist, i)
            if best is not None and (best[0] <= snap or inked(e, pts[best[1]])):
                dist, i = best
                if dist <= snap:
                    st[end] = pts[i]
                else:
                    joins.append((e[0], e[1], pts[i][0], pts[i][1], k, int(owner[i])))
                parent[find(k)] = find(int(owner[i]))
            elif wide is not None:
                free.append((e[0], e[1], pts[wide[1]][0], pts[wide[1]][1], k, int(owner[wide[1]]), wide[0]))
    # Ender som peker mot hverandre, ville ellers gitt to forbindelser oppå hverandre
    seen, near = set(), []
    for f in sorted(free, key=lambda f: f[6]):
        key = tuple(sorted([(round(f[0]), round(f[1])), (round(f[2]), round(f[3]))]))
        if key not in seen:
            seen.add(key)
            near.append(f)
    return strokes, [find(k) for k in range(n)], joins, near


def trace(rgb, light=False, low=20, high=34, size=15, keep=None, shortest=9, tol=0.9, speck=40, blur=0.8, thick=11, snap=2.0, gap=10.0, cone=0.8, proof=0.85, far=40.0, groups=False, extra=(), drop=None, hat=None, lonely=None):
    """Tynne streker (2–3 bildepunkter) blir hele først når bildet er forstørret til det dobbelte før sporingen:
    forstørr `rgb` og `keep` selv, og gi `blur` 1.6, `speck` rundt 120, `thick` rundt 25 og dobbel `snap` og `gap`.
    Tette skraveringer (kobberstikk) trenger streng `cone` og `proof`, ellers hektes nabostreker sammen i endene.
    Med `groups` gis også gruppen hver strek hører til (streker som møtes, er i samme gruppe), og forbindelsene
    mellom løse ender og nærmeste strek: se meet(). `extra` er ferdige streker som skal med (rette kalknåler funnet for seg),
    og `drop(strek)` sier hvilke sporede streker de erstatter. `hat` er et eget mål for blekk (samme størrelse som bildet),
    brukt i stedet for ink_hat() der bunnen er grå og kornete: se ink_flat() i build_plates.py. `lonely` = (lengde, avstand)
    tar bort korte streker som ligger for seg selv, lenger enn avstanden fra alle andre streker (flekker i papiret)."""
    ink, blob = ink_mask(rgb, light, low, high, size, keep, speck=speck, blur=blur, thick=thick, hat=hat)
    raw = skeleton_paths(ink)
    count = {}  # hvor mange biter som møtes i hvert endepunkt: 1 = løs ende
    for p in raw:
        for e in (p[0], p[-1]):
            count[e] = count.get(e, 0) + 1
    bridge = lambda p: count.get(p[0], 0) > 1 and count.get(p[-1], 0) > 1 and p[0] != p[-1]
    paths = reach_tips(join_straight(raw), ink, count)
    rings = [[(int(round(y)), int(round(x))) for y, x in c] for c in measure.find_contours(ndi.gaussian_filter(blob.astype(float), 1.2), 0.5) if len(c) > 30]
    paths += rings
    out = []
    for p in paths:
        arr = np.array([(x, y) for y, x in p], float)
        if len(arr) < 2:
            continue
        length = float(np.hypot(*np.diff(arr, axis=0).T).sum())
        if length < shortest and not bridge(p):  # en kort bit mellom to kryss binder streker sammen og skal med
            continue
        if len(arr) > 5:  # glatter trappetrinnene fra bildepunktene
            k = np.ones(5) / 5
            sm = arr.copy()
            sm[2:-2, 0] = np.convolve(arr[:, 0], k, 'valid')
            sm[2:-2, 1] = np.convolve(arr[:, 1], k, 'valid')
            arr = sm
        if drop is None or not drop(arr):
            out.append((length, measure.approximate_polygon(arr, tol)))
    if lonely and len(out) > 1:
        from scipy.spatial import cKDTree
        dense = []
        for _, st in out:  # punkter tett langs hver strek
            seg = np.hypot(*np.diff(st, axis=0).T)
            t = np.concatenate([[0], np.cumsum(seg)])
            u = np.linspace(0, t[-1], max(2, int(t[-1] / 3) + 1))
            dense.append(np.column_stack([np.interp(u, t, st[:, 0]), np.interp(u, t, st[:, 1])]))
        owner = np.concatenate([np.full(len(d), i) for i, d in enumerate(dense)])
        tree = cKDTree(np.vstack(dense))
        keep = []
        for i, (length, st) in enumerate(out):
            if length < lonely[0]:
                near_other = any(owner[j] != i for p in dense[i] for j in tree.query_ball_point(p, lonely[1]))
                if not near_other:
                    continue
            keep.append((length, st))
        out = keep
    out += [(float(np.hypot(*np.diff(e, axis=0).T).sum()), np.asarray(e, float)) for e in extra]
    out.sort(key=lambda t: -t[0])
    strokes, group, joins, near = meet([s for _, s in out], ink_hat(rgb, light, size, blur) if hat is None else hat, low, snap, gap, cone, proof, far)
    strokes = [np.round(s).astype(int) for s in strokes]
    whole = lambda rows: [[int(round(v)) for v in r] for r in rows]
    return (strokes, group, whole(joins), whole(near)) if groups else strokes


def trace_fine(rgb, keep=None, up=3, low=14, high=28, size=13, ridge=0.55, blur=1.3, shortest=6, tol=0.5, gap=10.0, light=False):
    """Sporing der alle strekene skal med (Urtica 28. des.: «Det er fortsatt streker som ikke blir med, men som burde
    bli med»). Skannet forstørres `up` ganger før sporingen, så tynne streker blir hele. Tette, parallelle streker
    smelter ellers sammen til et nett: derfor regnes et punkt bare som blekk når det er minst `ridge` ganger så mørkt
    som det mørkeste like ved, altså på selve streken og ikke i dalen mellom to streker. Tersklene er lavere enn i
    trace(), så bleke streker kommer med. Gir det samme som trace(groups=True), i skannets egne bildepunkter."""
    big = rgb.resize((rgb.width * up, rgb.height * up), Image.BICUBIC)
    hat = ink_hat(big, light, size * up, blur)
    hat = np.where(hat > ridge * ndi.maximum_filter(hat, size=int(4 * up) | 1), hat, 0).astype(np.float32)
    if keep is not None:
        keep = np.asarray(Image.fromarray(keep).resize(big.size, Image.NEAREST))
    strokes, group, joins, near = trace(big, light, low, high, size * up, keep, shortest=shortest * up, tol=tol * up, speck=14 * up * up, blur=blur,
                                        thick=8 * up + 3, snap=2.0 * up, gap=gap * up, far=40.0 * up, groups=True, hat=hat)
    down = lambda v: int(round(v / up))
    out, kept = [], []
    for i, st in enumerate(strokes):  # nabopunkter som faller på samme bildepunkt etter forminskingen, slås sammen
        pts = [(down(x), down(y)) for x, y in st]
        pts = [q for j, q in enumerate(pts) if j == 0 or q != pts[j - 1]]
        if len(pts) > 1:
            kept.append(i)
            out.append(np.array(pts))
    new = {k: j for j, k in enumerate(kept)}
    rows = lambda rs, extra: [[down(r[0]), down(r[1]), down(r[2]), down(r[3]), new[r[4]], new[r[5]]] + [down(v) for v in r[6:6 + extra]] for r in rs if r[4] in new and r[5] in new]
    root = {}
    return out, [root.setdefault(group[k], len(root)) for k in kept], rows(joins, 0), rows(near, 1)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('scan')
    ap.add_argument('out')
    ap.add_argument('--crop')
    ap.add_argument('--light', action='store_true')
    ap.add_argument('--low', type=float, default=20)
    ap.add_argument('--high', type=float, default=34)
    ap.add_argument('--size', type=int, default=15)
    ap.add_argument('--keep')
    ap.add_argument('--shortest', type=float, default=9)
    a = ap.parse_args()
    im = Image.open(a.scan).convert('RGB')
    if a.crop:
        im = im.crop(tuple(int(v) for v in a.crop.split(',')))
    keep = np.asarray(Image.open(a.keep).convert('L').resize(im.size)) > 127 if a.keep else None
    lines = trace(im, a.light, a.low, a.high, a.size, keep, a.shortest)
    json.dump({'w': im.width, 'h': im.height, 'lines': [s.flatten().tolist() for s in lines]}, open(a.out, 'w'), separators=(',', ':'))
    print(len(lines), 'streker,', sum(len(s) for s in lines), 'punkter')
