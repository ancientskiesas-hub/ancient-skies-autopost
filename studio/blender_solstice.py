"""The Longest Night (long-form, Dec 16 2026) — neolithic monument props.
  ng_mound.glb    : Newgrange passage tomb exterior — 85 m grassy mound, reconstructed white-quartz facade with dark
                    granite cobbles, ring of kerbstones, the carved entrance stone (triple spiral relief), the doorway
                    with its roof box above. Entrance faces -Y (south-east in the scene). Node "doorway" marks the opening.
  ng_passage.glb  : Newgrange interior — 19 m stone passage (orthostats + roof slabs) rising ~2 m to a cruciform chamber
                    with a corbelled roof ~6 m high. Passage runs from z=0 (entrance, Y up after export) along -Z.
  stonehenge.glb  : Stonehenge sarsen circle (part-ruined), lintels, five trilithons, bluestones, Heel Stone.
  maeshowe.glb    : Maeshowe chambered cairn — grassy mound inside its ditch and bank, low passage entrance (faces -Y).
  pig.glb         : a neolithic-style pig (domestic, bristly dark coat) for the Durrington Walls feast.
  timber.glb      : Durrington Walls Southern Circle timber posts (concentric rings).
Run: cd studio && python3 blender_solstice.py assets [names]
Units metres, Z up in Blender (exported Y up).
"""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, noise
from blender_assets import Builder, mat, reset, export, OUT, ONLY


def stone(B, m, loc, size, rot_z=0.0, seed=0, rough=0.16, tilt=(0.0, 0.0), taper=0.12, sub=3):
    """irregular weathered block (bmesh cube, subdivided, noise displaced) added into Builder B"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=sub, use_grid_fill=True)
    off = Vector((seed * 1.37, seed * 2.11, seed * 0.73))
    sx, sy, sz = size
    M = Matrix.Translation(loc) @ Matrix.Rotation(rot_z, 4, "Z") @ Matrix.Rotation(tilt[0], 4, "X") @ Matrix.Rotation(tilt[1], 4, "Y")
    verts = []
    idx = {}
    for i, v in enumerate(bm.verts):
        p = v.co.copy()
        # round the corners a bit
        p = p.normalized() * p.length * 0.35 + p * 0.65
        k = 1 - taper * (p.z + 0.5)
        n = noise.noise(p * 2.2 + off) * rough + noise.noise(p * 6.0 + off) * rough * 0.35
        q = Vector((p.x * sx * k, p.y * sy * k, (p.z + 0.5) * sz)) + p.normalized() * n * min(sx, sy, sz)
        verts.append(tuple(M @ q)); idx[v] = i
    faces = [tuple(idx[v] for v in f.verts) for f in bm.faces]
    bm.free()
    B._add(m, verts, faces, True)


def mound(B, m, R, Hh, seg=96, rings=28, flat=0.18, seed=1, bulge=1.0, cx=0.0, cy=0.0, z0=0.0):
    v, f = [], []
    for i in range(rings + 1):
        r = R * (1 - i / rings)
        t = i / rings
        z = Hh * (1 - (1 - t) ** 2.2) ** 0.75
        for j in range(seg):
            a = j / seg * math.tau
            rr = r * (1 + 0.015 * noise.noise(Vector((math.cos(a) * 3, math.sin(a) * 3, seed))))
            zz = z + 0.25 * noise.noise(Vector((math.cos(a) * r * 0.1, math.sin(a) * r * 0.1, seed + 5))) * (1 - t)
            v.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr * bulge, z0 + zz))
    v.append((cx, cy, z0 + Hh))
    for i in range(rings):
        for j in range(seg):
            k, n = i * seg + j, i * seg + (j + 1) % seg
            f.append((k, n, n + seg, k + seg))
    top = len(v) - 1
    for j in range(seg):
        f.append((rings * seg + j, rings * seg + (j + 1) % seg, top))
    B._add(m, v, f, True)


def spiral(B, m, c, normal_rot, r0, r1, turns, w=0.05, n=90, phase=0.0, depth=0.04):
    """raised carved spiral ridge on a stone face (local XZ plane, then rotated)"""
    pts = []
    for i in range(n + 1):
        t = i / n
        a = phase + t * turns * math.tau
        r = r0 + (r1 - r0) * t
        pts.append(Vector((math.cos(a) * r, 0, math.sin(a) * r)))
    for p0, p1 in zip(pts, pts[1:]):
        a, b = c + normal_rot @ p0, c + normal_rot @ p1
        d = b - a
        q = Vector((0, 0, 1)).rotation_difference(d.normalized())
        B.cyl(m, tuple((a + b) / 2), w, d.length * 1.08, 6, rot=q.to_matrix().to_4x4())


def ng_mound():
    reset(); random.seed(3)
    grass = mat("ng_grass", (0.16, 0.3, 0.09), 0.92)
    quartz = mat("ng_quartz", (0.86, 0.86, 0.84), 0.55)
    granite = mat("ng_granite", (0.2, 0.2, 0.21), 0.8)
    kerb = mat("ng_kerb_stone", (0.38, 0.37, 0.34), 0.85)
    carve = mat("ng_carved_stone", (0.42, 0.41, 0.38), 0.82)
    dark = mat("ng_dark", (0.01, 0.01, 0.012), 0.9)
    gravel = mat("ng_gravel", (0.55, 0.52, 0.47), 0.95)
    B = Builder()
    R = 42.0
    mound(B, grass, R, 12.5, seed=2)
    # kerbstones: ring of 97 big horizontal slabs at the foot
    for i in range(97):
        a = i / 97 * math.tau
        if abs(math.atan2(math.sin(a + math.pi / 2), math.cos(a + math.pi / 2))) < 0.035: continue   # entrance gap (a = -pi/2 is -Y)
        loc = Vector((math.cos(a) * (R + 0.2), math.sin(a) * (R + 0.2), -0.2))
        stone(B, kerb, loc, (2.6, 0.75, 1.25), rot_z=a + math.pi / 2, seed=i, rough=0.12, taper=0.05)
    # front facade (reconstructed): curved retaining wall ~3.5 m high across the front arc, quartz with granite cobbles
    a0, a1 = -math.pi / 2 - 0.95, -math.pi / 2 + 0.95
    segN = 120
    v, f = [], []
    for i in range(segN + 1):
        a = a0 + (a1 - a0) * i / segN
        r = R - 0.6
        v += [(math.cos(a) * r, math.sin(a) * r, 1.0), (math.cos(a) * r, math.sin(a) * r, 4.6), (math.cos(a) * (r - 1.2), math.sin(a) * (r - 1.2), 5.0)]
    for i in range(segN):
        k = 3 * i
        if abs((a0 + (a1 - a0) * (i + 0.5) / segN) + math.pi / 2) < 0.045: continue      # doorway gap
        f += [(k, k + 3, k + 4, k + 1), (k + 1, k + 4, k + 5, k + 2)]
    B._add(quartz, v, f, False)
    for i in range(2600):                                                                 # granite cobbles set in the quartz
        a = random.uniform(a0, a1)
        if abs(a + math.pi / 2) < 0.06: continue
        z = random.uniform(1.2, 4.4); r = R - 0.58
        B.sphere(granite, (math.cos(a) * r, math.sin(a) * r, z), random.uniform(0.05, 0.12), 8, 5, scale=(1, 0.6, 0.8))
    # forecourt gravel strip
    B.box(gravel, (0, -R - 4, -0.38), (34, 9, 0.2))
    # entrance stone (kerbstone K1) lying across the entrance with triple spiral carving
    ec = Vector((0, -R - 1.6, 0.0))
    stone(B, carve, ec, (3.2, 0.9, 1.25), rot_z=0, seed=77, rough=0.08, taper=0.05, sub=4)
    face = Matrix.Rotation(0, 3, "Z")
    for cx, ph, r1 in ((-0.85, 0.0, 0.42), (0.0, 1.0, 0.38), (0.8, 2.2, 0.36)):
        spiral(B, carve, ec + Vector((cx, -0.46, 0.65)), face, 0.04, r1, 3.2, w=0.028, phase=ph)
    # doorway jambs + lintel + roof box above (box with decorated lintel)
    for sx in (-1, 1):
        stone(B, kerb, (sx * 0.75, -R + 0.9, 0.0), (0.5, 0.6, 2.0), seed=11 + sx, rough=0.06, taper=0.02)
    stone(B, kerb, (0, -R + 0.9, 1.95), (2.3, 0.8, 0.45), seed=19, rough=0.05, taper=0.0)
    B.box(dark, (0, -R + 1.25, 1.0), (1.0, 0.3, 1.9))                                    # dark passage mouth
    for sx in (-1, 1):
        stone(B, kerb, (sx * 0.62, -R + 1.0, 2.4), (0.35, 0.55, 0.75), seed=23 + sx, rough=0.05, taper=0.0)
    stone(B, carve, (0, -R + 0.95, 3.12), (2.0, 0.6, 0.38), seed=31, rough=0.04, taper=0.0)   # roof-box lintel
    for k in range(6):                                                                    # X-pattern carving
        x = -0.75 + k * 0.3
        B.box(kerb, (x, -R + 0.62, 3.3), (0.32, 0.04, 0.04), rot=Matrix.Rotation(math.radians(40), 4, "Y"))
        B.box(kerb, (x, -R + 0.62, 3.3), (0.32, 0.04, 0.04), rot=Matrix.Rotation(math.radians(-40), 4, "Y"))
    B.box(dark, (0, -R + 1.35, 2.62), (0.9, 0.3, 0.5))                                    # roof-box opening
    objs = B.finish("ng_")
    root = bpy.data.objects.new("ng_mound", None); bpy.context.collection.objects.link(root)
    for o in objs: o.parent = root
    d = bpy.data.objects.new("doorway", None); d.location = (0, -R + 1.0, 1.0); bpy.context.collection.objects.link(d); d.parent = root
    export(f"{OUT}/ng_mound.glb")


def ng_passage():
    reset(); random.seed(9)
    st = mat("ngp_stone", (0.36, 0.35, 0.32), 0.86)
    st2 = mat("ngp_stone_b", (0.3, 0.29, 0.27), 0.9)
    carve = mat("ngp_carved", (0.42, 0.41, 0.38), 0.82)
    floor = mat("ngp_floor", (0.26, 0.23, 0.19), 0.95)
    B = Builder()
    L = 19.0
    # floor ramp from y=0 down the passage (-Y) rising 2 m
    B._add(floor, [(-0.9, 0, -0.05), (0.9, 0, -0.05), (0.9, -L, 1.95), (-0.9, -L, 1.95)], [(0, 1, 2, 3)], False)
    n = 22
    for i in range(n):
        y = -0.4 - i * (L - 0.6) / n
        zf = 2.0 * (-y) / L
        h = 1.5 + 0.5 * math.sin(i * 0.7) + (0.6 if i > n - 6 else 0)
        for sx in (-1, 1):
            lean = sx * (0.12 + 0.06 * math.sin(i * 1.3))
            stone(B, st if (i + sx) % 3 else st2, (sx * 0.72, y, zf - 0.2), (0.55, 0.85, h + 0.3), rot_z=0.1 * math.sin(i), seed=i * 2 + (sx > 0), rough=0.1, tilt=(0, lean), taper=0.1)
        if i % 3 == 1:
            for sx in (-1, 1):
                spiral(B, carve, Vector((sx * 0.45, y, zf + h * 0.6)), Matrix.Rotation(sx * math.pi / 2, 3, "Z"), 0.02, 0.17, 2.6, w=0.018, phase=i)
        stone(B, st2, (0, y - 0.2, zf + h + 0.05), (2.1, 1.0, 0.4), seed=100 + i, rough=0.08, taper=0.0)    # roof slab
    # chamber: cruciform with corbelled roof
    C = Vector((0, -L - 2.6, 2.0))
    for k in range(26):
        a = k / 26 * math.tau
        if abs(math.atan2(math.sin(a - math.pi / 2), math.cos(a - math.pi / 2))) < 0.3: continue   # opening to passage (+Y)
        stone(B, st, tuple(C + Vector((math.cos(a) * 3.0, math.sin(a) * 3.0, -0.2))), (1.2, 0.6, 2.2), rot_z=a + math.pi / 2, seed=200 + k, rough=0.1, taper=0.1)
    for ring in range(9):                                                         # corbelled courses closing in
        r = 3.0 - ring * 0.32; z = 2.0 + ring * 0.5; cnt = max(6, int(22 - ring * 2))
        for k in range(cnt):
            a = (k + 0.5 * (ring % 2)) / cnt * math.tau
            stone(B, st2 if (k + ring) % 2 else st, tuple(C + Vector((math.cos(a) * r, math.sin(a) * r, z))), (1.4 - ring * 0.08, 0.7, 0.42), rot_z=a + math.pi / 2, seed=300 + ring * 40 + k, rough=0.07, taper=0.0)
    stone(B, st, tuple(C + Vector((0, 0, 6.4))), (1.4, 1.4, 0.4), seed=999, rough=0.05, taper=0.0)
    # side recesses + basin stones
    for a in (0.0, math.pi, -math.pi / 2):
        p = C + Vector((math.cos(a) * 2.2, math.sin(a) * 2.2, -0.1))
        stone(B, carve, tuple(p), (1.1, 0.8, 0.35), seed=int(a * 10) + 500, rough=0.05, taper=0.0)
    B._add(floor, [tuple(C + Vector((-3.4, -3.4, -0.02))), tuple(C + Vector((3.4, -3.4, -0.02))), tuple(C + Vector((3.4, 3.4, -0.02))), tuple(C + Vector((-3.4, 3.4, -0.02)))], [(0, 1, 2, 3)], False)
    objs = B.finish("ngp_")
    root = bpy.data.objects.new("ng_passage", None); bpy.context.collection.objects.link(root)
    for o in objs: o.parent = root
    export(f"{OUT}/ng_passage.glb")


def stonehenge():
    reset(); random.seed(5)
    sar = mat("sh_sarsen", (0.5, 0.49, 0.45), 0.88)
    sar2 = mat("sh_sarsen_lichen", (0.47, 0.48, 0.4), 0.9)
    blue = mat("sh_bluestone", (0.33, 0.35, 0.37), 0.85)
    B = Builder()
    R = 15.5
    missing = {3, 4, 9, 13, 14, 17, 18, 22}
    for i in range(30):
        a = i / 30 * math.tau
        if i in missing:
            if i in (9, 17):   # fallen
                stone(B, sar, (math.cos(a) * (R + 2.2), math.sin(a) * (R + 2.2), -0.4), (1.9, 1.0, 4.0), rot_z=a, seed=i, tilt=(math.pi / 2 - 0.08, 0), rough=0.12)
            continue
        stone(B, sar if i % 3 else sar2, (math.cos(a) * R, math.sin(a) * R, -0.6), (2.0, 1.05, 4.7), rot_z=a + math.pi / 2, seed=i, rough=0.11, taper=0.08)
        if i not in missing and (i + 1) % 30 not in missing and i % 5 != 2:
            a2 = (i + 0.5) / 30 * math.tau
            stone(B, sar2, (math.cos(a2) * R, math.sin(a2) * R, 4.05), (3.3, 1.0, 0.8), rot_z=a2 + math.pi / 2, seed=50 + i, rough=0.06, taper=0.0)
    # trilithon horseshoe opening toward -Y (the axis: summer sunrise NE / winter sunset SW)
    tri = [(-math.pi / 2 + 2.3, 7.0, 6.2), (-math.pi / 2 + 1.35, 7.6, 6.6), (-math.pi / 2 + 0.0 + math.pi, 8.2, 7.3), (-math.pi / 2 - 1.35, 7.6, 6.6), (-math.pi / 2 - 2.3, 7.0, 6.0)]
    for k, (a, r, h) in enumerate(tri):
        c = Vector((math.cos(a) * r, math.sin(a) * r, 0))
        t = Vector((-math.sin(a), math.cos(a), 0))
        if k == 3:     # one fallen upright + lintel
            stone(B, sar, tuple(c + t * 1.1), (2.1, 1.2, h + 0.6), rot_z=a + math.pi / 2, seed=600 + k, rough=0.1)
            stone(B, sar, tuple(c - t * 1.5 + Vector((0, 0, -0.5))), (2.1, 1.2, h), rot_z=a + math.pi / 2, seed=610 + k, tilt=(math.pi / 2 - 0.1, 0), rough=0.1)
            continue
        for sgn in (-1, 1):
            stone(B, sar if sgn > 0 else sar2, tuple(c + t * sgn * 1.15 + Vector((0, 0, -0.6))), (2.1, 1.2, h + 0.6), rot_z=a + math.pi / 2, seed=600 + k * 2 + sgn, rough=0.1, taper=0.08)
        stone(B, sar2, tuple(c + Vector((0, 0, h))), (4.6, 1.1, 0.95), rot_z=a + math.pi / 2, seed=700 + k, rough=0.06, taper=0.0)
    for i in range(40):   # bluestone circle (many stumps)
        a = i / 40 * math.tau + 0.05
        if random.random() < 0.3: continue
        h = random.uniform(0.6, 2.0)
        stone(B, blue, (math.cos(a) * 12.0, math.sin(a) * 12.0, -0.3), (0.6, 0.5, h), rot_z=a, seed=800 + i, rough=0.12, taper=0.15)
    # Altar stone, Heel Stone on the axis outside (toward +Y = NE in the scene), Slaughter stone
    stone(B, blue, (0.3, 1.0, -0.2), (4.5, 1.0, 0.55), rot_z=0.1, seed=901, tilt=(0, 0), rough=0.06, taper=0)
    stone(B, sar2, (0.4, R + 62.0, -0.5), (2.4, 2.0, 5.2), seed=903, tilt=(0.1, -0.12), rough=0.16, taper=0.2)
    stone(B, sar, (-0.5, R + 9.0, -0.3), (2.1, 4.5, 0.7), seed=905, rough=0.07, taper=0)
    objs = B.finish("sh_")
    root = bpy.data.objects.new("stonehenge", None); bpy.context.collection.objects.link(root)
    for o in objs: o.parent = root
    export(f"{OUT}/stonehenge.glb")


def maeshowe():
    reset(); random.seed(8)
    grass = mat("mh_grass", (0.2, 0.31, 0.11), 0.93)
    grass2 = mat("mh_grass_dry", (0.36, 0.36, 0.17), 0.95)
    st = mat("mh_stone", (0.32, 0.3, 0.27), 0.88)
    dark = mat("mh_dark", (0.01, 0.01, 0.012), 0.9)
    B = Builder()
    mound(B, grass, 17.5, 7.3, seed=4)
    # ditch + outer bank as a ring profile
    v, f = [], []
    seg = 128
    prof = [(20.0, 0.0), (23.0, -1.4), (27.0, -1.6), (31.0, 0.0), (33.0, 0.9), (37.0, 0.0), (44.0, 0.0)]
    for r, z in prof:
        for j in range(seg):
            a = j / seg * math.tau
            v.append((math.cos(a) * r, math.sin(a) * r, z + 0.15 * noise.noise(Vector((math.cos(a) * 4, math.sin(a) * 4, r)))))
    for i in range(len(prof) - 1):
        for j in range(seg):
            k, n = i * seg + j, i * seg + (j + 1) % seg
            f.append((k, n, n + seg, k + seg))
    B._add(grass2, v, f, True)
    B._add(grass, [(-17.6, -17.6, -0.02), (17.6, -17.6, -0.02), (20, -20, 0), (-20, -20, 0)], [], False)
    # entrance: low stone-lined opening on the -Y side + causeway over the ditch
    B.box(dark, (0, -17.2, 0.6), (0.9, 2.0, 1.25))
    for sx in (-1, 1):
        stone(B, st, (sx * 0.75, -17.6, -0.1), (0.5, 1.6, 1.5), seed=10 + sx, rough=0.07, taper=0.03)
    stone(B, st, (0, -17.6, 1.35), (2.2, 1.7, 0.4), seed=20, rough=0.05, taper=0)
    B.box(grass2, (0, -24.5, -0.25), (3.0, 12.0, 0.5))
    objs = B.finish("mh_")
    root = bpy.data.objects.new("maeshowe", None); bpy.context.collection.objects.link(root)
    for o in objs: o.parent = root
    export(f"{OUT}/maeshowe.glb")


def pig():
    reset()
    hide = mat("pig_hide", (0.17, 0.12, 0.09), 0.85)
    hide2 = mat("pig_hide_light", (0.36, 0.26, 0.19), 0.85)
    snout = mat("pig_snout", (0.48, 0.32, 0.29), 0.6)
    eye = mat("pig_eye", (0.01, 0.01, 0.01), 0.2)
    hoof = mat("pig_hoof", (0.07, 0.06, 0.05), 0.6)
    bm_parts = Builder()
    # body: elongated ellipsoid with a ridged back (bristles as thin boxes)
    bm_parts.sphere(hide, (0, 0, 0.62), 0.5, 32, 18, scale=(0.75, 1.55, 0.75))
    bm_parts.sphere(hide2, (0, -0.25, 0.52), 0.42, 24, 14, scale=(0.7, 1.2, 0.6))
    bm_parts.sphere(hide, (0, 0.82, 0.7), 0.3, 24, 14, scale=(0.9, 1.25, 0.95))          # head
    bm_parts.cyl(snout, (0, 1.17, 0.64), 0.11, 0.18, 20, rot=Matrix.Rotation(math.pi / 2, 4, "X"), r2=0.12)
    for sx in (-1, 1):
        bm_parts.sphere(eye, (sx * 0.14, 0.98, 0.8), 0.03, 8, 6)
        bm_parts.box(hide, (sx * 0.17, 0.74, 0.97), (0.14, 0.04, 0.2), rot=Matrix.Rotation(sx * 0.6, 4, "Y") @ Matrix.Rotation(-0.4, 4, "X"))   # ears
        for sy in (-0.5, 0.55):
            bm_parts.cyl(hide, (sx * 0.2, sy, 0.24), 0.07, 0.48, 10, r2=0.09)
            bm_parts.cyl(hoof, (sx * 0.2, sy, 0.03), 0.06, 0.07, 10)
    for k in range(40):
        y = -0.6 + k * 0.035
        bm_parts.box(hide, (0, y, 0.99 + 0.02 * math.sin(k)), (0.03, 0.02, 0.09))
    bm_parts.cyl(hide, (0, -0.8, 0.75), 0.02, 0.25, 6, rot=Matrix.Rotation(0.8, 4, "X"))   # tail
    objs = bm_parts.finish("pig_")
    root = bpy.data.objects.new("pig", None); bpy.context.collection.objects.link(root)
    for o in objs: o.parent = root
    export(f"{OUT}/pig.glb")


def timber():
    reset(); random.seed(12)
    wood = mat("tb_wood", (0.3, 0.2, 0.12), 0.85)
    wood2 = mat("tb_wood_dark", (0.2, 0.14, 0.09), 0.88)
    B = Builder()
    for ring, (r, n, h, rad) in enumerate([(19, 36, 4.5, 0.28), (15, 30, 5.5, 0.32), (11.5, 24, 6.5, 0.38), (8, 18, 7.0, 0.42), (5, 12, 7.5, 0.48), (2.6, 6, 8.0, 0.5)]):
        for i in range(n):
            a = i / n * math.tau + ring * 0.13
            hh = h * random.uniform(0.9, 1.08)
            B.cyl(wood if (i + ring) % 2 else wood2, (math.cos(a) * r, math.sin(a) * r, hh / 2 - 0.4), rad, hh, 12, r2=rad * 0.9)
    objs = B.finish("tb_")
    root = bpy.data.objects.new("timber", None); bpy.context.collection.objects.link(root)
    for o in objs: o.parent = root
    export(f"{OUT}/timber.glb")


if __name__ == "__main__":
    for name, fn in [("ng_mound", ng_mound), ("ng_passage", ng_passage), ("stonehenge", stonehenge), ("maeshowe", maeshowe), ("pig", pig), ("timber", timber)]:
        if not ONLY or name in ONLY:
            fn()
