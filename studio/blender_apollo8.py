"""Apollo 8 models (Dec 23, 2026): csm, hassy (Hasselblad EL + 250 mm lens), mag (film magazine), cabin (window wall), plan (flight plan), crew (astronaut in flight coveralls).
Run: python3 blender_apollo8.py assets [names]"""
import bpy, bmesh, math, random, sys
from mathutils import Matrix, Vector, Euler
OUT = sys.argv[1]; ONLY = sys.argv[2:]
pi = math.pi
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True); M.clear()
M = {}
def mat(n, c, r=.6, m=0., e=0., a=1.):
    if n in M: return M[n]
    x = bpy.data.materials.new(n); x.use_nodes = True; b = x.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, a); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    if e: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = e
    if a < 1: b.inputs['Alpha'].default_value = a
    M[n] = x; return x
def link(me, name, m, smooth=True, bevel=0, seg=2, loc=(0, 0, 0), rot=(0, 0, 0), sub=0):
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(m); o.location = loc; o.rotation_euler = rot
    for p in me.polygons: p.use_smooth = smooth
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = .6; b.harden_normals = True
    if sub: s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    return o
def box(n, m, size, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.002, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts); me = bpy.data.meshes.new(n); bm.to_mesh(me); return link(me, n, m, True, min(bevel, min(size) * .45), seg, loc, rot)
def lathe(n, m, prof, seg=96, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True, bevel=0):
    v, f = [], []
    for r, z in prof:
        for i in range(seg): a = 2 * pi * i / seg; v.append((r * math.cos(a), r * math.sin(a), z))
    for k in range(len(prof) - 1):
        for i in range(seg): j = (i + 1) % seg; f.append((k * seg + i, k * seg + j, (k + 1) * seg + j, (k + 1) * seg + i))
    me = bpy.data.meshes.new(n); me.from_pydata(v, [], f); me.validate()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me)
    o = link(me, n, m, smooth, bevel, 2, loc, rot)
    if smooth and not bevel: e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = .5
    return o
def cyl(n, m, r, h, loc=(0, 0, 0), rot=(0, 0, 0), r2=None, seg=32, bevel=.001):
    r2 = r if r2 is None else r2; b = min(bevel, h * .4, r * .4)
    return lathe(n, m, [(0, -h / 2), (r - b, -h / 2), (r, -h / 2 + b), (r2, h / 2 - b), (r2 - b, h / 2), (0, h / 2)], seg, loc, rot)
def tube(n, m, pts, r, res=8):
    c = bpy.data.curves.new(n, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 3; c.resolution_u = res; s = c.splines.new('NURBS'); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    s.use_endpoint_u = True; s.order_u = min(4, len(pts)); o = bpy.data.objects.new(n, c); bpy.context.collection.objects.link(o); c.materials.append(m); return o
def text(n, m, s, size, loc, rot=(0, 0, 0), ext=.0002, align='CENTER'):
    c = bpy.data.curves.new(n, 'FONT'); c.body = s; c.size = size; c.extrude = ext; c.align_x = align; c.align_y = 'CENTER'; c.resolution_u = 2; o = bpy.data.objects.new(n, c); bpy.context.collection.objects.link(o); c.materials.append(m); o.location = loc; o.rotation_euler = rot; return o
def out(name):
    """bake modifiers, merge by material, export"""
    dg = bpy.context.evaluated_depsgraph_get(); by = {}
    for o in list(bpy.context.scene.objects):
        if o.type == 'EMPTY': continue
        ev = o.evaluated_get(dg); me = bpy.data.meshes.new_from_object(ev, depsgraph=dg); me.transform(o.matrix_world); by.setdefault(o.data.materials[0].name, []).append(me)
    for o in list(bpy.context.scene.objects): bpy.data.objects.remove(o)
    for k, l in by.items():
        obs = []
        for me in l:
            o = bpy.data.objects.new(k, me); bpy.context.collection.objects.link(o); obs.append(o)
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs: o.select_set(True)
        bpy.context.view_layer.objects.active = obs[0]
        if len(obs) > 1: bpy.ops.object.join()
        obs[0].name = k; obs[0].data.materials.clear(); obs[0].data.materials.append(M[k])
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.glb', export_format='GLB', export_yup=True)
    print(name, sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type == 'MESH'))

def csm():
    reset(); R = 1.955; rnd = random.Random(3)
    S = [mat(f'a8_mylar{i}', c, r, .95) for i, (c, r) in enumerate([((.80, .81, .83), .20), ((.72, .73, .76), .28), ((.86, .86, .87), .16), ((.66, .67, .71), .34)])]
    white = mat('a8_white', (.78, .78, .76), .5); alu = mat('a8_alu', (.62, .63, .65), .38, .85); dark = mat('a8_dark', (.03, .03, .035), .5); glass = mat('a8_glass', (.01, .012, .018), .06, .3)
    noz = mat('a8_nozzle', (.20, .19, .2), .42, .8); gold = mat('a8_gold', (.85, .6, .25), .3, .9); red = mat('a8_red', (.5, .05, .04), .5); grey = mat('a8_grey', (.35, .36, .38), .6, .3); shield = mat('a8_shield', (.22, .17, .13), .8)
    # command module: cone from (R,0) to (.42,2.72), silver tape laid in overlapping gores
    z0, z1, r1 = .22, 2.75, .46; rows = 13
    def cone(z): return R - .02 + (r1 - R + .02) * (z - z0) / (z1 - z0)
    lathe('hs', shield, [(0, -.34), (.7, -.3), (1.3, -.17), (1.75, .0), (R - .03, .14), (R, .2), (R - .02, z0)])
    for i in range(rows):
        a, b = z0 + (z1 - z0) * i / rows, z0 + (z1 - z0) * (i + 1) / rows; n = max(14, int(52 * cone(a) / R)); off = rnd.random()
        for k in range(n):
            t0, t1 = 2 * pi * (k + off) / n, 2 * pi * (k + 1 + off) / n; sub = 4; v, f = [], []; g = .004
            for zz, d in ((a, 0), (a + g, .006), (b - g, .006), (b, 0)):
                for s in range(sub + 1):
                    e = .0022; th = t0 + e + (t1 - t0 - 2 * e) * s / sub; r = cone(zz) + d; v.append((r * math.cos(th), r * math.sin(th), zz))
            for q in range(3):
                for s in range(sub): p = q * (sub + 1) + s; f.append((p, p + 1, p + sub + 2, p + sub + 1))
            me = bpy.data.meshes.new('t'); me.from_pydata(v, [], f); link(me, 't', rnd.choice(S))
    lathe('cmu', grey, [(cone(z0) - .004, z0), (cone(z1) - .004, z1)])
    lathe('apex', S[1], [(r1, z1), (r1 + .02, z1 + .03), (r1 - .02, z1 + .1), (.4, z1 + .28), (.36, z1 + .3), (.36, z1 + .42), (0, z1 + .42)])
    for k in range(4): a = pi / 4 + k * pi / 2; box('ap', alu, (.1, .05, .3), (.42 * math.cos(a), .42 * math.sin(a), z1 + .2), (0, 0, a), .01)
    tilt = math.atan2(R - r1, z1 - z0)
    def on(z, a, d=0): r = cone(z) + d; return (r * math.cos(a), r * math.sin(a), z)
    def oncone(a): return Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(pi / 2 - tilt, 4, 'Y')   # local +Z = outward normal, local X = down the slope
    def win(z, a, w, h, rr=.05, rot=0):
        Q = Matrix.Translation(on(z, a, .012)) @ oncone(a) @ Matrix.Rotation(rot, 4, 'Z')
        for nme, m, sx, th, dz in (('f', alu, 1.24, .03, 0), ('f2', dark, 1.1, .034, .003), ('g', glass, .96, .036, .006)):
            o = box(nme, m, (h * sx, w * sx, th), bevel=.012); o.matrix_world = Q @ Matrix.Translation((0, 0, dz))
        for s in range(20):
            t = 2 * pi * s / 20; x = max(-1, min(1, 1.35 * math.cos(t))) * h * .585; y = max(-1, min(1, 1.35 * math.sin(t))) * w * .585; o = cyl('b', dark, .008, .01, seg=8); o.matrix_world = Q @ Matrix.Translation((x, y, .018))
    up = pi / 2
    win(1.18, up + .72, .30, .30); win(1.18, up - .72, .30, .30); win(1.75, up + .27, .2, .33, rot=.1); win(1.75, up - .27, .2, .33, rot=-.1); win(1.0, up, .24, .24)
    # side hatch outline
    for s in (-1, 1): 
        o = box('hh', dark, (.92, .012, .012), bevel=.002); o.matrix_world = Matrix.Translation(on(.98, up + s * .26, .012)) @ oncone(up + s * .26)
    for z in (.62, 1.38):
        for i in range(8): a = up - .26 + .52 * (i + .5) / 8; o = box('hv', dark, (.012, .52 * cone(z) / 8 + .004, .012), bevel=.002); o.matrix_world = Matrix.Translation(on(z, a, .012)) @ oncone(a)
    # CM thrusters
    for a in (up + 1.35, up - 1.35, up + pi - .2, up + pi + .2):
        for dz in (0, .13): o = cyl('th', dark, .04, .03, seg=20); o.matrix_world = Matrix.Translation(on(.45 + dz, a, .008)) @ oncone(a)
    # service module
    L = 3.9; zb = -.42 - L
    lathe('fair', alu, [(R, -.02), (R + .005, -.02), (R + .005, -.4), (R - .02, -.42)]); lathe('fairin', dark, [(R - .02, z0 - .04), (R - .1, 0), (R - .1, -.3)])
    lathe('smu', dark, [(R - .012, -.42), (R - .012, zb), (0, zb)])
    secs = 12
    for k in range(secs):
        a0, a1 = 2 * pi * k / secs, 2 * pi * (k + 1) / secs; m = white if k % 3 != 0 else alu
        for zt, zz in ((-.43, -1.15), (-1.165, -3.35), (-3.365, zb + .005)):
            mm = m if zt != -1.165 else (white if k % 2 else alu); v, f = [], []; sub = 10
            for z in (zt, zz):
                for s in range(sub + 1): th = a0 + .004 + (a1 - a0 - .008) * s / sub; v.append((R * math.cos(th), R * math.sin(th), z))
            for s in range(sub): f.append((s + 1, s, s + sub + 1, s + sub + 2))
            me = bpy.data.meshes.new('p'); me.from_pydata(v, [], f); link(me, 'p', mm)
            for z in (zt - .025, zz + .025):
                for s in range(9): th = a0 + (a1 - a0) * (s + .5) / 9; cyl('rv', grey, .009, .008, ((R + .001) * math.cos(th), (R + .001) * math.sin(th), z), (0, pi / 2, th), seg=6)
    # radiator ribs on two sides (ECS radiators)
    for ac in (up + 1.05, up - 2.1):
        for i in range(26): th = ac - .55 + 1.1 * i / 25; box('rad', white, (.012, .02, 1.95), ((R + .006) * math.cos(th), (R + .006) * math.sin(th), -2.25), (0, 0, th), .003)
    # RCS quads
    for k in range(4):
        a = pi / 4 + k * pi / 2; Q = Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((R + .012, 0, -1.55))
        def P(o): o.matrix_world = Q @ o.matrix_world
        def bx(m, s, l, b=.01): o = box('q', m, s, bevel=b); o.matrix_world = Q @ Matrix.Translation(l)
        bx(alu, (.03, .86, 1.12), (0, 0, 0), .02); bx(white, (.12, .3, .3), (.07, 0, 0), .03); bx(gold, (.05, .2, .2), (.14, 0, 0), .02)
        for d, rt in (((0, 0, 1), Matrix.Identity(4)), ((0, 0, -1), Matrix.Rotation(pi, 4, 'X')), ((0, 1, 0), Matrix.Rotation(-pi / 2, 4, 'X')), ((0, -1, 0), Matrix.Rotation(pi / 2, 4, 'X'))):
            o = lathe('rn', noz, [(.024, 0), (.03, .03), (.05, .09), (.072, .17), (.082, .26), (.078, .26), (.066, .17), (.02, .03)], 28); o.matrix_world = Q @ Matrix.Translation(Vector((.13, 0, 0)) + Vector(d) * .16) @ rt
    # SPS engine bell + base
    lathe('base', shield, [(R - .02, zb + .002), (1.2, zb - .02), (.6, zb - .12), (.4, zb - .12)]); 
    prof = [(.16, zb - .1), (.2, zb - .25), (.34, zb - .55), (.55, zb - .95), (.78, zb - 1.45), (.98, zb - 2.0), (1.14, zb - 2.55), (1.24, zb - 2.95)]
    lathe('bell', noz, prof + [(r - .02, z) for r, z in prof[::-1]], 96)
    for z, r in ((zb - .55, .345), (zb - .95, .555), (zb - 1.45, .785), (zb - 2.0, .985), (zb - 2.55, 1.145), (zb - 2.94, 1.245)): lathe('rib', grey, [(r, z + .012), (r + .018, z), (r, z - .012)], 96)
    # high-gain antenna: four dishes on a boom
    b0 = Vector((-1.6, -1.1, zb + .1)); b1 = Vector((-2.35, -1.75, zb - .55)); tube('boom', alu, [b0, b0.lerp(b1, .5), b1], .035)
    H = Matrix.Translation(b1) @ Euler((.9, -.75, 0)).to_matrix().to_4x4(); o = box('hub', grey, (.3, .3, .16), bevel=.03); o.matrix_world = H
    for sx in (-1, 1):
        for sy in (-1, 1):
            Q = H @ Matrix.Translation((sx * .42, sy * .42, .1)); d = [(.02, 0), (.12, .012), (.24, .05), (.34, .1), (.395, .14)]; o = lathe('dish', white, d + [(r + .004, z - .012) for r, z in d[::-1]], 56); o.matrix_world = Q
            o = cyl('fd', dark, .02, .16, seg=12); o.matrix_world = Q @ Matrix.Translation((0, 0, .1)); o = box('arm', alu, (.5, .04, .04)); o.matrix_world = H @ Matrix.Rotation(math.atan2(sy, sx), 4, 'Z') @ Matrix.Translation((.3, 0, .05))
    # umbilical between CM and SM, scimitar antennas, EVA light, markings
    a = up + pi; box('umb', white, (.24, .42, 1.05), ((R + .03) * math.cos(a), (R + .03) * math.sin(a), -.1), (0, .1, a), .05)
    for s in (0, pi): a = up + pi / 2 + s; box('sc', alu, (.22, .02, .3), ((R + .1) * math.cos(a), (R + .1) * math.sin(a), -.16), (0, .3, a), .01)
    def arc(st, size, z, ac, m):
        w = size * .72; n = len(st)
        for i, ch in enumerate(st):
            if ch == ' ': continue
            th = ac + (i - (n - 1) / 2) * w / R; text('tx', m, ch, size, ((R + .004) * math.cos(th), (R + .004) * math.sin(th), z), (pi / 2, 0, th + pi / 2), .001)
    for ac in (up, up + pi):
        arc('UNITED', .3, -1.75, ac, dark); arc('STATES', .3, -2.12, ac, dark)
        # flag
        fw, fh = .8, .42
        for i in range(13): 
            for k in range(6): th = ac + ((k + .5) / 6 - .5) * fw / R; box('fl', red if i % 2 == 0 else white, (.004, fw / 6 + .001, fh / 13), ((R + .004) * math.cos(th), (R + .004) * math.sin(th), -2.62 + fh / 2 - fh * (i + .5) / 13), (0, 0, th), .0001)
        blue = mat('a8_blue', (.03, .05, .22), .5)
        for k in range(3): th = ac - .5 * fw / R + (k + .5) * .13 / R; box('fb', blue, (.007, .131, fh * 7 / 13), ((R + .004) * math.cos(th), (R + .004) * math.sin(th), -2.62 + fh / 2 - fh * 3.5 / 13), (0, 0, th), .0001)
    out('apollo8_csm')

def mag_parts(tagcol, at=Matrix.Identity(4), name='A'):
    """70 mm magazine; front plate at x=0, body toward -X"""
    ch = mat('a8_chrome', (.74, .74, .75), .24, .95); lea = mat('a8_leather', (.022, .022, .024), .78); tag = mat('a8_tag_' + tagcol, dict(bw=(.75, .75, .72), color=(.85, .42, .05))[tagcol], .7); ink = mat('a8_ink', (.01, .01, .01), .8)
    obs = set(bpy.context.scene.objects)
    box('m1', ch, (.012, .088, .088), (-.006, 0, 0), bevel=.004); box('m2', lea, (.052, .084, .09), (-.038, 0, 0), bevel=.016, seg=5)
    for s in (-1, 1):
        cyl('hub', ch, .036, .006, (-.036, s * .0445, 0), (pi / 2, 0, 0), seg=48); cyl('hub2', lea, .029, .008, (-.036, s * .0455, 0), (pi / 2, 0, 0), seg=48); cyl('hub3', ch, .008, .012, (-.036, s * .0475, 0), (pi / 2, 0, 0), seg=24)
        for k in range(24): t = 2 * pi * k / 24; box('kn', ch, (.002, .006, .004), (-.036 + .0355 * math.cos(t), s * .0445, .0355 * math.sin(t)), (0, -t, 0), .0004)
    box('crank', ch, (.034, .004, .007), (-.026, .055, 0), (0, .5, 0), .0015); cyl('ck', lea, .005, .012, (-.012, .062, -.007), (pi / 2, 0, 0), seg=16)
    box('tagp', tag, (.034, .058, .0015), (-.038, 0, .0455), bevel=.0004); text('tl', ink, 'B&W' if tagcol == 'bw' else 'COLOR', .017 if tagcol == 'bw' else .0125, (-.038, 0, .0466), (0, 0, -pi / 2), .0001)
    box('tagb', tag, (.0015, .058, .026), (-.0645, 0, 0), bevel=.0004); text('tb', ink, 'B&W' if tagcol == 'bw' else 'COLOR', .02 if tagcol == 'bw' else .015, (-.0656, 0, 0), (pi / 2, 0, -pi / 2), .0001)
    box('slide', ch, (.0014, .07, .012), (-.013, 0, .05), bevel=.0004)
    for o in set(bpy.context.scene.objects) - obs: o.matrix_basis = at @ o.matrix_basis
def mags():
    for c in ('bw', 'color'): reset(); mag_parts(c); out('apollo8_mag_' + c)
def hassy():
    reset(); ch = mat('a8_chrome', (.74, .74, .75), .24, .95); blk = mat('a8_black', (.018, .018, .02), .42); lea = mat('a8_leather', (.022, .022, .024), .78); gl = mat('a8_lens', (.012, .012, .03), .04, .2); wh = mat('a8_mark', (.85, .85, .82), .6); org = mat('a8_orange', (.8, .3, .03), .6)
    box('b', ch, (.092, .092, .094), (.046, 0, 0), bevel=.006, seg=3)
    for s in (-1, 1): box('l', lea, (.076, .002, .078), (.046, s * .0465, 0), bevel=.001)
    box('motor', blk, (.105, .09, .05), (.044, 0, -.072), bevel=.008, seg=3); box('mp', ch, (.08, .092, .004), (.046, 0, -.047), bevel=.001)
    cyl('rel', ch, .011, .01, (.098, .024, -.07), (0, pi / 2, 0), seg=24); cyl('rel2', blk, .008, .013, (.099, .024, -.07), (0, pi / 2, 0), seg=24)
    box('top', blk, (.08, .066, .012), (.046, 0, .052), bevel=.004)
    # ring sight
    box('rs', blk, (.012, .012, .03), (.02, 0, .07), bevel=.002); bpy.context.view_layer.update()
    for r in (.022, .014): 
        o = lathe('rg', blk, [(r + .0014 * math.cos(t * pi / 4), .0014 * math.sin(t * pi / 4)) for t in range(9)], 48, (.02, 0, .106), (0, pi / 2, 0))
    box('rc', blk, (.0014, .044, .0014), (.02, 0, .106)); box('rc', blk, (.0014, .0014, .044), (.02, 0, .106))
    # Zeiss Sonnar 250 mm
    prof = [(0, .092), (.036, .092), (.036, .1), (.033, .102), (.033, .112), (.037, .114), (.037, .13), (.0345, .132), (.0345, .142), (.037, .144), (.037, .172), (.034, .174), (.034, .19), (.0375, .196), (.0385, .2), (.0385, .236), (.036, .238), (.0335, .238), (.032, .222), (.0315, .214)]
    lathe('lens', blk, prof, 72, rot=(0, pi / 2, 0)); lathe('gl', gl, [(0, .2205), (.012, .2198), (.024, .2175), (.0318, .2145)], 64, rot=(0, pi / 2, 0))
    for x, r, n in ((.122, .0372, 60), (.158, .0372, 72)):
        for k in range(n): t = 2 * pi * k / n; box('kn', blk, (.013 if x < .15 else .024, .0016, .0026), (x, r * math.cos(t), r * math.sin(t)), (t, 0, 0), .0004)
    for x, r in ((.107, .0332), (.137, .0347), (.182, .0342)):
        for k in range(40):
            t = 2 * pi * k / 40; box('tk', wh, (.0045 if k % 5 else .0075, .0004, .0007), (x, r * math.cos(t), r * math.sin(t)), (t, 0, 0), .0001)
    for i, s in enumerate(('5.6', '8', '11', '16', '22', '32')): t = .5 + i * .33; text('ap', wh if s != '11' else org, s, .0065, (.137, .0349 * math.cos(t), .0349 * math.sin(t)), (t - pi / 2, 0, 0), .0002)
    lathe('ring', ch, [(.0372, .19), (.0382, .192), (.0382, .195), (.0372, .197)], 72, rot=(0, pi / 2, 0))
    text('hb', wh, 'HASSELBLAD', .0085, (.093, 0, .036), (pi / 2, 0, pi / 2), .0003)
    # handle on the side
    box('h1', blk, (.018, .03, .02), (.05, -.06, -.07), bevel=.004); tube('hd', blk, [(.05, -.074, -.072), (.05, -.082, -.08), (.05, -.082, -.13), (.05, -.08, -.16)], .014)
    out('apollo8_hassy')

def cabin():
    """right-hand wall with the side window at the origin (window plane = XZ, looking out toward +Y); 1 unit = 1 m"""
    reset(); rnd = random.Random(11)
    wall = mat('a8c_wall', (.36, .38, .36), .62, .1); pan = mat('a8c_panel', (.27, .285, .28), .5, .2); frame = mat('a8c_frame', (.42, .43, .42), .4, .5); blk = mat('a8c_black', (.02, .02, .022), .5); wh = mat('a8c_white', (.8, .8, .76), .6); ch = mat('a8c_chrome', (.7, .7, .72), .25, .95)
    lit = mat('a8c_lit', (.45, 1., .55), .5, 0, 1.6); amb = mat('a8c_amber', (1., .55, .12), .5, 0, 2.2); vel = mat('a8c_velcro', (.55, .5, .38), .95); hose = mat('a8c_hose', (.62, .63, .62), .75); gls = mat('a8c_glass', (.6, .75, .85), .03, 0, 0, .06); gasket = mat('a8c_gasket', (.05, .045, .04), .85); red = mat('a8c_red', (.6, .05, .03), .5); bag = mat('a8c_beta', (.74, .72, .66), .9)
    def rrect(w, h, r, n=10):
        p = []
        for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, pi / 2), (-w / 2 + r, -h / 2 + r, pi), (w / 2 - r, -h / 2 + r, 1.5 * pi)):
            for i in range(n + 1): a = a0 + pi / 2 * i / n; p.append((cx + r * math.cos(a), cz + r * math.sin(a)))
        return p
    def loops(n, m, L, bevel=0):
        v, f = [], []; k = len(L[0][1])
        for y, pts in L: v += [(x, y, z) for x, z in pts]
        for a in range(len(L) - 1):
            for i in range(k): j = (i + 1) % k; f.append((a * k + i, a * k + j, (a + 1) * k + j, (a + 1) * k + i))
        me = bpy.data.meshes.new(n); me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); o = link(me, n, m); e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = .6; return o
    w, h = .33, .40
    # wall sheet with an opening, gently curved away top and bottom
    def ring(sc, y, r=.09): return y, rrect(w * sc, h * sc, r * min(sc, 1.3))
    loops('reveal', frame, [(.02, rrect(w, h, .07)), (.13, rrect(w * .93, h * .93, .065)), (.13, rrect(w * .86, h * .86, .06)), (.16, rrect(w * .86, h * .86, .06))])
    loops('gask', gasket, [(.128, rrect(w * .935, h * .935, .066)), (.118, rrect(w * .915, h * .92, .062)), (.128, rrect(w * .895, h * .905, .06))])
    loops('fr', frame, [(.02, rrect(w, h, .07)), (.0, rrect(w * 1.03, h * 1.03, .075)), (-.004, rrect(w * 1.06, h * 1.05, .078)), (-.004, rrect(w * 1.32, h * 1.27, .1)), (.004, rrect(w * 1.36, h * 1.3, .105)), (.03, rrect(w * 1.36, h * 1.3, .105))])
    loops('gl', gls, [(.122, rrect(w * .93, h * .93, .065)), (.122, rrect(.002, .002, .0005))])
    for i in range(28):
        p = rrect(w * 1.19, h * 1.16, .088, 6)[i]; cyl('bolt', ch, .0065, .006, (p[0], -.007, p[1]), (pi / 2, 0, 0), seg=6, bevel=.001); cyl('wsh', blk, .009, .002, (p[0], -.0045, p[1]), (pi / 2, 0, 0), seg=20)
    W2, H2 = 1.9, 2.6
    v, f = [], []; op = rrect(w * 1.34, h * 1.28, .1); k = len(op); rings = 14
    for r in range(rings + 1):
        t = r / rings
        for x, z in op:
            a = math.atan2(z, x); big = 1 / max(abs(math.cos(a)) / (W2 / 2), abs(math.sin(a)) / (H2 / 2)); X = x + (math.cos(a) * big - x) * t; Z = z + (math.sin(a) * big - z) * t; v.append((X, .02 - .22 * (Z / 1.0) ** 2 - .12 * X * X, Z))
    for r in range(rings):
        for i in range(k): j = (i + 1) % k; f.append((r * k + i, r * k + j, (r + 1) * k + j, (r + 1) * k + i))
    me = bpy.data.meshes.new('wall'); me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); link(me, 'wall', wall)
    def wy(x, z): return .02 - .22 * z * z - .12 * x * x
    LAB = ['CABIN FAN', 'MAIN BUS A', 'MAIN BUS B', 'AC INV 1', 'O2 HTR', 'H2 HTR', 'S BAND', 'VHF AM', 'SUIT COMP', 'ECS RAD', 'GLYCOL', 'PRIM EVAP', 'BAT CHGR', 'UP TLM', 'HI GAIN', 'TAPE', 'LIGHTING', 'FLOOD', 'INTERIOR', 'TUNNEL', 'WATER', 'POT H2O', 'SPS LINE', 'RCS LOGIC', 'MASTER', 'EVENT', 'TIMER', 'FC 1', 'FC 2', 'FC 3']
    def panel(cx, cz, pw, ph, kind, nx, nz):
        y = wy(cx, cz); tl = math.atan(.44 * cz); Q = Matrix.Translation((cx, y - .012, cz)) @ Matrix.Rotation(tl, 4, 'X') @ Matrix.Rotation(-math.atan(.24 * cx), 4, 'Z')
        before = set(bpy.context.scene.objects)
        box('p', pan, (pw, .014, ph), bevel=.005); box('pb', wall, (pw + .012, .05, ph + .012), (0, .0215, 0), bevel=.004)
        for sx in (-1, 1):
            for sz in (-1, 1): cyl('sc', ch, .0045, .004, (sx * (pw / 2 - .012), -.009, sz * (ph / 2 - .012)), (pi / 2, 0, 0), seg=16); box('sl', blk, (.007, .001, .001), (sx * (pw / 2 - .012), -.0112, sz * (ph / 2 - .012)), (0, rnd.random() * 3, 0), .0001)
        for i in range(nx):
            for j in range(nz):
                x = (i + .5) / nx * (pw - .03) - (pw - .03) / 2; z = (j + .5) / nz * (ph - .03) - (ph - .03) / 2
                text('t', wh, rnd.choice(LAB), .0052, (x, -.0074, z + (ph - .03) / nz * .38), (pi / 2, 0, 0), .0001)
                if kind == 'sw':
                    cyl('n', ch, .006, .006, (x, -.009, z), (pi / 2, 0, 0), seg=6); u = rnd.choice((-1, 1)); cyl('tg', ch, .0022, .02, (x, -.019, z + u * .004), (pi / 2 + u * .42, 0, 0), .0032, seg=14)
                    for s in (-1, 1): tube('gd', ch, [(x + s * .0115, -.006, z - .015), (x + s * .0115, -.026, z - .013), (x + s * .0115, -.026, z + .013), (x + s * .0115, -.006, z + .015)], .0014, 4)
                elif kind == 'cb':
                    cyl('c1', wh, .0062, .008, (x, -.010, z), (pi / 2, 0, 0), seg=20); cyl('c2', blk, .0055, .013, (x, -.014, z), (pi / 2, 0, 0), seg=20); text('n', wh, rnd.choice(('5', '10', '15')), .0048, (x, -.0208, z), (pi / 2, 0, 0), .0001)
                elif kind == 'kn':
                    cyl('k1', blk, .013, .016, (x, -.014, z), (pi / 2, 0, 0), .011, seg=28); box('k2', wh, (.0016, .002, .011), (x, -.0225, z + .004), (0, 0, 0), .0002)
                    for q in range(9): t = -2.2 + q * .55; box('tk', wh, (.001, .0006, .004), (x + .018 * math.sin(t), -.0074, z + .018 * math.cos(t)), (0, t, 0), .0001)
                elif kind == 'ind':
                    box('i0', blk, (.03, .006, .014), (x, -.009, z), bevel=.001); box('i1', rnd.choice((lit, lit, amb, pan, pan)), (.026, .003, .010), (x, -.0125, z), bevel=.0008)
        for o in set(bpy.context.scene.objects) - before: o.matrix_basis = Q @ o.matrix_basis
    panel(0, .40, .40, .16, 'sw', 7, 2); panel(0, .56, .40, .13, 'ind', 8, 3); panel(0, .73, .44, .17, 'cb', 10, 4); panel(0, .92, .44, .16, 'sw', 7, 2)
    panel(-.38, .2, .22, .5, 'cb', 5, 9); panel(.38, .22, .22, .46, 'kn', 3, 5); panel(-.4, -.24, .24, .3, 'sw', 4, 3); panel(.4, -.2, .24, .3, 'ind', 4, 6); panel(-.13, -.44, .2, .2, 'kn', 2, 2); panel(.12, -.44, .22, .2, 'cb', 5, 4); panel(0, -.64, .44, .16, 'sw', 7, 2)
    panel(-.4, .62, .24, .28, 'sw', 4, 3); panel(.4, .62, .24, .28, 'cb', 5, 5)
    # handrail, strut, hose, velcro, stowage bag
    tube('hr', ch, [(-.215, -.01, -.30), (-.215, -.06, -.295), (-.1, -.062, -.293), (.1, -.062, -.293), (.215, -.06, -.295), (.215, -.01, -.30)], .0085)
    tube('hs', hose, [(.62, -.1, -.9), (.55, -.16, -.55), (.6, -.14, -.2), (.56, -.1, .1), (.6, -.12, .5), (.5, -.25, 1.0)], .021, 24)
    for k in range(70): pass
    tube('wr', blk, [(-.6, -.1, -.9), (-.56, -.08, -.4), (-.545, -.06, .1), (-.57, -.1, .6), (-.5, -.2, 1.0)], .008, 20); tube('wr2', red, [(-.62, -.1, -.9), (-.58, -.08, -.4), (-.565, -.06, .1), (-.59, -.1, .6), (-.52, -.2, 1.0)], .005, 20)
    for x, z, a in ((-.235, .27, 0), (.235, -.26, 0), (-.2, -.36, .1), (.23, .3, 0)): box('v', vel, (.035, .003, .035), (x, wy(x, z) - .003, z), (0, a, 0), .001)
    box('bag', bag, (.3, .11, .24), (.42, -.12, -.52), (.1, 0, .05), .035, 5); box('flap', bag, (.31, .02, .13), (.42, -.18, -.45), (.25, 0, .05), .009, 3); box('strap', blk, (.03, .006, .2), (.42, -.196, -.5), (.12, 0, .05), .002)
    out('apollo8_cabin')

def plan():
    """flight plan booklet, open and clipped, face toward +Z; page quads get a drawn texture in the scene (material a8p_page)"""
    reset(); pg = mat('a8p_page', (.9, .88, .8), .9); cov = mat('a8p_cover', (.72, .7, .62), .8); ch = mat('a8p_ring', (.7, .7, .72), .25, .95); blk = mat('a8p_clip', (.03, .03, .035), .5); red = mat('a8p_pencil', (.75, .5, .06), .5); tip = mat('a8p_tip', (.75, .6, .42), .8)
    w, h = .20, .26
    for s in range(7): box('sh', cov if s == 0 else mat('a8p_edge', (.84, .82, .74), .95), (w + (.006 if s == 0 else -.001 * (s % 3)), h + (.006 if s == 0 else -.001 * (s % 2)), .0012), (0, 0, s * .0013), (0, 0, .004 * math.sin(s * 2.1)), .0003)
    n = 24; v, f = [], []
    for j in range(n + 1):
        for i in range(n + 1): x, y = i / n - .5, j / n - .5; curl = .05 * max(0, x + y - .55) ** 1.6; v.append((x * w, y * h, .0098 + .0012 * math.sin(x * 5) + curl))
    for j in range(n):
        for i in range(n): a = j * (n + 1) + i; f.append((a, a + 1, a + n + 2, a + n + 1))
    me = bpy.data.meshes.new('page'); me.from_pydata(v, [], f); uv = me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        for li in p.loop_indices: q = me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv = (q.x / w + .5, q.y / h + .5)
    link(me, 'page', pg)
    for x in (-.06, 0, .06): lathe('rg', ch, [(.011 + .0016 * math.cos(t * pi / 4), .0016 * math.sin(t * pi / 4)) for t in range(9)], 40, (x, h / 2 - .006, .004), (0, pi / 2, 0))
    P = Matrix.Translation((.035, -.02, .05)) @ Euler((0.2, 0, .7)).to_matrix().to_4x4()
    for o, z in ((lambda: cyl('pc', red, .0036, .13, rot=(0, pi / 2, 0), seg=6), 0),): x = o(); x.matrix_basis = P @ x.matrix_basis
    x = cyl('pt', tip, .0036, .014, (.072, 0, 0), (0, pi / 2, 0), .0006, seg=12); x.matrix_basis = P @ x.matrix_basis
    out('apollo8_plan')

def crew():
    """upper body in Apollo in-flight coveralls + comm cap, facing +Y, hands up holding a camera at eye level. Built from metaballs, voxel-remeshed and smoothed."""
    reset(); suit = mat('a8h_suit', (.78, .78, .74), .88); cap = mat('a8h_cap', (.86, .85, .8), .85); capb = mat('a8h_capdark', (.10, .075, .06), .85); skin = mat('a8h_skin', (.74, .49, .37), .55); blk = mat('a8h_black', (.02, .02, .022), .5); hair = mat('a8h_hair', (.10, .06, .035), .8); blue = mat('a8h_blue', (.03, .06, .25), .7)
    def blob(name, m, els, vox=.006, smooth=6, res=.012):
        mb = bpy.data.metaballs.new(name); mb.resolution = mb.render_resolution = res; mb.threshold = .35; o = bpy.data.objects.new(name, mb); bpy.context.collection.objects.link(o)
        for (p, q, r, r2) in els:
            p, q = Vector(p), Vector(q); n = max(2, int((q - p).length / (min(r, r2) * .3)) + 1) if (q - p).length > 1e-5 else 1
            for i in range(n): t = i / max(1, n - 1); e = mb.elements.new(); e.co = p.lerp(q, t); e.radius = (r + (r2 - r) * t) * 1.32
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); ob = link(me, name, m)
        s = ob.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = smooth; return ob
    def fold(ob, k, sc, seed):   # cloth wrinkles
        tx = bpy.data.textures.new('w%d' % seed, 'CLOUDS'); tx.noise_scale = sc; tx.noise_depth = 3; sd = ob.modifiers.new('u', 'SUBSURF'); sd.levels = sd.render_levels = 1; d = ob.modifiers.new('d', 'DISPLACE'); d.texture = tx; d.strength = k; d.mid_level = .5; return ob
    # torso, shoulders, arms (elbows out, hands meet in front of the face)
    L, Rr = Vector((-.19, 0, 0)), Vector((.19, 0, 0))
    hands = [Vector((-.055, .27, .24)), Vector((.055, .27, .22))]; elb = [Vector((-.31, .17, -.10)), Vector((.31, .17, -.10))]
    fold(blob('body', suit, [((0, 0, -.5), (0, .0, -.14), .115, .12), ((-.08, 0, -.5), (-.09, 0, -.12), .095, .1), ((.08, 0, -.5), (.09, 0, -.12), .095, .1), ((-.1, 0, -.05), L, .1, .085), ((.1, 0, -.05), Rr, .1, .085), ((0, .0, -.05), (0, .01, .05), .1, .065)], res=.016, smooth=14), .02, .19, 1)
    for s, e, hd in ((L, elb[0], hands[0]), (Rr, elb[1], hands[1])):
        wr = e.lerp(hd, .80); fold(blob('arm', suit, [(s, e, .082, .06), (e, wr, .062, .046)], res=.012, smooth=10), .013, .11, 2); lathe('cuff', suit, [(.036, -.02), (.041, -.012), (.041, .012), (.036, .02)], 32, wr, (wr - e).to_track_quat('Z', 'Y').to_euler())
        d = (hd - e).normalized(); sd = 1 if hd.x > 0 else -1; els = [(wr, hd, .028, .036)]
        for k in range(4): b = hd + Vector((-sd * .006, .03, .024 - .017 * k)); c = b + Vector((-sd * .034, .03, 0)); els += [(b, c, .0125, .0115), (c, c + Vector((-sd * .032, -.004, 0)), .0112, .0098)]
        els += [(hd + Vector((0, 0, .03)), hd + Vector((-sd * .03, .0, .055)), .0145, .0115)]; blob('hand', skin, els, res=.0055, smooth=3)
    # neck, head, face
    blob('head', skin, [((0, -.005, .02), (0, .0, .10), .055, .055), ((0, .005, .20), (0, .005, .235), .088, .088), ((0, .03, .13), (0, .035, .16), .058, .066), ((0, .055, .105), (0, .055, .105), .032, .032), ((0, .088, .17), (0, .1, .15), .013, .017), ((-.03, .075, .2), (.03, .075, .2), .02, .02)], res=.009, smooth=4)
    for s in (-1, 1): blob('ear', skin, [((s * .086, -.005, .15), (s * .09, -.012, .18), .014, .017)], res=.006, smooth=2)
    lathe('collar', suit, [(.066, .03), (.074, .035), (.078, .06), (.072, .072), (.064, .068)], 48, (0, -.004, 0))
    # Snoopy cap: white crown, dark sides, ear cups, boom mics
    blob('capw', cap, [((0, -.012, .222), (0, -.004, .25), .094, .092), ((0, -.04, .16), (0, -.045, .22), .07, .08)], res=.009, smooth=4)
    for s in (-1, 1):
        blob('capd', capb, [((s * .05, -.018, .15), (s * .058, -.012, .235), .05, .056)], res=.009, smooth=3); lathe('cup', blk, [(0, .03), (.026, .03), (.033, .022), (.036, 0)], 36, (s * .078, -.004, .175), (0, s * pi / 2, 0)); tube('mic', blk, [(s * .1, .0, .165), (s * .095, .05, .135), (s * .06, .1, .118), (s * .02, .118, .118)], .003); lathe('mt', blk, [(0, -.01), (.007, -.008), (.007, .008), (0, .01)], 16, (s * .018, .118, .118), (0, pi / 2, 0))
    tube('wire', blk, [(.05, -.08, .12), (.09, -.1, .02), (.08, -.14, -.1), (.12, -.17, -.3), (.1, -.17, -.5)], .0045)
    for z, w in ((-.02, .15), (-.33, .15)):
        pass
    box('seam', mat('a8h_seam', (.6, .6, .56), .9), (.004, .004, .3), (0, -.165, -.25), bevel=.001)
    out('apollo8_crew')
F = dict(csm=csm, mags=mags, hassy=hassy, cabin=cabin, plan=plan, crew=crew)
for k in (ONLY or F): F[k]()
