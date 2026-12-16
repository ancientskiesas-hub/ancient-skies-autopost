"""Voyager long-form props (Dec 16, 2026).
  voyager_lf.glb : Voyager spacecraft — decagonal bus with MLI, 3.7 m high-gain antenna (white dish, sub-reflector on a
                tripod), three finned RTGs on their boom, science boom with the scan platform (cameras + instruments),
                the 13 m magnetometer boom, two 10 m plasma-wave whip antennas, the Golden Record on the bus side.
                Dish faces +Z (Blender) = toward Earth; exported Y-up.
  golden_record.glb : the Golden Record in its aluminium cover (node "cover", "disc"); cover etchings via three.js texture.
  dsn70.glb   : Deep Space Network 70 m antenna — Cassegrain dish on an alidade with quadripod + sub-reflector, pedestal.
Run: cd studio && python3 blender_voyager.py assets
"""
import bpy, math
from mathutils import Vector, Matrix
from blender_assets import Builder, mat, reset, export, OUT, ONLY


def tube(B, m, a, b, r, seg=8):
    a, b = Vector(a), Vector(b); d = b - a
    q = Vector((0, 0, 1)).rotation_difference(d.normalized())
    B.cyl(m, tuple((a + b) / 2), r, d.length, seg, rot=q.to_matrix().to_4x4())


def truss(B, m, a, b, w=0.12, r=0.012, bays=10):
    a, b = Vector(a), Vector(b); d = (b - a).normalized()
    u = d.cross(Vector((0, 0, 1))); u = u if u.length > 0.1 else d.cross(Vector((0, 1, 0))); u.normalize(); v = d.cross(u)
    cs = [u * w, v * w, -u * w * 0.5 - v * w * 0.87]
    for c in cs: tube(B, m, a + c, b + c, r, 6)
    for i in range(bays + 1):
        p = a.lerp(b, i / bays)
        for k in range(3): tube(B, m, p + cs[k], p + cs[(k + 1) % 3], r * 0.7, 5)
        if i < bays:
            q = a.lerp(b, (i + 1) / bays)
            tube(B, m, p + cs[i % 3], q + cs[(i + 1) % 3], r * 0.6, 5)


def dish(B, m, back, c, R, F, depth_sign=1, NR=14, NA=72, thick=0.03):
    v, f = [], []
    for i in range(NR + 1):
        r = R * i / NR
        for j in range(NA):
            a = j / NA * math.tau
            v.append((c[0] + r * math.cos(a), c[1] + r * math.sin(a), c[2] + depth_sign * r * r / (4 * F)))
    for i in range(NR):
        for j in range(NA):
            k, n = i * NA + j, i * NA + (j + 1) % NA
            f.append((k, n, n + NA, k + NA))
    B._add(m, v, f, True)
    B._add(back, [(p[0], p[1], p[2] - depth_sign * thick) for p in v], [tuple(reversed(x)) for x in f], True)


def voyager():
    reset()
    white = mat("vg_white", (0.88, 0.88, 0.86), 0.4)
    white2 = mat("vg_white_back", (0.8, 0.8, 0.78), 0.5)
    mli = mat("vg_black_mli", (0.04, 0.04, 0.045), 0.45, metal=0.3)
    gold = mat("vg_gold", (1.0, 0.72, 0.28), 0.25, metal=1.0)
    alu = mat("vg_alu", (0.75, 0.76, 0.78), 0.3, metal=0.9)
    dark = mat("vg_dark", (0.02, 0.02, 0.025), 0.4)
    rtg = mat("vg_rtg", (0.25, 0.25, 0.26), 0.5, metal=0.6)
    B = Builder()
    # bus: decagon ring 1.78 m across, 0.47 m tall
    B.cyl(mli, (0, 0, 0), 0.89, 0.47, 10, smooth=False)
    B.cyl(alu, (0, 0, -0.27), 0.5, 0.08, 24)
    for k in range(10):
        a = (k + 0.5) / 10 * math.tau
        B.box(gold if k % 3 == 0 else mli, (math.cos(a) * 0.86, math.sin(a) * 0.86, 0), (0.48, 0.04, 0.42), rot_z=a + math.pi / 2)
    B.sphere(alu, (0, 0, -0.45), 0.36, 24, 12, scale=(1, 1, 0.8))                  # propellant tank
    # high-gain antenna: 3.66 m dish on top (+Z)
    dish(B, white, white2, (0, 0, 0.55), 1.83, 1.35)
    for k in range(3):                                                             # sub-reflector tripod
        a = k / 3 * math.tau
        tube(B, white, (math.cos(a) * 1.4, math.sin(a) * 1.4, 0.55 + 1.4 ** 2 / 5.4), (0, 0, 1.55), 0.018, 6)
    B.cyl(white, (0, 0, 1.6), 0.28, 0.06, 24)
    B.cyl(alu, (0, 0, 0.75), 0.12, 0.4, 16)                                      # feed horn
    # RTG boom (-X) with three finned RTGs
    truss(B, alu, (-0.85, 0, -0.1), (-3.4, 0, -0.3), w=0.1, bays=8)
    for i in range(3):
        x = -2.2 - i * 0.55
        B.cyl(rtg, (x, 0, -0.45), 0.2, 0.5, 20, rot=Matrix.Rotation(math.pi / 2, 4, "Y"))
        for k in range(6):
            a = k / 6 * math.tau
            B.box(rtg, (x, math.cos(a) * 0.3, -0.45 + math.sin(a) * 0.3), (0.48, 0.02, 0.22), rot=Matrix.Rotation(a, 4, "X"))
    # science boom (+X) with the scan platform
    truss(B, alu, (0.85, 0, -0.1), (3.1, 0, 0.1), w=0.1, bays=8)
    sp = Vector((3.2, 0, 0.1))
    B.box(mli, tuple(sp), (0.5, 0.45, 0.4))
    B.cyl(white, tuple(sp + Vector((0.05, 0.2, 0.35))), 0.09, 0.55, 16, rot=Matrix.Rotation(math.pi / 2, 4, "X"))   # narrow-angle camera
    B.cyl(dark, tuple(sp + Vector((0.05, 0.48, 0.35))), 0.07, 0.02, 16, rot=Matrix.Rotation(math.pi / 2, 4, "X"))
    B.cyl(white, tuple(sp + Vector((-0.15, 0.2, 0.3))), 0.06, 0.35, 16, rot=Matrix.Rotation(math.pi / 2, 4, "X"))   # wide-angle camera
    B.box(gold, tuple(sp + Vector((0.0, -0.3, 0.1))), (0.35, 0.25, 0.3))          # IRIS / UVS
    B.cyl(white2, tuple(sp + Vector((0.0, -0.55, 0.3))), 0.22, 0.1, 24, rot=Matrix.Rotation(math.pi / 2, 4, "X"))
    B.box(alu, (2.2, 0, 0.35), (0.3, 0.3, 0.25))                                  # cosmic ray instrument
    # magnetometer boom (thin, 13 m) + plasma-wave whips
    truss(B, alu, (0.3, -0.85, 0.1), (0.3, -13.0, 0.3), w=0.05, r=0.006, bays=26)
    B.box(white, (0.3, -13.0, 0.3), (0.12, 0.12, 0.12))
    tube(B, alu, (-0.6, 0.5, -0.2), (-6.5, 8.0, -1.2), 0.008, 5)
    tube(B, alu, (-0.6, 0.6, -0.2), (-8.6, 2.8, -1.2), 0.008, 5)
    # Golden Record on the bus side (+Y face)
    B.cyl(gold, (0.05, 0.92, 0.0), 0.155, 0.02, 40, rot=Matrix.Rotation(math.pi / 2, 4, "X"))
    B.cyl(alu, (0.05, 0.9, 0.0), 0.17, 0.01, 40, rot=Matrix.Rotation(math.pi / 2, 4, "X"))
    objs = B.finish("vg_")
    root = bpy.data.objects.new("voyager", None); bpy.context.collection.objects.link(root)
    for o in objs: o.parent = root
    export(f"{OUT}/voyager_lf.glb")


def record():
    reset()
    gold = mat("gr_gold", (1.0, 0.74, 0.32), 0.22, metal=1.0)
    groove = mat("gr_groove", (0.85, 0.6, 0.25), 0.35, metal=1.0)
    alu = mat("gr_cover", (0.78, 0.79, 0.8), 0.3, metal=0.9)
    D = Builder()
    D.cyl(gold, (0, 0, 0), 0.152, 0.004, 96)
    for k in range(40):
        D.torus(groove, (0, 0, 0.0022), 0.05 + k * 0.0025, 0.0004, 96, 3)
    D.cyl(alu, (0, 0, 0.003), 0.045, 0.002, 48)
    disc = D.finish("disc_")
    C = Builder()
    C.cyl(alu, (0, 0, 0), 0.165, 0.006, 96)
    cover = C.finish("cover_")
    root = bpy.data.objects.new("golden_record", None); bpy.context.collection.objects.link(root)
    dn = bpy.data.objects.new("disc", None); dn.location = (0.36, 0, 0); bpy.context.collection.objects.link(dn); dn.parent = root
    cn = bpy.data.objects.new("cover", None); bpy.context.collection.objects.link(cn); cn.parent = root
    for o in disc: o.parent = dn
    for o in cover: o.parent = cn
    export(f"{OUT}/golden_record.glb")


def dsn():
    reset()
    white = mat("dsn_white", (0.88, 0.88, 0.86), 0.38, metal=0.05)
    panel = mat("dsn_panel", (0.86, 0.86, 0.85), 0.25, metal=0.2)
    steel = mat("dsn_steel", (0.55, 0.57, 0.6), 0.35, metal=0.8)
    conc = mat("dsn_concrete", (0.6, 0.58, 0.55), 0.9)
    dark = mat("dsn_dark", (0.05, 0.05, 0.06), 0.6)
    B = Builder()
    B.cyl(conc, (0, 0, 6), 12, 12, 48)                                   # pedestal building
    B.cyl(white, (0, 0, 12.4), 12.6, 0.8, 64)
    B.box(dark, (0, -12.0, 2.5), (3, 0.3, 5))
    for sx in (-1, 1):                                                    # alidade frame
        B.box(white, (sx * 13, 0, 22), (3, 10, 20))
        for k in range(4):
            B.box(steel, (sx * 13, -5 + k * 3.3, 22), (3.2, 0.3, 20))
    B.box(white, (0, 0, 13.4), (30, 12, 1.6))
    head = Builder()
    dish(head, panel, white, (0, 0, 0), 35.0, 22.0, NR=24, NA=144, thick=0.6)
    for i in range(1, 6):                                                 # panel rings
        head.torus(steel, (0, 0, (35 * i / 6) ** 2 / 88 + 0.05), 35 * i / 6, 0.08, 144, 4)
    for k in range(36):
        a = k / 36 * math.tau
        tube(head, steel, (math.cos(a) * 5, math.sin(a) * 5, 0.35), (math.cos(a) * 35, math.sin(a) * 35, 35 ** 2 / 88 + 0.05), 0.07, 4)
    for k in range(4):                                                    # quadripod
        a = k / 4 * math.tau + math.pi / 4
        tube(head, white, (math.cos(a) * 24, math.sin(a) * 24, 24 ** 2 / 88), (0, 0, 19), 0.45, 10)
    head.cyl(white, (0, 0, 19.5), 3.2, 1.6, 32)                           # sub-reflector
    head.cyl(white, (0, 0, 2.5), 3.0, 6.0, 32, r2=2.2)                    # feed cone
    head.box(white, (0, 0, -3), (16, 16, 5))                              # backing structure
    hobj = head.finish("dsnh_")
    base = B.finish("dsn_")
    root = bpy.data.objects.new("dsn70", None); bpy.context.collection.objects.link(root)
    for o in base: o.parent = root
    he = bpy.data.objects.new("head", None); he.location = (0, 0, 26); he.rotation_euler = (math.radians(-35), 0, 0); bpy.context.collection.objects.link(he); he.parent = root
    for o in hobj: o.parent = he
    export(f"{OUT}/dsn70.glb")


if __name__ == "__main__":
    for name, fn in [("voyager", voyager), ("golden_record", record), ("dsn70", dsn)]:
        if not ONLY or name in ONLY:
            fn()
