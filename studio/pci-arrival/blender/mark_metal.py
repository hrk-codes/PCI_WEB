"""Option 3, THE MARK IN METAL: bare strands race through the dark, a coloured sheath closes behind them, and the one
cable bends into the PCI mark. One take, 8 s."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
s = reset(); c = s.cycles; c.max_bounces = 3; c.glossy_bounces = 3
orange = metal('o', ORANGE, .22, bump=.12, coat=.4); blue = metal('b', BLUE, .22, bump=.12, coat=.4)
alu = metal('alu', (.80, .82, .85, 1), .16, bump=.08); sl = metal('sl', (.02, .02, .022, 1), .5)
cut = metal('cut', (.74, .76, .80, 1), .26, bump=.05, scale=30)

def pts_of(o): return [Vector(p.co[:3]) for p in o.data.splines[0].points]
def cable(name, pts, r, mat, turns):
    P = [Vector(p) for p in resample([L(p) for p in pts], .05)]
    sheath = tube(name, P, r * S, mat, 16); caps = [cap_ball((0, 0, 0), r * S, mat) for _ in range(2)]
    R = r * S * .90; w = R / 3
    wires = strands(name + 'w', P, 2 * w * .98, w, 6, turns, alu, 6) + [tube(name + 'c', P, w, alu, 6)]
    tips = []
    for k in range(7):
        me = bpy.data.meshes.new('end'); me.materials.append(alu); me.materials.append(cut); o = bpy.data.objects.new(f'{name}e{k}', me); s.collection.objects.link(o); tips.append(o)
    return dict(W=[pts_of(x) for x in wires], w=w, r=r * S, P=P, sheath=sheath, caps=caps, wires=wires, tips=tips, n=len(P))
p = cable('P', P_PTS, 6, orange, 7); cc = cable('C', C_PTS, 6.7, blue, 5); ii = cable('I', I_PTS, 6.8, blue, 2.2)
def along(P, q): x = clamp(q) * (len(P) - 1); i = min(int(x), len(P) - 2); return P[i].lerp(P[i + 1], x - i)
def at(cb, q): return along(cb['P'], q)
def show(o, v): o.hide_render = not v
def grow(cb, q, lead, dome=1):
    """q: how far the sheath has closed; the bare wires run `lead` ahead of it; dome: how far the closed end has rounded out."""
    live = q + lead > .002; w = clamp(q + lead)
    cb['sheath'].data.bevel_factor_end = max(.0005, clamp(q)); show(cb['sheath'], q > .002)
    n = len(cb['P']) - 1; x1 = min(max(.02 * n, w * n), n - 1);       # the path's last step is a short leftover: the lay goes wild in it
    x0 = max(0, x1 - 4 * cb['w'] / .05); on = live and q < 1
    p0 = at(cb, x1 / n); face = (at(cb, x1 / n) - at(cb, (x1 - 1) / n)).normalized()
    for k, (x, e) in enumerate(zip(cb['wires'], cb['tips'])):               # the saw cut is square to the cable
        x.data.bevel_factor_end = max(.0005, x0 / n); show(x, on); show(e, on)
        if on: saw_end(e, cb['W'][k], x1, x0, p0, face, cb['w'], k)
    cb['caps'][0].location = cb['P'][0]; cb['caps'][1].location = at(cb, q) - (at(cb, 1) - at(cb, .98)).normalized() * cb['r'] * (1 - dome); show(cb['caps'][0], q > .002); show(cb['caps'][1], q >= 1)
# the cut cable end that branches off the stem
a, b = L(BR_A), L(BR_B); d = (b - a).normalized(); st = metal('st', (.84, .86, .89, 1), .15, bump=.08)
branch = tube('br', [a.lerp(b, i / 20) for i in range(21)], 4.95 * S, orange, 16); ins = tube('ins', [b - d * .02, b + d * 1.9 * S], 3.55 * S, sl, 14)
bw = strands('bw', [b + d * (1.2 * S + i / 30 * 9 * S) for i in range(31)], 2.1 * S, 1.02 * S, 6, .3, st, 8) + [tube('bc', [b, b + d * 10.4 * S], 1.02 * S, st, 8)]
tip = metal('tip', (.80, .82, .85, 1), .24); bt = [cap_ball((0, 0, 0), 1.02 * S, tip) for _ in bw]

fl = metal('fl', (.018, .020, .024, 1), .13); bpy.ops.mesh.primitive_plane_add(size=120, location=(0, 0, L((0, 99.6)).z)); floor = bpy.context.object; floor.data.materials.append(fl)
# the coloured rim lights must not show up as blobs in the polished floor
def off_floor(o):
    col = bpy.data.collections.get('nofloor')
    if not col:
        col = bpy.data.collections.new('nofloor'); col.objects.link(floor); col.collection_objects[0].light_linking.link_state = 'EXCLUDE'
    o.light_linking.receiver_collection = col
key = area('key', (-5, -6, 7), (0, 0, 0), 2, 900, (1, .93, .84), 6); area('rim', (6, 5, 5), (0, 0, 0), 1.2, 1400, (.72, .85, 1), 8)
area('top', (0, -3, 9), (0, 0, 0), 9, 520, (1, 1, 1), .5); area('low', (-8, 3, 1), (0, 0, 0), 1, 420, (1, .6, .25), 5)
sweep = area('sweep', (0, -5, 2), (0, 0, 0), .35, 0, (1, .97, .92), 9)
cam = camera(50, 2.8)
front = area('front', (-2, -16, 5), (0, 0, 0), 9, 0, (1, .985, .96), 5)
import json
steel = metal('steel', (.62, .65, .70, 1), .2, bump=.08); letters = []
for i, g in enumerate(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'letters.json')))):
    for j, q in enumerate(g):
        P = [L(x) for x in q]; letters.append((i, tube(f'l{i}{j}', P, 1.35 * S, steel, 8), [cap_ball(P[0], 1.35 * S, steel), cap_ball(P[-1], 1.35 * S, steel)]))
for o in [x for x in s.objects if x.type == 'LIGHT']: off_floor(o)
ends = L(P_PTS[-1]); stem = L(P_PTS[0])

def state(t):
    qp = (smooth(prog(t, -1.6, 3.0)) - smooth(1.6 / 4.6)) / (1 - smooth(1.6 / 4.6)); qp = clamp(qp) * .985 + .015
    grow(p, qp, .10 * (1 - prog(t, 2.5, 3.0)), out3(prog(t, 2.97, 3.2)))
    qb = out5(prog(t, 2.55, 3.15)); show(branch, qb > .01); branch.data.bevel_factor_end = max(.001, qb); show(ins, qb > .97)
    qs = out5(prog(t, 2.95, 3.4))
    for x, b_ in zip(bw, bt): show(x, qs > .01); x.data.bevel_factor_end = max(.001, qs); b_.location = along(pts_of(x), max(.001, qs)); show(b_, qs > .01)
    grow(cc, smooth(prog(t, 2.55, 3.75)), .12 * prog(t, 2.5, 2.7) * (1 - prog(t, 3.4, 3.75)) - (.01 if t < 2.55 else 0), out3(prog(t, 3.72, 3.95)))
    grow(ii, smooth(prog(t, 3.45, 4.35)), .2 * prog(t, 3.4, 3.6) * (1 - prog(t, 4.1, 4.35)) - (.01 if t < 3.45 else 0), out3(prog(t, 4.32, 4.55)))
    for i, o, caps in letters:
        q = out3(prog(t, 4.0 + i * .09, 4.5 + i * .09)); show(o, q > .01); o.data.bevel_factor_end = max(.001, q); show(caps[0], q > .01); show(caps[1], q >= 1)
    front.data.energy = 2600 * smooth(prog(t, 2.6, 5.0))
    head = at(p, qp + .05)
    # camera: riding beside the head up the stem and round the bowl, then falling back to the whole mark
    k = smooth(prog(t, 1.15, 4.7)); off = spline([(0, (1.15, -1.5, -.35)), (1.2, (1.5, -2.1, .15)), (2.4, (.6, -3.2, .2))], t)
    near = head + off; ntar = head + Vector((.05, 0, -.05))
    far = Vector((2.9 - 2.2 * smooth(prog(t, 3.2, 8)), -20.6 - .6 * prog(t, 4.7, 8), -.1)); ftar = Vector((0, 0, -1.05))
    pos = near.lerp(far, k); tar = ntar.lerp(ftar, smooth(prog(t, 1.0, 4.0)))
    cam.data.lens = mix(38, 60, k); look(cam, pos, tar, mix(-.12, 0, k)); cam.data.dof.focus_distance = max(.4, (tar - pos).length); cam.data.dof.aperture_fstop = mix(2.0, 5.6, k)
    # one long reflection sweeps the finished mark, left to right
    q = prog(t, 4.6, 6.6); sweep.data.energy = 900 * math.sin(math.pi * q) if 0 < q < 1 else 0; x = mix(-9, 9, q); sweep.location = (x, -5, 3.2)
    sweep.rotation_euler = (Vector((x * .35, 0, 0)) - sweep.location).to_track_quat('-Z', 'Y').to_euler()
if __name__ == '__main__': run(s, 'mark', state, 8)
