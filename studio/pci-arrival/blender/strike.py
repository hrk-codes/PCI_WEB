"""Option 1, THE STRIKE: after the bolt, current runs along a heavy conductor in the dark and reaches its cut end. 3 s."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
s = reset(); c = s.cycles; c.max_bounces = 3; c.glossy_bounces = 3
alu = metal('alu', (.82, .84, .88, 1), .17, bump=.1); cut = metal('cut', (.7, .72, .76, 1), .26, bump=.05, scale=30)
LEN = 46                                           # along +X, its cut end at x = 0 and the body running back to x = -LEN
def lay(n, R, r, turns, end):
    for k in range(n):
        ph = 2 * math.pi * k / n; m = 420
        pts = [Vector((end - LEN * i / m, R * math.cos(ph + turns * 2 * math.pi * i / m), R * math.sin(ph + turns * 2 * math.pi * i / m))) for i in range(m + 1)]
        tube(f'w{R:.1f}_{k}', pts, r, alu, 7, caps=True)
tube('core', [Vector((-i, 0, 0)) for i in range(40)], .5, alu, 10); lay(6, 1.0, .498, 3.4, 0); lay(12, 1.98, .508, -2.6, 0); lay(18, 2.96, .512, 2.1, 0)
# the current: bright threads in the grooves, with lights riding on the front
hot = emitter('hot', (1, .24, .012, 1), 14); white = emitter('white', (1, .70, .42, 1), 40); th = []
for k in range(18):
    ph = 2 * math.pi * (k + .5) / 18; m = 420; R = 3.30
    pts = [Vector((-LEN + LEN * i / m, R * math.cos(ph + 2.1 * 2 * math.pi * (1 - i / m)), R * math.sin(ph + 2.1 * 2 * math.pi * (1 - i / m)))) for i in range(m + 1)]
    th.append((tube(f'h{k}', pts, .035, hot, 4), tube(f'v{k}', pts, .05, white, 4), (k * 7 % 18) / 18))
ring = []
for k in range(3):
    a = 2 * math.pi * k / 3 + .4; l = bpy.data.lights.new(f'r{k}', 'POINT'); l.color = (1, .40, .08); l.shadow_soft_size = .3; o = bpy.data.objects.new(f'r{k}', l); s.collection.objects.link(o); ring.append((o, a))
def strip(ang, dist, width, power, col):
    l = bpy.data.lights.new('strip', 'AREA'); l.shape = 'RECTANGLE'; l.size = width; l.size_y = 50; l.color = col; l.energy = 1
    o = bpy.data.objects.new('strip', l); s.collection.objects.link(o); z = Vector((0, math.cos(ang), math.sin(ang))); yv = Vector((1, 0, 0)); x = yv.cross(z)
    o.matrix_world = Matrix((x, yv, z)).transposed().to_4x4(); o.location = z * dist + Vector((-16, 0, 0)); return (o, power)
sky = [strip(math.radians(105), 11, 5, 9000, (.66, .78, 1)), strip(math.radians(200), 12, 1.2, 4200, (.70, .74, 1))]
rim = [strip(math.radians(75), 11, .5, 900, (.62, .78, 1)), strip(math.radians(285), 11, .4, 500, (1, .62, .3))]
cam = camera(32, 2.4)
def state(t):
    fl = max(math.exp(-t * 9), .75 * math.exp(-abs(t - .30) * 16) if t > .22 else 0, .3 * math.exp(-abs(t - .48) * 12) if t > .4 else 0)   # the bolt's flicker on the metal
    for o, e in sky: o.data.energy = e * fl
    for o, e in rim: o.data.energy = e
    q = prog(t, .30, 2.15); x = mix(-33, 1.5, q ** 1.15)                          # the front of the current
    for h, v, ph in th:
        f = clamp((x - ph * 5 + LEN) / LEN); tail = clamp((x - 16 - ph * 7 + LEN) / LEN); show_ = f > tail + .002 and f > 0
        h.hide_render = v.hide_render = not show_
        h.data.bevel_factor_start = tail; h.data.bevel_factor_end = max(f, .001); v.data.bevel_factor_start = max(0, f - .035); v.data.bevel_factor_end = max(f, .001)
    for o, a in ring: o.location = (x - 1.5, 4.6 * math.cos(a), 4.6 * math.sin(a)); o.data.energy = 1500 * smooth(prog(t, .35, .6)) * (1 - prog(t, 2.6, 3))
    k = smooth(prog(t, .1, 2.5)); pos = spline([(0, (-20, -10.5, 5.2)), (1.3, (-11, -10.5, 3.2)), (3.0, (5.2, -11.5, 1.3))], t); tar = spline([(0, (-25, 0, -.6)), (1.3, (-13, 0, 0)), (3.0, (-2.2, 0, 0))], t)
    look(cam, pos, tar, mix(-.22, .04, k)); cam.data.dof.focus_distance = (tar - pos).length - 2.6; cam.data.dof.aperture_fstop = 2.8
if __name__ == '__main__': run(s, 'strike', state, 3)
