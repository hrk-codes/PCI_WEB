# /// script
# dependencies = ["opencv-python-headless", "numpy"]
# ///
"""Track anchor points through each footage slot (pyramidal Lucas-Kanade, frame to frame, forward-backward checked),
so the film's labels, leader lines and current pulses stay pinned to the real towers, insulators and trains.
Points are given in the 1920x1080 layout; output assets/track.json: {slot: [[[x,y], ...per point] ...per frame]}.
   uv run tools/track.py
"""
import json, os, glob
import cv2, numpy as np
from anchors import ANCHORS
out = {}
for name, pts in ANCHORS.items():
    files = sorted(glob.glob(f'assets/clips/{name}/[0-9]*.jpg'))
    g0 = cv2.cvtColor(cv2.imread(files[0]), cv2.COLOR_BGR2GRAY)
    s = g0.shape[1] / 1920
    p = np.array(pts, np.float32).reshape(-1, 1, 2) * s
    track = [p.reshape(-1, 2).tolist()]
    lk = dict(winSize=(31, 31), maxLevel=4, criteria=(cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 30, .01))
    vel = np.zeros_like(p)
    for f in files[1:]:
        g1 = cv2.cvtColor(cv2.imread(f), cv2.COLOR_BGR2GRAY)
        q, st, _ = cv2.calcOpticalFlowPyrLK(g0, g1, p, None, **lk)
        r, _, _ = cv2.calcOpticalFlowPyrLK(g1, g0, q, None, **lk)
        bad = (st.reshape(-1) == 0) | (np.linalg.norm((r - p).reshape(-1, 2), axis=1) > 1.0)
        # a lost point coasts on the median motion of the points that held
        good = ~bad
        med = np.median((q - p)[good], axis=0) if good.any() else vel.mean(axis=0)
        q[bad] = p[bad] + med
        vel = q - p; p = q; g0 = g1
        track.append(p.reshape(-1, 2).tolist())
    # back to the 1920 layout, lightly smoothed (a 5-frame box) to kill sub-pixel jitter
    a = np.array(track) / s
    k = 5; pad = np.pad(a, ((k // 2, k // 2), (0, 0), (0, 0)), mode='edge')
    a = np.mean([pad[i:i + len(a)] for i in range(k)], axis=0)
    out[name] = np.round(a, 1).tolist()
    print(name, len(files), 'frames, drift', np.round(a[-1] - a[0], 1).tolist())
json.dump(out, open('assets/track.json', 'w'), separators=(',', ':'))
