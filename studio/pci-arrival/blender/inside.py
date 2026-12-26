"""Option 4, INSIDE THE CONDUCTOR: the camera flies out backwards from the heart of a stranded conductor, current racing
past it, and clears the cut end to see what it was inside. One take, 7.5 s."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
s = reset(); c = s.cycles; c.max_bounces = 2; c.glossy_bounces = 2
alu = metal('alu', (.80, .82, .86, 1), .11, bump=.06); cut = metal('cut', (.70, .72, .76, 1), .26, bump=.05, scale=30)
LEN = 60                                           # the conductor runs along +Y; its cut face is at y = 0
def lay(n, R, r, turns, res=14):
    for k in range(n):
        ph = 2 * math.pi * k / n; m = 260
        pts = [Vector((R * math.cos(ph + turns * 2 * math.pi * i / m), LEN * i / m, R * math.sin(ph + turns * 2 * math.pi * i / m))) for i in range(-12, m + 1)]
        tube(f'w{R:.1f}_{k}', pts, r, alu, res, caps=False)
# 6 + 12 + 18 wires. The core is left out while the camera flies where it would be; it slides home once we are out.
R1, R2, R3 = 1.0, 1.98, 2.96
TW = 1.15; lay(6, R1, .498, 2.6); lay(12, R2, .496, -1.5); lay(18, R3, .488, TW)
saw(merge([o for o in s.objects if o.type in ('CURVE', 'MESH')], 'conductor'), (0, -1, 0), cut, .5)
core = tube('core', [Vector((0, i * 1.5, 0)) for i in range(41)], .5, alu, 12, caps=False); cface = sawn((0, 0, 0), .5, cut, 'Y')
# current: thin streaks of light in the grooves between the wires, and small lights travelling with them
hot = emitter('hot', (1, .26, .015, 1), 5); white = emitter('white', (1, .62, .30, 1), 9)
streaks = []
for m_ in (hot, white): m_.cycles.emission_sampling = 'NONE'        # the point lights carry the light; the threads are only seen
rng = __import__('random').Random(4)
for k in range(18):
    ph = 2 * math.pi * (k % 6 + .5) / 6; m = 260; R = .70
    pts = [Vector((R * math.cos(ph + 2.6 * 2 * math.pi * i / m), LEN * i / m, R * math.sin(ph + 2.6 * 2 * math.pi * i / m))) for i in range(m + 1)]
    streaks.append((tube(f'st{k}', pts, .008 if k % 3 else .012, white if k % 3 == 0 else hot, 3), rng.random(), .8 + rng.random() * .5))
for k in range(24):                                # and along the outer layers, seen once the camera is outside
    ph = 2 * math.pi * (k % 12 + .5) / 12; m = 260; R = 3.26; tw = TW
    pts = [Vector((R * math.cos(ph + tw * 2 * math.pi * i / m), LEN * i / m, R * math.sin(ph + tw * 2 * math.pi * i / m))) for i in range(m + 1)]
    if k % 2 == 0: streaks.append((tube(f'so{k}', pts, .02, hot, 3), rng.random(), .7 + rng.random() * .4))
pl = []
for k in range(4):
    l = bpy.data.lights.new(f'p{k}', 'POINT'); l.color = (1, .36, .06) if k % 2 == 0 else (.45, .70, 1); l.shadow_soft_size = .12; o = bpy.data.objects.new(f'p{k}', l); s.collection.objects.link(o); pl.append(o)
fill = bpy.data.lights.new('fill', 'POINT'); fill.color = (.70, .84, 1); fill.shadow_soft_size = .15; fo = bpy.data.objects.new('fill', fill); s.collection.objects.link(fo)
# outside: long strips parallel to the conductor so every wire carries a clean line of light
def strip(ang, dist, width, power, col, y=14, length=44):
    l = bpy.data.lights.new('strip', 'AREA'); l.shape = 'RECTANGLE'; l.size = width; l.size_y = length; l.color = col; l.energy = 1
    o = bpy.data.objects.new('strip', l); s.collection.objects.link(o); z = Vector((math.cos(ang), 0, math.sin(ang))); yv = Vector((0, 1, 0)); x = yv.cross(z)
    o.matrix_world = Matrix((x, yv, z)).transposed().to_4x4(); o.location = z * dist + Vector((0, y, 0)); return (o, power)
K = [strip(math.radians(118), 9, 1.6, 5200, (1, .96, .90)), strip(math.radians(196), 10, .8, 3000, (.60, .80, 1)), strip(math.radians(262), 9, .6, 1500, (1, .50, .14)), strip(math.radians(40), 10, .8, 2400, (.72, .86, 1))]
K += [(area('f1', (-7, -9, 6), (0, 0, 0), 1.2, 1, (1, .97, .92), 7), 520), (area('f2', (8, -7, -4), (0, 0, 0), .8, 1, (1, .55, .2), 6), 300)]
leak = bpy.data.lights.new('leak', 'POINT'); leak.color = (1, .36, .06); leak.shadow_soft_size = .3; lo = bpy.data.objects.new('leak', leak); s.collection.objects.link(lo); lo.location = (0, 2.2, 0)
cam = camera(20, 3.2)
def state(t):
    # inside until about 3.3 s, then out of the cut end and round to the three-quarter view, in one unbroken move
    q = smooth(prog(t, 3.1, 6.6))
    if t < 2.6: y = 38 - 39.2 * (1 - (1 - t / 3.6) ** 1.25)
    else:                                          # carries the speed it has at 2.6 s and glides to a stop
        T = 4.6; u = min(1, (t - 2.6) / T); y1 = 38 - 39.2 * (1 - (1 / 3.6) ** 1.25); v1 = 39.2 * 1.25 / 3.6 * (1 / 3.6) ** .25
        y = y1 - v1 * T * (u - 2 * u * u + u ** 3) - (y1 + 15.5) * (3 * u * u - 2 * u ** 3)
    pos = Vector((.05 * math.sin(t * 1.3) * (1 - q), y, .05 * math.cos(t * 1.1) * (1 - q)))
    if y < 0: ang = mix(0, math.radians(38), smooth(prog(t, 3.5, 7.5))); pos += Vector((math.sin(ang) * y, y * (math.cos(ang) - 1), -y * .16 * q))
    tar = (pos + Vector((0, 8, 0))).lerp(Vector((3.7, 1.2, 0)), smooth(prog(t, 3.3, 5.6)))
    cam.data.lens = mix(17, 40, smooth(prog(t, 3.1, 6.2))); look(cam, pos, tar, t * .32 * (1 - q) + 0)
    cam.data.dof.focus_distance = mix(5, (Vector((0, 0, 0)) - pos).length if t > 3.1 else 5, q); cam.data.dof.aperture_fstop = mix(4, 4.5, q)
    for (o, ph, v) in streaks:                     # each streak: a dash that runs towards the cut end, about 26 units a second
        f = (ph * 1.0 + t * v * .72) % 1.25; a_ = 1.12 - f; o.data.bevel_factor_start = clamp(a_ - .055); o.data.bevel_factor_end = clamp(a_ + .055); o.hide_render = a_ < -.05 or a_ > 1.05 or (o.name.startswith('so') and t < 3.4)
    for k, o in enumerate(pl):
        f = (k / 4 + t * .62) % 1; yy = mix(LEN * .9, -1, f); d = abs(yy - cam.location.y)
        o.location = (0, yy, 0); o.data.energy = 20 * (1 if yy > .3 else 0) * smooth(prog(d, 2.0, 7.0))
    fo.location = pos + Vector((.35, 1.2, .4)); fill.energy = 0 * (1 - smooth(prog(t, 3.0, 3.8)))
    qc = out3(prog(t, 4.3, 5.3)); out_ = t > 4.3
    core.hide_render = cface.hide_render = not out_; core.location.y = mix(9, 0, qc) + .2; cface.location.y = core.location.y + .06
    leak.energy = 900 * smooth(prog(t, 3.2, 4.4)) * mix(1, .55, qc) * (1 + .12 * math.sin(t * 9))
    for o, e in K: o.data.energy = e * smooth(prog(t, 3.0, 4.6))
if __name__ == '__main__': run(s, 'inside', state, 7.5)
