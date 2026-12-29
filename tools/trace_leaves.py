#!/usr/bin/env python3
"""Sporer blader fra naturselvtrykk: omrisset og hele nervenettet til ett ekte blad.

Kilden er Alois Pokorny (1826–1886): «Österreichs Holzpflanzen», Wien 1864 (Internet Archive
osterreichsholz00poko, fri for opphavsrett). Bladene er trykt rett fra ekte blader (Naturselbstdruck), så ingen
tegner har vært innom. Her regnes ingenting ut: omrisset er kanten av avtrykket, og hver strek er en nerve i det.

Nervene får en rang etter hvor brede de er i avtrykket: 0 = midtnerve og sidenerver, 1 og 2 = nervene mellom dem,
3 = det fine nettet. Programmet bruker rangen til detaljnivåene.

Bruk:  python3 tools/trace_leaves.py <mappe med skann> [--check <mappe>] [id ...]
Skannene heter poko_<blad med fire sifre>.jpg (se scan_url). Data skrives til core/leafPlates/<id>.js.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage import filters, measure, morphology

sys.path.insert(0, str(Path(__file__).parent))
from trace_lines import skeleton_paths  # noqa: E402

BOOK = 'osterreichsholz00poko'
Image.MAX_IMAGE_PIXELS = None
COLORS = [(0, 0, 0), (200, 0, 0), (0, 0, 200), (150, 150, 150)]

# id: (blad i skannet, figur, punkt inne i bladet som andel av sidens bredde og høyde). Tavle n ligger på blad 567 + 2n.
LEAVES = {
    'oak': dict(leaf=583, fig='105', at=(0.30, 0.65)),
    'birch': dict(leaf=575, fig='61', at=(0.50, 0.25)),
    'downyBirch': dict(leaf=575, fig='67', at=(0.74, 0.42)),
    'alder': dict(leaf=577, fig='85', at=(0.705, 0.66)),
    'hazel': dict(leaf=581, fig='98', at=(0.325, 0.29)),
    'beech': dict(leaf=589, fig='132', at=(0.74, 0.48)),
    'goatWillow': dict(leaf=611, fig='302', at=(0.26, 0.25)),
    'aspen': dict(leaf=617, fig='375', at=(0.77, 0.63)),
    'ash': dict(leaf=633, fig='575', at=(0.48, 0.30)),
    'maple': dict(leaf=663, fig='1028', at=(0.69, 0.75)),
    'chestnut': dict(leaf=667, fig='1044', at=(0.29, 0.60)),
    'rowan': dict(leaf=689, fig='1238', at=(0.80, 0.71)),
    'lime': dict(leaf=653, fig='973', at=(0.27, 0.23)),
    'elm': dict(leaf=591, fig='139', at=(0.50, 0.25)),
}


def scan_url(leaf):
    return f'https://iiif.archive.org/image/iiif/3/{BOOK}%2F{BOOK}_jp2.zip%2F{BOOK}_jp2%2F{BOOK}_{leaf:04d}.jp2/full/max/0/default.jpg'


def find_leaf(page, at):
    """Utsnittet og masken til avtrykket som punktet `at` ligger i (i sidens egne bildepunkter)."""
    g = np.asarray(page, dtype=np.float32)
    paper = np.percentile(g, 90)
    tone = ndi.gaussian_filter(g[::4, ::4], 3)
    low = np.percentile(tone, 2)
    body = morphology.binary_closing(tone < paper - 0.15 * (paper - low), morphology.disk(4))
    lab, _ = ndi.label(body)
    y, x = int(at[1] * tone.shape[0]), int(at[0] * tone.shape[1])
    if not lab[y, x]:
        d, idx = ndi.distance_transform_edt(lab == 0, return_indices=True)
        if d[y, x] > 40:
            raise SystemExit(f'fant ikke noe blad ved {at}')
        y, x = idx[0][y, x], idx[1][y, x]
    ys, xs = np.nonzero(lab == lab[y, x])
    pad = 10
    if (xs.max() - xs.min()) > 0.8 * tone.shape[1]:
        raise SystemExit(f'bladet ved {at} henger sammen med resten av siden')
    return (max(0, (xs.min() - pad) * 4), max(0, (ys.min() - pad) * 4), min(g.shape[1], (xs.max() + pad) * 4), min(g.shape[0], (ys.max() + pad) * 4))


def heading(p, end, n=24):
    """Retningen ut av en ende, lest over et stykke så små bukter ikke teller."""
    a = np.array(p[-1] if end else p[0], float)
    b = np.array(p[max(-len(p), -n)] if end else p[min(len(p) - 1, n - 1)], float)
    d = a - b
    m = np.linalg.norm(d)
    return d / m if m else d


def join_veins(paths, weight, straight=-0.5):
    """I et kryss fortsetter den bredeste nerven i den biten som likner mest: rett videre og omtrent like bred.

    Det fine nettet har mange sidegreiner som går nesten rett ut. Uten bredden ville en bred nerve ofte fortsette ut
    i en tynn sidegrein, og resten av nerven bli stående igjen som egne biter."""
    at = {}
    for i, p in enumerate(paths):
        at.setdefault(p[0], []).append((i, 0))
        at.setdefault(p[-1], []).append((i, 1))
    mate = {}
    for ends in at.values():
        if len(ends) < 2:
            continue
        pairs = []
        for k, a in enumerate(ends):
            for b in ends[k + 1:]:
                if a[0] == b[0]:
                    continue
                c = float(np.dot(heading(paths[a[0]], a[1]), heading(paths[b[0]], b[1])))
                if c > straight:
                    continue
                wa, wb = weight[a[0]], weight[b[0]]
                # bredest først; mellom like brede teller rettest
                pairs.append((-min(wa, wb) * (0.5 - 0.5 * c), a, b))
        for _, a, b in sorted(pairs):
            if a not in mate and b not in mate:
                mate[a], mate[b] = b, a
    done, out = set(), []
    for i in range(len(paths)):
        if i in done:
            continue
        cur, end, guard = i, 0, 0
        while (cur, end) in mate and guard < len(paths):
            cur, e2 = mate[(cur, end)]
            end = 1 - e2
            guard += 1
            if cur == i:
                break
        line, first = [], True
        end = 1 - end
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


def same_vein(chains, lng, reach, shortest):
    """Gir hver kjede nummeret til nerven den hører til. To kjeder er samme nerve når en ende på den ene peker rett
    mot en ende på den andre, og hullet mellom dem er lite."""
    from scipy.spatial import cKDTree
    ends = [(i, e) for i, c in enumerate(chains) if lng[i] >= shortest for e in (0, 1)]
    group = list(range(len(chains)))
    if len(ends) < 2:
        return group
    pts = np.array([chains[i][-1] if e else chains[i][0] for i, e in ends], float)
    dirs = np.array([heading(chains[i], e) for i, e in ends])

    def find(k):
        while group[k] != k:
            group[k] = group[group[k]]
            k = group[k]
        return k

    pairs = []
    for a, b in cKDTree(pts).query_pairs(reach):
        if ends[a][0] == ends[b][0]:
            continue
        gap = pts[b] - pts[a]
        d = np.linalg.norm(gap)
        along = 1.0 if d < 3 else min(float(np.dot(gap / d, dirs[a])), float(np.dot(-gap / d, dirs[b])))
        if float(np.dot(dirs[a], dirs[b])) < -0.85 and along > 0.9:
            pairs.append((d, a, b))
    used = set()
    for _, a, b in sorted(pairs):
        if a in used or b in used:
            continue
        used.update((a, b))
        group[find(ends[a][0])] = find(ends[b][0])
    return [find(k) for k in range(len(chains))]


def trace_leaf(page, at, up=2):
    box = find_leaf(page, at)
    im = page.crop(box)
    im = im.resize((im.width * up, im.height * up), Image.LANCZOS)
    g = np.asarray(im, dtype=np.float32)
    paper = np.percentile(g, 97)
    soft = ndi.gaussian_filter(g, 1.2 * up)
    dark = np.percentile(soft, 8)
    body = soft < paper - 0.3 * (paper - dark)
    body = morphology.binary_closing(body, morphology.disk(3 * up))
    lab, _ = ndi.label(body)
    seed = (int((at[1] * page.height - box[1]) * up), int((at[0] * page.width - box[0]) * up))
    if not lab[seed]:
        idx = ndi.distance_transform_edt(lab == 0, return_indices=True)[1]
        seed = (idx[0][seed], idx[1][seed])
    mask = ndi.binary_fill_holes(lab == lab[seed])
    mask = morphology.binary_opening(mask, morphology.disk(1))
    ys, xs = np.nonzero(mask)
    cut = (max(0, xs.min() - 4 * up), max(0, ys.min() - 4 * up), min(mask.shape[1], xs.max() + 4 * up), min(mask.shape[0], ys.max() + 4 * up))
    mask, g, im = mask[cut[1]:cut[3], cut[0]:cut[2]], g[cut[1]:cut[3], cut[0]:cut[2]], im.crop(cut)
    box = (box[0] + cut[0] // up, box[1] + cut[1] // up, box[0] + cut[2] // up, box[1] + cut[3] // up)
    rim = [measure.approximate_polygon(c[:, ::-1], 0.6) for c in measure.find_contours(mask.astype(float), 0.5) if len(c) > 100]
    inner = ndi.binary_erosion(mask, iterations=5 * up)
    deep = ndi.binary_erosion(mask, iterations=9 * up)

    # Det fine nettet: mørke rygger i avtrykket
    b = ndi.gaussian_filter(g, 0.7 * up)
    ridge = filters.sato(b, sigmas=[0.7 * up], black_ridges=True)
    thr = np.percentile(ridge[inner], 90)
    fine = filters.apply_hysteresis_threshold(ridge, thr * 0.6, thr) & inner
    fine = morphology.remove_small_objects(fine, int(6.3 * up * up))

    # Brede nerver er mørke hele veien over. Bredden måles i avtrykket, og nervene får rang etter den:
    # av de brede er den bredeste tredelen av lengden rang 0, den neste rang 1 og resten rang 2. Det fine nettet er rang 3.
    small = ndi.gaussian_filter(g, 0.6 * up)[::4, ::4]
    tone = np.kron(ndi.median_filter(small, size=21), np.ones((4, 4)))
    tone = np.pad(tone, ((0, max(0, g.shape[0] - tone.shape[0])), (0, max(0, g.shape[1] - tone.shape[1]))), mode='edge')[:g.shape[0], :g.shape[1]]
    d = tone - ndi.gaussian_filter(g, 0.5 * up)
    dark = (d > 0.3 * np.percentile(d[inner], 99)) & inner
    for size in (up, 1):  # blader med tynne nerver (osp) måles med en mindre åpning
        solid = morphology.binary_opening(dark, morphology.disk(size))  # bare det som er bredere enn det fine nettet
        solid = morphology.remove_small_objects(solid, 40 * up * up)
        solid = morphology.binary_closing(solid, morphology.disk(2 * up)) & inner
        # Den mørke randen langs bladkanten er ikke en nerve: bare det som for det meste ligger inne i bladet, er med
        lab3, n3 = ndi.label(solid, structure=np.ones((3, 3)))
        if n3:
            share = ndi.mean(deep, lab3, range(1, n3 + 1))
            solid = np.concatenate([[False], np.asarray(share) > 0.5])[lab3]
        solid = morphology.remove_small_holes(solid, 60 * up * up)
        net = (fine & ~ndi.binary_dilation(solid, iterations=2)) | solid
        wide = ndi.distance_transform_edt(solid)
        paths, width, length = [], [], []
        for p in skeleton_paths(net):
            if len(p) < 2:
                continue
            q = np.asarray(p)
            paths.append([tuple(v) for v in p])
            width.append(float(np.median(wide[q[:, 0], q[:, 1]])))
            length.append(float(np.hypot(*np.diff(q, axis=0).T).sum()))
        if sum(l for l, wd in zip(length, width) if wd > 0) > 4 * max(g.shape):
            break
    # Bitene settes sammen til hele nerver (rettest videre i hvert kryss), og hver nerve får én plass i rekkefølgen
    # fra bredest til finest. Bredden leses som hvor mørk nerven er når bildet er gjort uskarpt: en bred nerve er
    # fortsatt mørk, det fine nettet forsvinner i bladets egen tone. En kort bit teller mindre enn en lang nerve.
    heavy = np.maximum(0, tone - ndi.gaussian_filter(g, 1.5 * up)) + 4.0 * wide
    side = max(g.shape)
    weight = [float(np.median(heavy[np.asarray(p)[:, 0], np.asarray(p)[:, 1]])) for p in paths]
    chains = join_veins(paths, weight)
    med, lng = [], []
    for c in chains:
        q = np.asarray(c)
        med.append(float(np.median(heavy[q[:, 0], q[:, 1]])))
        lng.append(float(np.hypot(*np.diff(q, axis=0).T).sum()))
    # En nerve som er brutt av et lite hull i avtrykket, er fortsatt én nerve: biter som ligger på rett linje etter
    # hverandre, får samme plass i rekkefølgen, så nerven kommer hel og ikke som en stiplet linje.
    group = same_vein(chains, lng, 0.03 * side, 0.004 * side)
    members = {}
    for i, k in enumerate(group):
        members.setdefault(k, []).append(i)
    score = {}
    for k, ms in members.items():
        ln = sum(lng[i] for i in ms)
        score[k] = sum(med[i] * lng[i] for i in ms) / max(1e-9, ln) * min(1.0, ln / (0.10 * side)) + 1e-6 * ln
    order = [i for k in sorted(members, key=lambda k: -score[k]) for i in sorted(members[k], key=lambda i: -lng[i])]
    total = sum(lng)
    lines, rank, seen = [], [], 0.0
    for i in order:
        q = np.asarray(chains[i], float)
        seen += lng[i]
        lines.append(measure.approximate_polygon(q[:, ::-1], 0.5))
        f = seen / max(1.0, total)
        rank.append(0 if f <= 0.04 else 1 if f <= 0.10 else 2 if f <= 0.22 else 3)
    # Hvor mye av nervene i avtrykket som har fått en strek
    canvas = Image.new('L', im.size, 0)
    draw = ImageDraw.Draw(canvas)
    for pl in lines:
        draw.line([tuple(v) for v in pl], fill=255, width=3 * up)
    covered = (np.asarray(canvas) > 0)[fine].mean() if fine.any() else 1.0
    return dict(box=box, up=up, im=im, w=im.width, h=im.height, rim=rim, lines=lines, rank=rank, covered=float(covered))


def write(pid, cfg, t, root):
    flat = lambda pl: [int(round(v)) for xy in pl for v in xy]
    order = range(len(t['lines']))  # allerede fra bredest til finest
    data = dict(w=t['w'], h=t['h'], rim=[flat(pl) for pl in t['rim']], lines=[flat(t['lines'][i]) for i in order], rank=[t['rank'][i] for i in order])
    out = root / 'core' / 'leafPlates' / f'{pid}.js'
    out.parent.mkdir(exist_ok=True)
    out.write_text(
        f'// core/leafPlates/{pid}.js\n'
        f'// Laget av tools/trace_leaves.py fra skannet {scan_url(cfg["leaf"])}\n'
        f'// (fig. {cfg["fig"]}, utsnitt {t["box"]}, sporet i {t["up"]} ganger størrelse). rim: omrisset · lines: nervene, hver [x, y, x, y, …] i et\n'
        f'// rutenett på w × h · Nervene står fra bredest til finest. rank: 0 = de bredeste 4 % av lengden, 1 = til 10 %, 2 = til 22 %, 3 = resten.\n'
        f'export default {json.dumps(data, separators=(",", ":"))};\n', encoding='utf-8')
    return out


def check(pid, t, folder):
    w, h = t['w'], t['h']
    o = Image.new('RGB', (w * 2, h), 'white')
    o.paste(t['im'].convert('RGB'), (0, 0))
    d = ImageDraw.Draw(o)
    for pl in t['rim']:
        d.line([(x + w, y) for x, y in pl], fill=(0, 0, 0), width=2)
    for pl, r in zip(t['lines'], t['rank']):
        d.line([(x + w, y) for x, y in pl], fill=COLORS[r], width=2 if r < 3 else 1)
    Path(folder).mkdir(parents=True, exist_ok=True)
    o.save(Path(folder) / f'{pid}.png')


def main():
    args = sys.argv[1:]
    folder = None
    if '--check' in args:
        i = args.index('--check')
        folder = args[i + 1]
        del args[i:i + 2]
    scans, ids = Path(args[0]), args[1:] or list(LEAVES)
    root = Path(__file__).parent.parent
    for pid in ids:
        cfg = LEAVES[pid]
        page = Image.open(scans / f'poko_{cfg["leaf"]:04d}.jpg').convert('L')
        t = trace_leaf(page, cfg['at'])
        out = write(pid, cfg, t, root)
        if folder:
            check(pid, t, folder)
        count = [t['rank'].count(r) for r in range(4)]
        print(f'{pid}: {t["w"]}×{t["h"]}, {len(t["lines"])} streker {count}, {t["covered"] * 100:.1f} % av nervene dekket, {out.stat().st_size // 1024} kB')


if __name__ == '__main__':
    main()
