"""The finished mark for options 1, 2 and 5, on the mark_metal.py stage: kind=storm (powers on under lightning),
kind=hot (red-hot metal cooling to the brand's colours), kind=landmark (transparent, dawn light, for the aerial)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import mark_metal as mm
from mark_metal import *
kind = args().get('kind', 'storm')
mm.state(7.9)                                      # everything built and in place
for o in [x for x in s.objects if x.type == 'LIGHT']: bpy.data.objects.remove(o)
def lit(o): off_floor(o); return o
GLOW = {}
def heat(m, col, k):
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = col
    if m.name not in GLOW: GLOW[m.name] = facing(m.node_tree, b.inputs['Emission Strength'])
    GLOW[m.name].inputs[1].default_value = k
METALS = [orange, blue, steel, st]
def facing(nt, sock, k=.8, p=1.4):
    """Multiply an emission strength so a glowing bar is brightest along its middle and falls off at its edges."""
    lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .5; pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = p
    a = nt.nodes.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = -k; a.inputs[2].default_value = 1
    m = nt.nodes.new('ShaderNodeMath'); m.operation = 'MULTIPLY'; m.use_clamp = False
    nt.links.new(lw.outputs['Facing'], pw.inputs[0]); nt.links.new(pw.outputs[0], a.inputs[0]); nt.links.new(a.outputs[0], m.inputs[0]); nt.links.new(m.outputs[0], sock); return m

if kind == 'storm':
    sky = lit(area('sky', (3, 4, 12), (0, 0, 0), 10, 1, (.66, .80, 1), 6)); sky2 = lit(area('sky2', (-12, -4, 5), (0, 0, 0), 5, 1, (.62, .74, 1), 7))
    rim = lit(area('rim', (9, 6, 4), (0, 0, 0), 1, 500, (.55, .75, 1), 9)); rim2 = lit(area('rim2', (-9, 5, 3), (0, 0, 0), .8, 420, (.6, .78, 1), 9))
    key = lit(area('key', (-6, -7, 7), (0, 0, 0), 2, 1, (1, .93, .84), 7)); front = lit(area('front', (-2, -16, 5), (0, 0, 0), 9, 1, (1, .98, .95), 5))
    B1 = .75
    def on(t, t0):                                 # a lamp catching: two stutters, then full
        x = t - t0
        return 0 if x < 0 else .8 if x < .06 else .12 if x < .13 else 1.25 if x < .2 else .35 if x < .27 else 1 + .5 * math.exp(-(x - .27) * 5)
    def state(t):
        f = max(math.exp(-t * 6), .5 * math.exp(-abs(t - .34) * 14) if t > .25 else 0, .8 * math.exp(-(t - B1 * 3) * 6) if t > B1 * 3 else 0)
        sky.data.energy = 5200 * f; sky2.data.energy = 1800 * f
        p_, c_, i_ = on(t, .15), on(t, .15 + B1 * .5), on(t, .15 + B1); glow = 1 - .78 * smooth(prog(t, 1.3, 3.2))
        heat(orange, (1, .17, .004, 1), 1.15 * p_ * glow); heat(blue, (.004, .16, 1, 1), 1.15 * (c_ if t < .15 + B1 else i_) * glow); heat(st, (1, .55, .2, 1), 2.5 * p_ * glow); heat(steel, (.7, .85, 1, 1), .35 * smooth(prog(t, 1.2, 1.8)) * glow)
        for i, o, caps in letters: v = t > 1.05 + i * .06; show(o, v); show(caps[0], v); show(caps[1], v)
        k = smooth(prog(t, .5, 2.4)); key.data.energy = 900 * k; front.data.energy = 2300 * k
        q = out3(prog(t, 0, 5)); pos = Vector((mix(-9.5, -5.2, q), mix(-15.2, -19.6, q), mix(-3.6, -1.6, q))); tar = Vector((mix(-.5, -.1, q), 0, mix(-.5, -.95, q)))
        cam.data.lens = 54; look(cam, pos, tar, 0); cam.data.dof.focus_distance = (tar - pos).length; cam.data.dof.aperture_fstop = 4
    run(s, 'storm', state, 5)

if kind == 'hot':
    key = lit(area('key', (-5, -6, 7), (0, 0, 0), 2, 1, (1, .93, .84), 6)); rim = lit(area('rim', (6, 5, 5), (0, 0, 0), 1.2, 1, (.72, .85, 1), 8))
    front = lit(area('front', (-2, -16, 5), (0, 0, 0), 9, 1, (1, .985, .96), 5)); low = lit(area('low', (-8, 3, 1), (0, 0, 0), 1, 420, (1, .5, .16), 5))
    # heat leaves from the ends of each bar first: emission follows the length of the bar, with a little mottling
    ramps = []
    for m in METALS:
        nt = m.node_tree; b = nt.nodes['Principled BSDF']; tc = nt.nodes.new('ShaderNodeNewGeometry'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.6; n.inputs['Detail'].default_value = 5
        r = nt.nodes.new('ShaderNodeMapRange'); bb = nt.nodes.new('ShaderNodeBlackbody'); st_ = nt.nodes.new('ShaderNodeMath'); st_.operation = 'POWER'; st_.inputs[1].default_value = 2.2; mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'
        nt.links.new(tc.outputs['Position'], n.inputs['Vector']); nt.links.new(n.outputs[0], r.inputs[0]); r.inputs['From Min'].default_value = .3; r.inputs['From Max'].default_value = .7
        nt.links.new(r.outputs[0], st_.inputs[0]); nt.links.new(st_.outputs[0], mu.inputs[0]); fm = facing(nt, b.inputs['Emission Strength'], .72, 1.2); nt.links.new(mu.outputs[0], fm.inputs[1])
        tmp = nt.nodes.new('ShaderNodeMapRange'); tmp.inputs['To Min'].default_value = 900; tmp.inputs['To Max'].default_value = 1900; nt.links.new(r.outputs[0], tmp.inputs[0]); nt.links.new(tmp.outputs[0], bb.inputs[0]); nt.links.new(bb.outputs[0], b.inputs['Emission Color'])
        ramps.append((r, mu, tmp, b, b.inputs['Base Color'].default_value[:]))
    def state(t):
        h = 1 - smooth(prog(t, -.6, 3.3))          # 1 white-hot, 0 cold
        for r, mu, tmp, b, base in ramps:
            r.inputs['To Min'].default_value = max(0, h * 1.25 - .62); r.inputs['To Max'].default_value = min(1, h * 1.25); mu.inputs[1].default_value = 5.5 * h ** 1.5
            c0 = (.04, .035, .03, 1); q = smooth(prog(t, 1.2, 3.0)); b.inputs['Base Color'].default_value = tuple(mix(c0[i], base[i], q) for i in range(4))
        k = smooth(prog(t, 1.2, 3.4)); key.data.energy = 900 * k; rim.data.energy = 1300 * k; front.data.energy = 2400 * k; low.data.energy = 420 * k
        q = out3(prog(t, 0, 5)); pos = Vector((mix(7.6, 4.0, q), mix(-12.8, -20.4, q), mix(1.6, .5, q))); tar = Vector((mix(-.6, .1, q), 0, mix(-.2, -.95, q)))
        cam.data.lens = 56; look(cam, pos, tar, 0); cam.data.dof.focus_distance = (tar - pos).length; cam.data.dof.aperture_fstop = 4
    run(s, 'hot', state, 5)

if kind == 'landmark':
    floor.hide_render = True; s.render.film_transparent = True; s.render.resolution_x, s.render.resolution_y = 1400, 940
    # the same sunrise photograph as the sky behind it (assets/raw/k06_2k.hdr, Poly Haven CC0), so its light and reflections match
    nt = s.world.node_tree; bg = nt.nodes['Background']; tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); en = nt.nodes.new('ShaderNodeTexEnvironment')
    en.image = bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/raw/k06_2k.hdr')); mp.inputs['Rotation'].default_value = (0, 0, math.radians(float(args().get('rot', 233.6))))
    nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], en.inputs[0]); nt.links.new(en.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .55
    if 'sky' in args(): s.render.film_transparent = False
    area('sun', (-13, 7, 2.5), (0, 0, 0), 2.5, 7000, (1, .56, .22), 9); front = area('front', (-6, -16, 6), (0, 0, 0), 8, 1500, (1, .86, .70), 6); area('cool', (12, -9, 6), (0, 0, 0), 4, 900, (.6, .76, 1), 8)
    sweep = area('sweep', (0, -6, 2), (0, 0, 0), .35, 0, (1, .92, .8), 9)
    def state(t):
        q = prog(t, .1, 1.5); x = mix(-10, 10, q); sweep.location = (x, -6, 3); sweep.rotation_euler = (Vector((x * .4, 0, 0)) - sweep.location).to_track_quat('-Z', 'Y').to_euler(); sweep.data.energy = 1500 * math.sin(math.pi * q) if 0 < q < 1 else 0
        cam.data.lens = 90; pos = Vector((-3.6, -26, -3.4)); tar = Vector((0, 0, -.77)); look(cam, pos, tar, 0); cam.data.dof.use_dof = False
    run(s, 'landmark', state, 1.6)
