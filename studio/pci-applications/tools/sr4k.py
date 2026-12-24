# /// script
# requires-python = ">=3.10"
# dependencies = ["torch", "numpy", "pillow"]
# ///
"""Real-ESRGAN realesr-general-x4v3 (SRVGGNetCompact, CPU) for the low-resolution slots of the 4K master: each
frame upscaled x4 (blended with the weak-denoise twin, strength s), then resized to 3840x2160. Resumable.
    uv run -q tools/sr4k.py x4v3.pth wdn.pth src_dir out_dir [strength]
Weights: realesr-general-x4v3.pth and realesr-general-wdn-x4v3.pth from the Real-ESRGAN releases (BSD-3)."""
import os, sys
import numpy as np, torch, torch.nn as nn
from PIL import Image


class SRVGG(nn.Module):
    def __init__(s, nf=64, nc=32, up=4):
        super().__init__()
        s.up = up
        b = [nn.Conv2d(3, nf, 3, 1, 1), nn.PReLU(nf)]
        for _ in range(nc): b += [nn.Conv2d(nf, nf, 3, 1, 1), nn.PReLU(nf)]
        b += [nn.Conv2d(nf, 3 * up * up, 3, 1, 1)]
        s.body = nn.ModuleList(b); s.ps = nn.PixelShuffle(up)

    def forward(s, x):
        o = x
        for m in s.body: o = m(o)
        return s.ps(o) + nn.functional.interpolate(x, scale_factor=s.up, mode='nearest')


a, b, src, out = sys.argv[1:5]; st = float(sys.argv[5]) if len(sys.argv) > 5 else .6
A = torch.load(a, map_location='cpu'); A = A.get('params', A)
Bw = torch.load(b, map_location='cpu'); Bw = Bw.get('params', Bw)
net = SRVGG(); net.load_state_dict({key: st * A[key] + (1 - st) * Bw[key] for key in A}); net.eval()
torch.set_num_threads(int(os.environ.get('SR_THREADS', '4')))
os.makedirs(out, exist_ok=True)
fs = sorted(f for f in os.listdir(src) if f.endswith('.png'))
for i, f in enumerate(fs):
    dst = os.path.join(out, f)
    if os.path.exists(dst): continue
    t = torch.from_numpy(np.asarray(Image.open(os.path.join(src, f)).convert('RGB'), np.float32) / 255).permute(2, 0, 1)[None]
    with torch.no_grad(): o = net(t).clamp(0, 1)[0].permute(1, 2, 0).numpy()
    Image.fromarray((o * 255 + .5).astype(np.uint8)).resize((3840, 2160), Image.LANCZOS).save(dst + '.tmp.png', compress_level=1)
    os.replace(dst + '.tmp.png', dst)
    if i % 20 == 0: print(os.path.basename(src), i, len(fs), flush=True)
print('done', os.path.basename(src), flush=True)
