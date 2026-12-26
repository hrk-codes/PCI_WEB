# /// script
# dependencies = ["opencv-python-headless","numpy"]
# ///
"""The Kolkata aerial for option 2: keeps the band from the horizon down, blanks the one advertising hoarding (it has a
face on it), grades overcast noon to dawn, and writes 24 -> 60 fps frames (0.8x speed) to assets/clips/city/."""
import cv2, json, numpy as np, subprocess, os, shutil
w, h = 1920, 1080; T = json.load(open('assets/track_city.json')); N = 256
os.makedirs('assets/clips/city', exist_ok=True)
rd = subprocess.Popen(['ffmpeg','-v','error','-ss','2','-i','assets/raw/34456655.mp4','-frames:v',str(N),'-vf',f'scale={w}:{h}:flags=lanczos','-f','rawvideo','-pix_fmt','bgr24','-'], stdout=subprocess.PIPE)
wr = subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{w}x620','-r','24','-i','-','-vf','minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:vsbmc=1','-q:v','2','-start_number','0','assets/clips/city/%04d.jpg'], stdin=subprocess.PIPE)
yy = np.arange(620, dtype=np.float32)[:, None]
far = np.clip(1 - (yy - 60) / 300, 0, 1) ** 1.6                      # distance haze: 1 at the horizon, 0 near the camera
HAZE = np.float32([84, 146, 226]) / 255                              # dawn light in the haze (BGR)
for i in range(N):
    b = rd.stdout.read(w * h * 3)
    if len(b) < w * h * 3: break
    f = np.frombuffer(b, np.uint8).reshape(h, w, 3).copy(); cx, cy = T['bb'][i]; g = i / 240; hw, hh = 18.5 + 3 * g, 20.5 + 3.5 * g
    q = np.int32([[cx - hw, cy - hh + 1], [cx + hw, cy - hh - 1], [cx + hw - 1, cy + hh + 1], [cx - hw - 1, cy + hh + 1]]); m = np.zeros((h, w), np.uint8); cv2.fillConvexPoly(m, q, 255)
    m = cv2.GaussianBlur(m, (3, 3), 0)[..., None] / 255.; pan = np.float32([112, 78, 52]); f = (f * (1 - m) + pan * m)
    x = f[:620].astype(np.float32) / 255; l = x.mean(2, keepdims=True)
    x = l + (x - l) * .78; x = np.clip(x, 0, 1) ** 1.55 * .80          # darker, softer colour
    x *= 1 + (np.float32([1.10, .92, .86]) - 1) * (1 - np.clip(l * 1.6, 0, 1))        # cool shadows
    x *= 1 + (np.float32([.72, .96, 1.20]) - 1) * np.clip(l * 1.5 - .4, 0, 1)         # warm lights
    x = x * (1 - .62 * far[..., None]) + HAZE * .62 * far[..., None] * (.55 + .45 * l) * 1.0
    wr.stdin.write((np.clip(x, 0, 1) * 255 + .5).astype(np.uint8).tobytes())
wr.stdin.close(); wr.wait(); print('city', len(os.listdir('assets/clips/city')))
