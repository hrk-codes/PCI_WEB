# Track a rectangular nameplate through a JPEG sequence (NCC template match, frame to frame) and blur its interior.
import sys, glob, os, numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
x0, y0, w, h = map(int, sys.argv[3:7])          # plate box in frame 1 (full res)
inset = 22
os.makedirs(out, exist_ok=True)
files = sorted(glob.glob(src + '/*.jpg'))
S = 4                                            # track at 1/4 res
def g(im): return np.asarray(im.convert('L').resize((im.width//S, im.height//S), Image.BILINEAR), np.float32)
first = Image.open(files[0]); G = g(first)
tx, ty, tw, th = x0//S, y0//S, w//S, h//S
T = G[ty:ty+th, tx:tx+tw]; T = (T - T.mean()) / (T.std() + 1e-6)
px, py = tx, ty; log = []
rng = np.random.default_rng(1)
for f in files:
    im = Image.open(f); G = g(im); best = (-9, px, py)
    for dy in range(-10, 11):
        for dx in range(-14, 15):
            X, Y = px+dx, py+dy
            P = G[Y:Y+th, X:X+tw]
            if P.shape != T.shape: continue
            P = (P - P.mean()) / (P.std() + 1e-6)
            s = float((P*T).mean())
            if s > best[0]: best = (s, X, Y)
    _, px, py = best
    # refine at full res around the coarse hit
    bx, by = px*S, py*S
    box = (bx+inset, by+inset, bx+w-inset, by+h-inset)
    patch = im.crop(box).filter(ImageFilter.GaussianBlur(40))
    a = np.asarray(patch, np.float32); a += rng.normal(0, 3, a.shape); patch = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    im.paste(patch, box[:2]); im.save(os.path.join(out, os.path.basename(f)), quality=95)
    log.append((os.path.basename(f), bx, by, round(best[0], 3)))
for l in log[::10] + [log[-1]]: print(*l)
