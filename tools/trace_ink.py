"""Finner midtlinjen i hver strek i en trykt tegning, også tynne, svake og tette streker.

En strek er der papiret er lysere på begge sider. Seksten smale, avlange filtre måler det i hver sin retning, så to
skyggestreker som nesten går i ett i skannet, likevel blir to linjer. Grensene måles mot papiret rundt.
Brukes av tools/trace_marsh.py. Trenger numpy, scipy, scikit-image og Pillow.
"""
import numpy as np
import scipy.fft as F
from PIL import Image
from scipy import ndimage as ndi
from skimage import filters, morphology

WAYS = 16
BLOCK = np.ones((3, 3))


def darkness(rgb, zoom):
    """0 = papir, 1 = svart, målt mot papiret rundt. Forstørret `zoom` ganger."""
    a = np.asarray(rgb).astype(np.float32).mean(2)
    paper = ndi.percentile_filter(a[::4, ::4], 80, size=25)
    paper = ndi.gaussian_filter(np.maximum(paper, np.percentile(a, 40)), 4)
    paper = np.asarray(Image.fromarray(paper).resize((a.shape[1], a.shape[0]), Image.BILINEAR))
    d = np.clip(1 - a / paper, -0.3, 1)
    return np.asarray(Image.fromarray(d).resize((a.shape[1] * zoom, a.shape[0] * zoom), Image.BICUBIC))


def bars(d, wide, long):
    """Hvor tydelig en strek av denne bredden og lengden er i hvert punkt, og hvilken av de 16 retningene den har."""
    r = int(3 * long)
    y, x = np.mgrid[-r:r + 1, -r:r + 1].astype(np.float32)
    h, w = d.shape
    size = (F.next_fast_len(h + 2 * r, True), F.next_fast_len(w + 2 * r, True))
    image = F.rfft2(d, size, workers=4)
    best, way = np.full(d.shape, -1, np.float32), np.zeros(d.shape, np.uint8)
    for i in range(WAYS):
        t = np.pi * i / WAYS
        u, v = x * np.cos(t) + y * np.sin(t), y * np.cos(t) - x * np.sin(t)
        k = (1 - v * v / wide ** 2) * np.exp(-v * v / (2 * wide ** 2) - u * u / (2 * long ** 2))
        k = (k - k.mean()) / (2 * np.pi * wide * long)
        q = F.irfft2(image * F.rfft2(k, size, workers=4), size, workers=4)[r:r + h, r:r + w]
        m = q > best
        best[m], way[m] = q[m], i
    return best, way


def prune(line, n):
    """Tar bort sidekvister kortere enn n bildepunkter. Frie ender av hele streker blir stående."""
    ring = np.ones((3, 3), np.uint8)
    ring[1, 1] = 0
    deg = ndi.convolve(line.astype(np.uint8), ring, mode='constant') * line
    knot = ndi.binary_dilation(line & (deg > 2), BLOCK) & line
    part = line & ~knot
    lab, m = ndi.label(part, BLOCK)
    if not m:
        return line
    count = lambda q: np.bincount(lab[q], minlength=m + 1)
    twig = (count(part) < n) & (count(part & (deg == 1)) > 0) & (count(part & ndi.binary_dilation(knot, BLOCK)) > 0)
    twig[0] = False
    return morphology.skeletonize(line & ~twig[lab])


def uncovered(d, line, zoom, faint=0.09):
    """Blekk som ingen strek dekker. En strek dekker blekket ut til kanten av streken den ligger midt i."""
    ink = morphology.remove_small_objects(ndi.gaussian_filter(d, 0.4 * zoom) > faint, max_size=4 * zoom * zoom)
    half = ndi.maximum_filter(ndi.distance_transform_edt(ink), size=5 * zoom)
    return ink, ink & (ndi.distance_transform_edt(~line) > np.minimum(half, 4 * zoom) + zoom)


def centre_lines(rgb, zoom=3, wide=0.8, long=2.2, low=0.025, high=0.06, rel=0.3, near=1.7, cross=0.7, dark=0.05, keep=None, d=None):
    """Midtlinjene som en maske, og hvor tydelig hver av dem er. Målene er i bildepunkter i skannet."""
    # `d` kan gis ferdig (0 = bunn, 1 = svart, i skannets størrelse): på fargelagte trykk måles blekket mot bunnen like ved,
    # ellers forsvinner strekene der fargen er mørk (se trace_fine() i trace_plate.py)
    d = darkness(rgb, zoom) if d is None else np.asarray(Image.fromarray(d.astype(np.float32)).resize((rgb.width * zoom, rgb.height * zoom), Image.BICUBIC))
    r, way = bars(d, wide * zoom, long * zoom)
    t = way * np.pi / WAYS
    nx, ny = -np.sin(t).astype(np.float32), np.cos(t).astype(np.float32)
    yy, xx = np.indices(d.shape).astype(np.float32)
    side = lambda k: ndi.map_coordinates(r, [yy + k * ny, xx + k * nx], order=1, mode='nearest')
    size = int(2 * near * zoom) + 1
    ok = (r >= side(1)) & (r > side(-1)) & (r > rel * ndi.maximum_filter(r, size=int(6 * zoom) + 1)) & (ndi.gaussian_filter(d, 0.4 * zoom) > dark)
    # Et tverrstykke mellom to skyggestreker er svakere enn strekene det går mellom
    for g in range(4):
        mine = way // 4 == g
        apart = np.abs((way.astype(int) - (g * 4 + 1.5) + 8) % WAYS - 8) > 4.5
        ok &= ~(mine & (r < cross * ndi.maximum_filter(np.where(apart, r, 0), size=size)))
    if keep is not None:
        ok &= keep
    ok = ndi.binary_dilation(ok, BLOCK)
    line = filters.apply_hysteresis_threshold(np.where(ok, r, 0), low, high) & ok
    line = prune(morphology.skeletonize(line), int(2 * zoom))
    line = morphology.remove_small_objects(line, max_size=int(2.5 * zoom), connectivity=2)
    # Korte prikkstreker, og flekker som er bredere enn filtrene, får midtlinjen av det blekket som står igjen
    for _ in range(2):
        _, left = uncovered(d, line, zoom)
        if keep is not None:
            left &= keep
        left = morphology.remove_small_objects(left, max_size=zoom * zoom, connectivity=2)
        more = morphology.skeletonize(ndi.binary_dilation(left, BLOCK))
        line |= morphology.remove_small_objects(prune(more, zoom), max_size=zoom - 1, connectivity=2)
    # En bred, svart strek kan få to kanter med tverrstykker mellom, som perler på en snor. Er det svart inni, er det én strek
    lab, n = ndi.label(~line)
    if n > 1:
        size = np.bincount(lab.ravel(), minlength=n + 1) / zoom ** 2
        tone = np.bincount(lab.ravel(), weights=d.ravel(), minlength=n + 1) / np.maximum(1, np.bincount(lab.ravel(), minlength=n + 1))
        bead = (size < 5) | ((size < 45) & (tone > 0.42))
        bead[0] = False
        line = prune(morphology.skeletonize(line | bead[lab]), zoom)
    return line, r
