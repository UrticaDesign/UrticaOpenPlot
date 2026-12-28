"""Legger sporingen over skannet og måler hvor mye av blekket ingen strek dekker, og hvor mye av strekene som ikke har blekk under seg.

Bruk: python3 tools/check_trace.py side.jpg moonfish [bilde.png]   I bildet er blekk uten strek rødt, og strek uten blekk blå.
Tallene er i prosent av blekket og av strekenes lengde. Trenger numpy, scipy, scikit-image og Pillow.
"""
import json
import re
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage import morphology
import trace_marsh as M
from trace_ink import darkness, uncovered
from pack import unpack


def check(scan, kind, out=None, zoom=3, faint=0.09):
    plate = M.PLATES[kind]
    im = Image.open(scan).convert('RGB').rotate(plate['rot'], expand=True).crop(plate['box'])
    text = open(f'core/skeletonPlates/{kind}.js').read()
    layers = {k: unpack(re.search(rf"^  {k}: '(.*)',$", text, re.M)[1]) for k in ('main', 'edge', 'inner', 'twigs', 'shade')}
    drawn = Image.new('L', (im.width * zoom, im.height * zoom), 0)
    pen = ImageDraw.Draw(drawn)
    for q in sum(layers.values(), []):
        pen.line([(x * zoom / plate['S'], y * zoom / plate['S']) for x, y in q], fill=1, width=1)
    drawn = np.asarray(drawn) > 0
    d = darkness(im, zoom)
    ink, missed = uncovered(d, drawn, zoom, faint)
    inside = ndi.binary_dilation(M.area(plate, im.size, zoom, drawn), iterations=1)
    ink &= inside
    missed = morphology.remove_small_objects(missed & inside, max_size=2 * zoom * zoom)
    empty = drawn & (ndi.maximum_filter(d, size=2 * zoom + 1) < 0.05)
    result = 100 * missed.sum() / ink.sum(), 100 * empty.sum() / drawn.sum()
    if out:
        a = np.where(ink, 200, 255).astype(np.uint8)
        a = np.stack([a] * 3, -1)
        a[drawn] = (0, 0, 0)
        a[missed] = (230, 0, 0)
        a[ndi.binary_dilation(empty, iterations=2)] = (0, 0, 255)
        Image.fromarray(a).save(out)
    return result


if __name__ == '__main__':
    a, b = check(*sys.argv[1:4])
    print(f'{sys.argv[2]}: blekk uten strek {a:.1f} %, strek uten blekk {b:.1f} %')
