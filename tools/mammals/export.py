"""Skriver sporingen av dyrene til core/mammals/<dyr>.js, og et lite bilde av originalen til assets/plates/mammal-<dyr>.jpg.

python3 tools/mammals/export.py <mappe med .pk3 og skann> [dyr …]
"""
import importlib.util
import json
import pickle
import sys
from pathlib import Path

from PIL import Image

from plates import P

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
spec = importlib.util.spec_from_file_location('birds_export', HERE.parent / 'birds' / 'export.py')
birds = importlib.util.module_from_spec(spec)
spec.loader.exec_module(birds)


def export(name, scans):
    _, _, d = pickle.load(open(scans / f'{name}.pk3', 'rb'))
    animal, ground = (birds.trim(d[part], d['w'], d['h']) for part in ('animal', 'ground'))
    data = dict(w=d['w'], h=d['h'], penPx=d['penPx'], outline=[birds.flat(birds.edge(q, animal)) for q in d['outline']],
                **birds.region(animal), ground=birds.region(ground))
    out = ROOT / 'core/mammals' / f'{name}.js'
    out.parent.mkdir(exist_ok=True)
    out.write_text(f'// Laget av tools/mammals/export.py\nexport default {json.dumps(data, separators=(",", ":"))};\n')
    im = Image.open(scans / f'{name}.jpg').convert('RGB').crop(P[name]['box'])
    im.thumbnail((1000, 1000), Image.LANCZOS)
    im.save(ROOT / 'assets/plates' / f'mammal-{name}.jpg', quality=72)
    print(name, out.stat().st_size // 1000, 'kB')


if __name__ == '__main__':
    for name in sys.argv[2:] or list(P):
        export(name, Path(sys.argv[1]))
