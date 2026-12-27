#!/usr/bin/env python3
"""tools/build_plates.py
Lager dataene til «Gamle naturplansjer» fra skannene: core/plates/<id>.js (strekene) og assets/plates/<id>.jpg
(et lite bilde av originalen, som kan vises bak tegningen). Skannene ligger ikke i repoet. De hentes fra
Internet Archive (samme skann som Biodiversity Heritage Library) til en mappe, én fil per kilde:
  <mappe>/<kilde>.jpg   der kilden står i PLATES under. Adressen står i `scan`.

Bruk:  python3 tools/build_plates.py <mappe med skann> [id ...]
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage import measure, morphology
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from trace_plate import outline, trace

IIIF = 'https://iiif.archive.org/iiif/3/{}%24{}/full/max/0/default.jpg'  # (Internet Archive-id, bladnummer - 1)

# kind: 'engraving' = mørke streker på lyst papir · 'light' = lyst motiv på svart bunn (Haeckel)
# crop: utsnitt i skannet · rays: også lyse, tynne streker utenfor motivet (kalknåler)
PLATES = {
    'megalops': dict(source='bloch-403', scan=('DMarcusElieserBplatBlocB', 164), kind='engraving', crop=(180, 738, 4003, 2278), low=22, high=36, size=13),
    'amphicoryna': dict(source='haeckel-2', scan=('kunstformenderna00haec', 20), kind='light', crop=(1100, 250, 1460, 1130)),
    'globigerina': dict(source='haeckel-2', scan=('kunstformenderna00haec', 20), kind='light', crop=(520, 1180, 2010, 2290), rays=True),
    'lagena': dict(source='haeckel-2', scan=('kunstformenderna00haec', 20), kind='light', crop=(1385, 2270, 1740, 2910)),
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


def build(pid, cfg, scans, root):
    rgb = Image.open(os.path.join(scans, cfg['source'] + '.jpg')).convert('RGB').crop(cfg['crop'])
    mask = motif_mask(rgb, cfg['kind'])
    edge = outline(mask)
    inside = ndi.binary_erosion(mask, iterations=4)
    lines = trace(rgb, False, cfg.get('low', 16), cfg.get('high', 30), cfg.get('size', 13), ndi.binary_dilation(mask, iterations=6) if cfg['kind'] == 'engraving' else inside)
    rays = trace(rgb, True, 18, 34, 11, ~ndi.binary_dilation(mask, iterations=3), shortest=40) if cfg.get('rays') else []
    flat = lambda group: [s.flatten().tolist() for s in group]
    data = {'w': rgb.width, 'h': rgb.height, 'outline': flat(edge), 'lines': flat(lines), 'rays': flat(rays)}
    os.makedirs(os.path.join(root, 'core/plates'), exist_ok=True)
    os.makedirs(os.path.join(root, 'assets/plates'), exist_ok=True)
    with open(os.path.join(root, f'core/plates/{pid}.js'), 'w') as f:
        f.write(f'// core/plates/{pid}.js\n// Laget av tools/build_plates.py fra skannet {IIIF.format(*cfg["scan"])}\n'
                f'// (utsnitt {cfg["crop"]}). Hver linje er [x, y, x, y, …] i bildepunkter i utsnittet, lengste først. Ikke rediger for hånd.\n'
                f'export default {json.dumps(data, separators=(",", ":"))};\n')
    small = rgb.copy()
    small.thumbnail((1400, 1400), Image.LANCZOS)
    small.save(os.path.join(root, f'assets/plates/{pid}.jpg'), quality=72, optimize=True)
    print(pid, rgb.size, 'omriss', len(edge), 'streker', len(lines), 'nåler', len(rays), 'punkter', sum(len(s) for s in edge + lines + rays))


if __name__ == '__main__':
    scans = sys.argv[1]
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    for pid in sys.argv[2:] or PLATES:
        build(pid, PLATES[pid], scans, root)
