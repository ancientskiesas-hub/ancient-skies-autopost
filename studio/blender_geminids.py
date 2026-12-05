"""Geminids Short props: asteroid 3200 Phaethon (displaced, cratered, boulder-strewn, with a hot crack network),
a two-lobed comet nucleus, and conifer trees for the night-sky landscape.
Run: cd studio && python3 blender_geminids.py assets [phaethon|comet|trees]
"""
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix, noise
from blender_assets import Builder, mat, MATS, reset, export, OUT

ONLY = sys.argv[2:]


def box_uv(obj, scale=1.0):
    me = obj.data
    uv = me.uv_layers.new(name="UVMap")
    for poly in me.polygons:
        n = poly.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            u, v = (co.y, co.z) if ax == 0 else (co.x, co.z) if ax == 1 else (co.x, co.y)
            uv.data[li].uv = (u * scale, v * scale)


def ico(subdiv):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
    return bm


def fbm(p, oct=5, lac=2.0):
    return noise.fractal(p, 0.6, lac, oct, noise_basis="PERLIN_NEW")


def rock_body(name, subdiv, seed, shape, craters, crack_thr=0.0, colors=((0.10, 0.10, 0.11), (0.2, 0.19, 0.18))):
    """Displaced icosphere with craters; returns object (vertex colours = albedo)."""
    rnd = random.Random(seed)
    bm = ico(subdiv)
    cr = []
    for _ in range(craters):
        d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
        rad = 0.04 + rnd.random() ** 2.2 * 0.32
        cr.append((d, rad, 0.25 + rnd.random() * 0.2))
    off = Vector((seed * 3.1, seed * 1.7, seed * 0.3))
    hmap = {}
    for v in bm.verts:
        d = v.co.normalized()
        r = shape(d)
        r += 0.10 * fbm(d * 1.3 + off, 4) + 0.035 * fbm(d * 4.5 + off, 4) + 0.010 * fbm(d * 14 + off, 3)
        crat = 0.0
        for c, rad, depth in cr:
            a = d.angle(c) / rad
            if a < 1.0:
                crat += (a * a - 1.0) * rad * depth
            elif a < 1.5:
                crat += math.sin((a - 1.0) / 0.5 * math.pi) * rad * 0.06 * (1.5 - a) * 2
        r += crat
        v.co = d * r
        hmap[v.index] = (crat, fbm(d * 3 + off * 2, 3))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    ca = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    lo, hi = colors
    for v in me.vertices:
        crat, n = hmap[v.index]
        k = max(0.0, min(1.0, 0.5 + n * 1.2 - crat * 3.0))
        c = [lo[i] + (hi[i] - lo[i]) * k for i in range(3)]
        if crat < -0.004:
            c = [x * 0.8 for x in c]
        ca.data[v.index].color = (*c, 1.0)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def boulders(B, m, target, n, seed, rmin=0.006, rmax=0.03):
    """Scatter small displaced boulders on the surface of target (sitting on it, not floating)."""
    rnd = random.Random(seed)
    me = target.data
    polys = list(me.polygons)
    for _ in range(n):
        p = polys[rnd.randrange(len(polys))]
        s = rmin + rnd.random() ** 3 * (rmax - rmin)
        loc = p.center + p.normal * s * 0.35
        bm = ico(2)
        o2 = Vector((rnd.random() * 9, rnd.random() * 9, rnd.random() * 9))
        verts = []
        for v in bm.verts:
            d = v.co.normalized()
            rr = s * (1 + 0.35 * fbm(d * 2 + o2, 3)) * Vector((1.0, 0.8 + rnd.random() * 0.3, 0.6 + rnd.random() * 0.3))
            verts.append(rr)
        faces = [tuple(v.index for v in f.verts) for f in bm.faces]
        R = Matrix.Rotation(rnd.random() * 6, 3, "Z") @ Matrix.Rotation(rnd.random() * 6, 3, "X")
        B._add(m, [tuple(loc + R @ v) for v in verts], faces, True)
        bm.free()


def phaethon():
    reset()
    rock = mat("ph_rock", (1, 1, 1), 0.88)
    shape = lambda d: 1.0 * (1 - 0.1 * d.z * d.z) + 0.05 * (1 - d.z * d.z) ** 8  # slightly top-shaped with an equatorial ridge
    o = rock_body("phaethon", 7, 7, shape, 90, colors=((0.075, 0.08, 0.09), (0.21, 0.205, 0.2)))
    o.data.materials.append(rock)
    box_uv(o, 2.0)
    # hot crack network: thin strips of faces where a ridged noise crosses zero
    B = Builder()
    crack = mat("ph_crack", (0.05, 0.02, 0.01), 0.6, emit=(1.0, 0.35, 0.08), emit_strength=6.0)
    me = o.data
    for p in me.polygons:
        c = p.center
        d = c.normalized()
        n1 = noise.noise(d * 3.2 + Vector((5, 1, 2)), noise_basis="PERLIN_NEW")
        n2 = noise.noise(d * 7.5 + Vector((1, 9, 3)), noise_basis="PERLIN_NEW")
        if abs(n1) < 0.022 or (abs(n2) < 0.012 and n1 > 0):
            vs = [me.vertices[i].co * 1.0025 for i in p.vertices]
            B._add(crack, [tuple(v) for v in vs], [tuple(range(len(vs)))], True)
    boulders(B, mat("ph_boulder", (0.16, 0.155, 0.15), 0.9), o, 260, 3)
    for ob in B.finish("ph_"):
        box_uv(ob, 2.0)
    export(os.path.join(OUT, "phaethon.glb"))


def comet():
    reset()
    m = mat("comet_rock", (1, 1, 1), 0.92)
    # two-lobed nucleus, like many comets
    shape = lambda d: 0.78 + 0.32 * max(0.0, d.x) ** 2 * 1.4 + 0.22 * max(0.0, -d.x) ** 2 - 0.12 * (1 - abs(d.x)) ** 3
    o = rock_body("comet", 5, 11, shape, 35, colors=((0.05, 0.048, 0.046), (0.13, 0.12, 0.11)))
    o.data.materials.append(m)
    o.scale = (1.4, 1.0, 0.9)
    box_uv(o, 2.0)
    B = Builder()
    ice = mat("comet_ice", (0.75, 0.8, 0.85), 0.35)
    boulders(B, ice, o, 60, 5, 0.01, 0.03)
    for ob in B.finish("cm_"):
        ob.scale = (1.4, 1.0, 0.9)
    export(os.path.join(OUT, "comet_nucleus.glb"))


def pine(B, m_trunk, m_needle, x, y, H, rnd):
    B.cyl(m_trunk, (x, y, H * 0.45), 0.02 * H, H * 0.9, 10, r2=0.006 * H)
    levels = int(14 + H * 1.2)
    for i in range(levels):
        f = i / levels
        z = H * (0.12 + 0.88 * f)
        R = H * 0.26 * (1 - f) ** 0.95 + 0.04
        nb = max(4, int(9 - f * 4))
        for k in range(nb):
            a = k / nb * math.tau + rnd.random() * 0.8 + i * 1.3
            L = R * (0.75 + rnd.random() * 0.5)
            droop = 0.25 + 0.25 * rnd.random()
            w = L * 0.35
            dvec = Vector((math.cos(a), math.sin(a), 0))
            side = Vector((-math.sin(a), math.cos(a), 0))
            # jagged frond: zig-zag outline, drooping toward the tip
            pts = [Vector((x, y, z))]
            segs = 6
            for s in range(1, segs + 1):
                t = s / segs
                cw = w * math.sin(t * math.pi) * (1 - t * 0.4) * (0.7 + 0.6 * rnd.random())
                c = Vector((x, y, z)) + dvec * L * t + Vector((0, 0, -droop * L * t * t))
                pts.append(c + side * cw + Vector((0, 0, 0.04 * L * rnd.random())))
                pts.append(c - side * cw + Vector((0, 0, -0.04 * L * rnd.random())))
            faces = [(0, 1, 2)]
            for s in range(segs - 1):
                a1, b1, a2, b2 = 1 + 2 * s, 2 + 2 * s, 3 + 2 * s, 4 + 2 * s
                faces.append((a1, a2, b2, b1))
            B._add(m_needle, [tuple(p) for p in pts], faces, False)


def trees():
    reset()
    trunk = mat("tree_trunk", (0.05, 0.035, 0.025), 0.9)
    needle = mat("tree_needles", (0.02, 0.04, 0.025), 0.85)
    rnd = random.Random(4)
    for i, H in enumerate((9.0, 12.0, 7.0, 14.0)):
        B = Builder()
        pine(B, trunk, needle, 0, 0, H, rnd)
        objs = B.finish(f"pine{i}_")
        e = bpy.data.objects.new(f"pine{i}", None)
        bpy.context.collection.objects.link(e)
        for o in objs:
            o.parent = e
        e.location = (i * 20.0, 0, 0)
    export(os.path.join(OUT, "pines.glb"))


if __name__ == "__main__":
    for name, fn in [("phaethon", phaethon), ("comet", comet), ("trees", trees)]:
        if not ONLY or name in ONLY:
            MATS.clear()
            fn()
