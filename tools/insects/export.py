"""Skriver sporingen av dyrene til core/insects/<dyr>.js, og et lite bilde av originalen til assets/plates/insect-<dyr>.jpg.

python3 tools/insects/export.py <mappe med .pk3 og skann> [dyr …]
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
    data = dict(w=d['w'], h=d['h'], penPx=d['penPx'], **birds.region(birds.trim(d['animal'], d['w'], d['h'])))
    out = ROOT / 'core/insects' / f'{name}.js'
    out.parent.mkdir(exist_ok=True)
    out.write_text(f'// Laget av tools/insects/export.py\nexport default {json.dumps(data, separators=(",", ":"))};\n')
    im = Image.open(scans / f'{name}.jpg').convert('RGB').crop(P[name]['box'])
    im.thumbnail((1000, 1000), Image.LANCZOS)
    im.save(ROOT / 'assets/plates' / f'insect-{name}.jpg', quality=72)
    print(name, out.stat().st_size // 1000, 'kB')


if __name__ == '__main__':
    for name in sys.argv[2:] or list(P):
        export(name, Path(sys.argv[1]))
