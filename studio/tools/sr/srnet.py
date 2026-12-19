# Real-ESRGAN realesr-general-x4v3 (SRVGGNetCompact) on CPU: upscale cropped clip frames x4.
# usage: sr.py weights.pth src_frames_dir segs.json out_dir
import json, sys, os, numpy as np, torch, torch.nn as nn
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
