"""Shared Blender (Cycles) parts for the arrival options: the PCI mark as metal, stranded conductor, studio light.
Run with a Python 3.13 that has `bpy` installed (see docs/shotlist.md)."""
import bpy, math, sys, os
from mathutils import Vector, Matrix

ORANGE = (0.965, 0.258, 0.0, 1)      # linear for #fd8b01
BLUE = (0.015, 0.305, 0.905, 1)      # linear for #2196f3

def args():
    a = sys.argv[1:]
    return {k: v for k, v in (x.split('=', 1) for x in a if '=' in x)}

def reset(w=1920, h=1080, spp=48, fps=30):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; c = s.cycles
    c.device = 'CPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    c.max_bounces = 6; c.diffuse_bounces = 2; c.glossy_bounces = 5; c.transmission_bounces = 2; c.volume_bounces = 0
    c.use_light_tree = False; c.sample_clamp_indirect = 6; c.sample_clamp_direct = 0; c.caustics_reflective = False; c.caustics_refractive = False
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100
    s.render.fps = fps; s.render.use_persistent_data = True
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.compression = 20
    s.render.film_transparent = False
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    w_ = bpy.data.worlds.new('w'); s.world = w_; w_.use_nodes = True
    bg = w_.node_tree.nodes.get('Background') or w_.node_tree.nodes.new('ShaderNodeBackground')
    bg.inputs[0].default_value = (.004, .005, .007, 1); bg.inputs[1].default_value = 1
    return s

def metal(name, col, rough=.28, aniso=0, bump=0, scale=400, coat=0, emit=None, estr=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = col; b.inputs['Metallic'].default_value = 1; b.inputs['Roughness'].default_value = rough
    b.inputs['Anisotropic'].default_value = aniso; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .08
    if emit: b.inputs['Emission Color'].default_value = emit; b.inputs['Emission Strength'].default_value = estr
    if bump:   # drawn-wire / brushed grain: fine streaks along the U direction
        tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); n = nt.nodes.new('ShaderNodeTexNoise')
        mp.inputs['Scale'].default_value = (2, scale, 1); n.inputs['Detail'].default_value = 3
        r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = max(.03, rough - .1); r.inputs['To Max'].default_value = rough + .14
        bm = nt.nodes.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = bump; bm.inputs['Distance'].default_value = .01
        nt.links.new(tc.outputs['UV'], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs['Vector'])
        nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Roughness'])
        nt.links.new(n.outputs[0], bm.inputs['Height']); nt.links.new(bm.outputs[0], b.inputs['Normal'])
    return m

def tube(name, pts, radius, mat, res=10, caps=True, cyclic=False, radii=None, col=None):
    """A round tube along 3D points (poly curve). bevel_factor_end can animate its growth."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = radius; cu.bevel_resolution = res; cu.use_fill_caps = caps
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); sp.use_smooth = True
    for i, p in enumerate(pts):
        sp.points[i].co = (p[0], p[1], p[2], 1); sp.points[i].radius = radii[i] if radii else 1
    sp.use_cyclic_u = cyclic
    o = bpy.data.objects.new(name, cu); cu.materials.append(mat); (col or bpy.context.scene.collection).objects.link(o)
    return o

def area(name, loc, target, size, power, col=(1, 1, 1), size_y=None, spread=180):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = power; l.color = col; l.size = size; l.spread = math.radians(spread)
    if size_y: l.shape = 'RECTANGLE'; l.size_y = size_y
    o = bpy.data.objects.new(name, l); bpy.context.scene.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o

def camera(lens=50, fstop=None):
    c = bpy.data.cameras.new('cam'); c.lens = lens; c.clip_start = .005; c.clip_end = 500; o = bpy.data.objects.new('cam', c)
    bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera = o
    if fstop: c.dof.use_dof = True; c.dof.aperture_fstop = fstop
    return o

def look(cam, pos, target, roll=0):
    cam.location = pos; q = (Vector(target) - Vector(pos)).to_track_quat('-Z', 'Y')
    cam.rotation_euler = (q.to_matrix() @ Matrix.Rotation(roll, 3, 'Z')).to_euler()

def sawn(p, r, mat, axis='X', depth=.56):
    """A wire's flat cut face, square to the conductor: a short stub that hides the tilted end of the helix."""
    e = {'X': (.02, 0, 0), 'Y': (0, -.02, 0)}[axis]; rot = {'X': (0, math.pi / 2, 0), 'Y': (math.pi / 2, 0, 0)}[axis]
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=r, depth=depth, location=Vector(p) - Vector(e), rotation=rot); o = bpy.context.object
    m = o.modifiers.new('b', 'BEVEL'); m.width = .09 * r; m.segments = 3; m.limit_method = 'ANGLE'; bpy.ops.object.shade_smooth_by_angle(angle=.6); o.data.materials.append(mat); return o

def saw(o, normal, mat, r, chamfer=.10):
    """Cuts a merged conductor clean through at the origin, as a saw would: everything on the `normal` side goes, each wire gets
    its true (slightly oval) face with a fine chamfer, and the saw's grain runs straight across the whole bundle."""
    import bmesh
    n = Vector(normal); o.data.materials.append(mat); mi = len(o.data.materials) - 1; bm = bmesh.new(); bm.from_mesh(o.data)
    res = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-6, plane_co=(0, 0, 0), plane_no=n, clear_outer=True)
    # tiny leftover edges go, wire by wire (welding by distance would join wires that touch)
    bmesh.ops.collapse(bm, edges=[e for e in res['geom_cut'] if isinstance(e, bmesh.types.BMEdge) and e.calc_length() < .03 * r])
    rim = [e for e in bm.edges if e.is_boundary and all(abs(v.co.dot(n)) < 1e-4 for v in e.verts)]; caps = bmesh.ops.edgeloop_fill(bm, edges=rim)['faces']
    rnd = __import__('random').Random(7); c = chamfer * r; big = [f for f in caps if f.calc_area() > r * r]
    for f in caps: f.material_index = mi
    for th, dp in ((.3 * c, .7 * c), (.7 * c, .3 * c)):                      # a rounded edge in two steps
        for f in bmesh.ops.inset_individual(bm, faces=big, thickness=th, depth=dp, use_even_offset=False)['faces']: f.material_index = mi
    for f in big:                                                            # no two wires are cut at quite the same angle
        m = f.calc_center_median(); tilt = Vector([rnd.uniform(-.03, .03) for _ in range(3)])
        for v in f.verts: v.co += n * (v.co - m).dot(tilt)
    bm.normal_update()
    caps_ = set(big); uv = bm.loops.layers.uv.active or bm.loops.layers.uv.new('UVMap'); u = n.orthogonal().normalized(); v = n.cross(u)
    for f in bm.faces:
        if f.material_index != mi: continue
        flat = f in caps_; f.smooth = not flat
        for l in f.loops:
            l[uv].uv = (l.vert.co.dot(u) / r * .25, l.vert.co.dot(v) / r * .25)
            if flat: l.edge.smooth = False
    bm.to_mesh(o.data); bm.free(); return o

def saw_end(o, W, x, x0, p0, n, r, seed=0, sides=32, rows=12):
    """Rebuilds the mesh of `o` as the last piece of a wire that follows the points W, from index x0 to x, sawn off by the plane
    (p0, n): the same oval face and rounded edge as saw(), for a cable that is still growing. Material 0 is the wire, 1 the cut."""
    at_ = lambda u: W[min(int(u), len(W) - 2)].lerp(W[min(int(u), len(W) - 2) + 1], u - min(int(u), len(W) - 2))
    c = .10 * r; V = []; F = []; UV = []; M = []; rim = p0 - n * c; tilt = Vector([__import__('random').Random(seed * 7 + k).uniform(-.03, .03) for k in range(3)])
    end = at_(x); tg = (at_(x) - at_(max(0, x - .5))).normalized(); ref = Vector((.31, .77, .55)); a0 = tg.cross(ref).normalized(); b0 = tg.cross(a0)
    ca = [(math.cos(2 * math.pi * j / sides), math.sin(2 * math.pi * j / sides)) for j in range(sides)]
    for i in range(rows + 1):
        u = x0 + (x - x0) * i / rows; q = at_(u); t = (at_(min(u + .5, len(W) - 2)) - at_(max(0, u - .5))).normalized(); a = (a0 - t * a0.dot(t)).normalized(); b = t.cross(a); rr = r * (.99 if i == 0 else 1)
        for (cs, sn) in ca:
            v = q + (a * cs + b * sn) * rr; d = (rim - v).dot(n)
            if i == rows or d < 0: v = v + tg * (d / tg.dot(n))
            V.append(v)
    last = V[-sides:]; m = sum(last, Vector()) / sides
    for k, h in ((.3 * c, .7 * c), (c, c)): V += [m + (v - m) * (1 - k / max(1e-9, (v - m).length)) + n * (h + (v - m).dot(tilt) * (h >= c)) for v in last]
    V += V[-sides:]                                # the face has its own points, so it stays flat against the rounded edge
    for i in range(rows + 2):
        for j in range(sides): k = (j + 1) % sides; F.append((i * sides + j, i * sides + k, (i + 1) * sides + k, (i + 1) * sides + j)); M.append(int(i >= rows))
    nn = len(V); F.append(tuple(range(nn - sides, nn))); M.append(1); me = bpy.data.meshes.new('end'); me.from_pydata(V, [], F)
    for m_ in o.data.materials: me.materials.append(m_)
    me.polygons.foreach_set('material_index', M); me.polygons.foreach_set('use_smooth', [True] * (len(F) - 1) + [False])
    uv = me.uv_layers.new(name='UVMap'); g1 = n.orthogonal().normalized(); g2 = n.cross(g1)
    for f in me.polygons:
        for l in f.loop_indices:
            vi = me.loops[l].vertex_index; v = me.vertices[vi].co
            uv.data[l].uv = ((v - p0).dot(g1) / r * .25, (v - p0).dot(g2) / r * .25) if M[f.index] else ((vi // sides) * .002, (vi % sides) / sides)
    me.update(); old = o.data; o.data = me; bpy.data.meshes.remove(old)

def merge(objs, name='merged'):
    """Joins static objects into one mesh. Long wires laid round each other overlap completely as separate objects, so every
    ray has to test all of them; as one mesh they share one search tree."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.object; o.name = name; return o

# --- the mark: stroke centrelines from lib/pci-logo-geometry.ts (165 x 107 units, y down) -------------------------
S = .05                                                        # logo units -> Blender units
def L(p, z=0): return Vector(((p[0] - 82.5) * S, z, (35 - p[1]) * S))      # stands in the XZ plane, facing -Y
def line(a, b, n=40): return [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]
def arc(c, r, a0, a1, n=150): return [(c[0] + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), c[1] + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
P_PTS = line((9.55, 92.4), (9.55, 35)) + arc((36.55, 35), 27, 180, 447)[1:]
C_PTS = arc((110.3, 35.5), 26, -35.2, -324.8)
I_PTS = line((156.4, 62), (156.4, 10.2))
BR_A, BR_B = (9.55, 63.25), (34.3, 38.5)

def resample(pts, step):
    out = [Vector(pts[0])]; acc = 0
    for a, b in zip(pts, pts[1:]):
        a, b = Vector(a), Vector(b); d = (b - a).length
        while acc + d >= step and d > 0:
            t = (step - acc) / d; a = a.lerp(b, t); out.append(a.copy()); d = (b - a).length; acc = 0
        acc += d
    out.append(Vector(pts[-1])); return out

def cap_ball(p, r, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=r * .985, location=p); o = bpy.context.object
    bpy.ops.object.shade_smooth(); o.data.materials.append(mat); return o

def mark(orange, blue, strand, sleeve, extra_z=0):
    """The PCI mark as solid round-ended metal bars, with the cut cable end showing bare strands. Returns objects by part."""
    parts = {}
    def bar(name, pts, r, m):
        P = [L(p) for p in pts]; parts[name] = [tube(name, P, r * S, m, 16), cap_ball(P[0], r * S, m), cap_ball(P[-1], r * S, m)]
    bar('P', P_PTS, 6, orange); bar('C', C_PTS, 6.7, blue); bar('I', I_PTS, 6.8, blue)
    a, b = L(BR_A), L(BR_B); d = (b - a).normalized()
    br = [tube('br', [a, b], 4.95 * S, orange, 16), tube('ins', [b - d * .02, b + d * 1.9 * S], 3.55 * S, sleeve, 14)]
    n1 = d.cross(Vector((0, 1, 0))).normalized(); n2 = d.cross(n1)
    for k in range(7):
        r = 0 if k == 0 else 2.2 * S; ph = k * math.pi / 3; pts = []
        for i in range(40):
            t = i / 39; th = ph + t * 1.5; pts.append(b + d * (1.5 * S + t * (7.6 if k else 9) * S) + (n1 * math.cos(th) + n2 * math.sin(th)) * r)
        br.append(tube(f's{k}', pts, 1.02 * S, strand, 8)); br.append(cap_ball(pts[-1], 1.02 * S, strand))
    parts['cable'] = br
    return parts

# --- motion helpers and the frame loop ---------------------------------------------------------------------------
def clamp(x, a=0, b=1): return max(a, min(b, x))
def prog(t, a, b): return clamp((t - a) / (b - a))
def smooth(x): x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10)
def out3(x): return 1 - (1 - clamp(x)) ** 3
def out5(x): return 1 - (1 - clamp(x)) ** 5
def io3(x): x = clamp(x); return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2
def mix(a, b, t): return a + (b - a) * t
def vmix(a, b, t): return Vector(a).lerp(Vector(b), t)
def spline(keys, t):
    """Catmull-Rom through [(time, (x, y, z)), ...]: a smooth camera path."""
    if t <= keys[0][0]: return Vector(keys[0][1])
    if t >= keys[-1][0]: return Vector(keys[-1][1])
    i = next(j for j in range(len(keys) - 1) if keys[j][0] <= t <= keys[j + 1][0])
    t0, p0 = keys[i]; t1, p1 = keys[i + 1]; h = t1 - t0; x = (t - t0) / h; p0, p1 = Vector(p0), Vector(p1)
    def tan(j):
        if j == 0 or j == len(keys) - 1: return Vector((0, 0, 0))
        return (Vector(keys[j + 1][1]) - Vector(keys[j - 1][1])) / (keys[j + 1][0] - keys[j - 1][0])
    m0, m1 = tan(i) * h, tan(i + 1) * h
    return p0 * (2 * x**3 - 3 * x**2 + 1) + m0 * (x**3 - 2 * x**2 + x) + p1 * (-2 * x**3 + 3 * x**2) + m1 * (x**3 - x**2)

def emitter(name, col, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = col; e.inputs[1].default_value = strength
    o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0]); return m

def strands(name, pts, r_lay, r_wire, count, turns, mat, res=6, phase=0, up=Vector((0, 1, 0))):
    """`count` wires laid helically round a path (list of Vectors)."""
    n = len(pts); out = []; P = [Vector(p) for p in pts]
    frames = []
    for i in range(n):
        t = (P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized(); a = up - t * up.dot(t)
        a = a.normalized(); frames.append((a, t.cross(a)))
    for k in range(count):
        ph = phase + 2 * math.pi * k / count
        q = [P[i] + (frames[i][0] * math.cos(ph + turns * 2 * math.pi * i / (n - 1)) + frames[i][1] * math.sin(ph + turns * 2 * math.pi * i / (n - 1))) * r_lay for i in range(n)]
        out.append(tube(f'{name}{k}', q, r_wire, mat, res))
    return out

def run(s, name, state, seconds, fps=30):
    """Render every frame state(t) -> sets the scene. args: out=dir scale=.25 spp=12 a=0 b=999 step=1. Skips frames that exist."""
    import time
    A = args(); sc = float(A.get('scale', 1)); out = A.get('out', '/tmp/arr/' + name); os.makedirs(out, exist_ok=True)
    s.render.resolution_percentage = int(100 * sc); c = s.cycles; c.samples = int(A.get('spp', 6)); c.use_adaptive_sampling = False
    c.denoising_quality = A.get('dq', 'FAST'); c.denoising_prefilter = 'ACCURATE'         # keeps the drawn-wire grain at very few samples
    a = float(A.get('a', 0)); b = min(float(A.get('b', 999)), seconds); st = int(A.get('step', 1))
    if 'mid' in A: fps, st = 60, 2                     # mid=1: only the frames between the 30 fps ones, numbered at 60 fps
    n0, n1 = round(a * fps) | ('mid' in A), round(b * fps); t0 = time.time(); k = 0
    for f in range(n0, n1, st):
        p = f'{out}/{f:04d}.png'
        if os.path.exists(p) and os.path.getsize(p) > 0: continue
        state(f / fps); s.render.filepath = p; bpy.ops.render.render(write_still=True); k += 1
        if k % 20 == 0: print('FRAME', f, round((time.time() - t0) / k, 1), 's each', flush=True)
    print('DONE', k, round(time.time() - t0), 's', flush=True)
