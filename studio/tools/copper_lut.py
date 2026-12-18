"""Write a 3D LUT (.cube) that turns copper-coloured metal into bright aluminium: orange hues (about 8-48 deg) at
medium-to-high saturation lose almost all their colour and gain a little light and a cool cast, so bare copper wire
and rod read as aluminium; reds (insulation, drums), blues and greys are left alone.
    python3 tools/copper_lut.py out.cube"""
import colorsys, sys
N = 33
def smooth(e0, e1, x):
    t = min(max((x - e0) / (e1 - e0), 0), 1); return t * t * (3 - 2 * t)
lines = [f"LUT_3D_SIZE {N}"]
for bi in range(N):
    for gi in range(N):
        for ri in range(N):
            r, g, b = ri / (N - 1), gi / (N - 1), bi / (N - 1)
            h, s, v = colorsys.rgb_to_hsv(r, g, b); deg = h * 360
            w = smooth(4, 12, deg) * (1 - smooth(40, 52, deg)) * smooth(.12, .32, s)
            s2 = s * (1 - .9 * w); v2 = min(1, v * (1 + .1 * w))
            r2, g2, b2 = colorsys.hsv_to_rgb(h, s2, v2)
            c = .03 * w                                  # a cool steel cast where copper was
            lines.append(f"{min(1, r2 - c):.5f} {min(1, g2):.5f} {min(1, b2 + c):.5f}")
open(sys.argv[1], "w").write("\n".join(lines) + "\n")
