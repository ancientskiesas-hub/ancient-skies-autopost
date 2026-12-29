"""Dec 29, 2026: "2026 in Space" Short. rc_dim (Dimorphos with a crater nearly as wide as itself), rc_hera (ESA's Hera). Run: python3 blender_recap26.py assets [names]"""
from bl_kit import *
from mathutils import noise
def dim():
    g = mat('rock', (.33, .315, .295), .95); random.seed(3); A, B_, C = 1.0, .82, .66
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=8, radius=1); cd = Vector((.45, -.8, .28)).normalized()
    for v in bm.verts:
        n = v.co.normalized(); d = 1 + .13 * noise.noise(n * 1.7) + .05 * noise.noise(n * 5.3) + .02 * noise.noise(n * 14) + .009 * noise.noise(n * 37) + .005 * noise.noise(n * 90)
        a = n.angle(cd); R = .78   # crater radius in rad
        if a < R * 1.35:
            x = a / R; bowl = -.24 * max(0, 1 - x * x); rim = .055 * math.exp(-((x - 1.02) / .13) ** 2); peak = .075 * math.exp(-(x / .16) ** 2); d += bowl + rim + peak
        v.co = Vector((n.x * A, n.y * B_, n.z * C)) * d
    me = bpy.data.meshes.new('r'); bm.to_mesh(me); ob = link(me, 'r', g)
    from mathutils.bvhtree import BVHTree
    bv = BVHTree.FromBMesh(bm); protos = []
    for k in range(7):
        b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=3, radius=1); s = Vector((1, .6 + random.random() * .4, .5 + random.random() * .35)); o = Vector((k * 9, 3, 1))
        for v in b.verts: n = v.co.normalized(); q = 1 + .35 * noise.noise(n * 1.3 + o) + .12 * noise.noise(n * 3.7 + o); v.co = Vector((n.x * s.x, n.y * s.y, n.z * s.z)) * q
        m = bpy.data.meshes.new('b%d' % k); b.to_mesh(m); protos.append(m)
    for i in range(1500):
        n = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized(); 
        if n.angle(cd) < .7 and random.random() < .8: continue
        h = bv.ray_cast(n * 3, -n); 
        if h[0] is None: continue
        r = min(.085, .007 * random.random() ** -.62); o = bpy.data.objects.new('b', protos[i % 7]); bpy.context.collection.objects.link(o); 
        if not o.data.materials: o.data.materials.append(g)
        for p in o.data.polygons: p.use_smooth = True
        o.location = h[0] - n * r * .25; o.scale = (r, r, r); o.rotation_euler = (random.random() * 6, random.random() * 6, random.random() * 6)
    for i in range(26):   # drifting boulders (seen by Hera)
        n = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, .6))).normalized(); r = .012 + random.random() * .022; o = bpy.data.objects.new('b', protos[i % 7]); bpy.context.collection.objects.link(o); o.location = Vector((n.x * A, n.y * B_, n.z * C)) * (1.25 + random.random() * .7); o.scale = (r, r, r)
    out('rc_dim')
def hera():
    gold, al, dk, sc, wh, st = mat('gold_foil', (.83, .56, .2), .3, 1.), mat('alu', (.62, .64, .67), .32, .9), mat('dark_metal', (.05, .052, .06), .45, .6), mat('solar_cell', (.02, .035, .11), .16, .35), mat('white_paint', (.6, .61, .63), .45), mat('steel', (.72, .73, .75), .2, 1.); random.seed(1)
    box('b', gold, (1.6, 1.6, 1.7), bevel=.03)
    for i in range(70):   # crinkled foil facets
        f = random.randrange(4); u, w = random.uniform(-.7, .7), random.uniform(-.75, .75); a = f * pi / 2; box('f', gold, (random.uniform(.1, .32), .012, random.uniform(.08, .26)), (math.cos(a) * u - math.sin(a) * .803, math.sin(a) * u + math.cos(a) * .803, w), (random.uniform(-.06, .06), random.uniform(-.2, .2), a + random.uniform(-.06, .06)), .004)
    for sx in (-1, 1):
        for sy in (-1, 1): box('e', al, (.05, .05, 1.76), (sx * .8, sy * .8, 0), bevel=.01)
        for z in (-.86, .86): box('e', al, (.05, 1.62, .05), (sx * .8, 0, z), bevel=.01); box('e', al, (1.62, .05, .05), (0, sx * .8, z), bevel=.01)
    for s in (-1, 1):   # wings: 3 panels each
        cyl('y', al, .04, .7, (s * 1.12, 0, .1), (0, pi / 2, 0)); box('yb', al, (.05, 1.3, .06), (s * 1.44, 0, .1))
        for k in range(3):
            cx = s * (2.1 + k * 1.32); box('p', dk, (1.26, 1.9, .035), (cx, 0, .1), bevel=.006)
            for i in range(6):
                for j in range(9): box('c', sc, (.185, .19, .006), (cx - .515 + i * .206, -.82 + j * .205, .121), bevel=.002, seg=1)
            for q in (-.6, .6): cyl('h', st, .02, .1, (cx - s * .66, q, .1), (0, pi / 2, 0))
    lathe('dish', wh, [(0, 0), (.2, .02), (.4, .075), (.56, .16), (.57, .165), (.56, .15), (.4, .06), (.2, .005), (0, -.012)], 96, (0, .0, .98), (0, 0, 0)); cyl('dm', al, .1, .14, (0, 0, .92)); cyl('sr', dk, .06, .05, (0, 0, 1.38)); [tube('sb', al, [(math.cos(a) * .45, math.sin(a) * .45, 1.09), (math.cos(a) * .05, math.sin(a) * .05, 1.37)], .01, 4) for a in (0, 2.09, 4.19)]
    for x in (-.3, .3): cyl('cam', dk, .11, .3, (x, -.93, .3), (pi / 2, 0, 0), seg=48); cyl('len', mat('lens', (.01, .02, .05), .05, .2), .085, .01, (x, -1.082, .3), (pi / 2, 0, 0), seg=48); cyl('cr', al, .12, .03, (x, -1.06, .3), (pi / 2, 0, 0), seg=48)
    box('ir', wh, (.3, .16, .26), (.0, -.88, -.2)); box('dep', dk, (.34, .06, .5), (-.45, -.83, -.45)); box('dep', dk, (.34, .06, .5), (.45, -.83, -.45))
    for sx in (-1, 1):
        for sy in (-1, 1): lathe('th', dk, [(.02, 0), (.03, -.05), (.055, -.12), (.05, -.12), (.02, -.04)], 32, (sx * .66, sy * .66, -.86))
    out('rc_hera')
for n, f in dict(rc_dim=dim, rc_hera=hera).items():
    if not ONLY or n in ONLY: reset(); f()
