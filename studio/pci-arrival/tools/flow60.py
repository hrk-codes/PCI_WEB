# /// script
# dependencies = ["opencv-python-headless","numpy"]
# ///
"""In-between frames from dense optical flow, for motion too slow for ffmpeg's minterpolate (its vectors are whole pixels,
so a drift under a pixel a frame comes out as a jump every other frame).
    uv run tools/flow60.py <folder of NNNN.png> <out folder> <source fps> [bloom] [steady=N]      (also imported by city.py)
Where <folder>_60/NNNN.png exists (NNNN = 60 fps index), that rendered frame is used instead of a computed one: the fast
moments are rendered at a true 60. From source frame N on, a held shot is steadied: every frame is averaged with its
motion-aligned neighbours, leaving out the extremes, which takes away the shimmer of a render with few samples."""
import cv2, numpy as np, os, sys

class Retime:
    """Feed source frames in order; writes 60 fps JPGs."""
    def __init__(self, out, fps, post=None, real=None):
        self.real = real; self.out, self.step, self.i, self.k, self.prev, self.post = out, fps / 60, -1, 0, None, post
        os.makedirs(out, exist_ok=True); [os.remove(f'{out}/{f}') for f in os.listdir(out)]
        self.dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); self.dis.setFinestScale(1)
    def write(self, f):
        cv2.imwrite(f'{self.out}/{self.k:04d}.jpg', self.post(f) if self.post else f, [cv2.IMWRITE_JPEG_QUALITY, 95]); self.k += 1
    def add(self, f):
        self.i += 1; g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)
        if self.prev is not None:
            a, ga = self.prev; fw = bw = None; h, w = g.shape
            while self.k * self.step < self.i - 1e-6:
                q = self.k * self.step - (self.i - 1)
                if q < 1e-6: self.write(a); continue
                r = f'{self.real}/{self.k:04d}.png'
                if self.real and os.path.exists(r): self.write(cv2.imread(r)); continue
                if fw is None:
                    fw, bw = self.dis.calc(ga, g, None), self.dis.calc(g, ga, None); X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
                    # flow known at the source pixels is needed at the in-between ones: the small shift between the two is ignored
                A = cv2.remap(a, X - q * fw[..., 0], Y - q * fw[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
                B = cv2.remap(f, X - (1 - q) * bw[..., 0], Y - (1 - q) * bw[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
                self.write(cv2.addWeighted(A, 1 - q, B, q, 0))
        self.prev = (f, g)
    def end(self): self.write(self.prev[0]); return self.k

def bloom(f, k=.50):
    """Highlights, blurred wide at quarter size, screened back over the picture."""
    h, w = f.shape[:2]; x = f.astype(np.float32) / 255; s = cv2.resize(x, (w // 4, h // 4), interpolation=cv2.INTER_AREA); y = 1 - x
    for lo, sig in ((.55, 3.5), (.70, 15)):
        b = cv2.GaussianBlur(np.clip((s - lo) / (1 - lo), 0, 1), (0, 0), sig); y *= 1 - k * cv2.resize(b, (w, h), interpolation=cv2.INTER_CUBIC)
    return (np.clip(1 - y, 0, 1) * 255 + .5).astype(np.uint8)

def steady(im, i, reach=2):
    c = im[i]; h, w = c.shape[:2]; X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)); g = cv2.cvtColor(c, cv2.COLOR_BGR2GRAY)
    d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); d.setFinestScale(1); S = [c]
    for k in range(-reach, reach + 1):
        if k and i + k in im: f = d.calc(g, cv2.cvtColor(im[i + k], cv2.COLOR_BGR2GRAY), None); S.append(cv2.remap(im[i + k], X + f[..., 0], Y + f[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE))
    if len(S) < 4: return c
    S = np.sort(np.stack(S), 0)[1:-1].astype(np.float32); return (S.mean(0) + .5).astype(np.uint8)

def frames(src, start):
    from concurrent.futures import ThreadPoolExecutor
    N = sorted(os.listdir(src)); im = {}; read = lambda i: cv2.imread(f'{src}/{N[i]}'); start = len(N) if start is None else start; cv2.setNumThreads(1)
    for i in range(min(start, len(N))): yield read(i)
    with ThreadPoolExecutor(4) as T:
        for a in range(start, len(N), 8):
            for j, f in T.map(lambda j: (j, read(j)), [j for j in range(max(start, a - 2), min(len(N), a + 10)) if j not in im]): im[j] = f
            yield from T.map(lambda i: steady(im, i), range(a, min(a + 8, len(N))))
            for j in [j for j in im if j < a + 5]: del im[j]

if __name__ == '__main__':
    st = next((int(x[7:]) for x in sys.argv if x.startswith('steady=')), None)
    src, out, fps = sys.argv[1], sys.argv[2], float(sys.argv[3]); r = Retime(out, fps, bloom if 'bloom' in sys.argv else None, src.rstrip('/') + '_60')
    for f in frames(src, st): r.add(f)
    print(out, r.end())
