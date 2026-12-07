"""Star of Bethlehem, part B props (Kepler -> Giotto). Built in Blender with bmesh/Builder, exported as GLBs.
Run: cd studio && python3 blender_sob_b.py assets [names...]
names: kepler tablet han slips town walls padua chapel giotto card camels
"""
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix, noise
from blender_assets import Builder, mat, MATS, export, OUT
from blender_assets import reset as _reset


def reset():
    _reset()
    MATS.clear()

ONLY = sys.argv[2:]
V = Vector
TAU = math.tau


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


def fin(B, prefix="", uv=1.0):
    objs = B.finish(prefix)
    for o in objs:
        box_uv(o, uv)
    return objs


def rotX(a): return Matrix.Rotation(a, 4, "X")
def rotY(a): return Matrix.Rotation(a, 4, "Y")
def rotZ(a): return Matrix.Rotation(a, 4, "Z")


def beam(B, m, a, b, r, seg=8):
    """cylinder from point a to point b"""
    a, b = V(a), V(b)
    d = b - a
    L = d.length
    q = V((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
    B.cyl(m, tuple((a + b) / 2), r, L, seg, rot=q)


def lathe(B, m, prof, seg=32, loc=(0, 0, 0), rot=None, smooth=True, cap=False):
    """revolve profile [(r,z)...] around local Z"""
    M = Matrix.Translation(loc) @ (rot if rot else Matrix.Identity(4))
    v, f = [], []
    n = len(prof)
    for i in range(seg):
        a = TAU * i / seg
        for r, z in prof:
            v.append(tuple(M @ V((math.cos(a) * r, math.sin(a) * r, z))))
    for i in range(seg):
        i2 = (i + 1) % seg
        for j in range(n - 1):
            f.append((i * n + j, i2 * n + j, i2 * n + j + 1, i * n + j + 1))
    B._add(m, v, f, smooth)


def flame(B, loc, s=1.0):
    fm = mat("flame", (1.0, 0.6, 0.2), 0.5, emit=(1.0, 0.62, 0.22), emit_strength=18)
    core = mat("flame_core", (1.0, 0.9, 0.7), 0.5, emit=(1.0, 0.92, 0.75), emit_strength=30)
    x, y, z = loc
    B.sphere(fm, (x, y, z + 0.012 * s), 0.008 * s, 12, 8, scale=(1, 1, 2.6))
    B.sphere(core, (x, y, z + 0.006 * s), 0.0045 * s, 10, 6, scale=(1, 1, 2.0))


def oil_lamp(B, loc, s=1.0, rot=0.0):
    """terracotta oil lamp: round body with a nozzle and a flame"""
    clay = mat("lamp_clay", (0.42, 0.22, 0.12), 0.85)
    R = Matrix.Translation(loc) @ rotZ(rot)
    lathe(B, clay, [(0.0, 0.0), (0.035 * s, 0.002 * s), (0.045 * s, 0.012 * s), (0.043 * s, 0.022 * s), (0.03 * s, 0.03 * s), (0.012 * s, 0.028 * s), (0.008 * s, 0.024 * s)], 28, rot=R)
    # nozzle
    B.cyl(clay, tuple(R @ V((0.055 * s, 0, 0.018 * s))), 0.011 * s, 0.05 * s, 14, rot=R.to_3x3().to_4x4() @ rotY(math.pi / 2 - 0.15), r2=0.009 * s)
    B.torus(clay, tuple(R @ V((-0.05 * s, 0, 0.022 * s))), 0.012 * s, 0.003 * s, 16, 6, rot=R.to_3x3().to_4x4() @ rotX(math.pi / 2))
    oil = mat("lamp_oil", (0.05, 0.03, 0.01), 0.15)
    B.cyl(oil, tuple(R @ V((0, 0, 0.026 * s))), 0.009 * s, 0.002 * s, 12)
    flame(B, tuple(R @ V((0.08 * s, 0, 0.026 * s))), 2.2 * s)


# ------------------------------------------------------------------ Kepler's desk
def kepler():
    reset()
    B = Builder()
    rnd = random.Random(3)
    woods = [mat(f"kp_wood{i}", c, 0.62) for i, c in enumerate([(0.20, 0.10, 0.045), (0.24, 0.12, 0.05), (0.17, 0.085, 0.04)])]
    floorw = [mat(f"kp_floor{i}", c, 0.7) for i, c in enumerate([(0.16, 0.09, 0.05), (0.19, 0.11, 0.06), (0.14, 0.08, 0.045)])]
    # floor planks
    for i in range(-18, 18):
        x = i * 0.2
        B.box(floorw[rnd.randrange(3)], (x, 0.0, -0.02 + rnd.uniform(-0.002, 0.002)), (0.195, 7, 0.04))
    # back wall with window opening
    plaster = mat("kp_plaster", (0.55, 0.5, 0.42), 0.92)
    stone = mat("kp_stone", (0.42, 0.4, 0.37), 0.9)
    wy = 1.7
    B.box(plaster, (-2.35, wy, 1.6), (3.5, 0.45, 3.2))
    B.box(plaster, (2.35, wy, 1.6), (3.5, 0.45, 3.2))
    B.box(plaster, (0, wy, 0.48), (1.2, 0.45, 0.96))
    B.box(plaster, (0, wy, 2.85), (1.2, 0.45, 0.7))
    # stone window surround + sill
    B.box(stone, (0, wy - 0.25, 0.98), (1.45, 0.16, 0.08))
    for sx in (-0.64, 0.64):
        B.box(stone, (sx, wy - 0.21, 1.75), (0.1, 0.1, 1.6))
    B.box(stone, (0, wy - 0.21, 2.53), (1.38, 0.1, 0.1))
    # window frame + leaded panes (open casement)
    frame = mat("kp_frame", (0.12, 0.07, 0.04), 0.6)
    lead = mat("kp_lead", (0.08, 0.08, 0.09), 0.4, metal=0.8)
    glass = mat("kp_glass", (0.6, 0.7, 0.75), 0.05, alpha=0.25)
    B.box(frame, (0, wy - 0.05, 1.75), (0.06, 0.08, 1.5))
    B.box(frame, (0, wy - 0.05, 1.75), (1.2, 0.08, 0.06))
    # beams on ceiling
    for i in range(-3, 4):
        B.box(woods[2], (i * 0.9, 0.5, 3.2), (0.22, 5, 0.25))
    # desk
    dw = woods[0]
    top_z = 0.78
    B.box(dw, (0, 0.75, top_z), (2.1, 0.95, 0.06))
    B.box(woods[1], (0, 0.75, top_z - 0.06), (1.95, 0.85, 0.1))
    for sx in (-0.95, 0.95):
        for sy in (0.37, 1.13):
            prof = [(0.045, 0), (0.05, 0.05), (0.035, 0.1), (0.035, 0.25), (0.055, 0.32), (0.04, 0.4), (0.032, 0.55), (0.05, 0.62), (0.045, 0.72)]
            lathe(B, woods[1], prof, 16, loc=(sx, sy, 0))
    B.box(woods[1], (0, 0.75, 0.12), (1.9, 0.05, 0.05))
    # items on desk ---------------------------------------
    T = top_z + 0.03
    # parchment sheets with an orbit ellipse + writing
    parch = mat("kp_parchment", (0.78, 0.68, 0.5), 0.85)
    ink = mat("kp_ink", (0.04, 0.03, 0.02), 0.4)
    for k, (px, py, pr) in enumerate([(-0.15, 0.62, 0.12), (0.05, 0.68, -0.18), (-0.35, 0.8, 0.35)]):
        B.box(parch, (px, py, T + 0.001 + k * 0.0012), (0.42, 0.3, 0.001), pr)
    # ellipse on top sheet (k=2 drawn on sheet 1)
    cx, cy, rr = 0.05, 0.68, -0.18
    Rp = Matrix.Translation((cx, cy, T + 0.0045)) @ rotZ(rr)
    a, b = 0.13, 0.09
    for i in range(90):
        t = TAU * i / 90
        p = V((math.cos(t) * a, math.sin(t) * b, 0))
        tg = V((-math.sin(t) * a, math.cos(t) * b, 0))
        B.box(ink, tuple(Rp @ p), (tg.length * TAU / 90 * 1.1, 0.0016, 0.0006), rot=Rp.to_3x3().to_4x4() @ rotZ(math.atan2(tg.y, tg.x)))
    foc = math.sqrt(a * a - b * b)
    B.cyl(ink, tuple(Rp @ V((foc, 0, 0))), 0.008, 0.0008, 16)
    B.cyl(ink, tuple(Rp @ V((-a, 0, 0))), 0.004, 0.0008, 12)
    for line_i in range(6):
        y = -0.13 + line_i * 0.012
        x = -0.19
        while x < 0.19:
            w = rnd.uniform(0.006, 0.025)
            if -0.14 < x < 0.14 and abs(y) < 0.1:
                x += w + 0.006
                continue
            B.box(ink, tuple(Rp @ V((x + w / 2, y, 0))), (w, 0.0018, 0.0005), rot=Rp.to_3x3().to_4x4())
            x += w + 0.006
    # books
    leathers = [mat(f"kp_leather{i}", c, 0.55) for i, c in enumerate([(0.25, 0.06, 0.04), (0.08, 0.14, 0.09), (0.3, 0.17, 0.07), (0.12, 0.07, 0.04)])]
    pages = mat("kp_pages", (0.8, 0.74, 0.6), 0.9)
    z = T
    for k in range(4):
        w, d, h = rnd.uniform(0.28, 0.36), rnd.uniform(0.2, 0.25), rnd.uniform(0.04, 0.07)
        r = rnd.uniform(-0.25, 0.25)
        B.box(leathers[k], (0.72, 0.95, z + h / 2), (w, d, h), r)
        B.box(pages, (0.72 + 0.006, 0.95, z + h / 2), (w - 0.02, d + 0.004, h - 0.012), r)
        z += h
    # open book lying flat
    B.box(leathers[0], (-0.7, 0.62, T + 0.008), (0.5, 0.33, 0.012), 0.12)
    for side in (-1, 1):
        for k in range(5):
            B.box(pages, tuple(V((-0.7, 0.62, T + 0.018 + k * 0.004)) + V((side * 0.12 * math.cos(0.12), side * 0.12 * math.sin(0.12), 0))), (0.23, 0.31, 0.004), 0.12)
    # candle in brass holder
    brass = mat("kp_brass", (0.85, 0.62, 0.3), 0.28, metal=1.0)
    wax = mat("kp_wax", (0.88, 0.82, 0.68), 0.55)
    cxp, cyp = 0.35, 0.55
    lathe(B, brass, [(0.0, 0), (0.08, 0.0), (0.085, 0.008), (0.07, 0.015), (0.02, 0.02), (0.015, 0.06), (0.025, 0.07), (0.032, 0.085), (0.025, 0.09)], 32, loc=(cxp, cyp, T))
    B.cyl(wax, (cxp, cyp, T + 0.09 + 0.07), 0.021, 0.14, 20)
    B.sphere(wax, (cxp + 0.018, cyp, T + 0.2), 0.006, 8, 6, scale=(1, 1, 2.5))
    B.cyl(ink, (cxp, cyp, T + 0.235), 0.0015, 0.012, 6)
    flame(B, (cxp, cyp, T + 0.238), 2.6)
    # inkwell + quill
    lathe(B, mat("kp_inkwell", (0.02, 0.03, 0.04), 0.1, metal=0.2), [(0, 0), (0.035, 0), (0.04, 0.03), (0.03, 0.05), (0.015, 0.055), (0.012, 0.065)], 24, loc=(0.32, 0.9, T))
    feather = mat("kp_feather", (0.85, 0.83, 0.78), 0.8)
    Rq = Matrix.Translation((0.3, 0.9, T + 0.06)) @ rotZ(0.6) @ rotY(-0.85)
    B.cyl(feather, tuple(Rq @ V((0, 0, 0.13))), 0.0018, 0.26, 6, rot=Rq.to_3x3().to_4x4())
    B.sphere(feather, tuple(Rq @ V((0, 0, 0.17))), 0.02, 12, 8, scale=(0.2, 1, 5.5))
    # armillary sphere on stand
    ax, ay = -0.55, 1.0
    lathe(B, brass, [(0, 0), (0.08, 0), (0.08, 0.012), (0.03, 0.03), (0.012, 0.05), (0.012, 0.16), (0.02, 0.17)], 32, loc=(ax, ay, T))
    c0 = V((ax, ay, T + 0.29))
    for rot in [Matrix.Identity(4), rotX(math.pi / 2), rotY(math.pi / 2), rotX(math.radians(66.5)), rotX(math.pi / 2) @ rotY(0.6)]:
        B.torus(brass, tuple(c0), 0.12, 0.004, 64, 8, rot=rot)
    B.torus(brass, tuple(c0), 0.125, 0.008, 64, 8, rot=rotX(math.radians(66.5)) @ Matrix.Identity(4))
    B.sphere(mat("kp_earthball", (0.2, 0.35, 0.5), 0.4), tuple(c0), 0.025, 20, 14)
    beam(B, brass, c0 - V((0, 0, 0.135)), c0 + V((0, 0, 0.135)), 0.002)
    # telescope on tripod by the window (floor)
    tx, ty = 1.25, 1.2
    legs_top = V((tx, ty, 1.05))
    for k in range(3):
        a_ = TAU * k / 3 + 0.3
        beam(B, woods[1], legs_top, V((tx + math.cos(a_) * 0.35, ty + math.sin(a_) * 0.35, 0.0)), 0.018)
    B.sphere(brass, tuple(legs_top), 0.035, 16, 10)
    Rt = Matrix.Translation(legs_top + V((0, 0, 0.05))) @ rotZ(1.9) @ rotY(math.radians(62))
    tube = mat("kp_tube", (0.22, 0.12, 0.06), 0.45)
    B.cyl(tube, tuple(Rt @ V((0, 0, 0.1))), 0.032, 0.9, 24, rot=Rt.to_3x3().to_4x4(), r2=0.045)
    for zz in (-0.33, -0.05, 0.25, 0.53):
        r = 0.034 + (zz + 0.35) / 0.9 * 0.013
        B.cyl(brass, tuple(Rt @ V((0, 0, zz))), r + 0.004, 0.025, 24, rot=Rt.to_3x3().to_4x4())
    B.cyl(brass, tuple(Rt @ V((0, 0, -0.4))), 0.022, 0.12, 20, rot=Rt.to_3x3().to_4x4())
    B.cyl(mat("kp_lens", (0.3, 0.4, 0.45), 0.02, metal=0.5), tuple(Rt @ V((0, 0, 0.555))), 0.04, 0.004, 24, rot=Rt.to_3x3().to_4x4())
    # celestial globe on small stand (floor, left)
    gx, gy = -1.45, 1.15
    lathe(B, woods[2], [(0, 0), (0.18, 0), (0.18, 0.03), (0.05, 0.06), (0.04, 0.5), (0.07, 0.55)], 24, loc=(gx, gy, 0))
    B.sphere(mat("kp_globe", (0.12, 0.16, 0.3), 0.5), (gx, gy, 0.78), 0.2, 40, 28)
    B.torus(brass, (gx, gy, 0.78), 0.225, 0.007, 64, 8, rot=rotX(math.pi / 2) @ rotY(0.4))
    B.torus(woods[0], (gx, gy, 0.72), 0.24, 0.015, 64, 8)
    gold = mat("kp_gold_dots", (1.0, 0.8, 0.35), 0.3, metal=1.0)
    for i in range(80):
        d = V((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
        B.sphere(gold, tuple(V((gx, gy, 0.78)) + d * 0.201), 0.004, 6, 4)
    fin(B, "kp_", 4.0)
    export(os.path.join(OUT, "sob_b_kepler.glb"))


# ------------------------------------------------------------------ Babylonian clay tablet with cuneiform
def tablet():
    reset()
    rnd = random.Random(11)
    A, Bh, C = 0.05, 0.034, 0.014  # half sizes (m)
    P = 5.0

    def surf(d):
        x, y, z = d
        n = (abs(x) ** P + abs(y) ** P + abs(z) ** P) ** (1 / P)
        return V((x / n * A, y / n * Bh, z / n * C))

    # ---- wedge marks (cuneiform) on the obverse
    wedges = []  # (x, y, angle, length, headw, depth)
    rows_y = []
    y = Bh * 0.78
    while y > -Bh * 0.8:
        rows_y.append(y)
        y -= 0.0082
    for ry in rows_y:
        x = -A * 0.84
        while x < A * 0.84:
            kind = rnd.random()
            sw = 0.0
            if kind < 0.45:  # vertical wedges
                n = rnd.randint(1, 3)
                for k in range(n):
                    wedges.append((x + k * 0.0022, ry + 0.003, -math.pi / 2, 0.006, 0.0022, 0.0012))
                sw = n * 0.0022 + 0.0016
            elif kind < 0.75:  # horizontal (+ maybe stacked)
                n = rnd.randint(1, 2)
                for k in range(n):
                    wedges.append((x, ry + 0.0014 - k * 0.0028, 0.0, 0.0058, 0.0022, 0.0012))
                sw = 0.0068
            elif kind < 0.9:  # winkelhaken
                n = rnd.randint(1, 3)
                for k in range(n):
                    wedges.append((x + k * 0.0025, ry + 0.0006, -math.pi / 4, 0.0025, 0.0024, 0.0013))
                sw = n * 0.0025 + 0.0014
            else:  # diagonal
                wedges.append((x, ry + 0.003, -math.pi / 3.2, 0.0068, 0.002, 0.0011))
                sw = 0.0046
            x += sw + rnd.uniform(0.0011, 0.0026)
            if rnd.random() < 0.08:
                x += 0.004  # word gap
    cell = 0.006
    grid = {}
    for w in wedges:
        gx, gy = int(math.floor(w[0] / cell)), int(math.floor(w[1] / cell))
        for i in range(-2, 3):
            for j in range(-2, 3):
                grid.setdefault((gx + i, gy + j), []).append(w)

    def depth(x, y):
        dd = 0.0
        # ruled lines between rows
        for ry in rows_y:
            if abs(y - (ry - 0.0045)) < 0.0003 and abs(x) < A * 0.88:
                dd = max(dd, 0.0003)
        for (wx, wy, ang, L, hw, D) in grid.get((int(math.floor(x / cell)), int(math.floor(y / cell))), []):
            ca, sa = math.cos(ang), math.sin(ang)
            u = (x - wx) * ca + (y - wy) * sa
            v = -(x - wx) * sa + (y - wy) * ca
            if u < -0.0002 or u > L:
                continue
            # triangular head (first 40%) then thin tail
            hl = L * 0.42
            if u < hl:
                half = hw / 2 * (1 - max(u, 0) / hl) + 0.00018
                if abs(v) < half:
                    k = 1 - abs(v) / half
                    dd = max(dd, D * min(1, k * 2.2) * (1 - max(u, 0) / L * 0.6))
            else:
                if abs(v) < 0.0004:
                    k = 1 - abs(v) / 0.0004
                    dd = max(dd, D * 0.45 * k * (1 - (u - hl) / (L - hl)) ** 0.6)
        return dd

    # body: rounded superellipsoid
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=28, use_grid_fill=True)
    off = V((3.1, 7.7, 1.3))
    for v in bm.verts:
        p = surf(v.co)
        nn = noise.noise(p * 140 + off) * 0.0007 + noise.noise(p * 600 + off) * 0.00015
        p = p + p.normalized() * nn
        v.co = p
    me = bpy.data.meshes.new("tb_body")
    bm.to_mesh(me)
    bm.free()
    for pl in me.polygons:
        pl.use_smooth = True
    clay = mat("tb_clay", (0.52, 0.38, 0.25), 0.9)
    me.materials.append(clay)
    ob = bpy.data.objects.new("tb_body", me)
    bpy.context.collection.objects.link(ob)
    box_uv(ob, 20)
    # inscribed obverse grid, following the top surface
    NX, NY = 420, 290
    xs = [-A * 0.9 + 2 * A * 0.9 * i / (NX - 1) for i in range(NX)]
    ys = [-Bh * 0.88 + 2 * Bh * 0.88 * j / (NY - 1) for j in range(NY)]
    verts, faces = [], []

    def topz(x, y):
        s = 1 - abs(x / A) ** P - abs(y / Bh) ** P
        return C * max(s, 0) ** (1 / P)

    for j, yy in enumerate(ys):
        for i, xx in enumerate(xs):
            z = topz(xx, yy) + 0.00006
            pz = V((xx, yy, z))
            z += noise.noise(pz * 140 + off) * 0.0007 * (z / pz.length) + noise.noise(pz * 600 + off) * 0.00015 * (z / pz.length)
            verts.append((xx, yy, z - depth(xx, yy)))
    for j in range(NY - 1):
        for i in range(NX - 1):
            a_ = j * NX + i
            faces.append((a_, a_ + 1, a_ + NX + 1, a_ + NX))
    me2 = bpy.data.meshes.new("tb_face")
    me2.from_pydata(verts, [], faces)
    for pl in me2.polygons:
        pl.use_smooth = True
    me2.materials.append(clay)
    o2 = bpy.data.objects.new("tb_face", me2)
    bpy.context.collection.objects.link(o2)
    box_uv(o2, 20)
    # bench + reed mat + lamp
    B = Builder()
    brick = [mat(f"tb_mudbrick{i}", c, 0.95) for i, c in enumerate([(0.42, 0.31, 0.2), (0.46, 0.34, 0.22), (0.38, 0.28, 0.18)])]
    mortar = mat("tb_mortar", (0.33, 0.25, 0.17), 0.97)
    bz = -C - 0.0  # tablet bottom touches bench top at z=-C
    B.box(mortar, (0, 0.05, bz - 0.2), (1.2, 0.6, 0.398))
    for row in range(5):
        for k in range(-4, 5):
            off_ = 0.07 if row % 2 else 0
            B.box(brick[rnd.randrange(3)], (k * 0.14 + off_, -0.252, bz - 0.04 - row * 0.08), (0.13, 0.01, 0.07))
    # bench top bricks
    for i in range(-4, 4):
        for j in range(-2, 3):
            B.box(brick[rnd.randrange(3)], (i * 0.15 + 0.075, j * 0.12 + 0.05, bz - 0.006), (0.145, 0.115, 0.012))
    # wall behind
    for row in range(16):
        for k in range(-6, 7):
            off_ = 0.08 if row % 2 else 0
            B.box(brick[rnd.randrange(3)], (k * 0.16 + off_, 0.42, bz + 0.04 + row * 0.08), (0.155, 0.1, 0.075))
    B.box(mortar, (0, 0.44, bz + 0.65), (2.2, 0.08, 1.3))
    # reed mat under the tablet
    reed = mat("tb_reed", (0.55, 0.45, 0.25), 0.85)
    reed2 = mat("tb_reed2", (0.45, 0.36, 0.2), 0.85)
    for i in range(95):
        B.cyl(reed if (i // 2) % 2 else reed2, (-0.15 + i * 0.0032, 0.0, bz + 0.0015), 0.0015, 0.26, 8, rot=rotX(math.pi / 2))
    for yy in (-0.09, 0.0, 0.09):
        B.cyl(mat("tb_twine", (0.3, 0.22, 0.12), 0.9), (0.0, yy, bz + 0.0031), 0.0009, 0.31, 6, rot=rotY(math.pi / 2))
    # second, broken tablet fragment and stylus
    B.sphere(clay, (-0.12, 0.13, bz + 0.008), 0.035, 18, 12, scale=(1, 0.7, 0.28))
    stylus = mat("tb_stylus", (0.35, 0.3, 0.18), 0.7)
    Rs = Matrix.Translation((0.085, -0.04, bz + 0.005)) @ rotZ(0.5) @ rotY(math.pi / 2)
    B.cyl(stylus, tuple(Rs.translation), 0.0035, 0.16, 10, rot=Rs.to_3x3().to_4x4())
    oil_lamp(B, (0.17, 0.12, bz), 1.0, rot=2.6)
    fin(B, "tb_", 10)
    export(os.path.join(OUT, "sob_b_tablet.glb"))


# ------------------------------------------------------------------ Han-dynasty observatory
def han():
    reset()
    B = Builder()
    rnd = random.Random(5)
    earth = [mat(f"hn_earth{i}", c, 0.95) for i, c in enumerate([(0.42, 0.33, 0.22), (0.38, 0.3, 0.2)])]
    pave = mat("hn_pave", (0.3, 0.29, 0.28), 0.85)
    # courtyard ground
    B.box(earth[1], (0, 0, -0.05), (120, 120, 0.1))
    # stepped rammed-earth platform (layers)
    for k, (s, h) in enumerate([(18, 1.2), (15, 1.2), (12.5, 1.1)]):
        z0 = sum(x[1] for x in [(18, 1.2), (15, 1.2), (12.5, 1.1)][:k])
        for layer in range(int(h / 0.15)):
            B.box(earth[layer % 2], (0, 0, z0 + layer * 0.15 + 0.075), (s - layer * 0.02, s - layer * 0.02, 0.15))
    top = 3.5
    # stairs on the front (-Y)
    for i in range(23):
        B.box(pave, (0, -9 + i * 0.13 * 2.1, i * 0.152 + 0.076), (2.6, 0.3, 0.152))
    # paving on top
    for i in range(-6, 6):
        for j in range(-6, 6):
            B.box(pave, (i + 0.5, j + 0.5, top + 0.03), (0.97, 0.97, 0.06))
    # balustrade posts
    red = mat("hn_red", (0.45, 0.06, 0.04), 0.55)
    for i in range(-6, 7):
        for (x, y) in [(i, -6.1), (i, 6.1), (-6.1, i), (6.1, i)]:
            B.box(red, (x, y, top + 0.45), (0.12, 0.12, 0.8))
    for (x, y, w, d) in [(0, -6.1, 12.2, 0.08), (0, 6.1, 12.2, 0.08), (-6.1, 0, 0.08, 12.2), (6.1, 0, 0.08, 12.2)]:
        if y == -6.1:
            B.box(red, (-3.8, y, top + 0.75), (4.6, d, 0.08))
            B.box(red, (3.8, y, top + 0.75), (4.6, d, 0.08))
        else:
            B.box(red, (x, y, top + 0.75), (w, d, 0.08))
    # bronze armillary sphere
    bronze = mat("hn_bronze", (0.42, 0.3, 0.15), 0.35, metal=0.9)
    patina = mat("hn_patina", (0.2, 0.36, 0.3), 0.6, metal=0.3)
    c = V((0, -1.5, top + 2.3))
    R0 = 1.25
    # base: cross beams + 4 posts with ring
    for a_ in (0, math.pi / 2):
        B.box(bronze, (c.x, c.y, top + 0.15), (3.2, 0.22, 0.2), a_)
    for k in range(4):
        a_ = TAU * k / 4 + math.pi / 4
        p = V((c.x + math.cos(a_) * 1.15, c.y + math.sin(a_) * 1.15, top))
        B.cyl(bronze, tuple(p + V((0, 0, 0.6))), 0.09, 1.2, 16, r2=0.07)
        B.sphere(patina, tuple(p + V((0, 0, 1.22))), 0.12, 16, 10)
    B.torus(bronze, tuple(c - V((0, 0, 1.05))), 1.32, 0.06, 96, 10)
    B.torus(bronze, tuple(c), R0 + 0.15, 0.05, 128, 10)  # horizon ring
    B.torus(bronze, tuple(c), R0 + 0.1, 0.05, 128, 10, rot=rotX(math.pi / 2))  # meridian
    lat = math.radians(34)  # Chang'an
    pol = rotX(math.pi / 2 - lat)
    B.torus(bronze, tuple(c), R0, 0.04, 128, 10, rot=pol)  # equator
    B.torus(bronze, tuple(c), R0 - 0.06, 0.035, 128, 10, rot=pol @ rotY(math.pi / 2))  # hour circle
    B.torus(patina, tuple(c), R0 - 0.02, 0.03, 128, 10, rot=pol @ rotX(math.radians(24)))  # ecliptic
    # graduation ticks on equator
    for i in range(72):
        a_ = TAU * i / 72
        p = pol @ V((math.cos(a_) * (R0 + 0.035), math.sin(a_) * (R0 + 0.035), 0))
        B.box(patina, tuple(c + p), (0.02, 0.02, 0.02))
    # sighting tube along polar axis
    ax_ = pol @ V((0, 0, 1))
    beam(B, bronze, c - ax_ * (R0 - 0.1), c + ax_ * (R0 - 0.1), 0.05, 16)
    beam(B, bronze, c - V((0, 0, 1.05)), c - V((0, 0, R0 + 0.1)), 0.08, 12)
    # gnomon + water clock vessel
    B.box(bronze, (3.5, 2.0, top + 1.6), (0.2, 0.2, 3.2))
    B.box(pave, (3.5, 0.2, top + 0.08), (0.5, 3.6, 0.1))
    lathe(B, bronze, [(0, 0), (0.35, 0), (0.42, 0.5), (0.45, 0.62), (0.4, 0.64)], 24, loc=(-3.5, 2.5, top))
    # pavilion behind (north)
    py = 3.6
    for i in (-2.4, -0.8, 0.8, 2.4):
        for j in (-1.2, 1.2):
            B.cyl(red, (i, py + j, top + 1.6), 0.14, 3.2, 16)
            B.cyl(pave, (i, py + j, top + 0.08), 0.24, 0.16, 16)
    B.box(red, (0, py - 1.2, top + 3.25), (5.6, 0.25, 0.3))
    B.box(red, (0, py + 1.2, top + 3.25), (5.6, 0.25, 0.3))
    gold = mat("hn_gilt", (0.7, 0.5, 0.15), 0.35, metal=1.0)
    for i in range(-11, 12):
        B.box(gold if i % 3 == 0 else red, (i * 0.26, py - 1.33, top + 3.45), (0.12, 0.3, 0.12))
    # curved hip roof with upturned eaves
    tile = mat("hn_tile", (0.12, 0.13, 0.14), 0.45)
    hx, hy, base = 4.0, 2.6, top + 3.5
    N = 60
    vv, ff = [], []
    for j in range(N + 1):
        for i in range(N + 1):
            u, v = -1 + 2 * i / N, -1 + 2 * j / N
            m_ = max(abs(u), abs(v))
            corner = (abs(u) * abs(v)) ** 2
            h = 2.2 * (1 - m_) ** 1.35 + 0.0
            h += 0.55 * corner * m_ ** 6
            vv.append((u * hx, py + v * hy, base + h))
    for j in range(N):
        for i in range(N):
            a_ = j * (N + 1) + i
            ff.append((a_, a_ + 1, a_ + N + 2, a_ + N + 1))
    B._add(tile, vv, ff, True)
    # tile ridges down the slopes (front and back)
    ridge = mat("hn_ridge", (0.08, 0.085, 0.09), 0.4)
    for side in (-1, 1):
        for k in range(-14, 15):
            u = k / 15
            pts = []
            for s in range(12):
                v = side * (abs(u) + (1 - abs(u)) * s / 11) if abs(u) < 1 else side
                v = side * (s / 11)
                m_ = max(abs(u), abs(v))
                corner = (abs(u) * abs(v)) ** 2
                h = 2.2 * (1 - m_) ** 1.35 + 0.55 * corner * m_ ** 6
                if abs(v) >= abs(u) - 1e-6:
                    pts.append(V((u * hx, py + v * hy, base + h + 0.04)))
            for p0, p1 in zip(pts[:-1], pts[1:]):
                beam(B, ridge, p0, p1, 0.035, 6)
    beam(B, ridge, V((-hx * 0.0, py, base + 2.25)), V((hx * 0.0, py, base + 2.25)), 0.1)
    # main ridge along x (top)
    beam(B, ridge, V((-0.6, py, base + 2.0)), V((0.6, py, base + 2.0)), 0.12, 10)
    for sx in (-1, 1):
        B.sphere(ridge, (sx * 0.7, py, base + 2.1), 0.18, 12, 8, scale=(1, 0.6, 1.4))
    # bronze lamps on stands with flames (scaled up)
    for (x, y) in [(-4.8, -4.8), (4.8, -4.8)]:
        lathe(B, bronze, [(0, 0), (0.3, 0), (0.3, 0.05), (0.06, 0.15), (0.05, 1.3), (0.25, 1.35), (0.3, 1.45), (0.2, 1.47)], 24, loc=(x, y, top))
        fm = mat("hn_flame", (1.0, 0.6, 0.2), 0.5, emit=(1.0, 0.6, 0.22), emit_strength=20)
        B.sphere(fm, (x, y, top + 1.6), 0.09, 12, 8, scale=(1, 1, 2.2))
    fin(B, "hn_", 0.5)
    export(os.path.join(OUT, "sob_b_han.glb"))


def slips():
    """Han bamboo slip document on a low table + ink stone, brush, lamp"""
    reset()
    B = Builder()
    rnd = random.Random(8)
    wood = mat("sl_table", (0.16, 0.06, 0.03), 0.4)
    lacq = mat("sl_lacquer_red", (0.4, 0.04, 0.03), 0.3)
    # low lacquered table
    B.box(wood, (0, 0, 0.32), (1.3, 0.7, 0.04))
    B.box(lacq, (0, 0, 0.343), (1.24, 0.64, 0.006))
    for sx in (-0.6, 0.6):
        B.box(wood, (sx, 0, 0.15), (0.06, 0.6, 0.3))
    # floor mat
    matm = [mat("sl_mat1", (0.45, 0.38, 0.22), 0.9), mat("sl_mat2", (0.4, 0.33, 0.19), 0.9)]
    for i in range(-40, 40):
        B.box(matm[i % 2], (i * 0.05, 0, 0.003), (0.05, 3, 0.006))
    T = 0.346
    bam = [mat(f"sl_bamboo{i}", c, 0.55) for i, c in enumerate([(0.62, 0.5, 0.28), (0.58, 0.46, 0.25), (0.66, 0.54, 0.31)])]
    ink = mat("sl_ink", (0.02, 0.02, 0.02), 0.5)
    cord = mat("sl_cord", (0.3, 0.22, 0.12), 0.9)
    L, Wd, Th = 0.23, 0.011, 0.0025
    n_flat = 22
    # flat slips laid side by side (long axis along y), then rolled bundle on the right
    for k in range(n_flat):
        x = -0.32 + k * (Wd + 0.0012)
        B.box(bam[k % 3], (x, 0, T + Th / 2), (Wd, L, Th))
        y = L / 2 - 0.012
        while y > -L / 2 + 0.012:
            h = rnd.uniform(0.003, 0.008)
            # strokes making a character
            for s in range(rnd.randint(2, 4)):
                if rnd.random() < 0.5:
                    B.box(ink, (x + rnd.uniform(-0.002, 0.002), y - rnd.uniform(0, h), T + Th + 0.0002), (rnd.uniform(0.004, 0.007), 0.0007, 0.0003))
                else:
                    B.box(ink, (x + rnd.uniform(-0.003, 0.003), y - h / 2, T + Th + 0.0002), (0.0007, h, 0.0003))
            y -= h + 0.004
    # rolled bundle
    xr = -0.32 + n_flat * (Wd + 0.0012) + 0.03
    Rr = 0.036
    for layer, rr_ in enumerate((0.034, 0.022, 0.011)):
        n_ = max(5, int(TAU * rr_ / (Wd + 0.001)))
        for k in range(n_):
            a_ = TAU * k / n_ + layer * 0.3
            x = xr + 0.02 + math.sin(a_) * rr_
            z = T + Rr + Th / 2 - math.cos(a_) * rr_
            B.box(bam[(k + layer) % 3], (x, 0, z), (Wd, L, Th), rot=rotY(a_))
    # binding cords across
    for yy in (-0.06, 0.07):
        beam(B, cord, V((-0.33, yy, T + Th + 0.0008)), V((xr - 0.01, yy, T + Th + 0.0008)), 0.0012, 6)
        B.torus(cord, (xr + 0.02, yy, T + Rr * 0.9), 0.04, 0.0015, 32, 6, rot=rotY(math.pi / 2) @ rotX(math.pi / 2))
    # ink stone
    stone = mat("sl_inkstone", (0.08, 0.08, 0.09), 0.35)
    B.box(stone, (0.36, -0.15, T + 0.012), (0.16, 0.11, 0.024))
    B.cyl(mat("sl_inkpool", (0.0, 0.0, 0.0), 0.05), (0.36, -0.13, T + 0.0245), 0.035, 0.001, 20)
    # brush on rest
    Rb = Matrix.Translation((0.36, 0.08, T + 0.03)) @ rotZ(0.3) @ rotY(math.pi / 2)
    B.cyl(mat("sl_brush", (0.15, 0.25, 0.08), 0.5), tuple(Rb.translation), 0.004, 0.2, 10, rot=Rb.to_3x3().to_4x4())
    B.cyl(ink, tuple(Rb @ V((0, 0, 0.115))), 0.005, 0.03, 10, rot=Rb.to_3x3().to_4x4(), r2=0.0005)
    B.box(stone, (0.36, 0.1, T + 0.012), (0.03, 0.06, 0.024))
    B.box(stone, (0.38, 0.04, T + 0.012), (0.03, 0.06, 0.024))
    # bronze lamp
    bronze = mat("sl_bronze", (0.42, 0.3, 0.15), 0.35, metal=0.9)
    lathe(B, bronze, [(0, 0), (0.06, 0), (0.06, 0.01), (0.012, 0.03), (0.01, 0.22), (0.05, 0.23), (0.06, 0.25), (0.04, 0.255)], 24, loc=(0.5, 0.18, T))
    flame(B, (0.5, 0.18, T + 0.255), 2.2)
    fin(B, "sl_", 10)
    export(os.path.join(OUT, "sob_b_slips.glb"))


# ------------------------------------------------------------------ Ancient town on a hill (Bethlehem-like) + palms
def hillz(x, y):
    d = math.hypot(x, y - 10)
    return 9.0 * math.exp(-(d / 55) ** 2) + 1.2 * noise.noise(V((x * 0.03, y * 0.03, 0.5))) + 0.4 * noise.noise(V((x * 0.1, y * 0.1, 2.5)))


def palm(B, base, h, rnd):
    trunk = mat("tw_palm_trunk", (0.25, 0.19, 0.13), 0.9)
    frond = mat("tw_palm_frond", (0.09, 0.16, 0.06), 0.8)
    lean = V((rnd.uniform(-0.15, 0.15), rnd.uniform(-0.15, 0.15), 1)).normalized()
    p = V(base)
    seg = 10
    for i in range(seg):
        q = p + (lean + V((0, 0, 0)) * 0) * (h / seg) + V((lean.x, lean.y, 0)) * (i * 0.02)
        beam(B, trunk, p, q, 0.16 - i * 0.006, 8)
        B.torus(trunk, tuple(q), 0.15 - i * 0.006, 0.025, 12, 5)
        p = q
    top = p
    for k in range(14):
        a_ = TAU * k / 14 + rnd.uniform(-0.2, 0.2)
        L = rnd.uniform(2.2, 3.2)
        droop = rnd.uniform(0.6, 1.2)
        prev = top
        dirv = V((math.cos(a_), math.sin(a_), 0))
        pts = []
        for s in range(9):
            t = s / 8
            pts.append(top + dirv * L * t + V((0, 0, 0.9 * t - droop * t * t * 1.6)))
        side = V((-dirv.y, dirv.x, 0))
        vv, ff = [], []
        for s, pt in enumerate(pts):
            w = 0.45 * math.sin(math.pi * min(1, s / 8 * 1.1 + 0.05))
            vv += [tuple(pt - side * w - V((0, 0, 0.12 * w))), tuple(pt), tuple(pt + side * w - V((0, 0, 0.12 * w)))]
        for s in range(8):
            a0 = s * 3
            ff += [(a0, a0 + 3, a0 + 4, a0 + 1), (a0 + 1, a0 + 4, a0 + 5, a0 + 2)]
        B._add(frond, vv, ff, True)
    B.sphere(trunk, tuple(top), 0.28, 10, 8)


def olive(B, base, rnd):
    trunk = mat("tw_olive_trunk", (0.22, 0.18, 0.13), 0.9)
    leaf = mat("tw_olive_leaf", (0.16, 0.2, 0.12), 0.85)
    b = V(base)
    beam(B, trunk, b, b + V((0.2, 0.1, 1.4)), 0.16, 8)
    for k in range(7):
        c = b + V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), 1.9 + rnd.uniform(-0.3, 0.5)))
        B.sphere(leaf, tuple(c), rnd.uniform(0.7, 1.1), 10, 8, scale=(1, 1, 0.75))


def stone_house(B, x, y, z, w, d, h, rot, rnd, stones, lit_p=0.5, dome=False):
    R = Matrix.Translation((x, y, z)) @ rotZ(rot)
    T = lambda p: tuple(R @ V(p))
    Rm = R.to_3x3().to_4x4()
    s = rnd.choice(stones)
    B.box(s, T((0, 0, h / 2 - 1.5)), (w, d, h + 3), rot=Rm)
    # stone course lines (slight protruding bands)
    band = mat("tw_band", (0.55, 0.5, 0.42), 0.9)
    B.box(band, T((0, 0, h - 0.05)), (w + 0.06, d + 0.06, 0.1), rot=Rm)
    # roof parapet
    for (px, py, pw, pd) in [(0, -d / 2 + 0.1, w, 0.2), (0, d / 2 - 0.1, w, 0.2), (-w / 2 + 0.1, 0, 0.2, d), (w / 2 - 0.1, 0, 0.2, d)]:
        B.box(s, T((px, py, h + 0.3)), (pw, pd, 0.5), rot=Rm)
    roof = mat("tw_roof", (0.5, 0.45, 0.38), 0.95)
    B.box(roof, T((0, 0, h + 0.06)), (w - 0.3, d - 0.3, 0.06), rot=Rm)
    if dome:
        B.sphere(mat("tw_dome", (0.62, 0.57, 0.48), 0.9), T((0, 0, h + 0.05)), min(w, d) * 0.32, 20, 12, scale=(1, 1, 0.8))
    door = mat("tw_door", (0.14, 0.09, 0.05), 0.7)
    dark = mat("tw_dark", (0.02, 0.02, 0.02), 1.0)
    lit = mat("tw_window_lit", (1.0, 0.6, 0.25), 0.5, emit=(1.0, 0.55, 0.2), emit_strength=5.0)
    # arched door
    B.box(door, T((rnd.uniform(-w / 4, w / 4), -d / 2 - 0.02, 0.95)), (0.95, 0.06, 1.9), rot=Rm)
    # small windows
    nw = max(1, int(w / 2.2))
    for i in range(nw):
        wx = -w / 2 + (i + 0.5) * w / nw
        wz = h * 0.68
        m = lit if rnd.random() < lit_p else dark
        B.box(m, T((wx, -d / 2 - 0.02, wz)), (0.45, 0.06, 0.6), rot=Rm)
        B.box(band, T((wx, -d / 2 - 0.05, wz - 0.33)), (0.6, 0.1, 0.07), rot=Rm)
    if rnd.random() < 0.4:
        m = lit if rnd.random() < lit_p else dark
        B.box(m, T((w / 2 + 0.02, 0, h * 0.62)), (0.06, 0.45, 0.6), rot=Rm)
    # exterior stair to roof
    if rnd.random() < 0.35:
        for k in range(10):
            B.box(s, T((w / 2 + 0.45, -d / 2 + 0.3 + k * 0.28, k * h / 10 + h / 20 - 0.3)), (0.8, 0.3, h / 10 + 0.6), rot=Rm)
    # rooftop clutter: jars, mats, a small booth
    jar = mat("tw_jar", (0.45, 0.25, 0.14), 0.8)
    for k in range(rnd.randint(0, 3)):
        B.sphere(jar, T((rnd.uniform(-w / 3, w / 3), rnd.uniform(-d / 3, d / 3), h + 0.35)), 0.25, 12, 8, scale=(1, 1, 1.3))
    if rnd.random() < 0.3:
        B.box(rnd.choice(stones), T((w / 4, d / 4, h + 0.8)), (w * 0.35, d * 0.35, 1.6), rot=Rm)


def town():
    reset()
    B = Builder()
    rnd = random.Random(21)
    stones = [mat(f"tw_stone{i}", c, 0.92) for i, c in enumerate([(0.62, 0.56, 0.45), (0.56, 0.5, 0.4), (0.68, 0.62, 0.5), (0.5, 0.46, 0.38)])]
    # ground grid
    N = 160
    S = 220
    gm = mat("tw_ground", (0.36, 0.31, 0.24), 1.0)
    vv, ff = [], []
    for j in range(N + 1):
        for i in range(N + 1):
            x, y = -S / 2 + S * i / N, -S / 2 + S * j / N + 40
            vv.append((x, y, hillz(x, y)))
    for j in range(N):
        for i in range(N):
            a_ = j * (N + 1) + i
            ff.append((a_, a_ + 1, a_ + N + 2, a_ + N + 1))
    B._add(gm, vv, ff, True)
    # houses clustered on the hill, rough streets
    placed = []
    for k in range(260):
        x = rnd.gauss(0, 26)
        y = 10 + rnd.gauss(0, 20)
        if abs(x) < 3.5 and y < 0:  # keep a lane open toward camera
            continue
        w, d = rnd.uniform(3.5, 7), rnd.uniform(3.5, 6.5)
        ok = all(math.hypot(x - px, y - py) > (w + pw) * 0.55 for px, py, pw in placed)
        if not ok:
            continue
        placed.append((x, y, w))
        z = min(hillz(x - w / 2, y - d / 2), hillz(x + w / 2, y - d / 2), hillz(x - w / 2, y + d / 2), hillz(x + w / 2, y + d / 2))
        h = rnd.uniform(2.8, 5.2) * (1.4 if rnd.random() < 0.12 else 1)
        stone_house(B, x, y, z, w, d, h, rnd.choice([0, 0.05, -0.05, math.pi / 2]), rnd, stones, lit_p=0.35, dome=rnd.random() < 0.18)
    # palms and olives around
    for k in range(40):
        x, y = rnd.uniform(-70, 70), rnd.uniform(-30, 60)
        if any(math.hypot(x - px, y - py) < pw * 0.8 for px, py, pw in placed):
            continue
        if rnd.random() < 0.55:
            palm(B, (x, y, hillz(x, y) - 0.2), rnd.uniform(6, 10), rnd)
        else:
            olive(B, (x, y, hillz(x, y) - 0.2), rnd)
    # terrace walls (dry stone) on the lower slopes
    for k in range(30):
        y = rnd.uniform(-35, -5)
        x0 = rnd.uniform(-60, 40)
        for s in range(12):
            x = x0 + s * 1.2
            B.box(stones[3], (x, y, hillz(x, y) + 0.3), (1.2, 0.6, 0.8))
    fin(B, "tw_", 0.5)
    export(os.path.join(OUT, "sob_b_town.glb"))


def walls():
    """city wall with towers and a gate, on flat ground at z=0 (generic ancient city)"""
    reset()
    B = Builder()
    rnd = random.Random(31)
    stones = [mat(f"wl_stone{i}", c, 0.9) for i, c in enumerate([(0.6, 0.54, 0.43), (0.54, 0.49, 0.39), (0.66, 0.6, 0.48)])]
    dark = mat("wl_dark", (0.02, 0.02, 0.02), 1.0)
    lit = mat("wl_lit", (1.0, 0.6, 0.25), 0.5, emit=(1.0, 0.55, 0.2), emit_strength=6.0)
    H = 12
    xs = list(range(-120, 121, 4))
    for x in xs:
        y = 0.0015 * x * x
        B.box(stones[rnd.randrange(3)], (x, y, H / 2), (4.05, 4, H))
        # coursework bands
        B.box(stones[2], (x, y - 2.02, 4), (4.05, 0.1, 0.25))
        if x % 8 == 0:
            B.box(stones[0], (x, y - 1.6, H + 0.75), (2.2, 0.8, 1.5))
    for tx in (-96, -60, -28, 28, 60, 96):
        y = 0.0015 * tx * tx - 1.5
        B.box(stones[1], (tx, y, H * 0.75), (9, 9, H * 1.5))
        for k in range(-2, 3):
            B.box(stones[0], (tx + k * 1.9, y - 4.2, H * 1.5 + 0.8), (1.0, 0.8, 1.6))
            B.box(stones[0], (tx + 4.2, y + k * 1.9, H * 1.5 + 0.8), (0.8, 1.0, 1.6))
            B.box(stones[0], (tx - 4.2, y + k * 1.9, H * 1.5 + 0.8), (0.8, 1.0, 1.6))
        for zz in (H * 0.6, H * 1.1):
            B.box(lit if rnd.random() < 0.4 else dark, (tx, y - 4.55, zz), (0.8, 0.2, 1.6))
    # gate
    B.box(stones[1], (0, -2, H * 0.8), (16, 8, H * 1.6))
    B.box(dark, (0, -6.05, 3.5), (4.5, 0.2, 7))
    B.cyl(dark, (0, -6.05, 7.0), 2.25, 0.2, 24, rot=rotX(math.pi / 2))
    for k in range(-3, 4):
        B.box(stones[0], (k * 2.2, -5.8, H * 1.6 + 0.8), (1.1, 0.8, 1.6))
    # torches by the gate
    for sx in (-4.2, 4.2):
        B.cyl(mat("wl_wood", (0.2, 0.12, 0.06), 0.8), (sx, -6.4, 4.8), 0.08, 1.2, 8)
        B.sphere(mat("wl_fire", (1.0, 0.5, 0.15), 0.5, emit=(1.0, 0.5, 0.15), emit_strength=25), (sx, -6.4, 5.55), 0.25, 10, 8, scale=(1, 1, 1.8))
    # large terraced platform with a colonnaded building behind the wall (generic)
    B.box(stones[2], (20, 60, 9), (90, 60, 18))
    for i in range(-9, 10):
        B.cyl(stones[0], (20 + i * 4, 32, 18 + 4), 0.6, 8, 12)
    B.box(stones[2], (20, 40, 26.5), (82, 18, 1.2))
    B.box(stones[1], (20, 60, 30), (30, 26, 24))
    fin(B, "wl_", 0.5)
    export(os.path.join(OUT, "sob_b_walls.glb"))


# ------------------------------------------------------------------ Padua skyline, c. 1300
def padua():
    reset()
    B = Builder()
    rnd = random.Random(13)
    brick = [mat(f"pd_brick{i}", c, 0.88) for i, c in enumerate([(0.45, 0.2, 0.12), (0.5, 0.25, 0.15), (0.4, 0.18, 0.11)])]
    plaster = [mat(f"pd_plaster{i}", c, 0.9) for i, c in enumerate([(0.68, 0.55, 0.38), (0.62, 0.45, 0.3), (0.72, 0.62, 0.48)])]
    tiles = [mat(f"pd_tile{i}", c, 0.8) for i, c in enumerate([(0.45, 0.16, 0.08), (0.5, 0.2, 0.1), (0.4, 0.14, 0.08)])]
    dark = mat("pd_dark", (0.02, 0.02, 0.02), 1.0)
    lit = mat("pd_lit", (1.0, 0.6, 0.25), 0.5, emit=(1.0, 0.55, 0.2), emit_strength=5.0)
    B.box(mat("pd_ground", (0.2, 0.18, 0.16), 1.0), (0, 0, -0.05), (600, 600, 0.1))

    def gabled(x, y, w, d, h, rh, rot, wall, roof):
        R = Matrix.Translation((x, y, 0)) @ rotZ(rot)
        T = lambda p: R @ V(p)
        Rm = R.to_3x3().to_4x4()
        B.box(wall, tuple(T((0, 0, h / 2))), (w, d, h), rot=Rm)
        ov = 0.4
        pts = [(-w / 2 - ov, -d / 2 - ov, h), (w / 2 + ov, -d / 2 - ov, h), (w / 2 + ov, 0, h + rh), (-w / 2 - ov, 0, h + rh), (-w / 2 - ov, d / 2 + ov, h), (w / 2 + ov, d / 2 + ov, h)]
        top = [T(p) for p in pts]
        bot = [T((p[0], p[1], p[2] - 0.25)) for p in pts]
        faces = [(0, 1, 2, 3), (3, 2, 5, 4)]
        fl = faces + [(6 + f[0], 6 + f[3], 6 + f[2], 6 + f[1]) for f in faces] + [(0, 6, 7, 1), (4, 5, 11, 10), (0, 3, 9, 6), (3, 4, 10, 9), (1, 7, 8, 2), (2, 8, 11, 5)]
        B.poly(roof, ([tuple(p) for p in top + bot], fl))
        B.poly(wall, ([tuple(T((-w / 2, -d / 2, h))), tuple(T((-w / 2, 0, h + rh - 0.05))), tuple(T((-w / 2, d / 2, h)))], [(0, 1, 2)]))
        B.poly(wall, ([tuple(T((w / 2, -d / 2, h))), tuple(T((w / 2, d / 2, h))), tuple(T((w / 2, 0, h + rh - 0.05)))], [(0, 1, 2)]))
        # tile rows
        for k in range(1, int(rh / 0.5)):
            f = k * 0.5 / rh
            for sgn in (-1, 1):
                p0 = T((-w / 2 - ov, sgn * (d / 2 + ov) * (1 - f), h + rh * f + 0.02))
                p1 = T((w / 2 + ov, sgn * (d / 2 + ov) * (1 - f), h + rh * f + 0.02))
                beam(B, tiles[2], p0, p1, 0.06, 5)
        nw = max(1, int(w / 3))
        for i in range(nw):
            for fl_ in range(max(1, int(h / 3.5))):
                wx = -w / 2 + (i + 0.5) * w / nw
                B.box(lit if rnd.random() < 0.22 else dark, tuple(T((wx, -d / 2 - 0.03, 2.2 + fl_ * 3.2))), (0.8, 0.1, 1.4), rot=Rm)

    for k in range(700):
        x, y = rnd.uniform(-260, 260), rnd.uniform(-30, 260)
        if abs(x) < 40 and 40 < y < 110:
            continue
        w, d = rnd.uniform(7, 14), rnd.uniform(8, 12)
        gabled(x, y, w, d, rnd.uniform(7, 14), rnd.uniform(2.2, 3.5), rnd.choice([0, 0, math.pi / 2]) + rnd.uniform(-0.05, 0.05), rnd.choice(plaster + brick), rnd.choice(tiles))
    # towers (case-torri)
    for k in range(16):
        x, y = rnd.uniform(-220, 220), rnd.uniform(10, 240)
        h = rnd.uniform(30, 55)
        s = rnd.uniform(5, 7)
        b = rnd.choice(brick)
        B.box(b, (x, y, h / 2), (s, s, h))
        for i in range(-2, 3):
            for (dx, dy) in [(i * s / 5, -s / 2), (i * s / 5, s / 2), (-s / 2, i * s / 5), (s / 2, i * s / 5)]:
                B.box(b, (x + dx, y + dy, h + 0.8), (s / 7, s / 7, 1.6))
        for zz in range(int(h / 9)):
            B.box(dark, (x, y - s / 2 - 0.05, 6 + zz * 9), (0.7, 0.15, 1.6))
    # Palazzo della Ragione: long hall with a ship-hull roof
    px, py = 0, 75
    B.box(plaster[1], (px, py, 12), (80, 27, 24))
    for i in range(-15, 16):
        for z0 in (4, 13):
            B.box(dark, (px + i * 2.5, py - 13.55, z0), (1.4, 0.2, 3.5 if z0 == 4 else 2.6))
            B.cyl(dark, (px + i * 2.5, py - 13.55, z0 + (1.75 if z0 == 4 else 1.3)), 0.7, 0.2, 12, rot=rotX(math.pi / 2))
    lead = mat("pd_lead_roof", (0.28, 0.3, 0.32), 0.45, metal=0.6)
    vv, ff = [], []
    NS, NL = 40, 2
    for j in range(NL):
        x = px - 41 + 82 * j
        for i in range(NS + 1):
            a_ = math.pi * i / NS
            vv.append((x, py + math.cos(a_) * 14.2, 24 + math.sin(a_) * 13))
    for i in range(NS):
        ff.append((i, i + 1, NS + 1 + i + 1, NS + 1 + i))
    B._add(lead, vv, ff, True)
    for i in range(-20, 21):
        x = px + i * 2
        pts = [V((x, py + math.cos(math.pi * s / 20) * 14.25, 24 + math.sin(math.pi * s / 20) * 13.05)) for s in range(21)]
        for p0, p1 in zip(pts[:-1], pts[1:]):
            beam(B, lead, p0, p1, 0.08, 4)
    for sx in (-1, 1):
        B.poly(plaster[1], ([(px + sx * 41, py + math.cos(math.pi * i / NS) * 14.2, 24 + math.sin(math.pi * i / NS) * 13) for i in range(NS + 1)], [tuple(range(NS + 1))]))
    # Basilica with domes and two bell towers
    bx, by = -110, 170
    B.box(brick[0], (bx, by, 14), (40, 90, 28))
    gabled(bx, by - 52, 40, 14, 28, 9, 0, brick[0], tiles[0])
    domem = mat("pd_dome", (0.3, 0.3, 0.32), 0.45, metal=0.5)
    for (dx, dy, r) in [(0, -25, 9), (0, 0, 10), (0, 25, 9), (-14, 10, 6), (14, 10, 6), (0, 42, 7)]:
        B.cyl(brick[1], (bx + dx, by + dy, 30), r * 0.9, 5, 32)
        B.sphere(domem, (bx + dx, by + dy, 32.5), r * 0.9, 32, 16, scale=(1, 1, 1.2))
        B.cyl(domem, (bx + dx, by + dy, 32.5 + r * 1.1), r * 0.12, 4, 12)
        B.cyl(domem, (bx + dx, by + dy, 32.5 + r * 1.1 + 4), 0.15, 5, 6)
    for sx in (-12, 12):
        B.cyl(brick[2], (bx + sx, by + 18, 30), 2.4, 60, 16)
        B.cyl(domem, (bx + sx, by + 18, 64), 2.8, 8, 16, r2=0.1)
    fin(B, "pd_", 0.25)
    export(os.path.join(OUT, "sob_b_padua.glb"))


# ------------------------------------------------------------------ Scrovegni-style chapel interior (stylized, no artwork reproduced)
def chapel():
    reset()
    B = Builder()
    rnd = random.Random(4)
    L, Wd, Hs, R = 20.9, 8.4, 8.4, 4.2
    blue = mat("ch_vault_blue", (0.03, 0.08, 0.32), 0.85)
    wall = mat("ch_wall", (0.06, 0.1, 0.28), 0.9)
    gold = mat("ch_star_gold", (1.0, 0.75, 0.3), 0.3, metal=1.0)
    frame = mat("ch_frame", (0.75, 0.55, 0.25), 0.4, metal=0.7)
    band = mat("ch_band_red", (0.35, 0.1, 0.07), 0.8)
    marble = [mat("ch_marble_a", (0.62, 0.58, 0.52), 0.25), mat("ch_marble_b", (0.42, 0.22, 0.18), 0.3)]
    panels = [mat(f"ch_panel{i}", c, 0.9) for i, c in enumerate([(0.2, 0.25, 0.42), (0.38, 0.3, 0.22), (0.24, 0.3, 0.26), (0.32, 0.25, 0.3), (0.16, 0.22, 0.4)])]
    # floor
    for i in range(-11, 11):
        for j in range(-5, 5):
            B.box(marble[(i + j) % 2], (i + 0.5, j + 0.5 - 0.0, -0.05), (0.99, 0.99, 0.1))
    # side walls (inner faces at y=+-W/2)
    for sy in (-1, 1):
        B.box(wall, (0, sy * (Wd / 2 + 0.2), Hs / 2), (L, 0.4, Hs))
        # dado (faux marble band)
        B.box(marble[0], (0, sy * (Wd / 2 - 0.02), 0.9), (L, 0.06, 1.8))
        B.box(band, (0, sy * (Wd / 2 - 0.04), 1.85), (L, 0.06, 0.12))
    # end walls
    for sx in (-1, 1):
        B.box(wall, (sx * (L / 2 + 0.2), 0, (Hs + R) / 2), (0.4, Wd + 0.8, Hs + R + 0.5))
    # barrel vault
    NS, NL = 48, 2
    vv, ff = [], []
    for j in range(NL):
        x = -L / 2 + L * j
        for i in range(NS + 1):
            a_ = math.pi * i / NS
            vv.append((x, math.cos(a_) * R, Hs + math.sin(a_) * R))
    for i in range(NS):
        ff.append((i, NS + 1 + i, NS + 1 + i + 1, i + 1))
    B._add(blue, vv, ff, True)
    # gold stars in rows on the vault
    for i in range(70):
        x = -L / 2 + 0.3 + i * (L - 0.6) / 69
        for k in range(26):
            a_ = math.pi * (k + 0.5 + (0.5 if i % 2 else 0)) / 27
            if a_ > math.pi:
                continue
            p = V((x, math.cos(a_) * (R - 0.02), Hs + math.sin(a_) * (R - 0.02)))
            nrm = V((0, -math.cos(a_), -math.sin(a_)))
            B.sphere(gold, tuple(p), 0.05, 8, 4, scale=(1, 1, 1))
    # vault bands (ribs) and medallions
    for xr in (-L / 2 + 0.3, -L / 6, L / 6, L / 2 - 0.3):
        for i in range(NS):
            a0, a1 = math.pi * i / NS, math.pi * (i + 1) / NS
            beam(B, band, V((xr, math.cos(a0) * (R - 0.03), Hs + math.sin(a0) * (R - 0.03))), V((xr, math.cos(a1) * (R - 0.03), Hs + math.sin(a1) * (R - 0.03))), 0.12, 6)
    for xm in (-L / 3, 0, L / 3):
        B.torus(frame, (xm, 0, Hs + R - 0.06), 0.6, 0.05, 48, 8)
        B.cyl(mat("ch_medallion", (0.12, 0.14, 0.25), 0.8), (xm, 0, Hs + R - 0.04), 0.58, 0.02, 32)
    # framed panels: 3 tiers x 6 per side wall (stylized blank panels)
    pw, ph = 2.3, 2.0
    for sy in (-1, 1):
        for tier in range(3):
            z = 2.9 + tier * 2.25
            for k in range(6):
                x = -L / 2 + 1.9 + k * 3.25
                if sy == -1 and tier == 0 and k == 3:
                    continue  # hero panel (separate object)
                if sy == 1 and tier < 2 and k in (1, 3, 5):
                    continue  # windows on south wall
                B.box(panels[(k * 3 + tier * 2 + (sy > 0)) % 5], (x, sy * (Wd / 2 - 0.03), z), (pw, 0.04, ph))
                for (dx, dz, w_, h_) in [(0, ph / 2, pw + 0.16, 0.08), (0, -ph / 2, pw + 0.16, 0.08), (-pw / 2, 0, 0.08, ph + 0.16), (pw / 2, 0, 0.08, ph + 0.16)]:
                    B.box(frame, (x + dx, sy * (Wd / 2 - 0.06), z + dz), (w_, 0.06, h_))
    # windows on the south wall (+y): tall openings with glass glow
    glow = mat("ch_window", (0.5, 0.6, 0.85), 0.2, emit=(0.45, 0.6, 1.0), emit_strength=0.5)
    for k in (1, 3, 5):
        x = -L / 2 + 1.9 + k * 3.25
        B.box(glow, (x, Wd / 2 - 0.0, 4.0), (1.1, 0.05, 3.6))
        B.cyl(glow, (x, Wd / 2 - 0.0, 5.8), 0.55, 0.05, 20, rot=rotX(math.pi / 2))
        B.box(frame, (x, Wd / 2 - 0.05, 2.1), (1.4, 0.1, 0.1))
    # brass stanchions with a rope (museum barrier), planted on the floor
    brass = mat("ch_brass", (0.85, 0.62, 0.3), 0.25, metal=1.0)
    rope = mat("ch_rope", (0.4, 0.04, 0.05), 0.7)
    posts = []
    for k in range(6):
        x = -8 + k * 3.2
        lathe(B, brass, [(0, 0), (0.17, 0), (0.17, 0.03), (0.05, 0.06), (0.025, 0.1), (0.025, 0.92), (0.045, 0.96), (0.03, 1.0)], 24, loc=(x, -2.2, 0))
        posts.append(V((x, -2.2, 0.93)))
    for p0, p1 in zip(posts[:-1], posts[1:]):
        pts = [p0.lerp(p1, s / 10) - V((0, 0, 0.18 * math.sin(math.pi * s / 10))) for s in range(11)]
        for a_, b_ in zip(pts[:-1], pts[1:]):
            beam(B, rope, a_, b_, 0.022, 8)
    fin(B, "ch_", 1.0)
    # hero panel as its own object with clean 0..1 UVs
    x = -L / 2 + 1.9 + 3 * 3.25
    z = 2.9
    me = bpy.data.meshes.new("hero_panel")
    yv = -(Wd / 2 - 0.055)
    me.from_pydata([(x - pw / 2, yv, z - ph / 2), (x + pw / 2, yv, z - ph / 2), (x + pw / 2, yv, z + ph / 2), (x - pw / 2, yv, z + ph / 2)], [], [(0, 3, 2, 1)])
    uv = me.uv_layers.new(name="UVMap")
    for li, c in zip(range(4), [(1, 0), (1, 1), (0, 1), (0, 0)]):
        uv.data[li].uv = c
    me.materials.append(mat("hero_panel_mat", (0.2, 0.2, 0.3), 0.9))
    o = bpy.data.objects.new("hero_panel", me)
    bpy.context.collection.objects.link(o)
    B2 = Builder()
    for (dx, dz, w_, h_) in [(0, ph / 2, pw + 0.2, 0.12), (0, -ph / 2, pw + 0.2, 0.12), (-pw / 2, 0, 0.12, ph + 0.2), (pw / 2, 0, 0.12, ph + 0.2)]:
        B2.box(frame, (x + dx, -(Wd / 2 - 0.08), z + dz), (w_, 0.08, h_))
    fin(B2, "chh_", 1.0)
    export(os.path.join(OUT, "sob_b_chapel.glb"))


# ------------------------------------------------------------------ ESA Giotto spacecraft
def giotto():
    reset()
    B = Builder()
    Rd = 0.93  # drum radius (1.86 m diameter)
    cell = mat("gt_solar_cell", (0.02, 0.04, 0.12), 0.25, metal=0.6)
    sub = mat("gt_substrate", (0.6, 0.6, 0.62), 0.4, metal=0.8)
    mli = mat("gt_mli_gold", (0.85, 0.6, 0.2), 0.35, metal=1.0)
    alu = mat("gt_alu", (0.75, 0.76, 0.78), 0.35, metal=1.0)
    white = mat("gt_white", (0.85, 0.85, 0.84), 0.55)
    kevlar = mat("gt_kevlar", (0.75, 0.62, 0.3), 0.7)
    black = mat("gt_black", (0.03, 0.03, 0.03), 0.6)
    # drum body z in [-0.5, 0.6]
    B.cyl(sub, (0, 0, 0.05), Rd - 0.005, 1.1, 64)
    NA, NZ = 56, 7
    for i in range(NA):
        a_ = TAU * (i + 0.5) / NA
        for j in range(NZ):
            z = -0.44 + (j + 0.5) * (1.0 / NZ)
            p = V((math.cos(a_) * Rd, math.sin(a_) * Rd, z))
            B.box(cell, tuple(p), (0.012, TAU * Rd / NA * 0.9, 1.0 / NZ * 0.88), rot=Matrix.Translation((0, 0, 0)) @ rotZ(a_))
    # gold MLI belt near the shield end and top rim
    B.cyl(mli, (0, 0, -0.5), Rd + 0.005, 0.12, 64)
    B.cyl(mli, (0, 0, 0.6), Rd + 0.003, 0.06, 64)
    # rear shield (Kevlar) and front bumper (aluminium) with a 23 cm gap, flight direction -Z
    B.cyl(kevlar, (0, 0, -0.6), 0.98, 0.04, 64)
    B.cyl(alu, (0, 0, -0.84), 1.0, 0.012, 64)
    for k in range(12):
        a_ = TAU * k / 12
        beam(B, alu, V((math.cos(a_) * 0.92, math.sin(a_) * 0.92, -0.62)), V((math.cos(a_) * 0.92, math.sin(a_) * 0.92, -0.835)), 0.012, 6)
    # camera (HMC) periscope sticking out between shields
    B.cyl(white, (0.55, 0.3, -0.38), 0.09, 0.3, 20)
    B.box(black, (0.85, 0.46, -0.72), (0.22, 0.14, 0.12), rot=rotZ(0.5))
    beam(B, white, V((0.55, 0.3, -0.5)), V((0.85, 0.46, -0.7)), 0.05, 12)
    # top deck
    B.cyl(white, (0, 0, 0.64), Rd, 0.04, 64)
    # despun mast + high-gain dish (1.47 m), tilted 44 degrees
    B.cyl(alu, (0, 0, 0.85), 0.09, 0.4, 24)
    B.cyl(black, (0, 0, 1.06), 0.13, 0.08, 24)
    tilt = math.radians(44)
    Rdish = Matrix.Translation((0, 0, 1.55)) @ rotY(tilt)
    prof = []
    for i in range(14):
        r = 0.735 * i / 13
        prof.append((r, r * r / (4 * 0.5)))
    lathe(B, white, prof, 64, rot=Rdish)
    lathe(B, alu, [(r, z - 0.012) for r, z in prof], 64, rot=Rdish)
    B.torus(alu, tuple(Rdish @ V((0, 0, prof[-1][1]))), 0.735, 0.012, 64, 6, rot=Rdish.to_3x3().to_4x4())
    # dish back struts to mast
    for k in range(4):
        a_ = TAU * k / 4
        beam(B, alu, V((0, 0, 1.08)), Rdish @ V((math.cos(a_) * 0.45, math.sin(a_) * 0.45, 0.1)), 0.015, 6)
    # feed tripod
    feed = Rdish @ V((0, 0, 0.5))
    for k in range(3):
        a_ = TAU * k / 3
        beam(B, alu, Rdish @ V((math.cos(a_) * 0.6, math.sin(a_) * 0.6, 0.18)), feed, 0.01, 6)
    B.cyl(white, tuple(feed), 0.06, 0.12, 16, rot=Rdish.to_3x3().to_4x4())
    # medium-gain antennas and thrusters
    for a_ in (0.8, 2.6):
        B.cyl(alu, (math.cos(a_) * 0.6, math.sin(a_) * 0.6, 0.85), 0.03, 0.4, 10)
        B.cyl(white, (math.cos(a_) * 0.6, math.sin(a_) * 0.6, 1.08), 0.08, 0.06, 16)
    for k in range(4):
        a_ = TAU * k / 4 + 0.3
        B.cyl(black, (math.cos(a_) * (Rd - 0.05), math.sin(a_) * (Rd - 0.05), 0.68), 0.025, 0.05, 10, r2=0.04)
    # experiment boxes on the shield side
    for k in range(5):
        a_ = TAU * k / 5 + 1.2
        B.box(white, (math.cos(a_) * 0.6, math.sin(a_) * 0.6, -0.5), (0.18, 0.14, 0.14), rot=rotZ(a_))
    fin(B, "gt_", 4.0)
    export(os.path.join(OUT, "sob_b_giotto.glb"))


# ------------------------------------------------------------------ Christmas card on a table
def card():
    reset()
    B = Builder()
    rnd = random.Random(2)
    wood = [mat(f"cd_wood{i}", c, 0.5) for i, c in enumerate([(0.2, 0.1, 0.05), (0.23, 0.12, 0.06), (0.18, 0.09, 0.045)])]
    for i in range(-8, 8):
        B.box(wood[i % 3], (0, i * 0.12, -0.02), (2.0, 0.118, 0.04))
    # candle in glass holder
    wax = mat("cd_wax", (0.85, 0.2, 0.15), 0.5)
    B.cyl(wax, (0.22, 0.12, 0.06), 0.035, 0.12, 24)
    B.cyl(mat("cd_wick", (0.02, 0.02, 0.02), 0.5), (0.22, 0.12, 0.125), 0.0015, 0.012, 6)
    flame(B, (0.22, 0.12, 0.128), 2.4)
    brass = mat("cd_brass", (0.85, 0.62, 0.3), 0.25, metal=1.0)
    lathe(B, brass, [(0, 0), (0.07, 0), (0.07, 0.006), (0.04, 0.01), (0.04, 0.0)], 24, loc=(0.22, 0.12, 0))
    # pine sprigs
    needle = mat("cd_needle", (0.04, 0.16, 0.07), 0.7)
    twig = mat("cd_twig", (0.2, 0.12, 0.06), 0.8)
    for s in range(4):
        base = V((-0.3 + rnd.uniform(-0.1, 0.1), 0.15 + rnd.uniform(-0.05, 0.08), 0.008))
        d = V((math.cos(s * 1.4), math.sin(s * 1.4), 0)).normalized()
        L = rnd.uniform(0.18, 0.28)
        beam(B, twig, base, base + d * L, 0.003, 6)
        side = V((-d.y, d.x, 0))
        for k in range(36):
            t = k / 35
            p = base + d * L * t
            for sg in (-1, 1):
                q = p + (side * sg * 0.022 + d * 0.012) * (1 - 0.4 * t) + V((0, 0, 0.004 * rnd.random()))
                beam(B, needle, p, q, 0.0012, 4)
    ball = [mat("cd_ball_red", (0.6, 0.03, 0.03), 0.15, metal=0.8), mat("cd_ball_gold", (0.9, 0.65, 0.2), 0.15, metal=1.0)]
    for k, (x, y) in enumerate([(-0.15, 0.05), (-0.42, 0.25), (0.05, 0.26)]):
        B.sphere(ball[k % 2], (x, y, 0.03), 0.03, 24, 16)
        B.cyl(brass, (x, y, 0.062), 0.006, 0.008, 10)
    fin(B, "cd_", 6)
    # the card: two panels forming a tent, front faces -Y. Separate objects with 0..1 UVs.
    cw, ch = 0.15, 0.21
    ang = math.radians(16)
    for name, sgn in (("card_front", -1), ("card_back", 1)):
        me = bpy.data.meshes.new(name)
        top_y = 0.0
        bot_y = sgn * math.sin(ang) * ch
        zt = math.cos(ang) * ch
        vs = [(-cw / 2, bot_y, 0.001), (cw / 2, bot_y, 0.001), (cw / 2, top_y, zt), (-cw / 2, top_y, zt)]
        fc = [(0, 1, 2, 3)] if sgn < 0 else [(0, 3, 2, 1)]
        me.from_pydata(vs, [], fc)
        uv = me.uv_layers.new(name="UVMap")
        cs = [(0, 0), (1, 0), (1, 1), (0, 1)] if sgn < 0 else [(0, 0), (0, 1), (1, 1), (1, 0)]
        for li, c in zip(range(4), cs):
            uv.data[li].uv = c
        me.materials.append(mat(name + "_mat", (0.9, 0.88, 0.8), 0.8))
        o = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(o)
    export(os.path.join(OUT, "sob_b_card.glb"))


# ------------------------------------------------------------------ camels with riders (legs as separate pivots)
def camels():
    reset()
    rnd = random.Random(9)
    robes = [mat(f"cm_robe{i}", c, 0.85) for i, c in enumerate([(0.35, 0.1, 0.12), (0.12, 0.18, 0.35), (0.45, 0.35, 0.18)])]
    fur = [mat(f"cm_fur{i}", c, 0.9) for i, c in enumerate([(0.42, 0.3, 0.18), (0.48, 0.36, 0.22), (0.36, 0.26, 0.16)])]
    cloth = mat("cm_saddle_cloth", (0.5, 0.12, 0.08), 0.8)
    skin = mat("cm_head", (0.25, 0.17, 0.12), 0.8)
    wrap = [mat(f"cm_wrap{i}", c, 0.85) for i, c in enumerate([(0.8, 0.75, 0.62), (0.6, 0.15, 0.1), (0.3, 0.3, 0.45)])]
    for ci in range(3):
        B = Builder()
        f = fur[ci]
        ox = ci * 7.0
        o = V((ox, 0, 0))
        # body
        B.sphere(f, tuple(o + V((0, 0, 1.75))), 0.75, 24, 16, scale=(1.35, 0.62, 0.62))
        B.sphere(f, tuple(o + V((0.05, 0, 2.2))), 0.45, 20, 12, scale=(1.1, 0.8, 0.8))  # hump
        # neck: chain of spheres curving forward and up
        pts = [o + V((0.9, 0, 1.95)), o + V((1.35, 0, 1.75)), o + V((1.7, 0, 1.85)), o + V((1.9, 0, 2.2)), o + V((2.0, 0, 2.55))]
        for a_, b_ in zip(pts[:-1], pts[1:]):
            beam(B, f, a_, b_, 0.2, 12)
            B.sphere(f, tuple(b_), 0.2, 12, 8)
        B.sphere(f, tuple(o + V((2.15, 0, 2.6))), 0.22, 16, 10, scale=(1.5, 0.75, 0.8))  # head
        B.sphere(f, tuple(o + V((2.02, 0.1, 2.78))), 0.05, 8, 6)
        B.sphere(f, tuple(o + V((2.02, -0.1, 2.78))), 0.05, 8, 6)
        B.sphere(f, tuple(o + V((-1.0, 0, 1.6))), 0.06, 8, 6, scale=(1, 1, 5))  # tail
        # saddle and cloth
        B.box(cloth, tuple(o + V((-0.25, 0, 2.05))), (0.9, 1.0, 0.5))
        B.box(mat("cm_saddle_wood", (0.25, 0.15, 0.08), 0.7), tuple(o + V((-0.25, 0, 2.62))), (0.6, 0.5, 0.12))
        # bags
        for sy in (-1, 1):
            B.sphere(robes[(ci + 1) % 3], tuple(o + V((-0.55, sy * 0.55, 1.75))), 0.25, 12, 8, scale=(1, 0.6, 1.3))
        # rider
        r = robes[ci]
        B.cyl(r, tuple(o + V((-0.25, 0, 3.05))), 0.3, 0.9, 16, r2=0.18)
        B.cyl(r, tuple(o + V((-0.25, 0, 2.7))), 0.42, 0.25, 16, r2=0.32)
        for sy in (-1, 1):
            beam(B, r, o + V((-0.25, sy * 0.3, 2.7)), o + V((-0.05, sy * 0.45, 2.2)), 0.08, 8)
            beam(B, r, o + V((-0.25, sy * 0.2, 3.35)), o + V((0.15, sy * 0.25, 2.95)), 0.06, 8)
        B.sphere(skin, tuple(o + V((-0.22, 0, 3.65))), 0.15, 16, 10)
        B.sphere(wrap[ci], tuple(o + V((-0.24, 0, 3.72))), 0.17, 16, 10, scale=(1, 1, 0.85))
        if ci == 1:
            B.cyl(wrap[ci], tuple(o + V((-0.24, 0, 3.86))), 0.12, 0.18, 12, r2=0.05)
        # reins
        beam(B, mat("cm_rein", (0.15, 0.1, 0.05), 0.8), o + V((0.15, 0, 2.95)), o + V((2.1, 0, 2.5)), 0.012, 4)
        objs = B.finish(f"camel{ci}_body_")
        # legs: separate objects with pivot at the hip/shoulder
        for li, (lx, ly) in enumerate([(0.75, 0.22), (0.75, -0.22), (-0.7, 0.22), (-0.7, -0.22)]):
            BL = Builder()
            hip = o + V((lx, ly, 1.55))
            knee = hip + V((0.03, 0, -0.7))
            foot = knee + V((-0.02, 0, -0.78))
            beam(BL, f, hip, knee, 0.11, 10)
            BL.sphere(f, tuple(knee), 0.1, 10, 8)
            beam(BL, f, knee, foot + V((0, 0, 0.05)), 0.07, 10)
            BL.sphere(f, tuple(foot + V((0.05, 0, 0.04))), 0.12, 12, 8, scale=(1.3, 1, 0.4))
            BL.sphere(f, tuple(hip), 0.16, 10, 8)
            ol = BL.finish(f"camel{ci}_leg{li}_")
            for ob in ol:
                ob.data.transform(Matrix.Translation(-hip))
                ob.location = hip
    export(os.path.join(OUT, "sob_b_camels.glb"))


ALL = {"kepler": kepler, "tablet": tablet, "han": han, "slips": slips, "town": town, "walls": walls, "padua": padua, "chapel": chapel, "giotto": giotto, "card": card, "camels": camels}
for k, fn in ALL.items():
    if not ONLY or k in ONLY:
        fn()
