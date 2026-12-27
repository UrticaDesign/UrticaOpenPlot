#!/usr/bin/env python3
"""Lager kartdataene som følger med de faste kartområdene (core/mapPresets.js):
  assets/maps/<id>.osm.json   veier, vann, kyst, natur, stedsnavn og severdigheter
  assets/maps/<id>.byg.json   bygninger (egen fil, hentes bare når de skal tegnes)

Bruk:  pip install pyarrow shapely
       python3 tools/prep_map_data.py [id ...]     (uten id: alle områdene)

Kilden er Overture Maps (temaene base, transportation, buildings og divisions), som ligger åpent på
AWS og bygger på OpenStreetMap. Lisens: ODbL, © OpenStreetMap contributors, Overture Maps Foundation.
Temaet «places» brukes ikke: det har mange private navn og bedrifter.

Formatet er Overpass-JSON med to forkortelser: "d" er [lat, lon, dlat, dlon, …] i hundretusendels
grader (første punkt fullt ut, resten som forskjell), og "names" er [[lat, lon, navn, type, viktighet], …]
der viktighet 1 er størst. "land" er landflatene (samme form som "d"), og "frame" er [sør, vest, nord, øst].
"""
import json, math, os, re, sys, time
from concurrent.futures import ThreadPoolExecutor

import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.fs as pafs
import pyarrow.parquet as pq
import shapely
from shapely.geometry import box as mkbox
from shapely.ops import linemerge, unary_union

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RELEASE = os.environ.get('OVERTURE_RELEASE', '2026-12-16.0')
BUCKET = f'overturemaps-us-west-2/release/{RELEASE}/'
TYPES = {
    'water': 'base', 'land': 'base', 'land_use': 'base', 'infrastructure': 'base',
    'segment': 'transportation', 'building': 'buildings', 'division': 'divisions',
}
# Steder med navn i OpenStreetMap på et annet slags objekt, eller i Overture-temaet «places»
# (CDLA-Permissive-2.0): bare offentlige steder på Livø og Læsø, valgt for hånd.
EXTRA = {
    'livo': [[56.8865, 9.0989, 'Livø Lystbådehavn', 'sight', 2], [56.8913, 9.09035, 'Livø Feriecenter', 'sight', 2], [56.89174, 9.09064, 'Livø Kro', 'sight', 3]],
    'laeso': [[57.29817, 11.0164, 'Højsande', 'nature', 2], [57.2396, 10.98986, 'Læsø Saltsyderi', 'sight', 2], [57.29358, 10.92359, 'Søfarts- og fiskerimuseet', 'sight', 2],
              [57.31841, 11.19809, 'Danzigmann', 'nature', 2], [57.226, 11.025, 'Rønnerne', 'nature', 2]],
}
REACH = 1.6        # ganger radius: dekker hjørnene på et A-ark, stående og liggende
CITIES = {'oslo', 'bergen', 'kobenhavn'}
ISLANDS = {'livo', 'laeso', 'anholt', 'samso'}   # her tas alt med: trær, hekker, brygger, steiner

_proxy = os.environ.get('HTTPS_PROXY')
_ca = os.environ.get('SSL_CERT_FILE') or os.environ.get('CURL_CA_BUNDLE')
S3 = pafs.S3FileSystem(anonymous=True, region='us-west-2',
                       **({'proxy_options': _proxy} if _proxy else {}), **({'tls_ca_file_path': _ca} if _ca else {}))


def presets():
    src = open(os.path.join(ROOT, 'core/mapPresets.js'), encoding='utf-8').read()
    rx = r"\{ id: '([^']+)', name: '([^']*)', lat: ([\d.]+), lon: ([\d.]+), radiusKm: ([\d.]+)"
    return [{'id': m[1], 'name': m[2], 'lat': float(m[3]), 'lon': float(m[4]), 'r': float(m[5])} for m in re.finditer(rx, src)]


def bounds(p, k=REACH):
    dy = p['r'] * k / 110.54
    dx = p['r'] * k / (111.32 * math.cos(math.radians(p['lat'])))
    return p['lon'] - dx, p['lat'] - dy, p['lon'] + dx, p['lat'] + dy


def retry(fn, *a):
    for k in range(4):
        try:
            return fn(*a)
        except Exception:
            if k == 3:
                raise
            time.sleep(2 * (k + 1))


# ------------------------------------------------------------------ henting
def fetch(ty, boxes):
    """Alle objekter av typen som berører minst ett av områdene (leser bare radgruppene som trengs)."""
    base = f'{BUCKET}theme={TYPES[ty]}/type={ty}'
    files = [f.path for f in S3.get_file_info(pafs.FileSelector(base))]

    def groups(path):
        md = pq.read_metadata(S3.open_input_file(path))
        names = [md.schema.column(i).path for i in range(md.num_columns)]
        ix = [names.index('bbox.' + k) for k in ('xmin', 'ymin', 'xmax', 'ymax')]
        out = []
        for g in range(md.num_row_groups):
            s = [md.row_group(g).column(i).statistics for i in ix]
            if any(s[0].min <= b[2] and s[2].max >= b[0] and s[1].min <= b[3] and s[3].max >= b[1] for b in boxes):
                out.append((path, g))
        return out

    want = ['id', 'names', 'subtype', 'class', 'subclass', 'geometry', 'bbox', 'source_tags']

    def read(job):
        path, g = job
        f = pq.ParquetFile(S3.open_input_file(path))
        t = f.read_row_group(g, columns=[c for c in want if c in f.schema_arrow.names])
        bb = t['bbox'].combine_chunks()
        col = lambda k: pc.struct_field(bb, k)
        keep = None
        for b in boxes:
            q = pc.and_(pc.and_(pc.less_equal(col('xmin'), b[2]), pc.greater_equal(col('xmax'), b[0])),
                        pc.and_(pc.less_equal(col('ymin'), b[3]), pc.greater_equal(col('ymax'), b[1])))
            keep = q if keep is None else pc.or_(keep, q)
        return t.filter(keep)

    with ThreadPoolExecutor(8) as ex:
        jobs = [j for js in ex.map(lambda f: retry(groups, f), files) for j in js]
        tables = list(ex.map(lambda j: retry(read, j), jobs))
    return pa.concat_tables(tables, promote_options='default').to_pylist()


# ------------------------------------------------------------------ fra Overture til OSM-merkelapper
LAND = {
    'forest': {'landuse': 'forest'}, 'wood': {'natural': 'wood'}, 'scrub': {'natural': 'scrub'}, 'shrub': {'natural': 'scrub'},
    'heath': {'natural': 'heath'}, 'wetland': {'natural': 'wetland'}, 'grassland': {'natural': 'grassland'}, 'fell': {'natural': 'fell'},
    'beach': {'natural': 'beach'}, 'sand': {'natural': 'sand'}, 'bare_rock': {'natural': 'bare_rock'}, 'scree': {'natural': 'scree'},
    'shingle': {'natural': 'scree'}, 'cliff': {'natural': 'cliff'}, 'glacier': {'natural': 'glacier'}, 'tree_row': {'natural': 'tree_row'},
}
USE = {
    'farmland': {'landuse': 'farmland'}, 'meadow': {'landuse': 'meadow'}, 'grass': {'landuse': 'grass'}, 'orchard': {'landuse': 'orchard'},
    'park': {'leisure': 'park'}, 'golf_course': {'leisure': 'golf_course'}, 'recreation_ground': {'landuse': 'recreation_ground'},
    'nature_reserve': {'leisure': 'nature_reserve'}, 'national_park': {'boundary': 'national_park'},
}
ROADS = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'service', 'track',
         'path', 'footway', 'cycleway', 'steps', 'pedestrian', 'bridleway'}
NOT_NAMES = {'Alaska Maritime National Wildlife Refuge'}
# Bygninger og anlegg som er steder folk besøker (private hus og gårder er ikke med)
SIGHT = re.compile(r'kirke|kapel|kloster|museum|fyr\b|fyrtårn|tårn|mølle\b|slot\b|slott\b|brattingsborg|festning|avlsgård|kunsthal|kunsthall|bibliotek|havn\b|'
                   r'forsamlingshus|udstilling|rednings|kro\b|domkirke|operahus|teater|rådhus|saltsyderi|på lynget|hedvigs hus', re.I)


def name_of(r):
    n = ((r.get('names') or {}).get('primary') or '').strip()
    if not n and r.get('class') == 'viewpoint':
        n = 'Udsigtstårn' if ('description', 'Udsigtstårn') in (r.get('source_tags') or []) else ''
    return '' if n in NOT_NAMES or len(n) > 40 else n


def name_kind(ty, r):
    """(type, viktighet) for et navn på kartet, eller None når det ikke skal med."""
    c, s = r.get('class'), r.get('subtype')
    if ty == 'division':
        if s == 'locality':
            return ('town', {'city': 1, 'town': 1, 'village': 1, 'hamlet': 2}.get(c, 2))
        return ('town', 2) if s == 'macrohood' else ('town', 3) if s == 'neighborhood' else None
    if ty == 'water':
        if c in ('bay', 'fjord'): return ('water', 2)
        if c in ('strait', 'sound'): return ('water', 2)
        if c in ('lake', 'reservoir'): return ('water', 2)
        if c in ('cape',): return ('nature', 2)
        if c in ('river', 'canal'): return ('water', 3)
        if c in ('pond', 'water', 'stream', 'shoal', 'spring', 'waterfall', 'ditch'): return ('water', 3)
        return None
    if ty == 'land':
        if c in ('island', 'archipelago'): return ('nature', 1)
        if c in ('peak', 'volcano'): return ('nature', 2)
        if c in ('islet', 'peninsula', 'hill', 'forest', 'wood', 'heath', 'beach', 'valley', 'glacier', 'cliff', 'ridge', 'plateau'): return ('nature', 2)
        if c in ('stone', 'rock', 'wetland', 'sand', 'scrub', 'reef', 'tree', 'cave_entrance'): return ('nature', 3)
        return None
    if ty == 'land_use':
        if c in ('nature_reserve', 'national_park', 'park', 'marina'): return ('sight', 2)
        if c in ('golf_course', 'camp_site', 'species_management_area'): return ('sight', 3)
        if c == 'farmyard' and SIGHT.search(name_of(r)): return ('sight', 2)
        return None
    if ty == 'infrastructure':
        if c in ('viewpoint', 'observation', 'bell_tower', 'airport', 'lighthouse', 'water_tower'): return ('sight', 2)
        if c == 'camp_site' or (c == 'bridge' and re.search(r'(bro|bru|bron)$', name_of(r), re.I)): return ('sight', 3)
        return None
    if ty == 'building':
        if c in ('church', 'cathedral', 'chapel', 'museum', 'library', 'castle') or SIGHT.search(name_of(r)): return ('sight', 2)
    return None


# ------------------------------------------------------------------ geometri
def rings(g):
    if g.geom_type == 'Polygon':
        return [list(g.exterior.coords)] + [list(i.coords) for i in g.interiors]
    if g.geom_type == 'LineString':
        return [list(g.coords)]
    if hasattr(g, 'geoms'):
        return [r for q in g.geoms for r in rings(q)]
    return []


def pack(line):
    """Koordinater i hundretusendels grader, som forskjell fra forrige punkt."""
    out, la, lo = [], 0, 0
    for i, c in enumerate(line):
        y, x = round(c[1] * 1e5), round(c[0] * 1e5)
        if i and y == la and x == lo:
            continue
        out += [y - la, x - lo]
        la, lo = y, x
    return out if len(out) >= 4 else None


def build(p, data):
    pid, r = p['id'], p['r']
    b = bounds(p)
    frame = mkbox(*b)
    kx = 111320 * math.cos(math.radians(p['lat']))
    deg = lambda m: m / 111000
    tol = deg(1 if r <= 3 else 2 if r <= 6 else 3 if pid in ISLANDS else 8)
    area_m2 = lambda g: g.area * kx * 110540
    els, blds, names, trees, ground = [], [], {}, [], []

    def hit(rec):
        q = rec['bbox']
        return q['xmin'] <= b[2] and q['xmax'] >= b[0] and q['ymin'] <= b[3] and q['ymax'] >= b[1]

    def add(tags, g, t=tol, to=els):
        g = g.simplify(t, preserve_topology=True)
        for ln in rings(g):
            d = pack(ln)
            if d:
                to.append({'type': 'way', 'tags': tags, 'd': d})

    def cut(g):
        """Klipper mot kartet. Flater forblir lukket (så de kan fylles); klippekanten ligger utenfor arket."""
        if frame.contains(g):
            return g
        return g.buffer(0).intersection(frame) if 'Polygon' in g.geom_type else g.intersection(frame)

    recs = {ty: [(x, shapely.from_wkb(x['geometry'])) for x in rows if hit(x)] for ty, rows in data.items()}

    # Kystlinjen: kanten av alt land samlet (så skjøtene mellom landflatene forsvinner)
    land = [g.buffer(0) for x, g in recs['land'] if x['subtype'] == 'land' and 'Polygon' in g.geom_type]
    if land:
        wide = mkbox(*bounds(p, REACH * 1.05))
        whole = unary_union([g.intersection(wide) for g in land])
        # Landflatene selv: brukes til å rette høydedataene, som ofte bommer på kysten i flatt terreng
        ground = [d for d in (pack(shapely.LineString(ln).simplify(tol).coords) for ln in rings(whole)) if d]
        coast = whole.boundary.intersection(frame)
        for ln in rings(linemerge(coast) if coast.geom_type == 'MultiLineString' else coast):
            d = pack(shapely.LineString(ln).simplify(tol).coords)
            if d:
                els.append({'type': 'way', 'tags': {'natural': 'coastline'}, 'd': d})

    min_area = {True: 4000, False: 0}[pid in CITIES] if r <= 6 else (0 if pid in ISLANDS else 20000)
    for x, g in recs['water']:
        c, s = x['class'], x['subtype']
        if s in ('ocean', 'physical') or c in ('swimming_pool', 'fairway', 'fish_pass', 'reflecting_pool', 'spring', 'shoal'):
            continue
        n = name_of(x)
        extra = {'name': n} if n else {}
        if 'Polygon' in g.geom_type:
            if area_m2(g) >= min_area / 8:
                add({'natural': 'water', **extra}, cut(g))
        elif 'Line' in g.geom_type:
            if pid not in ISLANDS and c in ('ditch', 'drain'):
                continue
            if r > 6 and pid not in ISLANDS and c == 'stream' and g.length * 80000 < 1500:
                continue
            tags = x.get('source_tags') and dict(x['source_tags']) or {}
            if tags.get('tunnel') in ('yes', 'culvert'):
                continue
            add({'waterway': c or 'stream', **extra}, cut(g))
    for ty, table in (('land', LAND), ('land_use', USE)):
        for x, g in recs[ty]:
            c = x['class']
            if c == 'tree' and g.geom_type == 'Point' and pid in ISLANDS and frame.contains(g):
                trees += [round(g.y, 5), round(g.x, 5)]
            tags = table.get(c)
            if not tags or name_of(x) == '' and (x.get('names') or {}).get('primary') in NOT_NAMES:
                continue
            if g.geom_type == 'Point' or ('Polygon' in g.geom_type and area_m2(g) < min_area):
                continue
            n = name_of(x)
            if land and ('nature_reserve' in tags.values() or 'national_park' in tags.values()):
                # Vernegrensene tegnes bare på land: ute i havet blir de rette streker uten mening på kartet
                g = g.boundary.intersection(whole.buffer(-3e-4)) if 'Polygon' in g.geom_type else g.intersection(whole)
            add({**tags, **({'name': n} if n else {})}, cut(g), tol * 1.5)
    for x, g in recs['infrastructure']:
        c = x['class']
        if g.geom_type == 'Point':
            continue
        if c in ('pier', 'breakwater', 'groyne', 'quay'):
            add({'man_made': 'pier' if c in ('pier', 'quay') else 'breakwater'}, cut(g))
        elif pid in ISLANDS and c in ('hedge', 'wall') and 'Line' in g.geom_type:
            add({'barrier': c}, cut(g))

    # Veier: biter med samme type og navn skjøtes sammen
    roads = {}
    for x, g in recs['segment']:
        c, s = x['class'], x['subtype']
        if s == 'rail':
            if c in ('standard_gauge', 'narrow_gauge', 'tram', 'subway', 'light_rail', 'unknown'):
                roads.setdefault(('railway', 'rail' if c in ('standard_gauge', 'unknown') else c, ''), []).append(g)
            continue
        if s != 'road' or c not in ROADS or x.get('subclass') in ('sidewalk', 'crosswalk', 'parking_aisle'):
            continue
        if pid in CITIES and c in ('service', 'steps'):
            continue
        if pid not in ISLANDS and r > 6 and c in ('service', 'footway', 'steps', 'cycleway', 'pedestrian'):
            continue
        roads.setdefault(('highway', c, name_of(x)), []).append(g)
    for (k, c, n), gs in sorted(roads.items()):
        m = linemerge(gs) if len(gs) > 1 else gs[0]
        if pid in CITIES and c in ('footway', 'cycleway', 'path') and not n:
            # Småbiter av gangveier i byene blir bare støv på arket
            m = shapely.MultiLineString([q for q in getattr(m, 'geoms', [m]) if q.length > deg(250)])
        add({k: c, **({'name': n} if n else {})}, m.intersection(frame))

    core = mkbox(*bounds(p, 0.4)) if pid in CITIES else frame
    for x, g in recs['building']:
        if 'Polygon' not in g.geom_type or not frame.contains(g):
            continue
        a = area_m2(g)
        if a < 12 or (not core.contains(g) and a < 500):
            continue
        add({'building': 'yes'}, g, deg(0.6), blds)

    # Navn: ett per sted, det viktigste først. Punktet ligger inne i flaten.
    for ty in ('division', 'land', 'water', 'land_use', 'infrastructure', 'building'):
        for x, g in recs[ty]:
            n = name_of(x)
            k = n and name_kind(ty, x)
            if not k:
                continue
            q = g if frame.contains(g) else None if k[1] > 2 else g.intersection(frame)
            if q is None or q.is_empty or (ty == 'land' and x['class'] == 'island' and not frame.contains(g)):
                continue
            if 'Polygon' in g.geom_type and area_m2(q) > 3 * (r * 2000) ** 2:
                continue
            if ty == 'land' and k[1] == 1 and area_m2(q) < 0.01 * (r * 2000) ** 2:
                k = ('nature', 2)  # små holmer skal ikke rope høyest
            if 'Polygon' in q.geom_type:
                # Midt i den største delen av flaten, der den er bredest
                big = max(getattr(q, 'geoms', [q]), key=lambda v: v.area)
                pt = shapely.Point(shapely.maximum_inscribed_circle(big.simplify(deg(20)).buffer(0) or big, tolerance=deg(20)).coords[0])
            else:
                pt = q.interpolate(0.5, normalized=True) if 'Line' in q.geom_type else q.representative_point()
            key = n.lower()
            # Samme navn flere ganger (bekkebiter, dobbeltregistrering): den viktigste blir stående
            if key not in names or names[key][4] > k[1]:
                names[key] = [round(pt.y, 5), round(pt.x, 5), n, k[0], k[1]]
    for v in EXTRA.get(pid, []):
        names[v[2].lower()] = v
    if pid in CITIES or r > 6 and pid not in ISLANDS:
        names = {k: v for k, v in names.items() if v[4] <= 2 or v[3] == 'town'}
    out = {
        'copyright': '© OpenStreetMap contributors, Overture Maps Foundation. ODbL.',
        'release': RELEASE,
        'names': sorted(names.values(), key=lambda v: (v[4], v[2])),
        **({'trees': trees} if trees else {}),
        'frame': [round(v, 5) for v in (b[1], b[0], b[3], b[2])],
        'land': ground,
        'elements': els,
    }
    for suffix, obj in (('osm', out), ('byg', {'copyright': out['copyright'], 'release': RELEASE, 'elements': blds})):
        path = os.path.join(ROOT, 'assets/maps', f'{pid}.{suffix}.json')
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))
        print(f'{pid}.{suffix}: {len(obj["elements"])} linjer, {os.path.getsize(path) / 1e6:.2f} MB', flush=True)
    print(f'  {len(names)} navn, {len(trees) // 2} trær', flush=True)


def main():
    want = set(sys.argv[1:])
    ps = [p for p in presets() if not want or p['id'] in want]
    if not ps:
        raise SystemExit('Ukjent område')
    data = {}
    for ty in TYPES:
        data[ty] = fetch(ty, [bounds(p) for p in ps])
        print(ty, len(data[ty]), flush=True)
    for p in ps:
        build(p, data)


if __name__ == '__main__':
    main()
