# Fetch a square Sentinel-2 cloudless (2016, CC BY 4.0, EOX) mosaic centred on a point, stitched to one JPEG.
# usage: python3 fetch_s2.py lat lon zoom tiles out.jpg
import math, sys, time, urllib.request, io, os
from PIL import Image
lat, lon, z, n, out = float(sys.argv[1]), float(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
N = 2 ** z
fx = (lon + 180) / 360 * N
fy = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * N
x0, y0 = int(fx) - n // 2, int(fy) - n // 2
img = Image.new('RGB', (256 * n, 256 * n))
for j in range(n):
    for i in range(n):
        url = f'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/GoogleMapsCompatible/{z}/{y0 + j}/{x0 + i}.jpg'
        for attempt in range(4):
            try:
                data = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'video-studio/1.0'}), timeout=30).read()
                img.paste(Image.open(io.BytesIO(data)).convert('RGB'), (256 * i, 256 * j)); break
            except Exception as e:
                time.sleep(2 * (attempt + 1))
        time.sleep(0.15)
img.save(out, quality=92)
# Record where the centre point sits in the mosaic (0..1), so the film can place the beacon exactly.
print(out, 'centre_uv', round((fx - x0) / n, 5), round((fy - y0) / n, 5), 'metres_per_px', round(40075016 * math.cos(math.radians(lat)) / (N * 256), 2))
