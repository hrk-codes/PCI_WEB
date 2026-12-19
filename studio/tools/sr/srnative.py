# Native-resolution re-upscale: for each seg (name start nframes w:h:x:y in the 1920x1080 source), extract the crop at
# full resolution, upscale x4 with realesr-general-x4v3 blended with its weak-denoise twin (DNI, strength s), and resize
# to 3840x2160. Resumable. usage: srnative.py x4v3.pth wdn.pth video segs.txt outdir strength
import os, sys, subprocess, numpy as np, torch, importlib.util
from PIL import Image
spec = importlib.util.spec_from_file_location('sr', os.path.join(os.path.dirname(__file__), 'srnet.py')); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
a, b, video, segs, out, s = sys.argv[1:7]; s = float(s)
A = torch.load(a, map_location='cpu'); A = A.get('params', A); Bw = torch.load(b, map_location='cpu'); Bw = Bw.get('params', Bw)
net = m.SRVGG(); net.load_state_dict({k: s * A[k] + (1 - s) * Bw[k] for k in A}); net.eval(); torch.set_num_threads(4)
for line in open(segs):
    if not line.strip(): continue
    name, start, n, crop = line.split(); n = int(n); w, h, x, y = map(int, crop.split(':'))
    src = os.path.join(out, 'src', name); up = os.path.join(out, 'up', name); os.makedirs(src, exist_ok=True); os.makedirs(up, exist_ok=True)
    if len(os.listdir(src)) < n:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', start, '-i', video, '-frames:v', str(n), '-vf', f'crop={w}:{h}:{x}:{y}', '-start_number', '0', os.path.join(src, '%04d.png')], check=True)
    for f in sorted(os.listdir(src)):
        dst = os.path.join(up, f)
        if os.path.exists(dst): continue
        t = torch.from_numpy(np.asarray(Image.open(os.path.join(src, f)).convert('RGB'), np.float32) / 255).permute(2, 0, 1)[None]
        with torch.no_grad(): o = net(t).clamp(0, 1)[0].permute(1, 2, 0).numpy()
        im = Image.fromarray((o * 255 + .5).astype(np.uint8)).resize((3840, 2160), Image.LANCZOS)
        im.save(dst + '.tmp.png', compress_level=1); os.replace(dst + '.tmp.png', dst)
        print(name, f, flush=True)
print('ALL DONE', flush=True)
