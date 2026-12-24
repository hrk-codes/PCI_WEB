# /// script
# requires-python = ">=3.10"
# dependencies = ["opencv-python-headless", "numpy"]
# ///
"""Wire masks: for each frame of the shots where current runs on real cables, a mask of the cables themselves, so
the film can light the actual wires (film.js `current`) instead of drawing lines near them.

A cable is a thin dark line against a bright sky: black-hat (closing minus image) finds thin dark detail, a sky
test keeps it to bright backgrounds, a density test drops lattice towers and facades (many crossing members), and
a line test (openings with line kernels) keeps only long runs. Per shot: kernel and thresholds, angles to drop
(poles, masts) and keep-zones in the 1920 layout.
    uv run -q tools/wires.py [slot...]     from the film root; writes assets/clips/<slot>/wNNNN.jpg
"""
import glob, os, sys
import cv2
import numpy as np

# slot: kernel, threshold lo/hi, sky floor, density ceiling, drop angles (deg, 0 = horizontal), keep polygons
SHOTS = {
    'open':   dict(k=9, t=(6, 26), sky=60, dens=.2, drop=(), keep=None),
    'line':   dict(k=11, t=(8, 30), sky=90, dens=.2, drop=(75, 105), keep=[[(0, 0), (1920, 0), (1920, 700), (0, 700)]]),
    'kv':     dict(k=9, t=(8, 30), sky=60, dens=.2, drop=(), keep=None),
    'cat':    dict(k=9, t=(6, 24), sky=120, dens=.2, drop=(72, 108), keep=[[(0, 0), (1920, 0), (1920, 720), (0, 720)]]),
    'rail':   dict(k=9, t=(6, 24), sky=120, dens=.2, drop=(72, 108), keep=[[(0, 0), (1920, 0), (1920, 560), (0, 560)]]),
    'street': dict(k=9, t=(8, 30), sky=150, dens=.2, drop=(65, 115),
                   keep=[[(560, 0), (1920, 0), (1920, 150), (1390, 150), (1390, 800), (560, 800)]]),
}


def mask(img, c):
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)
    ker = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (c['k'], c['k']))
    close = cv2.morphologyEx(g, cv2.MORPH_CLOSE, ker)
    t0, t1 = c['t']
    m = np.clip((close - g - t0) / (t1 - t0), 0, 1) * np.clip((close - c['sky']) / 40, 0, 1)
    dens = cv2.blur((m > .35).astype(np.float32), (41, 41))
    m *= np.clip((c['dens'] - dens) / .08, 0, 1)
    bb = cv2.dilate((m > .2).astype(np.uint8), np.ones((3, 3), np.uint8))
    keep = np.zeros_like(m)
    L, h = 45, 22
    for a in range(0, 180, 10):
        if c['drop'] and c['drop'][0] <= a <= c['drop'][1]:
            continue
        kk = np.zeros((L, L), np.uint8)
        dx, dy = np.cos(np.radians(a)) * h, np.sin(np.radians(a)) * h
        cv2.line(kk, (round(h - dx), round(h - dy)), (round(h + dx), round(h + dy)), 1, 1)
        keep = np.maximum(keep, cv2.morphologyEx(bb, cv2.MORPH_OPEN, kk).astype(np.float32))
    m *= cv2.dilate(keep, np.ones((3, 3), np.uint8))
    if c['keep']:
        z = np.zeros(m.shape, np.uint8); s = m.shape[1] / 1920
        for poly in c['keep']:
            cv2.fillPoly(z, [np.int32(np.array(poly) * s)], 1)
        m *= cv2.GaussianBlur(z.astype(np.float32), (0, 0), 12)
    return (np.clip(m, 0, 1) * 255).astype(np.uint8)


def main():
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'clips')
    for slot in (sys.argv[1:] or SHOTS):
        fs = sorted(f for f in glob.glob(f'{root}/{slot}/[0-9]*.jpg'))
        for f in fs:
            m = mask(cv2.imread(f), SHOTS[slot])
            cv2.imwrite(os.path.join(os.path.dirname(f), 'w' + os.path.basename(f)), m, [cv2.IMWRITE_JPEG_QUALITY, 92])
        print(slot, len(fs), flush=True)


if __name__ == '__main__':
    main()
