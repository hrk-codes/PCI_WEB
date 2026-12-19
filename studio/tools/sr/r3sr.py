# Phone-video clips (720x1280 portrait, 24 fps): crop the 720x405 strip, light temporal denoise (hqdn3d), upscale x4
# with the DNI blend at strength s (less smearing than full denoise). usage: r3sr.py x4v3 wdn srcdir out s name:f0:n:y ...
import os, sys, subprocess, glob, numpy as np, torch, importlib.util
from PIL import Image
spec = importlib.util.spec_from_file_location('sr', os.path.join(os.path.dirname(__file__), 'srnet.py')); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
a, b, srcdir, out, s = sys.argv[1:6]; s = float(s)
A = torch.load(a, map_location='cpu'); A = A.get('params', A); Bw = torch.load(b, map_location='cpu'); Bw = Bw.get('params', Bw)
net = m.SRVGG(); net.load_state_dict({k: s * A[k] + (1 - s) * Bw[k] for k in A}); net.eval(); torch.set_num_threads(4)
for spec_ in sys.argv[6:]:
    name, f0, n, y = spec_.split(':'); f0, n, y = int(f0), int(n), int(y)
    pre = os.path.join(out, 'pre', name); up = os.path.join(out, 'r3up', name); os.makedirs(pre, exist_ok=True); os.makedirs(up, exist_ok=True)
    if len(os.listdir(pre)) < n:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-start_number', str(f0 + 1), '-i', os.path.join(srcdir, '%04d.png'), '-frames:v', str(n),
                        '-vf', f'crop=720:405:0:{y},hqdn3d=1.5:1.5:4:4', '-start_number', '0', os.path.join(pre, '%04d.png')], check=True)
    for f in sorted(os.listdir(pre)):
        dst = os.path.join(up, f)
        if os.path.exists(dst): continue
        t = torch.from_numpy(np.asarray(Image.open(os.path.join(pre, f)).convert('RGB'), np.float32) / 255).permute(2, 0, 1)[None]
        with torch.no_grad(): o = net(t).clamp(0, 1)[0].permute(1, 2, 0).numpy()
        Image.fromarray((o * 255 + .5).astype(np.uint8)).save(dst + '.tmp.png', compress_level=1); os.replace(dst + '.tmp.png', dst)
        print(name, f, flush=True)
