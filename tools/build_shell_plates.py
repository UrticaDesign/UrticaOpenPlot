"""Sporer skjellene i Thomas Pennant, «British Zoology» bind 4 (1777), stikk av Peter Mazell. Under arbeid: skriver rådata, ikke core/plates ennå.

Bruk: python3 -I tools/build_shell_plates.py <mappe med skannene pNNN.jpg> <mappe til resultatet> [skjell,skjell ...]
Skannene: Internet Archive, britishzoology41penn, side NNN i full størrelse (2197 x 3731).
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from trace_engraving import draw, trace  # noqa: E402

# Utsnittene er målt på en side som er 245 punkter bred
S=8.97
B={k:(p,[int(v*S) for v in b]) for k,(p,b) in dict(
scallop=(301,(8,28,215,212)),queen=(303,(30,250,205,414)),mussel=(309,(45,80,182,158)),oyster=(307,(38,208,218,362)),cyprine=(289,(18,78,182,224)),
razor=(273,(22,40,238,402)),limpet=(361,(80,42,170,140)),whelk=(329,(66,114,170,308)),periwinkle=(345,(160,60,220,118)),dogwhelk=(327,(148,70,202,152)),
tower=(345,(86,122,130,246)),wentletrap=(345,(22,218,66,292)),pelican=(333,(60,245,180,325)),topshell=(343,(80,95,170,185)),snail=(351,(48,180,162,290)),
gardensnail=(351,(66,302,148,378)),ormer=(359,(0,52,230,202)),pearlmussel=(269,(12,68,240,170)),redwhelk=(339,(58,84,220,368)),pondsnail=(355,(82,142,156,278)),
ramshorn=(349,(92,176,160,258)),pricklycockle=(283,(0,72,205,256)),gaper=(267,(22,90,224,214)),pen=(321,(15,45,225,370))).items()}
# Hjerteskjellet er kuttet av bokryggen i 1777-utgaven. Den hele figuren er fra utgaven fra 1812 (b29333647_0004, side 320, målt i full størrelse)
B['cockle'] = ('w320', [13, 2763, 940, 3582])
# Lyse ytterkanter (paper) og skyggen i bokryggen (skip)
OPT = {'oyster': {'paper': 0.07}, 'pelican': {'paper': 0.08}, 'wentletrap': {'paper': 0.08}}


def build(scans, out, key):
    page, box = B[key]
    im = Image.open(f'{scans}/p{page}.jpg').convert('RGB').crop(box)
    lines, dark, info = trace(im, **OPT.get(key, {}))
    flat = lambda group: [q.round(2).tolist() for q in group]
    with open(f'{out}/{key}.json', 'w') as f:
        json.dump({'w': im.width, 'h': im.height, 'penPx': 1.8, 'lines': flat(lines), 'dark': [flat(g) for g in dark]}, f)
    draw(im.size, lines + sum(dark, []), 1.8, 1000 / max(im.size)).save(f'{out}/{key}.png')
    print(key, len(lines), 'streker, blekk uten strek', round(info['miss'], 1), '%', flush=True)


if __name__ == '__main__':
    for k in (sys.argv[3].split(',') if len(sys.argv) > 3 else B):
        build(sys.argv[1], sys.argv[2], k)
