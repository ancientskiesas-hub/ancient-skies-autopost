"""'The Shortest Day' Short props: a snowy winter landscape at sunset.
Snow ground with soft wind drifts, a detailed log cabin (stacked logs, snow-laden roof, icicles, stone chimney,
glowing windows, porch, woodpile), a split-rail fence, bare deciduous trees (recursive branching) and a snowy
conifer treeline. Everything is planted on the ground heightfield here, so nothing floats.
Also exports reusable winter helpers (bare_tree, snow_pine, ground) for blender_christmas_supermoon.py.
Run: cd studio && python3 blender_shortest_day.py assets [winter]
Blender is Z-up; glTF export turns Blender +Y into three.js -Z (the default three camera direction).
"""
import bpy, math, random, sys, os
from mathutils import Vector, Matrix, noise
from blender_assets import Builder, mat, MATS, reset, export, OUT

ONLY = sys.argv[2:]


def fbm(x, y, oct=4, seed=0.0):
    return noise.fractal(Vector((x, y, seed)), 0.55, 2.0, oct, noise_basis="PERLIN_NEW")


def align(d):
    """Rotation matrix taking +Z to direction d."""
    return Vector(d).normalized().to_track_quat("Z", "Y").to_matrix().to_4x4()


# ---------------- ground ----------------
def make_ground_fn(seed=0.0, drift=0.35, hills=1.0, flat_r=None):
    def h(x, y):
        d = math.hypot(x, y)
        far = max(0.0, min(1.0, (d - 30) / 200))
        base = fbm(x * 0.012, y * 0.012, 4, seed) * (2.0 + 14.0 * far) * hills + far * far * 10 * hills
        # wind drifts: long soft ridges stretched across x
        dr = fbm(x * 0.03, y * 0.11, 3, seed + 5) * drift + abs(fbm(x * 0.06, y * 0.2, 2, seed + 9)) * drift * 0.5
        fine = fbm(x * 0.35, y * 0.35, 2, seed + 2) * 0.04
        v = base + dr + fine
        if flat_r:
            for (cx, cy, r, z) in flat_r:
                k = max(0.0, min(1.0, (math.hypot(x - cx, y - cy) - r) / (r * 0.8)))
                k = k * k * (3 - 2 * k)
                v = z * (1 - k) + v * k
        return v
    return h


def ground_mesh(name, h, m, xr=(-160, 160), yr=(-40, 330), nx=200, ny=220, power=1.7, cx=0.0):
    """Grid that is dense near the camera (y ~ 0, x ~ cx) and coarse far away."""
    verts, faces = [], []
    for j in range(ny + 1):
        v = j / ny
        y = yr[0] + (yr[1] - yr[0]) * v ** power
        for i in range(nx + 1):
            u = i / nx * 2 - 1
            x = cx + (u * abs(u) ** (power - 1)) * (xr[1] - xr[0]) / 2
            verts.append((x, y, h(x, y)))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.polygons.foreach_set("use_smooth", [True] * len(faces))
    me.update()
    uv = me.uv_layers.new(name="UVMap")
    for p in me.polygons:
        for li in p.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = (co.x / 6, co.y / 6)
    o = bpy.data.objects.new(name, me)
    o.data.materials.append(m)
    bpy.context.collection.objects.link(o)
    return o


# ---------------- trees ----------------
def tube(B, m, pts, radii, seg):
    """Continuous tapered tube along a polyline (no caps), rings shared so bends stay smooth."""
    verts, faces = [], []
    prev_n = None
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        n = d.orthogonal().normalized() if prev_n is None else (prev_n - d * prev_n.dot(d)).normalized()
        prev_n = n
        bnm = d.cross(n)
        for k in range(seg):
            a = k / seg * math.tau
            verts.append(tuple(p + (n * math.cos(a) + bnm * math.sin(a)) * radii[i]))
    for i in range(len(pts) - 1):
        for k in range(seg):
            k2 = (k + 1) % seg
            faces.append((i * seg + k, i * seg + k2, (i + 1) * seg + k2, (i + 1) * seg + k))
    B._add(m, verts, faces, True)


def bare_tree(B, bark, pos, H, rnd, depth=5, seg=9, lean=None, kids=(5, 4, 4, 3, 3)):
    """Recursive deciduous tree in winter (no leaves). Tapered tubes with natural wander; trunk sunk into the ground."""
    base = Vector(pos) - Vector((0, 0, 0.4))
    for k in range(5):  # root flare
        a = k / 5 * math.tau + rnd.random()
        d = Vector((math.cos(a), math.sin(a), -0.5)).normalized()
        tube(B, bark, [base + Vector((0, 0, 0.9)), base + Vector((0, 0, 0.9)) + d * H * 0.07], [H * 0.024, H * 0.008], 6)

    def branch(p, d, L, r, lvl):
        nseg = (7, 5, 4, 3, 2, 2)[lvl]
        pts, rad = [p.copy()], [r]
        for s in range(nseg):
            jitter = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))) * (0.10 + 0.07 * lvl)
            d = (d + jitter + Vector((0, 0, 0.12 if lvl < 3 else -0.04))).normalized()
            pts.append(pts[-1] + d * (L / nseg))
            rad.append(max(r * (1 - 0.8 * (s + 1) / nseg), 0.004))
        tube(B, bark, pts, rad, max(3, seg - 2 * lvl))
        if lvl >= depth:
            return
        nk = kids[lvl]
        for c in range(nk):
            f = (0.35 if lvl == 0 else 0.2) + (c + rnd.random() * 0.8) / nk * (0.75 if lvl == 0 else 0.8)
            f = min(f, 0.97)
            idx = f * nseg
            i0 = int(idx)
            q = pts[i0].lerp(pts[min(i0 + 1, nseg)], idx - i0)
            rq = rad[i0] + (rad[min(i0 + 1, nseg)] - rad[i0]) * (idx - i0)
            pd = (pts[min(i0 + 1, nseg)] - pts[i0]).normalized()
            ax = Matrix.Rotation(c * 2.39996 + rnd.random() * 0.8, 3, pd) @ pd.orthogonal().normalized()
            ang = math.radians(rnd.uniform(28, 55) if lvl < 3 else rnd.uniform(20, 45))
            cd = (Matrix.Rotation(ang, 3, ax) @ pd).normalized()
            branch(q, cd, L * rnd.uniform(0.5, 0.68) * (1.15 - 0.5 * f), rq * rnd.uniform(0.6, 0.8), lvl + 1)

    d0 = Vector((rnd.gauss(0, 0.05), rnd.gauss(0, 0.05), 1)).normalized() if lean is None else Vector(lean).normalized()
    branch(base, d0, H * 0.6, H * 0.03, 0)


def snow_pine(B, trunk, needle, pos, H, rnd, tiers=None):
    """Conifer with drooping layered fronds; the three.js shader whitens the upward faces into snow."""
    x, y, z0 = pos
    B.cyl(trunk, (x, y, z0 + H * 0.42), 0.02 * H, H * 0.9, 8, r2=0.006 * H)
    levels = tiers or int(10 + H * 0.9)
    for i in range(levels):
        f = i / levels
        z = z0 + H * (0.1 + 0.9 * f)
        R = H * 0.27 * (1 - f) ** 0.95 + 0.05
        nb = max(5, int(10 - f * 5))
        for k in range(nb):
            a = k / nb * math.tau + rnd.random() * 0.7 + i * 1.3
            L = R * (0.8 + rnd.random() * 0.4)
            droop = 0.3 + 0.2 * rnd.random()
            w = L * 0.42
            dv = Vector((math.cos(a), math.sin(a), 0))
            sd = Vector((-math.sin(a), math.cos(a), 0))
            c0 = Vector((x, y, z))
            pts = [c0]
            segs = 4
            for s in range(1, segs + 1):
                t = s / segs
                cw = w * math.sin(t * math.pi * 0.9 + 0.1) * (0.8 + 0.4 * rnd.random())
                c = c0 + dv * L * t + Vector((0, 0, -droop * L * t * t))
                pts.append(c + sd * cw + Vector((0, 0, -0.06 * L)))
                pts.append(c - sd * cw + Vector((0, 0, -0.06 * L)))
                pts.append(c + Vector((0, 0, 0.05 * L)))  # ridge so the frond has a roof shape
            faces = [(0, 1, 3), (0, 3, 2)]
            for s in range(segs - 1):
                l1, r1_, m1 = 1 + 3 * s, 2 + 3 * s, 3 + 3 * s
                l2, r2_, m2 = l1 + 3, r1_ + 3, m1 + 3
                faces.append((l1, l2, m2, m1))
                faces.append((m1, m2, r2_, r1_))
            B._add(needle, [tuple(p) for p in pts], faces, True)


# ---------------- cabin ----------------
def cabin(B, origin, rot, gz, M):
    """Log cabin. origin = ground centre (x, y), rot = yaw, gz = ground height. Front faces local -Y."""
    R = Matrix.Translation((origin[0], origin[1], gz)) @ Matrix.Rotation(rot, 4, "Z")
    T = lambda p: R @ Vector(p)
    Rr = lambda m: R.to_3x3().to_4x4() @ m
    W, D, WH = 7.0, 5.6, 2.75
    lr = 0.17
    rnd = random.Random(5)
    # stone foundation
    for i in range(int(W / 0.45) + 1):
        for side in (-1, 1):
            x = -W / 2 + i * 0.45
            B.box(M["stone"], T((x, side * D / 2, -0.05)), (0.44 + rnd.random() * 0.05, 0.5, 0.42 + rnd.random() * 0.08), rot + rnd.uniform(-0.05, 0.05))
    for i in range(int(D / 0.45) + 1):
        for side in (-1, 1):
            y = -D / 2 + i * 0.45
            B.box(M["stone"], T((side * W / 2, y, -0.05)), (0.5, 0.44 + rnd.random() * 0.05, 0.42 + rnd.random() * 0.08), rot + rnd.uniform(-0.05, 0.05))
    B.box(M["wall_dark"], T((0, 0, WH / 2 + 0.1)), (W - 0.2, D - 0.2, WH), rot)  # inner core so gaps between logs look dark
    n = int(WH / (lr * 1.85))
    for k in range(n):
        z = 0.2 + k * lr * 1.85
        jit = lambda: rnd.uniform(-0.03, 0.03)
        for side in (-1, 1):
            # long walls (along x), interleaved by half a log with the short walls
            L = W + 0.7 + jit()
            B.cyl(M["log"], T((jit(), side * D / 2, z)), lr * rnd.uniform(0.95, 1.05), L, 14, rot=Rr(Matrix.Rotation(math.pi / 2, 4, "Y")))
            L2 = D + 0.7 + jit()
            B.cyl(M["log"], T((side * W / 2, jit(), z + lr * 0.92)), lr * rnd.uniform(0.95, 1.05), L2, 14, rot=Rr(Matrix.Rotation(math.pi / 2, 4, "X")))
            # end grain discs at the corners
            for e in (-1, 1):
                B.cyl(M["endgrain"], T((e * (L / 2 + 0.005), side * D / 2, z)), lr * 0.9, 0.02, 12, rot=Rr(Matrix.Rotation(math.pi / 2, 4, "Y")))
                B.cyl(M["endgrain"], T((side * W / 2, e * (L2 / 2 + 0.005), z + lr * 0.92)), lr * 0.9, 0.02, 12, rot=Rr(Matrix.Rotation(math.pi / 2, 4, "X")))
    top = 0.2 + n * lr * 1.85
    # log gables (shortening logs up to the ridge) on the short walls
    pitch = math.radians(34)
    ov = 0.55
    rh = (D / 2 + ov) * math.tan(pitch)
    gk = int((D / 2) * math.tan(pitch) / (lr * 1.85))
    for k in range(gk):
        z = top + k * lr * 1.85
        half = D / 2 - (k * lr * 1.85 + lr) / math.tan(pitch)
        if half < 0.2:
            break
        for side in (-1, 1):
            B.cyl(M["log"], T((side * W / 2, 0, z + lr * 0.92)), lr, half * 2, 12, rot=Rr(Matrix.Rotation(math.pi / 2, 4, "X")))
    # gable triangle backing
    for side in (-1, 1):
        B.poly(M["wall_dark"], ([T((side * (W / 2 - 0.12), -D / 2, top)), T((side * (W / 2 - 0.12), D / 2, top)), T((side * (W / 2 - 0.12), 0, top + (D / 2) * math.tan(pitch)))], [(0, 1, 2)]))
    # purlins / ridge beam poking out of the gables
    for yy in (-D / 4, 0, D / 4):
        zz = top + (D / 2 - abs(yy)) * math.tan(pitch) - 0.12
        B.cyl(M["log"], T((0, yy, zz)), 0.12, W + 1.6, 12, rot=Rr(Matrix.Rotation(math.pi / 2, 4, "Y")))
    # roof: two slabs (dark metal) with a thick snow layer on top, rounded snow lip and icicles
    zr = top + rh - (ov) * math.tan(pitch)
    zr = top + (D / 2) * math.tan(pitch) + 0.08
    for side in (-1, 1):
        slope = Matrix.Rotation(-side * pitch, 4, "X")
        half = (D / 2 + ov) / math.cos(pitch)
        c = Vector((0, side * (D / 2 + ov) / 2, zr - (D / 2 + ov) / 2 * math.tan(pitch)))
        B.box(M["roof"], T(c), (W + 1.5, half, 0.1), rot=Rr(slope))
        # fascia board
        B.box(M["trim"], T(c + Vector((0, side * (half / 2) * math.cos(pitch), -(half / 2) * math.sin(pitch) - 0.05))), (W + 1.52, 0.05, 0.22), rot=Rr(slope))
        # snow slab, slightly lumpy (3 pieces)
        for k in range(6):
            xk = -W / 2 - 0.55 + (k + 0.5) * (W + 1.1) / 6
            th = 0.26 + 0.05 * math.sin(k * 1.7)
            B.box(M["snow"], T(c + Vector((xk, 0, 0)) + (Rr(slope) @ Vector((0, 0, 0.06 + th / 2))).to_3d()), ((W + 1.1) / 6 + 0.02, half - 0.05, th), rot=Rr(slope))
        # rounded snow lip along the eave
        lipc = c + Vector((0, side * (half / 2) * math.cos(pitch), -(half / 2) * math.sin(pitch))) + (Rr(slope) @ Vector((0, 0, 0.18))).to_3d()
        B.cyl(M["snow"], T(lipc), 0.2, W + 1.1, 16, rot=Rr(Matrix.Rotation(math.pi / 2, 4, "Y")))
        # icicles hanging from the lip
        for i in range(46):
            xi = -W / 2 - 0.4 + rnd.random() * (W + 0.8)
            L = 0.08 + rnd.random() ** 2 * 0.55
            base = T(lipc + Vector((xi, side * 0.05, -0.16)))
            B.cyl(M["ice"], base - Vector((0, 0, L / 2)), 0.035 * (0.6 + rnd.random() * 0.6), L, 6, r2=0.003)
    # ridge snow
    B.cyl(M["snow"], T((0, 0, zr + 0.22)), 0.2, W + 1.1, 16, rot=Rr(Matrix.Rotation(math.pi / 2, 4, "Y")))
    # stone chimney on the right gable
    cx = W / 2 + 0.45
    rs = random.Random(9)
    zc = -0.2
    while zc < zr + 1.4:
        for ix in range(3):
            for iy in range(3):
                if ix == 1 and iy == 1:
                    continue
                s = 0.36 + rs.random() * 0.08
                B.box(M["stone"], T((cx - 0.4 + ix * 0.4, -0.4 + iy * 0.4, zc + 0.12)), (s, s, 0.24 + rs.random() * 0.04), rot + rs.uniform(-0.08, 0.08))
        zc += 0.26
    B.box(M["stone"], T((cx, 0, zc + 0.08)), (1.35, 1.35, 0.12), rot)
    B.box(M["snow"], T((cx, 0, zc + 0.2)), (1.25, 1.25, 0.14), rot)
    B.box(M["soot"], T((cx, 0, zc + 0.27)), (0.5, 0.5, 0.06), rot)
    # front: door, two windows, porch deck + steps, lantern
    fy = -D / 2 - lr
    B.box(M["trim"], T((0.6, fy - 0.02, 1.05)), (1.1, 0.1, 2.15), rot)
    for i in range(6):
        B.box(M["door"], T((0.6 - 0.42 + i * 0.168, fy - 0.07, 1.03)), (0.16, 0.06, 1.98), rot)
    B.box(M["iron"], T((0.95, fy - 0.12, 1.0)), (0.05, 0.05, 0.14), rot)
    for wx in (-2.0, 2.4):
        B.box(M["trim"], T((wx, fy - 0.03, 1.45)), (1.25, 0.12, 1.15), rot)
        B.box(M["window"], T((wx, fy - 0.08, 1.45)), (1.05, 0.04, 0.95), rot)
        B.box(M["trim"], T((wx, fy - 0.11, 1.45)), (0.06, 0.04, 0.95), rot)
        B.box(M["trim"], T((wx, fy - 0.11, 1.45)), (1.05, 0.04, 0.06), rot)
        B.box(M["trim"], T((wx, fy - 0.16, 0.86)), (1.4, 0.24, 0.07), rot)
        B.box(M["snow"], T((wx, fy - 0.17, 0.92)), (1.36, 0.22, 0.06), rot)
        for sx in (-1, 1):  # shutters
            for b in range(5):
                B.box(M["shutter"], T((wx + sx * 0.82, fy - 0.08, 1.0 + b * 0.22)), (0.38, 0.04, 0.2), rot)
    # porch deck
    for i in range(14):
        B.box(M["plank"], T((-W / 2 + 0.3 + i * (W - 0.6) / 14 + 0.24, fy - 0.8, 0.3)), ((W - 0.6) / 14 - 0.02, 1.4, 0.06), rot)
    B.box(M["snow"], T((-1.8, fy - 0.85, 0.36)), (3.0, 1.2, 0.05), rot)
    for s in range(2):
        B.box(M["plank"], T((0.6, fy - 1.65 - s * 0.32, 0.2 - s * 0.12)), (1.5, 0.34, 0.06), rot)
    B.cyl(M["iron"], T((-0.15, fy - 0.15, 2.05)), 0.03, 0.3, 8, rot=Rr(Matrix.Rotation(math.pi / 2, 4, "X")))
    B.box(M["lantern"], T((-0.15, fy - 0.32, 1.92)), (0.18, 0.18, 0.26), rot)
    # woodpile against the left wall
    for row in range(6):
        for i in range(12 - row % 2):
            p = T((-W / 2 - 0.55, -1.8 + i * 0.26 + (row % 2) * 0.13, 0.15 + row * 0.24))
            B.cyl(M["log"], p, 0.12, 0.9, 9, rot=Rr(Matrix.Rotation(math.pi / 2, 4, "Y")))
            B.cyl(M["endgrain"], p + (R.to_3x3() @ Vector((-0.455, 0, 0))), 0.11, 0.02, 9, rot=Rr(Matrix.Rotation(math.pi / 2, 4, "Y")))
    B.box(M["snow"], T((-W / 2 - 0.55, -0.4, 0.15 + 6 * 0.24 + 0.02)), (1.0, 3.2, 0.12), rot)
    return T


def fence(B, M, pts, h):
    """Post-and-rail fence along a polyline of (x, y); posts sunk into the snow."""
    rnd = random.Random(3)
    for a, b in zip(pts[:-1], pts[1:]):
        a, b = Vector(a), Vector(b)
        n = max(1, int((b - a).length / 2.6))
        for i in range(n):
            p = a + (b - a) * (i / n)
            q = a + (b - a) * ((i + 1) / n)
            zp, zq = h(p.x, p.y), h(q.x, q.y)
            tilt = Matrix.Rotation(rnd.uniform(-0.05, 0.05), 4, "X") @ Matrix.Rotation(rnd.uniform(-0.05, 0.05), 4, "Y")
            B.cyl(M["post"], (p.x, p.y, zp + 0.45), 0.08, 1.5, 8, rot=tilt)
            B.cyl(M["snow"], (p.x, p.y, zp + 1.2), 0.1, 0.07, 10)
            for rz in (0.55, 1.0):
                pa, pb = Vector((p.x, p.y, zp + rz)), Vector((q.x, q.y, zq + rz + rnd.uniform(-0.05, 0.05)))
                d = pb - pa
                B.cyl(M["rail"], (pa + pb) / 2, 0.055, d.length + 0.25, 7, rot=align(d))


def winter_mats():
    return {
        "snow": mat("snow", (0.92, 0.95, 1.0), 0.75),
        "ground": mat("snow_ground", (0.9, 0.93, 1.0), 0.8),
        "log": mat("wood_log", (0.30, 0.20, 0.13), 0.85),
        "endgrain": mat("wood_end", (0.62, 0.46, 0.3), 0.8),
        "wall_dark": mat("wall_dark", (0.05, 0.035, 0.025), 0.95),
        "roof": mat("roof_metal", (0.12, 0.14, 0.15), 0.45, metal=0.6),
        "trim": mat("wood_trim", (0.22, 0.14, 0.09), 0.7),
        "door": mat("wood_door", (0.36, 0.17, 0.08), 0.6),
        "shutter": mat("wood_shutter", (0.12, 0.22, 0.16), 0.7),
        "plank": mat("wood_plank", (0.33, 0.24, 0.16), 0.85),
        "stone": mat("stone", (0.42, 0.40, 0.38), 0.9),
        "soot": mat("soot", (0.02, 0.02, 0.02), 1.0),
        "iron": mat("iron", (0.05, 0.05, 0.05), 0.4, metal=0.9),
        "window": mat("window_glow", (0.9, 0.6, 0.3), 0.2, emit=(1.0, 0.62, 0.28), emit_strength=3.0),
        "lantern": mat("lantern_glow", (1.0, 0.7, 0.35), 0.3, emit=(1.0, 0.68, 0.3), emit_strength=5.0),
        "ice": mat("ice", (0.75, 0.85, 0.95), 0.08, trans=0.6),
        "post": mat("wood_post", (0.26, 0.2, 0.15), 0.9),
        "rail": mat("wood_rail", (0.3, 0.23, 0.17), 0.9),
        "bark": mat("bark", (0.16, 0.13, 0.11), 0.92),
        "trunk": mat("pine_trunk", (0.12, 0.08, 0.05), 0.9),
        "needle": mat("pine_needles", (0.05, 0.11, 0.07), 0.85),
    }


def link_copy(src_objs, name, loc, rot_z=0.0, scale=1.0):
    """Linked duplicate (shared mesh) so the GLB stays small; the three.js side instances these."""
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    for o in src_objs:
        c = bpy.data.objects.new(o.name + "_" + name, o.data)
        bpy.context.collection.objects.link(c)
        c.parent = e
    e.location = loc
    e.rotation_euler = (0, 0, rot_z)
    e.scale = (scale, scale, scale)
    return e


def winter():
    reset()
    M = winter_mats()
    # flatten pads for the cabin and fence line so they sit on level snow
    h = make_ground_fn(seed=1.3, drift=0.45, flat_r=[(-10, 34, 6.0, 0.6)])
    ground_mesh("snow_ground", h, M["ground"])
    rnd = random.Random(11)
    B = Builder()
    cabin(B, (-10, 34), math.radians(28), h(-10, 34) - 0.05, M)
    # snow banked against the cabin walls and foundation (drifts)
    for i in range(22):
        a = i / 22 * math.tau
        p = Vector((-10 + math.cos(a) * 4.6, 34 + math.sin(a) * 3.8, 0))
        B.sphere(M["snow"], (p.x, p.y, h(p.x, p.y) - 0.05), 0.9 + rnd.random() * 0.4, seg=14, rings=8, scale=(1.4, 1.0, 0.32))
    fence(B, M, [(-3, 4), (2, 14), (6, 26), (8, 40), (9, 58), (14, 80)], h)
    fence(B, M, [(-14, 26), (-22, 24), (-34, 20)], h)
    for i in range(30):  # small drifts at fence posts
        x, y = 2 + rnd.uniform(-4, 9), 6 + i * 2.3
        B.sphere(M["snow"], (x, y, h(x, y) - 0.1), 0.6 + rnd.random() * 0.6, seg=12, rings=7, scale=(1.8, 0.9, 0.28))
    B.finish("land_")

    # tree variants (built at origin, then linked copies planted on the ground)
    bares = []
    for i, Ht in enumerate((13.0, 10.0, 15.0, 8.0, 11.0)):
        Bt = Builder()
        bare_tree(Bt, M["bark"], (0, 0, 0), Ht, random.Random(40 + i), depth=5 if i < 3 else 4)
        bares.append(Bt.finish(f"bare{i}_"))
    pines = []
    for i, Ht in enumerate((11.0, 8.0, 14.0)):
        Bp = Builder()
        snow_pine(Bp, M["trunk"], M["needle"], (0, 0, 0), Ht, random.Random(70 + i))
        pines.append(Bp.finish(f"spine{i}_"))
    k = 0
    # hero bare trees near the camera and around the cabin (planted)
    for (x, y, v, s, r) in [(7, 17, 0, 1.0, 0.3), (-22, 44, 2, 1.0, 1.2), (16, 46, 1, 1.1, 2.0), (-4, 52, 4, 0.9, 0.7), (24, 30, 3, 1.2, 4.0), (-30, 30, 1, 1.0, 5.0)]:
        link_copy(bares[v], f"bt{k}", (x, y, h(x, y)), r, s); k += 1
    # scattered bare trees in the middle distance
    for i in range(60):
        x, y = rnd.uniform(-120, 120), rnd.uniform(60, 170)
        if abs(x - 3) < 14 and y < 120:
            continue  # keep the sunset gap open
        link_copy(bares[rnd.randrange(5)], f"bt{k}", (x, y, h(x, y)), rnd.random() * 6, rnd.uniform(0.8, 1.3)); k += 1
    # dark conifer treeline on the far ridge, with a gap where the sun sets
    for i in range(240):
        a = rnd.uniform(-1.25, 1.25)
        d = rnd.uniform(170, 290)
        x, y = math.sin(a) * d, math.cos(a) * d
        if abs(math.degrees(a) - 4) < 5:
            continue
        link_copy(pines[rnd.randrange(3)], f"pt{k}", (x, y, h(x, y) - 0.3), rnd.random() * 6, rnd.uniform(0.9, 1.6)); k += 1
    for i in range(14):  # a few closer pines
        x, y = rnd.choice([-1, 1]) * rnd.uniform(18, 60), rnd.uniform(40, 120)
        link_copy(pines[rnd.randrange(3)], f"pt{k}", (x, y, h(x, y) - 0.2), rnd.random() * 6, rnd.uniform(0.8, 1.2)); k += 1
    for objs in bares + pines:
        for o in objs:
            bpy.data.objects.remove(o)  # sources only; the linked copies keep the meshes
    export(os.path.join(OUT, "winter_land.glb"))


if __name__ == "__main__":
    for name, fn in [("winter", winter)]:
        if not ONLY or name in ONLY:
            MATS.clear()
            fn()
