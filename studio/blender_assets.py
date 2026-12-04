"""Build this week's Short props in Blender (bmesh, fast) and export GLBs.
Run: python3 blender_assets.py <outdir> [names...]
"""
import bpy, bmesh, math, random, sys, os
from mathutils import Matrix, Vector

OUT = sys.argv[1] if len(sys.argv) > 1 else "assets"
ONLY = sys.argv[2:]
os.makedirs(OUT, exist_ok=True)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


MATS = {}


def mat(name, color, rough=0.6, metal=0.0, emit=None, emit_strength=0.0, alpha=1.0, trans=0.0):
    if name in MATS and MATS[name].name in bpy.data.materials:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = emit_strength
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
        m.blend_method = "BLEND"
    if trans:
        b.inputs["Transmission Weight"].default_value = trans
    MATS[name] = m
    return m


class Builder:
    """Accumulates raw verts/faces per material (pure Python), builds one mesh per material at the end."""

    def __init__(self):
        self.data = {}

    def _d(self, m):
        if m.name not in self.data:
            self.data[m.name] = {"v": [], "f": [], "s": [], "m": m}
        return self.data[m.name]

    def _add(self, m, verts, faces, smooth):
        d = self._d(m)
        o = len(d["v"])
        d["v"].extend(verts)
        d["f"].extend([tuple(i + o for i in f) for f in faces])
        d["s"].extend([smooth] * len(faces))

    def box(self, m, loc, size, rot_z=0.0, rot=None):
        M = Matrix.Translation(loc) @ (rot if rot else Matrix.Rotation(rot_z, 4, "Z")) @ Matrix.Diagonal((*size, 1))
        c = [(-.5, -.5, -.5), (.5, -.5, -.5), (.5, .5, -.5), (-.5, .5, -.5), (-.5, -.5, .5), (.5, -.5, .5), (.5, .5, .5), (-.5, .5, .5)]
        f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        self._add(m, [tuple(M @ Vector(p)) for p in c], f, False)

    _sph = {}

    def _unit_sphere(self, seg, rings):
        k = (seg, rings)
        if k not in self._sph:
            v = [(0, 0, 1)]
            for r in range(1, rings):
                th = math.pi * r / rings
                for sgi in range(seg):
                    ph = math.tau * sgi / seg
                    v.append((math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th)))
            v.append((0, 0, -1))
            f = []
            for sgi in range(seg):
                f.append((0, 1 + sgi, 1 + (sgi + 1) % seg))
            for r in range(rings - 2):
                for sgi in range(seg):
                    a = 1 + r * seg + sgi
                    b = 1 + r * seg + (sgi + 1) % seg
                    f.append((a, a + seg, b + seg, b))
            last = len(v) - 1
            base = 1 + (rings - 2) * seg
            for sgi in range(seg):
                f.append((base + sgi, last, base + (sgi + 1) % seg))
            self._sph[k] = (v, f)
        return self._sph[k]

    def sphere(self, m, loc, r, seg=10, rings=6, scale=(1, 1, 1)):
        v, f = self._unit_sphere(seg, rings)
        lx, ly, lz = loc
        self._add(m, [(lx + p[0] * r * scale[0], ly + p[1] * r * scale[1], lz + p[2] * r * scale[2]) for p in v], f, True)

    def cyl(self, m, loc, r, depth, seg=16, rot=None, r2=None, smooth=True):
        r2 = r if r2 is None else r2
        M = Matrix.Translation(loc) @ (rot if rot else Matrix.Identity(4))
        v = []
        for sgi in range(seg):
            a = math.tau * sgi / seg
            v.append((math.cos(a) * r, math.sin(a) * r, -depth / 2))
        for sgi in range(seg):
            a = math.tau * sgi / seg
            v.append((math.cos(a) * r2, math.sin(a) * r2, depth / 2))
        v += [(0, 0, -depth / 2), (0, 0, depth / 2)]
        f = []
        for sgi in range(seg):
            n = (sgi + 1) % seg
            f.append((sgi, n, seg + n, seg + sgi))
        side = len(f)
        cb, ct = 2 * seg, 2 * seg + 1
        caps = [(cb, (sgi + 1) % seg, sgi) for sgi in range(seg)] + [(ct, seg + sgi, seg + (sgi + 1) % seg) for sgi in range(seg)]
        vv = [tuple(M @ Vector(p)) for p in v]
        self._add(m, vv, f, smooth)
        self._add(m, [], [], False)
        d = self._d(m)
        o = len(d["v"]) - len(vv)
        d["f"].extend([tuple(i + o for i in c) for c in caps])
        d["s"].extend([False] * len(caps))

    def torus(self, m, loc, R, r, segR=48, segr=12, rot=None):
        M = Matrix.Translation(loc) @ (rot if rot else Matrix.Identity(4))
        v, f = [], []
        for i in range(segR):
            a = i / segR * math.tau
            for j in range(segr):
                c = j / segr * math.tau
                v.append(tuple(M @ Vector(((R + r * math.cos(c)) * math.cos(a), (R + r * math.cos(c)) * math.sin(a), r * math.sin(c)))))
        for i in range(segR):
            for j in range(segr):
                i2, j2 = (i + 1) % segR, (j + 1) % segr
                f.append((i * segr + j, i2 * segr + j, i2 * segr + j2, i * segr + j2))
        self._add(m, v, f, True)

    def poly(self, m, pts_faces):
        pts, faces = pts_faces
        self._add(m, [tuple(p) for p in pts], faces, False)

    def finish(self, prefix=""):
        objs = []
        for name, d in self.data.items():
            me = bpy.data.meshes.new(prefix + name)
            me.from_pydata(d["v"], [], d["f"])
            me.polygons.foreach_set("use_smooth", d["s"])
            me.validate()
            me.update()
            o = bpy.data.objects.new(prefix + name, me)
            o.data.materials.append(d["m"])
            bpy.context.collection.objects.link(o)
            objs.append(o)
        self.data = {}
        return objs


def export(path):
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_apply=True)
    print("exported", path, flush=True)


XMAS = [("xmas_red", (1.0, 0.12, 0.08)), ("xmas_green", (0.15, 1.0, 0.25)), ("xmas_warm", (1.0, 0.72, 0.35)), ("xmas_blue", (0.25, 0.45, 1.0)), ("xmas_gold", (1.0, 0.85, 0.2))]


def xmas_mats():
    return [mat(n, (c[0] * 0.3, c[1] * 0.3, c[2] * 0.3), 0.4, emit=c, emit_strength=6) for n, c in XMAS]


def bulbs_along(B, pts, ml, spacing, size, k0=0, multi=True):
    k = k0
    for a, b in zip(pts[:-1], pts[1:]):
        a, b = Vector(a), Vector(b)
        n = max(1, int((b - a).length / spacing))
        for i in range(n):
            B.sphere(ml[k % len(ml)] if multi else ml[0], a + (b - a) * (i / n), size, seg=8, rings=5)
            k += 1
    return k


def house(B, x, y, rot, wall, roof, lights=True, s=1.0, ladder=False, detail=False, r=None):
    R = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(rot, 4, "Z")
    T = lambda p: R @ Vector(p)
    w, d, h = 2.2 * s, 1.8 * s, 1.25 * s
    B.box(wall, T((0, 0, h / 2)), (w, d, h), rot)
    rh, ov, th = 0.75 * s, 0.15 * s, 0.08 * s
    pts = [(-w / 2 - ov, -d / 2 - ov, h), (w / 2 + ov, -d / 2 - ov, h), (w / 2 + ov, 0, h + rh), (-w / 2 - ov, 0, h + rh), (-w / 2 - ov, d / 2 + ov, h), (w / 2 + ov, d / 2 + ov, h)]
    top = [T(p) for p in pts]
    bot = [T((p[0], p[1], p[2] - th)) for p in pts]
    faces = [(0, 1, 2, 3), (3, 2, 5, 4)]
    allp = top + bot
    fl = faces + [(6 + f[0], 6 + f[3], 6 + f[2], 6 + f[1]) for f in faces] + [(0, 6, 7, 1), (4, 5, 11, 10), (0, 3, 9, 6), (3, 4, 10, 9), (1, 7, 8, 2), (2, 8, 11, 5)]
    B.poly(roof, (allp, fl))
    # gable triangles
    B.poly(wall, ([T((-w / 2, -d / 2, h)), T((-w / 2, 0, h + rh - 0.02)), T((-w / 2, d / 2, h))], [(0, 1, 2)]))
    B.poly(wall, ([T((w / 2, -d / 2, h)), T((w / 2, d / 2, h)), T((w / 2, 0, h + rh - 0.02))], [(0, 1, 2)]))
    B.box(mat("door", (0.25, 0.12, 0.06), 0.5), T((0, -d / 2 - 0.02, 0.42 * s)), (0.4 * s, 0.05, 0.84 * s), rot)
    winm = mat("window_warm", (0.9, 0.7, 0.4), 0.3, emit=(1.0, 0.75, 0.42), emit_strength=2.0)
    for sx in (-0.65, 0.65):
        B.box(winm, T((sx * s, -d / 2 - 0.02, 0.75 * s)), (0.48 * s, 0.04, 0.4 * s), rot)
    if detail:
        B.box(mat("brick", (0.45, 0.16, 0.1), 0.8), T((0.6 * s, 0.35 * s, h + rh * 0.75)), (0.32 * s, 0.32 * s, 0.9 * s), rot)
        B.torus(mat("wreath", (0.05, 0.3, 0.08), 0.7), T((0, -d / 2 - 0.07, 0.98 * s)), 0.12 * s, 0.035 * s, rot=R.to_3x3().to_4x4() @ Matrix.Rotation(math.pi / 2, 4, "X"))
        snow = mat("snow", (0.95, 0.96, 1.0), 0.7)
        B.poly(snow, ([T((p[0] * 0.98, p[1] * 0.98, p[2] + 0.02)) for p in pts[:4]], [(0, 1, 2, 3)]))
    if lights:
        ml = xmas_mats()
        e = 0.03
        k = bulbs_along(B, [T((-w / 2 - ov, -d / 2 - ov - e, h)), T((w / 2 + ov, -d / 2 - ov - e, h))], ml, 0.2 * s, 0.05 * s)
        bulbs_along(B, [T((-w / 2 - ov, -d / 2 - ov - e, h)), T((-w / 2 - ov, -e, h + rh)), T((w / 2 + ov, -e, h + rh))], ml[2:3], 0.22 * s, 0.045 * s, multi=False)
        bush = mat("bush", (0.04, 0.18, 0.05), 0.9)
        for sx in (-0.9, 0.9):
            c = T((sx * s, -d / 2 - 0.35 * s, 0.22 * s))
            B.sphere(bush, c, 0.28 * s, seg=12, rings=8)
            for j in range(6):
                a = j / 6 * math.tau
                B.sphere(ml[(j + 1) % 5], c + Vector((math.cos(a) * 0.26 * s, math.sin(a) * 0.26 * s, 0.08 * s)), 0.04 * s, seg=8, rings=5)
    if ladder:
        lm = mat("ladder_metal", (0.75, 0.76, 0.78), 0.35, metal=0.9)
        ang = math.radians(16)
        L = h + 0.35 * s
        rot_m = R.to_3x3().to_4x4() @ Matrix.Rotation(ang, 4, "X")
        base_y = -d / 2 - ov - 0.05 - math.sin(ang) * L
        for sx in (-0.18, 0.18):
            B.cyl(lm, T((0.95 * s + sx * s, base_y + math.sin(ang) * L / 2, math.cos(ang) * L / 2)), 0.025 * s, L, 10, rot=rot_m)
        for i in range(1, 7):
            f = i / 7
            B.cyl(lm, T((0.95 * s, base_y + math.sin(ang) * L * f, math.cos(ang) * L * f)), 0.018 * s, 0.36 * s, 8, rot=R.to_3x3().to_4x4() @ Matrix.Rotation(math.pi / 2, 4, "Y"))


def neighborhood():
    reset()
    rng = random.Random(7)
    B = Builder()
    B.box(mat("ground_snow", (0.62, 0.66, 0.72), 0.95), (0, 0, -0.05), (260, 260, 0.1))
    road = mat("road", (0.06, 0.06, 0.07), 0.9)
    walls = [mat(f"wall_{i}", c, 0.8) for i, c in enumerate([(0.75, 0.72, 0.66), (0.55, 0.62, 0.7), (0.7, 0.58, 0.48), (0.82, 0.8, 0.74), (0.5, 0.55, 0.5)])]
    roofs = [mat(f"roof_{i}", c, 0.85) for i, c in enumerate([(0.2, 0.2, 0.22), (0.3, 0.16, 0.12), (0.18, 0.22, 0.26)])]
    pine = mat("pine", (0.03, 0.15, 0.06), 0.9)
    for gx in range(-9, 10):
        for gy in range(-9, 10):
            x, y = gx * 6.0, gy * 6.0
            if abs(x) < 17 and abs(y) < 17:
                continue
            if rng.random() < 0.1:
                continue
            house(B, x + rng.uniform(-0.4, 0.4), y + 1.3, rng.choice([0, math.pi]), rng.choice(walls), rng.choice(roofs), lights=rng.random() < 0.88, s=rng.uniform(0.9, 1.1))
            if rng.random() < 0.6:
                tx, ty = x + rng.uniform(-2.2, 2.2), y - 1.4
                B.cyl(pine, (tx, ty, 0.9), 0.55, 1.8, 10, r2=0.0, smooth=False)
    for k in range(-9, 10):
        B.box(road, (k * 6.0 - 3, 0, 0.01), (1.8, 120, 0.02))
        B.box(road, (0, k * 6.0 - 3, 0.012), (120, 1.8, 0.02))
    # downtown
    tm = [mat(f"tower_{i}", c, 0.35, metal=0.4) for i, c in enumerate([(0.16, 0.18, 0.22), (0.22, 0.24, 0.28), (0.12, 0.13, 0.16)])]
    winm = mat("downtown_windows", (0.9, 0.85, 0.7), 0.3, emit=(1.0, 0.86, 0.62), emit_strength=3.0)
    for i in range(34):
        x, y = rng.uniform(-14, 14), rng.uniform(-14, 14)
        hgt = rng.uniform(5, 24) * (1.35 - (abs(x) + abs(y)) / 38)
        wd = rng.uniform(1.6, 3.2)
        B.box(rng.choice(tm), (x, y, hgt / 2), (wd, wd, hgt))
        for lvl in range(int(hgt / 0.9)):
            if rng.random() < 0.6:
                z = 0.6 + lvl * 0.9
                B.box(winm, (x, y - wd / 2 - 0.01, z), (wd * 0.84, 0.03, 0.26))
                B.box(winm, (x, y + wd / 2 + 0.01, z), (wd * 0.84, 0.03, 0.26))
                B.box(winm, (x - wd / 2 - 0.01, y, z), (0.03, wd * 0.84, 0.26))
                B.box(winm, (x + wd / 2 + 0.01, y, z), (0.03, wd * 0.84, 0.26))
    B.finish()
    export(os.path.join(OUT, "neighborhood.glb"))


def ladder_house():
    reset()
    B = Builder()
    B.box(mat("ground_snow", (0.68, 0.72, 0.78), 0.95), (0, 0, -0.05), (80, 80, 0.1))
    house(B, 0, 0, 0, mat("wall_0", (0.72, 0.68, 0.6), 0.8), mat("roof_0", (0.22, 0.2, 0.22), 0.85), lights=True, s=2.0, ladder=True, detail=True)
    B.box(mat("path", (0.35, 0.33, 0.32), 0.9), (0, -4.6, 0.01), (1.2, 4.4, 0.02))
    B.box(mat("post", (0.2, 0.15, 0.1), 0.8), (1.9, -6.0, 0.45), (0.08, 0.08, 0.9))
    B.box(mat("mailbox", (0.1, 0.1, 0.12), 0.4, metal=0.6), (1.9, -6.0, 0.95), (0.24, 0.44, 0.2))
    ml = xmas_mats()
    pine = mat("pine", (0.03, 0.16, 0.07), 0.9)
    for tx, ty in [(-5.5, 1.5), (5.8, 2.5), (-4.5, -3.8), (7.5, -2.0)]:
        for k in range(3):
            B.cyl(pine, (tx, ty, 0.9 + k * 0.8), 1.25 - k * 0.32, 1.5, 14, r2=0.0, smooth=False)
        for j in range(22):
            a = j * 2.4
            rr = 1.05 - j / 22 * 0.85
            B.sphere(ml[j % 5], (tx + math.cos(a) * rr, ty + math.sin(a) * rr, 0.5 + j * 0.12), 0.06, seg=8, rings=5)
    # neighbour houses in the background
    rng = random.Random(3)
    for hx in (-14, 14):
        house(B, hx, 2, 0, mat(f"wall_{1 if hx < 0 else 2}", [(0.55, 0.62, 0.7), (0.7, 0.58, 0.48)][hx > 0], 0.8), mat("roof_1", (0.3, 0.16, 0.12), 0.85), lights=True, s=1.8)
    B.finish()
    export(os.path.join(OUT, "ladder_house.glb"))


def candy():
    reset()
    rng = random.Random(5)
    cols = {"candy_red": (0.95, 0.08, 0.1), "candy_green": (0.35, 0.95, 0.12), "candy_blue": (0.08, 0.4, 1.0), "candy_yellow": (1.0, 0.82, 0.05), "candy_orange": (1.0, 0.42, 0.04)}
    ms = {k: mat(k, v, 0.5, trans=0.2) for k, v in cols.items()}
    sugar = mat("sugar", (0.97, 0.97, 0.95), 0.35)
    B = Builder()
    shapes = []
    # sour rings
    B.torus(ms["candy_green"], (0, 0, 0), 0.6, 0.22, 64, 24)
    shapes.append(("ring", (0, 0, 0)))
    # worm: chain of spheres two-tone
    for i in range(26):
        f = i / 25
        p = (-1.0 + f * 2.0, math.sin(f * 4.2) * 0.35, -1.6)
        B.sphere(ms["candy_red"] if f < 0.5 else ms["candy_blue"], p, 0.15, seg=16, rings=10)
    # rounded cube
    B.sphere(ms["candy_yellow"], (1.6, 0, 0), 0.42, seg=24, rings=16, scale=(1, 1, 1))
    B.sphere(ms["candy_orange"], (-1.6, 0, 0), 0.38, seg=32, rings=20, scale=(1, 1, 0.75))
    objs = B.finish()
    # sugar crystals sampled on surfaces
    S = Builder()
    for o in objs:
        me = o.data
        polys = list(me.polygons)
        n = 600 if "red" in o.name or "blue" in o.name else 320
        for i in range(n):
            p = polys[rng.randrange(len(polys))]
            loc = p.center + p.normal * 0.01
            S.box(sugar, loc, (0.03, 0.03, 0.03), rot=Matrix.Rotation(rng.random() * 3, 4, "X") @ Matrix.Rotation(rng.random() * 3, 4, "Y"))
    S.finish()
    export(os.path.join(OUT, "candy.glb"))


def chamber():
    reset()
    steel = mat("chamber_steel", (0.55, 0.57, 0.6), 0.32, metal=0.85)
    dark = mat("chamber_dark", (0.08, 0.08, 0.09), 0.6, metal=0.4)
    glass = mat("chamber_glass", (0.6, 0.8, 0.9), 0.05, alpha=0.18)
    B = Builder()
    B.box(mat("lab_floor", (0.28, 0.29, 0.31), 0.7), (0, 0, -0.05), (40, 40, 0.1))
    B.box(mat("lab_wall", (0.4, 0.43, 0.46), 0.8), (0, 5.5, 4), (24, 0.3, 8))
    # chamber shell: ring of panels, leaving a front opening (window)
    segs = 64
    Rr, Hh = 2.2, 4.6
    for i in range(segs):
        a0, a1 = i / segs * math.tau, (i + 1) / segs * math.tau
        mid = (a0 + a1) / 2
        front = abs(((mid + math.pi / 2) + math.pi) % math.tau - math.pi) < 0.55  # facing -y
        pts = []
        for (a, z) in ((a0, 0.0), (a1, 0.0), (a1, Hh), (a0, Hh)):
            pts.append((math.cos(a) * Rr, math.sin(a) * Rr, z))
        if front:
            # keep only low and high strips around the window
            for z0, z1 in ((0.0, 1.0), (3.4, Hh)):
                q = [(math.cos(a0) * Rr, math.sin(a0) * Rr, z0), (math.cos(a1) * Rr, math.sin(a1) * Rr, z0), (math.cos(a1) * Rr, math.sin(a1) * Rr, z1), (math.cos(a0) * Rr, math.sin(a0) * Rr, z1)]
                B.poly(steel, (q, [(0, 1, 2, 3), (3, 2, 1, 0)]))
            q = [(math.cos(a0) * Rr * 0.99, math.sin(a0) * Rr * 0.99, 1.0), (math.cos(a1) * Rr * 0.99, math.sin(a1) * Rr * 0.99, 1.0), (math.cos(a1) * Rr * 0.99, math.sin(a1) * Rr * 0.99, 3.4), (math.cos(a0) * Rr * 0.99, math.sin(a0) * Rr * 0.99, 3.4)]
            B.poly(glass, (q, [(0, 1, 2, 3)]))
        else:
            B.poly(steel, (pts, [(0, 1, 2, 3), (3, 2, 1, 0)]))
    # dome
    B.sphere(steel, (0, 0, Hh), Rr, seg=64, rings=32, scale=(1, 1, 0.35))
    for z in (0.15, 1.0, 3.4, Hh - 0.05):
        B.torus(dark, (0, 0, z), Rr + 0.05, 0.07, 96, 10)
    for k, x in enumerate((-1.75, 1.8)):
        B.cyl(dark, (x, -1.2, 2.1), 0.12, 4.2, 16)
    B.cyl(mat("gauge_face", (0.92, 0.92, 0.88), 0.4), (1.45, -2.0, 3.85), 0.3, 0.1, 32, rot=Matrix.Rotation(math.pi / 2, 4, "X"))
    B.torus(steel, (1.45, -2.06, 3.85), 0.31, 0.035, 48, 8, rot=Matrix.Rotation(math.pi / 2, 4, "X"))
    B.sphere(mat("warning_lamp", (1, 0.15, 0.1), 0.3, emit=(1, 0.1, 0.05), emit_strength=8), (-1.45, -2.05, 3.9), 0.14, seg=16, rings=10)
    B.box(mat("control_desk", (0.18, 0.2, 0.22), 0.5, metal=0.3), (3.8, -2.6, 0.55), (1.8, 0.9, 1.1))
    B.box(mat("screen", (0.1, 0.4, 0.3), 0.3, emit=(0.2, 0.9, 0.6), emit_strength=2), (3.8, -3.06, 0.95), (1.2, 0.02, 0.4))
    B.finish()
    export(os.path.join(OUT, "chamber.glb"))


def cake():
    reset()
    B = Builder()
    sponge = mat("cake_frost", (0.96, 0.92, 0.86), 0.5)
    pink = mat("cake_pink", (0.95, 0.45, 0.6), 0.45)
    B.cyl(mat("plate", (0.95, 0.95, 0.97), 0.2), (0, 0, 0.04), 1.5, 0.08, 96)
    for i, (r, h, z) in enumerate([(1.2, 0.7, 0.43), (0.85, 0.6, 1.08)]):
        B.cyl(sponge, (0, 0, z), r, h, 96)
        B.torus(pink, (0, 0, z + h / 2), r, 0.07, 96, 12)
        n = 16 if i == 0 else 11
        for k in range(n):
            a = k / n * math.tau
            B.sphere(mat(f"sprinkle_{k % 4}", [(1, 0.2, 0.2), (0.2, 0.6, 1), (1, 0.9, 0.2), (0.3, 0.9, 0.4)][k % 4], 0.4), (math.cos(a) * r * 0.86, math.sin(a) * r * 0.86, z + h / 2 + 0.04), 0.06, seg=10, rings=6)
    B.cyl(mat("candle", (0.3, 0.6, 1.0), 0.4), (0, 0, 1.66), 0.06, 0.55, 16)
    B.sphere(mat("flame", (1, 0.7, 0.2), 0.2, emit=(1, 0.6, 0.15), emit_strength=12), (0, 0, 2.02), 0.07, seg=16, rings=10, scale=(1, 1, 1.8))
    B.finish()
    export(os.path.join(OUT, "cake.glb"))


def gaia():
    """ESA Gaia: 10 m deployable sunshield (12 panels), gold-MLI service module, faceted thermal tent, antenna."""
    reset()
    B = Builder()
    gold = mat("gaia_gold_mli", (0.86, 0.62, 0.22), 0.28, metal=0.95)
    gold2 = mat("gaia_gold_mli_dark", (0.66, 0.44, 0.14), 0.36, metal=0.9)
    silver = mat("gaia_silver_mli", (0.78, 0.8, 0.84), 0.22, metal=0.95)
    frame = mat("gaia_frame", (0.16, 0.17, 0.19), 0.45, metal=0.6)
    tent = mat("gaia_tent", (0.05, 0.055, 0.065), 0.55, metal=0.2)
    cell = mat("gaia_solar_cell", (0.04, 0.07, 0.2), 0.18, metal=0.6)
    cellgrid = mat("gaia_cell_grid", (0.55, 0.57, 0.6), 0.3, metal=0.9)
    white = mat("gaia_white", (0.85, 0.86, 0.88), 0.45)
    glass = mat("gaia_mirror", (0.9, 0.92, 0.95), 0.05, metal=1.0)
    R0, R1, N = 1.75, 5.0, 12
    # sunshield: 12 trapezoid panels, slightly cupped, silver top / solar cells underneath near centre
    for i in range(N):
        a0, a1 = i / N * math.tau + 0.01, (i + 1) / N * math.tau - 0.01
        P = lambda a, r, z: (math.cos(a) * r, math.sin(a) * r, z)
        zr = lambda r: -0.02 * (r - R0)
        top = [P(a0, R0, 0.02), P(a1, R0, 0.02), P(a1, R1, zr(R1) + 0.02), P(a0, R1, zr(R1) + 0.02)]
        B.poly(silver, (top, [(0, 1, 2, 3)]))
        bot = [P(a0, R0, -0.02), P(a0, R1, zr(R1) - 0.02), P(a1, R1, zr(R1) - 0.02), P(a1, R0, -0.02)]
        B.poly(frame, (bot, [(0, 1, 2, 3)]))
        # quilted MLI seams on the top
        for k in range(1, 5):
            r = R0 + (R1 - R0) * k / 5
            B.box(frame, P((a0 + a1) / 2, r, zr(r) + 0.035), (0.03, 2 * r * math.sin((a1 - a0) / 2) * 0.98, 0.012), rot_z=(a0 + a1) / 2)
        # radial ribs (frame) between panels
        am = a1 + 0.01
        for s in range(10):
            r = R0 + (R1 - R0) * (s + 0.5) / 10
            B.box(frame, P(am, r, zr(r)), ((R1 - R0) / 10 + 0.01, 0.07, 0.07), rot_z=am)
        # solar cells on the underside (inner ring) with grid lines
        rc0, rc1 = R0 + 0.05, R0 + 1.5
        cp = [P(a0 + 0.03, rc0, -0.035), P(a0 + 0.03, rc1, zr(rc1) - 0.035), P(a1 - 0.03, rc1, zr(rc1) - 0.035), P(a1 - 0.03, rc0, -0.035)]
        B.poly(cell, (cp, [(0, 1, 2, 3)]))
        for k in range(1, 6):
            r = rc0 + (rc1 - rc0) * k / 6
            B.box(cellgrid, P((a0 + a1) / 2, r, zr(r) - 0.04), (0.012, 2 * r * math.sin((a1 - a0) / 2 - 0.03), 0.006), rot_z=(a0 + a1) / 2)
    B.torus(frame, (0, 0, 0), R1, 0.05, 192, 8)
    B.torus(frame, (0, 0, 0), R0, 0.06, 96, 8)
    # service module: 12-sided gold MLI prism with panel seams
    hs = 1.3
    B.cyl(gold, (0, 0, hs / 2 + 0.02), R0 * 0.98, hs, seg=12, smooth=False)
    for i in range(12):
        a = (i + 0.5) / 12 * math.tau
        B.box(gold2, (math.cos(a) * R0 * 0.985, math.sin(a) * R0 * 0.985, hs / 2 + 0.02), (0.05, 0.05, hs), rot_z=a)
        for z in (0.35, 0.75, 1.15):
            B.box(gold2, (math.cos(a + math.pi / 12) * R0 * 0.955, math.sin(a + math.pi / 12) * R0 * 0.955, z), (0.03, 0.85, 0.02), rot_z=a + math.pi / 12)
    B.cyl(white, (0, 0, hs + 0.06), R0 * 0.99, 0.08, seg=12, smooth=False)
    # payload module thermal tent: faceted frustum + dome cap
    B.cyl(tent, (0, 0, hs + 0.1 + 1.1), R0 * 0.94, 2.2, seg=24, r2=R0 * 0.7, smooth=False)
    for i in range(24):
        a = i / 24 * math.tau
        r = R0 * 0.82
        B.box(frame, (math.cos(a) * r, math.sin(a) * r, hs + 1.2), (0.03, 0.03, 2.25), rot=Matrix.Rotation(a, 4, "Z") @ Matrix.Rotation(-0.105, 4, "Y"))
    B.sphere(tent, (0, 0, hs + 2.2), R0 * 0.7, seg=24, rings=12, scale=(1, 1, 0.35))
    for z in (hs + 0.4, hs + 1.2, hs + 1.95):
        rr = R0 * 0.94 - (z - hs - 0.1) / 2.2 * R0 * 0.24
        B.torus(frame, (0, 0, z), rr + 0.01, 0.025, 96, 6)
    # two telescope apertures (glinting mirror slots)
    for a in (0.6, 0.6 + math.radians(106.5)):
        B.box(glass, (math.cos(a) * R0 * 0.8, math.sin(a) * R0 * 0.8, hs + 1.35), (0.05, 0.7, 0.32), rot_z=a)
        B.box(frame, (math.cos(a) * R0 * 0.81, math.sin(a) * R0 * 0.81, hs + 1.35), (0.06, 0.8, 0.42), rot_z=a)
    # phased-array antenna and thrusters under the shield
    B.cyl(white, (0, 0, -0.25), 0.9, 0.18, seg=48)
    for i in range(14):
        a = i / 14 * math.tau
        B.box(cellgrid, (math.cos(a) * 0.55, math.sin(a) * 0.55, -0.35), (0.12, 0.12, 0.02), rot_z=a)
    for i in range(6):
        a = i / 6 * math.tau + 0.3
        B.cyl(frame, (math.cos(a) * 1.4, math.sin(a) * 1.4, hs * 0.5), 0.07, 0.25, 12, rot=Matrix.Rotation(math.pi / 2, 4, "Y") @ Matrix.Rotation(a, 4, "X"), r2=0.12)
    B.finish()
    export(os.path.join(OUT, "gaia.glb"))


if __name__ == "__main__":
    for name, fn in [("neighborhood", neighborhood), ("ladder_house", ladder_house), ("candy", candy), ("chamber", chamber), ("cake", cake), ("gaia", gaia)]:
        if not ONLY or name in ONLY:
            MATS.clear()
            fn()
