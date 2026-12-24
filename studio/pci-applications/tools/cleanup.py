# /// script
# requires-python = ">=3.10"
# dependencies = ["opencv-python-headless", "numpy"]
# ///
"""Take third-party marks and people out of the cut clips, in place (run after tools/clips.sh, before render).
  bay:  the breaker maker's name and the rating labels painted out of the plates (dark strokes inpainted from the
        plate around them), tracked from features on the breakers.
  rail: the train operator's logo and name, blurred, and the cab windows (the driver) turned to dark tinted glass;
        tracked from features on the train front (a similarity per frame, chained from a reference frame).
  yard: tiny saturated figures (workers in orange, red and blue) in the aerial, inpainted.
Boxes are in 3840 x 2160 frame coordinates on the reference frame; a 1920 cut is scaled.
    uv run -q tools/cleanup.py [slot ...]"""
import glob, os, sys
import cv2, numpy as np

SLOTS = {
    'bay': {'ref': 0, 'roi': (1150, 1000, 2950, 2000),
            'boxes': [((1265, 1410, 1500, 1590), 'text'), ((1980, 1420, 2165, 1570), 'text'), ((2635, 1485, 2855, 1705), 'text')]},
    'rail': {'ref': 79, 'roi': (2530, 1100, 3040, 1690),
             'boxes': [((2685, 1278, 2855, 1388), 'blur'), ((2570, 1133, 2748, 1245), 'cab'), ((2782, 1137, 2961, 1251), 'cab')]},
}


def frames(slot):
    return sorted(glob.glob(f'assets/clips/{slot}/[0-9]*.jpg'))


def track(fs, ref, roi, sc):
    """A 2x3 similarity per frame, mapping reference-frame coords to that frame's."""
    gray = [cv2.cvtColor(cv2.imread(f), cv2.COLOR_BGR2GRAY) for f in fs]
    x0, y0, x1, y1 = [int(v * sc) for v in roi]
    m = np.zeros_like(gray[ref]); m[y0:y1, x0:x1] = 255
    I = np.float64([[1, 0, 0], [0, 1, 0]])
    A = [None] * len(fs); A[ref] = I.copy()
    for step in (1, -1):
        pts = cv2.goodFeaturesToTrack(gray[ref], 400, .01, 8 * sc, mask=m)
        base = pts.copy(); i = ref
        while 0 <= i + step < len(fs):
            j = i + step
            nxt, st, _ = cv2.calcOpticalFlowPyrLK(gray[i], gray[j], pts, None, winSize=(31, 31), maxLevel=4)
            ok = st.ravel() == 1
            M, inl = cv2.estimateAffinePartial2D(base[ok], nxt[ok], method=cv2.RANSAC, ransacReprojThreshold=3 * sc)
            A[j] = M if M is not None else A[i]
            keep = ok.copy(); keep[np.where(ok)[0][inl.ravel() == 0]] = False
            pts, base = nxt[keep], base[keep]
            if len(pts) < 40:                                    # re-seed in the moved roi
                c = cv2.transform(np.float32([[[x0, y0]], [[x1, y1]]]), A[j]).reshape(-1, 2)
                mm = np.zeros_like(m); a, b = c.min(0).astype(int), c.max(0).astype(int); mm[max(a[1], 0):b[1], max(a[0], 0):b[0]] = 255
                p2 = cv2.goodFeaturesToTrack(gray[j], 400, .01, 8 * sc, mask=mm)
                inv = cv2.invertAffineTransform(A[j])
                pts, base = p2, cv2.transform(p2, inv)
            i = j
    return A


def apply(img, M, box, kind, sc):
    x0, y0, x1, y1 = [v * sc for v in box]
    poly = cv2.transform(np.float32([[[x0, y0]], [[x1, y0]], [[x1, y1]], [[x0, y1]]]), M).reshape(-1, 2)
    mask = np.zeros(img.shape[:2], np.float32); cv2.fillConvexPoly(mask, poly.astype(np.int32), 1.0)
    if kind == 'text':                                   # dark strokes on a light plate, inpainted from the plate
        g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        kz = int(11 * sc) | 1
        bh = cv2.morphologyEx(g, cv2.MORPH_BLACKHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (kz, kz)))
        m = ((bh > 14) & (mask > 0)).astype(np.uint8) * 255
        m = cv2.dilate(m, np.ones((int(5 * sc) | 1,) * 2, np.uint8))
        out = cv2.inpaint(img, m, 5 * sc, cv2.INPAINT_TELEA)
        # the paper label under the text: pull it to the plate's own tone, softly
        sm = cv2.GaussianBlur(out, (0, 0), 6 * sc)
        fm = cv2.GaussianBlur(mask, (0, 0), 4 * sc)[..., None] * .7
        return (out * (1 - fm) + sm * fm).astype(np.uint8)
    f = max(3, int((6 if kind == 'cab' else 14) * sc)) | 1
    mask = cv2.GaussianBlur(mask, (f * 2 + 1, f * 2 + 1), 0)[..., None]
    s = 18 * sc if kind == 'blur' else 30 * sc
    bl = cv2.GaussianBlur(img, (0, 0), s)
    if kind == 'cab':                                    # tinted glass: dark, cool, a soft sky reflection at the top
        h = bl.shape[0]; ys = np.linspace(0, 1, h, dtype=np.float32)[:, None, None]
        tint = np.float32([34, 28, 24])                  # BGR, a dark blue-grey
        bl = (bl.astype(np.float32) * .14 + tint * .86)
        top = poly[:, 1].min(); bot = poly[:, 1].max()
        ry = np.clip(1 - (np.arange(h, dtype=np.float32) - top) / max(bot - top, 1), 0, 1)[:, None, None]
        bl = np.clip(bl + 38 * ry ** 2, 0, 255).astype(np.uint8)
    return (img * (1 - mask) + bl * mask).astype(np.uint8)


def figures(img, sc):
    """Inpaint small saturated blobs: in a grey steel-and-gravel aerial, they are people and their kit."""
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    sat = ((hsv[..., 1] > 95) & (hsv[..., 2] > 60)).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(sat, 8)
    m = np.zeros_like(sat)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] < 2500 * sc * sc and max(st[i, cv2.CC_STAT_WIDTH], st[i, cv2.CC_STAT_HEIGHT]) < 90 * sc:
            m[lab == i] = 255
    m = cv2.dilate(m, np.ones((int(9 * sc) | 1,) * 2, np.uint8))
    return cv2.inpaint(img, m, 6 * sc, cv2.INPAINT_TELEA), int((m > 0).sum())


for slot in sys.argv[1:] or ['bay', 'rail', 'yard']:
    fs = frames(slot)
    sc = cv2.imread(fs[0]).shape[1] / 3840
    if slot == 'yard':
        tot = 0
        for f in fs:
            out, px = figures(cv2.imread(f), sc); tot += px
            cv2.imwrite(f, out, [cv2.IMWRITE_JPEG_QUALITY, 95])
        print(slot, len(fs), 'frames, inpainted px/frame', tot // len(fs)); continue
    c = SLOTS[slot]
    A = track(fs, c['ref'], c['roi'], sc)
    for f, M in zip(fs, A):
        img = cv2.imread(f)
        for box, kind in c['boxes']: img = apply(img, M, box, kind, sc)
        cv2.imwrite(f, img, [cv2.IMWRITE_JPEG_QUALITY, 95])
    print(slot, len(fs), 'frames; scale/shift at first, last:', np.round(A[0][:, [0, 2]].ravel(), 2), np.round(A[-1][:, [0, 2]].ravel(), 2))
