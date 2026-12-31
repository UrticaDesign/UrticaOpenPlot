"""Malt plansje til strektegning, kontroll: hvor mye av det trykte svarte er med i tegningen?

Bruk: python3 tools/painted_measure.py <arbeidsmappe> [x0 y0 x1 y1 ut.png]
Leser s1.pkl og plate.json fra tools/painted_strokes.py og painted_join.py. Det trykte måles som tydelige mørke streker i skannet
(lysest av de tre fargene, så fargen ikke teller). Et punkt på en trykt strek er med når en tegnet strek går høyst 3 bildepunkter unna.
Med et utsnitt skrives et bilde: originalen, tegningen, og det som mangler i rødt oppå originalen."""
import sys, json, pickle
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage import morphology
W_ = sys.argv[1]; S = pickle.load(open(W_ + '/s1.pkl', 'rb')); P = json.load(open(W_ + '/plate.json'))
W, H = S['W'], S['H']; k = P['w'] / W
def drawn(z=1, wd=1):
    g = Image.new('L', (W * z, H * z)); d = ImageDraw.Draw(g)
    for ln in P['lines']:
        pts = ln['p'] if isinstance(ln, dict) else ln
        if pts and not isinstance(pts[0], (list, tuple)): pts = list(zip(pts[::2], pts[1::2]))
        d.line([(x / k * z, y / k * z) for x, y in pts], fill=255, width=wd)
    return g
ink = morphology.remove_small_objects(S['black'] > float(dict(a.split('=') for a in sys.argv if '=' in a).get('ink', .06)), 12)
sk = morphology.skeletonize(ink)
have = ndi.binary_dilation(np.asarray(drawn()) > 0, iterations=3)
inner = S['inner']
def pct(m): return '%5.1f %% av %6d' % (100 * (sk & have & m).sum() / max(1, (sk & m).sum()), (sk & m).sum())
print('alt', pct(np.ones_like(sk)), '| i farge', pct(inner), '| på lyst', pct(~inner))
args = [a for a in sys.argv[2:] if '=' not in a]
if len(args) >= 5:
    x0, y0, x1, y1 = map(int, args[:4]); z = 3
    o = Image.open(W_ + '/crop.png').convert('RGB').crop((x0, y0, x1, y1)).resize(((x1 - x0) * z, (y1 - y0) * z), Image.LANCZOS)
    d = Image.eval(drawn(z, 2).crop((x0 * z, y0 * z, x1 * z, y1 * z)), lambda v: 255 - v).convert('RGB')
    miss = (ink & ~ndi.binary_dilation(have, iterations=1))[y0:y1, x0:x1]
    mm = np.asarray(Image.fromarray(miss).resize(o.size, Image.NEAREST)); a = np.asarray(o).copy(); a[mm] = (255, 0, 0)
    out = Image.new('RGB', (o.width * 3 + 20, o.height), 'white'); out.paste(o, (0, 0)); out.paste(d, (o.width + 10, 0)); out.paste(Image.fromarray(a), (2 * o.width + 20, 0)); out.save(args[4])
    print('utsnitt', pct(np.pad(np.ones((y1 - y0, x1 - x0), bool), ((y0, H - y1), (x0, W - x1)))))
