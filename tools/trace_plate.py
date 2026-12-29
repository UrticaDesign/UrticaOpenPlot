#!/usr/bin/env python3
"""tools/trace_plate.py
Sporer strekene i en gammel plansje (kobberstikk eller litografi) til linjer, for «Gamle naturplansjer».
Hver strek i trykket blir én linje midt i streken, så tegningen følger originalen og ikke er stilisert.

Bruk:  python3 tools/trace_plate.py skann.jpg ut.json --crop x0,y0,x1,y1 [--light] [--low 20 --high 34]
  --crop   utsnittet med motivet, i bildepunkter i skannet
  --light  motivet er lyst på mørk bunn (Haeckels tavler); ellers mørke streker på lyst papir
  --keep   maske (PNG, hvit = behold) i samme størrelse som utsnittet
Trenger numpy, scipy, scikit-image og Pillow. Resultatet: {"w","h","lines":[[x,y,x,y,...],...]}, lengste strek først.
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
    sk = morphology.skeletonize(ink)
    h, w = sk.shape
    pad = np.zeros((h + 2, w + 2), bool)
    pad[1:-1, 1:-1] = sk
    deg = sum(pad[1 + dy:h + 1 + dy, 1 + dx:w + 1 + dx] for dy, dx in N8) * sk
    on = lambda y, x: 0 <= y < h and 0 <= x < w and sk[y, x]
    nb = lambda p: [(p[0] + dy, p[1] + dx) for dy, dx in N8 if on(p[0] + dy, p[1] + dx)]
    nodes = set(zip(*np.nonzero(sk & (deg != 2))))
    nodes = {(int(y), int(x)) for y, x in nodes}
    used, paths = set(), []
    edge = lambda a, b: (a, b) if a < b else (b, a)

    def walk(a, b):
        path, prev, cur = [a, b], a, b
        while cur not in nodes:
            nxt = [q for q in nb(cur) if q != prev and edge(cur, q) not in used]
            if not nxt:
                break
            nxt.sort(key=lambda q: abs(q[0] - cur[0]) + abs(q[1] - cur[1]))
            used.add(edge(cur, nxt[0]))
            prev, cur = cur, nxt[0]
            path.append(cur)
        return path

    for n in nodes:
        for q in nb(n):
            if edge(n, q) not in used:
                used.add(edge(n, q))
                paths.append(walk(n, q))
    seen = np.zeros_like(sk)
    for p in paths:
        for y, x in p:
            seen[y, x] = True
    for y, x in zip(*np.nonzero(sk & ~seen)):  # lukkede ringer uten kryss
        p = (int(y), int(x))
        if seen[p]:
            continue
        q = nb(p)
        if not q:
            continue
        used.add(edge(p, q[0]))
        path = walk(p, q[0])
        for yy, xx in path:
            seen[yy, xx] = True
        paths.append(path + [path[0]] if len(path) > 8 else path)
    return paths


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
            idx = np.asarray(tree.query_ball_point(e, max(gap, far)), int)
            if len(idx):  # regnet for alle nabopunktene på én gang: ellers tar tette tegninger mange minutter
                idx = idx[~((owner[idx] == k) & (np.abs(along[idx] - here) < 3 * max(gap, far)))]
            if len(idx):
                v = pts[idx] - e
                dist = np.hypot(v[:, 0], v[:, 1])
                ahead = np.where(dist > 0, (v @ d) / np.where(dist > 0, dist, 1), 1.0)
                ok = (dist <= gap) & ((dist <= snap) | (ahead >= cone))
                if ok.any():
                    j = int(np.argmin(np.where(ok, dist, np.inf)))
                    best = (float(dist[j]), int(idx[j]))
                ok = ahead >= 0.7
                if ok.any():
                    j = int(np.argmin(np.where(ok, dist, np.inf)))
                    wide = (float(dist[j]), int(idx[j]))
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


def trace(rgb, light=False, low=20, high=34, size=15, keep=None, shortest=9, tol=0.9, speck=40, blur=0.8, thick=11, snap=2.0, gap=10.0, cone=0.8, proof=0.85, far=40.0, groups=False, extra=(), drop=None, hat=None, lonely=None, lines=None):
    """Tynne streker (2–3 bildepunkter) blir hele først når bildet er forstørret til det dobbelte før sporingen:
    forstørr `rgb` og `keep` selv, og gi `blur` 1.6, `speck` rundt 120, `thick` rundt 25 og dobbel `snap` og `gap`.
    Tette skraveringer (kobberstikk) trenger streng `cone` og `proof`, ellers hektes nabostreker sammen i endene.
    Med `groups` gis også gruppen hver strek hører til (streker som møtes, er i samme gruppe), og forbindelsene
    mellom løse ender og nærmeste strek: se meet(). `extra` er ferdige streker som skal med (rette kalknåler funnet for seg),
    og `drop(strek)` sier hvilke sporede streker de erstatter. `hat` er et eget mål for blekk (samme størrelse som bildet),
    brukt i stedet for ink_hat() der bunnen er grå og kornete: se ink_flat() i build_plates.py. `lonely` = (lengde, avstand)
    tar bort korte streker som ligger for seg selv, lenger enn avstanden fra alle andre streker (flekker i papiret)."""
    # `lines` er en ferdig maske med én bildepunkt brede midtlinjer (trace_ink.centre_lines): da trengs ingen blekkmaske
    ink, blob = (lines, np.zeros_like(lines)) if lines is not None else ink_mask(rgb, light, low, high, size, keep, speck=speck, blur=blur, thick=thick, hat=hat)
    paths = join_straight(skeleton_paths(ink))
    rings = [[(int(round(y)), int(round(x))) for y, x in c] for c in measure.find_contours(ndi.gaussian_filter(blob.astype(float), 1.2), 0.5) if len(c) > 30]
    paths += rings
    out = []
    for p in paths:
        arr = np.array([(x, y) for y, x in p], float)
        if len(arr) < 2:
            continue
        length = float(np.hypot(*np.diff(arr, axis=0).T).sum())
        if length < shortest:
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


def trace_fine(rgb, keep=None, up=3, wide=0.8, long=2.2, low=0.025, high=0.06, shortest=6, tol=0.5, gap=10.0, size=13):
    """Sporing der alle strekene skal med (Urtica 28. des.: «Det er fortsatt streker som ikke blir med, men som burde
    bli med»). Midtlinjene finnes av trace_ink.centre_lines() (laget i skjelett-tråden): skannet forstørres `up` ganger,
    og seksten avlange filtre finner streken der papiret er lysere på begge sider, så tynne, bleke og tette streker
    blir egne linjer og ikke et nett. `wide` er omtrent en tredel av strekbredden i skannets bildepunkter (2 for tykke
    streker). Gir det samme som trace(groups=True), i skannets egne bildepunkter."""
    from trace_ink import centre_lines
    if keep is not None:
        keep = np.asarray(Image.fromarray(keep).resize((rgb.width * up, rgb.height * up), Image.NEAREST))
    # Blekket måles mot bunnen like ved (ink_hat), så streker oppå mørk fargelegging også kommer med
    line, strength = centre_lines(rgb, zoom=up, wide=wide, long=long, low=low, high=high, keep=keep, d=np.clip(ink_hat(rgb, False, size, 0.5) / 160, 0, 1))
    # Helt svarte felt og svært tykke streker har ingen midtlinje å finne: de får et omriss, som i trace()
    blob = ink_mask(rgb, False, 22, 36, 13)[1]
    rings = [measure.approximate_polygon(np.array([(x * up, y * up) for y, x in c]), tol * up) for c in measure.find_contours(ndi.gaussian_filter(blob.astype(float), 1.2), 0.5) if len(c) > 30]
    if keep is not None:
        rings = [r for r in rings if keep[int(r[0][1]), int(r[0][0])]]
    big = rgb.resize((rgb.width * up, rgb.height * up), Image.BICUBIC)
    strokes, group, joins, near = trace(big, False, low, high, 0, None, shortest=shortest * up, tol=tol * up, snap=2.0 * up, gap=gap * up,
                                        far=40.0 * up, groups=True, hat=strength, lines=line, extra=rings)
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
