"""Malt plansje til strektegning, del 2b: det trykte som ennå ikke har fått strek.

Bruk: python3 tools/painted_rest.py <navn> <arbeidsmappe>
Kjøres etter tools/painted_join.py når plansjen har "rest" i tools/painted_plates.json: [terskel i farge, terskel på lyst].
Ideen er fra dotted() i tools/insects/trace.py i UrticaOpenDrawing: mørke biter i planten som ingen strek går over, er del av
tegningen. Lange biter (nerver) følges langs midten, korte (prikker og små streker) får én kort strek langs sin egen retning.
Bare inne i planten og tett inntil den, så papiret rundt forblir rent."""
import sys, json, os, pickle
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage import morphology
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from trace_lines import skeleton_paths
name, WORK = sys.argv[1:3]
K = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'painted_plates.json')))[name]
if 'rest' not in K: sys.exit(0)
S = pickle.load(open(WORK + '/s1.pkl', 'rb')); P = json.load(open(WORK + '/plate.json')); W, H = S['W'], S['H']
g = Image.new('L', (W, H)); d = ImageDraw.Draw(g)
for l in P['lines']: d.line([(x / 10, y / 10) for x, y in zip(l[::2], l[1::2])], fill=255)
have = ndi.binary_dilation(np.asarray(g) > 0, iterations=K.get('restnear', 3))
body = np.load(WORK + '/body.npy'); inner = S['inner']; zone = ndi.binary_dilation(body, iterations=3) | S['fine']
deep, light = K['rest']
ink = np.where(inner, S['black'] > deep, np.maximum(S['black'], .8 * S['tone']) > light) & zone
ink = morphology.remove_small_objects(ink, max_size=5)
whole, _ = ndi.label(ink, np.ones((3, 3))); left = ink & ~have
# en smal rest langs kanten av en strek som alt er tegnet, er ingen egen strek
left = morphology.remove_small_objects(ndi.binary_opening(left, np.ones((2, 2))), max_size=K.get('restmin', 7))
lab, n = ndi.label(left, np.ones((3, 3))); new = []
for i, at in enumerate(ndi.find_objects(lab), 1):
    one = lab[at] == i; q = np.argwhere(one)[:, ::-1].astype(float); off = np.array([at[1].start, at[0].start])
    sk = morphology.skeletonize(np.pad(one, 1))
    if sk.sum() >= 9:
        for p in skeleton_paths(sk):
            a = np.array([(x - 1, y - 1) for y, x in p], float) + off
            if len(a) >= 5: new.append(a)
    else:
        mid = q.mean(0); way = np.linalg.svd(q - mid, full_matrices=False)[2][0]; t = (q - mid) @ way; half = max(np.ptp(t) / 2, .6)
        new.append(np.array([off + mid - way * half, off + mid + way * half]))
P['lines'] += [[int(round(v * 10)) for v in a.ravel()] for a in new]
json.dump(P, open(WORK + '/plate.json', 'w')); print(name, 'rest: nye streker', len(new), 'av', n, 'biter')
