# Upscale client logos x4 (Real-ESRGAN RRDBNet, x4plus or anime_6B weights) after flattening onto white.
# usage: logosr.py weights.pth nblocks out_dir logo.webp...
import sys, os, torch, torch.nn as nn, torch.nn.functional as F, numpy as np
from PIL import Image
class RDB(nn.Module):
    def __init__(s, nf=64, gc=32):
        super().__init__()
        s.conv1=nn.Conv2d(nf,gc,3,1,1); s.conv2=nn.Conv2d(nf+gc,gc,3,1,1); s.conv3=nn.Conv2d(nf+2*gc,gc,3,1,1)
        s.conv4=nn.Conv2d(nf+3*gc,gc,3,1,1); s.conv5=nn.Conv2d(nf+4*gc,nf,3,1,1); s.l=nn.LeakyReLU(.2,True)
    def forward(s,x):
        x1=s.l(s.conv1(x)); x2=s.l(s.conv2(torch.cat((x,x1),1))); x3=s.l(s.conv3(torch.cat((x,x1,x2),1)))
        x4=s.l(s.conv4(torch.cat((x,x1,x2,x3),1))); x5=s.conv5(torch.cat((x,x1,x2,x3,x4),1)); return x5*.2+x
class RRDB(nn.Module):
    def __init__(s,nf=64,gc=32):
        super().__init__(); s.rdb1=RDB(nf,gc); s.rdb2=RDB(nf,gc); s.rdb3=RDB(nf,gc)
    def forward(s,x): return s.rdb3(s.rdb2(s.rdb1(x)))*.2+x
class RRDBNet(nn.Module):
    def __init__(s,nb=23,nf=64,gc=32):
        super().__init__()
        s.conv_first=nn.Conv2d(3,nf,3,1,1); s.body=nn.Sequential(*[RRDB(nf,gc) for _ in range(nb)])
        s.conv_body=nn.Conv2d(nf,nf,3,1,1); s.conv_up1=nn.Conv2d(nf,nf,3,1,1); s.conv_up2=nn.Conv2d(nf,nf,3,1,1)
        s.conv_hr=nn.Conv2d(nf,nf,3,1,1); s.conv_last=nn.Conv2d(nf,3,3,1,1); s.l=nn.LeakyReLU(.2,True)
    def forward(s,x):
        f=s.conv_first(x); f=f+s.conv_body(s.body(f))
        f=s.l(s.conv_up1(F.interpolate(f,scale_factor=2,mode='nearest')))
        f=s.l(s.conv_up2(F.interpolate(f,scale_factor=2,mode='nearest')))
        return s.conv_last(s.l(s.conv_hr(f)))
w, nb, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
os.makedirs(out, exist_ok=True)
net=RRDBNet(nb); sd=torch.load(w,map_location='cpu'); sd=sd.get('params_ema',sd.get('params',sd)); net.load_state_dict(sd); net.eval()
torch.set_num_threads(4)
for p in sys.argv[4:]:
    name=os.path.basename(p).rsplit('.',1)[0]; dst=f'{out}/{name}.png'
    if os.path.exists(dst): continue
    im=Image.open(p).convert('RGBA'); bg=Image.new('RGBA',im.size,(255,255,255,255)); bg.alpha_composite(im)
    pad=8; a=np.asarray(bg.convert('RGB')).astype(np.float32)/255
    a=np.pad(a,((pad,pad),(pad,pad),(0,0)),mode='edge')
    with torch.no_grad(): y=net(torch.from_numpy(a).permute(2,0,1)[None]).clamp(0,1)[0].permute(1,2,0).numpy()
    y=y[pad*4:-pad*4,pad*4:-pad*4]
    Image.fromarray((y*255+.5).astype(np.uint8)).save(dst); print(name, flush=True)
