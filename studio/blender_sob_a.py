"""'Star of Bethlehem' long-form, PART A props (hook, intro, Audible break, calendar problem).
sob_a_town.glb   : an ancient Judean hill town on a ridge (Bethlehem / Jerusalem stand-in): ~110 flat-roof stone
                   houses with parapets, protruding roof beams, plastered roofs, lit and dark windows, doors with
                   lintels, outside stairs, small domes, rooftop jars and awnings; a town wall with gate towers;
                   terrace walls on the slopes; date palms, olive trees, boulders; a well with a stone trough;
                   Herod's palace (podium, crenellated walls, three great towers, colonnade, torches) as the
                   group "palace" (the JS hides it for Bethlehem shots). Ground heightfield "town_ground" spans
                   1.6 km with desert flats and far hills, everything planted on it.
sob_a_props.glb  : "tablet_set" (Babylonian clay almanac tablet with cuneiform rows, a broken tablet, reed stylus,
                   clay oil lamp with flame, mud-brick ledge), "kepler_room" (plaster room corner with window
                   opening, plank floor, oak desk with turned legs, candle, inkwell, quill, books, brass armillary
                   sphere, brass refractor on a tripod), "scriptorium" (stone wall with arched window, sloped
                   writing desk, stool, candle, inkhorn, codex shelf, flagstone floor).
sob_a_camel.glb  : a dromedary with a robed rider and saddle cloth; legs are separate pivoted objects
                   (camel_leg_FL/FR/BL/BR upper, *_lo lower) so the JS can walk it.
Run: cd studio && python3 blender_sob_a.py assets [town|props|camel]
Blender Z-up; glTF turns Blender +Y (north) into three.js -Z.
"""
import bpy, math, random, sys, os
from mathutils import Vector, Matrix, noise
from blender_assets import Builder, mat, MATS, reset, export, OUT
from blender_shortest_day import tube, align, link_copy

ONLY = sys.argv[2:]


def fbm(x, y, oct=4, seed=0.0):
    return noise.fractal(Vector((x, y, seed)), 0.55, 2.0, oct, noise_basis="PERLIN_NEW")


def sm(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


# ---------------- ground ----------------
def H(x, y):
    """Town ridge (top ~ +28 m) running east-west, rolling desert hills around, higher hills far out."""
    d = math.hypot(x, y)
    ridge = 28.0 * math.exp(-(x / 210.0) ** 2 - (y / 75.0) ** 2)
    crest = 3.0 * math.exp(-(x / 60.0) ** 2 - ((y - 8) / 30.0) ** 2)
    roll = fbm(x * 0.0045, y * 0.0045, 4, 1.3) * 22.0 * sm((d - 120) / 260)
    far = sm((d - 380) / 420) * 70.0 * (0.6 + 0.4 * fbm(x * 0.002, y * 0.002, 2, 7.1))
    fine = fbm(x * 0.05, y * 0.05, 3, 4.2) * 0.9 + fbm(x * 0.3, y * 0.3, 2, 9.9) * 0.12
    return ridge + crest + roll + far + fine


def ground(m, half=800, n=300, p=1.8):
    verts, faces = [], []
    for j in range(n + 1):
        v = j / n * 2 - 1
        y = (v * abs(v) ** (p - 1)) * half
        for i in range(n + 1):
            u = i / n * 2 - 1
            x = (u * abs(u) ** (p - 1)) * half
            verts.append((x, y, H(x, y)))
    for j in range(n):
        for i in range(n):
            a = j * (n + 1) + i
            faces.append((a, a + 1, a + n + 2, a + n + 1))
    me = bpy.data.meshes.new("town_ground")
    me.from_pydata(verts, [], faces)
    me.polygons.foreach_set("use_smooth", [True] * len(faces))
    me.update()
    o = bpy.data.objects.new("town_ground", me)
    o.data.materials.append(m)
    bpy.context.collection.objects.link(o)
    return o


def town_mats():
    return {
        "ground": mat("earth_ground", (0.42, 0.33, 0.24), 0.97),
        "stones": [mat("stone_a", (0.74, 0.66, 0.53), 0.9), mat("stone_b", (0.66, 0.58, 0.46), 0.9),
                   mat("stone_c", (0.80, 0.73, 0.60), 0.88), mat("stone_d", (0.58, 0.50, 0.40), 0.92)],
        "roof": mat("plaster_roof", (0.70, 0.64, 0.55), 0.85),
        "wood": mat("wood_dark", (0.16, 0.10, 0.06), 0.8),
        "beam": mat("wood_beam", (0.28, 0.19, 0.12), 0.85),
        "lit": mat("window_lit", (0.95, 0.6, 0.28), 0.4, emit=(1.0, 0.55, 0.2), emit_strength=3.0),
        "dim": mat("window_dim", (0.6, 0.35, 0.15), 0.4, emit=(0.9, 0.45, 0.15), emit_strength=0.9),
        "dark": mat("window_dark", (0.02, 0.018, 0.015), 0.9),
        "cloths": [mat("cloth_red", (0.42, 0.08, 0.05), 0.95), mat("cloth_blue", (0.08, 0.14, 0.32), 0.95),
                   mat("cloth_sand", (0.62, 0.52, 0.36), 0.95)],
        "jar": mat("clay_jar", (0.55, 0.30, 0.17), 0.75),
        "palm_trunk": mat("palm_trunk", (0.30, 0.23, 0.16), 0.95),
        "palm_frond": mat("palm_frond", (0.12, 0.20, 0.08), 0.8),
        "dates": mat("palm_dates", (0.45, 0.20, 0.06), 0.6),
        "olive_bark": mat("olive_bark", (0.25, 0.22, 0.18), 0.95),
        "olive_leaf": mat("olive_leaf", (0.20, 0.25, 0.17), 0.85),
        "rock": mat("rock", (0.52, 0.47, 0.40), 0.95),
        "wall": mat("stone_wall", (0.62, 0.55, 0.44), 0.92),
        "palace": mat("stone_palace", (0.66, 0.58, 0.46), 0.85),
        "marble": mat("marble", (0.90, 0.88, 0.82), 0.35),
        "gold": mat("gilt", (0.9, 0.7, 0.3), 0.3, metal=1.0),
        "flame": mat("flame", (1.0, 0.6, 0.2), 0.5, emit=(1.0, 0.55, 0.15), emit_strength=12.0),
        "iron": mat("iron_black", (0.05, 0.05, 0.05), 0.5, metal=0.8),
        "water": mat("well_water", (0.02, 0.03, 0.04), 0.05),
        "shrub": mat("shrub", (0.17, 0.19, 0.11), 0.9),
    }


def rock(B, m, c, r, rnd, flat=0.6):
    v, f = B._unit_sphere(10, 7)
    s = rnd.random() * 10
    pts = []
    for p in v:
        k = 1 + 0.28 * noise.noise(Vector((p[0] * 1.7 + s, p[1] * 1.7, p[2] * 1.7)))
        pts.append((c[0] + p[0] * r * k * (0.8 + rnd.random() * 0.1), c[1] + p[1] * r * k, c[2] + p[2] * r * k * flat))
    B._add(m, pts, f, True)


def house(B, M, x, y, rot, rnd, w, d, h, big=False):
    zs = [H(x + cx, y + cy) for cx in (-w / 2, w / 2) for cy in (-d / 2, d / 2)]
    gz = min(zs) - 0.6
    top = max(zs) + h
    R = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(rot, 4, "Z")
    T = lambda p: R @ Vector(p)
    st = rnd.choice(M["stones"])
    hh = top - gz
    B.box(st, T((0, 0, gz + hh / 2)), (w, d, hh), rot)
    # stone courses on the front: slightly proud bands every 0.55 m (catch light as relief)
    for k in range(int((top - max(zs)) / 0.55) + 2):
        z = top - 0.3 - k * 0.55
        if z < zs[0] - 0.4 and z < zs[1] - 0.4:
            break
        B.box(st, T((0, -d / 2 - 0.02, z)), (w + 0.02, 0.05, 0.06), rot)
    # roof slab + parapet
    B.box(M["roof"], T((0, 0, top + 0.06)), (w - 0.1, d - 0.1, 0.12), rot)
    ph = 0.45 + rnd.random() * 0.4
    for sx, sy, sw, sd in ((0, -d / 2 + 0.15, w, 0.3), (0, d / 2 - 0.15, w, 0.3), (-w / 2 + 0.15, 0, 0.3, d), (w / 2 - 0.15, 0, 0.3, d)):
        B.box(st, T((sx, sy, top + ph / 2)), (sw, sd, ph), rot)
        B.box(M["roof"], T((sx, sy, top + ph + 0.03)), (sw + 0.06, sd + 0.06, 0.06), rot)
    # protruding roof beams on the front and back faces
    nb = int(w / 0.9)
    for i in range(nb):
        bx = -w / 2 + (i + 0.5) * w / nb
        for sy in (-1, 1):
            B.box(M["beam"], T((bx, sy * (d / 2 + 0.18), top - 0.22)), (0.18, 0.4, 0.18), rot)
    # door with stone lintel
    fz = H(*tuple(T((0, -d / 2, 0)))[:2])
    dx = (rnd.random() - 0.5) * (w - 2.2)
    B.box(M["wood"], T((dx, -d / 2 - 0.03, fz + 1.0)), (1.0, 0.08, 2.0), rot)
    B.box(st, T((dx, -d / 2 - 0.08, fz + 2.12)), (1.5, 0.22, 0.26), rot)
    B.box(st, T((dx, -d / 2 - 0.25, fz + 0.06)), (1.4, 0.5, 0.12), rot)
    # windows (small, high, deep-set)
    nw = 1 + int(w / 3.2)
    for i in range(nw):
        wx = -w / 2 + (i + 0.5) * w / nw
        if abs(wx - dx) < 1.0:
            continue
        wz = top - 1.2 - rnd.random() * 0.4
        if wz < fz + 0.8:
            continue
        r_ = rnd.random()
        gm = M["lit"] if r_ < 0.38 else (M["dim"] if r_ < 0.55 else M["dark"])
        B.box(gm, T((wx, -d / 2 - 0.01, wz)), (0.55, 0.06, 0.75), rot)
        B.box(st, T((wx, -d / 2 - 0.1, wz - 0.42)), (0.8, 0.22, 0.09), rot)
        B.box(M["beam"], T((wx, -d / 2 - 0.08, wz + 0.42)), (0.75, 0.16, 0.08), rot)
    # side window
    if rnd.random() < 0.6:
        sx = rnd.choice((-1, 1))
        r_ = rnd.random()
        gm = M["lit"] if r_ < 0.4 else M["dark"]
        B.box(gm, T((sx * (w / 2 + 0.01), 0, top - 1.3)), (0.06, 0.55, 0.7), rot)
    # outside staircase up to the roof
    if rnd.random() < 0.35 and h > 2.5:
        sx = rnd.choice((-1, 1))
        n = int(h / 0.25)
        for i in range(n):
            zz = top - (n - i) * 0.25 + 0.125
            yy = -d / 2 + 0.4 + i * (d - 0.8) / n
            bz = H(*tuple(T((sx * (w / 2 + 0.5), yy, 0)))[:2]) - 0.3
            B.box(st, T((sx * (w / 2 + 0.5), yy, (bz + zz + 0.125) / 2)), (1.0, (d - 0.8) / n + 0.02, zz + 0.125 - bz), rot)
    # dome
    if rnd.random() < 0.18:
        r = min(w, d) * 0.28
        B.sphere(M["roof"], tuple(T((0, 0, top + 0.1))), r, seg=20, rings=10, scale=(1, 1, 0.75))
        B.cyl(st, tuple(T((0, 0, top + 0.1))), r * 1.02, 0.3, 20)
    # upper room on part of the roof
    elif rnd.random() < 0.3:
        uw, ud, uh = w * 0.45, d * 0.5, 2.3
        ux = rnd.choice((-1, 1)) * (w - uw) / 2 * 0.8
        B.box(st, T((ux, d * 0.2, top + uh / 2)), (uw, ud, uh), rot)
        B.box(M["roof"], T((ux, d * 0.2, top + uh + 0.06)), (uw + 0.2, ud + 0.2, 0.12), rot)
        gm = M["lit"] if rnd.random() < 0.5 else M["dark"]
        B.box(gm, T((ux, d * 0.2 - ud / 2 - 0.01, top + 1.4)), (0.5, 0.06, 0.6), rot)
        for i in range(3):
            B.box(M["beam"], T((ux - uw / 3 + i * uw / 3, d * 0.2 - ud / 2 - 0.15, top + uh - 0.15)), (0.14, 0.35, 0.14), rot)
    # rooftop things: storage jars, a cloth awning on poles, a ladder
    for i in range(rnd.randint(0, 3)):
        jx, jy = (rnd.random() - 0.5) * (w - 1.2), (rnd.random() - 0.5) * (d - 1.2)
        p = T((jx, jy, top + 0.12))
        B.sphere(M["jar"], (p.x, p.y, p.z + 0.32), 0.28, seg=12, rings=8, scale=(1, 1, 1.25))
        B.cyl(M["jar"], (p.x, p.y, p.z + 0.68), 0.1, 0.12, 10)
    if rnd.random() < 0.25:
        cm = rnd.choice(M["cloths"])
        ax, ay = (rnd.random() - 0.5) * (w - 3), (rnd.random() - 0.5) * (d - 3)
        for px, py in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
            B.cyl(M["beam"], tuple(T((ax + px * 1.1, ay + py * 0.9, top + 1.0))), 0.05, 2.0, 6)
        B.box(cm, T((ax, ay, top + 2.02)), (2.5, 2.1, 0.03), rot, rot=Matrix.Rotation(rot, 4, "Z") @ Matrix.Rotation(0.12, 4, "X"))
    return top


def palm(B, M, rnd, Hh=9.0):
    lean = Vector(((rnd.random() - 0.5) * 0.25, (rnd.random() - 0.5) * 0.25, 1)).normalized()
    pts, radii = [], []
    n = 22
    for i in range(n + 1):
        t = i / n
        p = Vector((lean.x * Hh * t * t, lean.y * Hh * t * t, Hh * t))
        pts.append(p)
        radii.append(0.24 * (1 - 0.3 * t) * (1.06 if i % 2 else 0.94))
    tube(B, M["palm_trunk"], pts, radii, 10)
    top = pts[-1]
    # leaf-base boots around the crown
    for k in range(10):
        a = k / 10 * math.tau
        B.sphere(M["palm_trunk"], tuple(top + Vector((math.cos(a) * 0.22, math.sin(a) * 0.22, -0.35))), 0.16, 6, 4, (1, 1, 2))
    # date clusters
    for k in range(4):
        a = k / 4 * math.tau + 0.4
        B.sphere(M["dates"], tuple(top + Vector((math.cos(a) * 0.35, math.sin(a) * 0.35, -0.7))), 0.2, 8, 6, (1, 1, 1.6))
    nf = 18
    for f in range(nf):
        a = f / nf * math.tau + rnd.random() * 0.2
        up = 0.9 - (f % 3) * 0.5 + rnd.random() * 0.2
        L = 3.4 + rnd.random() * 0.8
        dirh = Vector((math.cos(a), math.sin(a), 0))
        side = Vector((-math.sin(a), math.cos(a), 0))
        spine = []
        for i in range(13):
            t = i / 12
            ang = up - t * t * 2.0
            spine.append(top + dirh * (L * t) + Vector((0, 0, L * 0.55 * (math.sin(ang) * t + 0.1 * t))))
        tube(B, M["palm_frond"], spine, [0.035 * (1 - i / 13) + 0.006 for i in range(13)], 4)
        verts, faces = [], []
        for i in range(2, 24):
            t = i / 23
            fi = t * 12
            i0 = min(int(fi), 11)
            p = spine[i0].lerp(spine[i0 + 1], fi - i0)
            ll = 0.85 * math.sin(math.pi * min(1, t * 1.05)) + 0.12
            for s in (-1, 1):
                droop = 0.35 + 0.25 * t
                tip = p + side * s * ll * 0.9 + Vector((0, 0, -droop * ll)) + dirh * 0.28
                b0 = len(verts)
                verts += [tuple(p - dirh * 0.06), tuple(p + dirh * 0.1), tuple(tip + dirh * 0.05), tuple(tip - dirh * 0.03)]
                faces.append((b0, b0 + 1, b0 + 2, b0 + 3))
        B._add(M["palm_frond"], verts, faces, False)


def olive(B, M, rnd, Hh=4.5):
    pts, radii = [], []
    p = Vector((0, 0, -0.3))
    for i in range(7):
        pts.append(p.copy())
        radii.append(0.32 * (1 - i / 9) * (1.15 if i % 2 else 0.9))
        p += Vector(((rnd.random() - 0.5) * 0.5, (rnd.random() - 0.5) * 0.5, Hh * 0.45 / 6))
    tube(B, M["olive_bark"], pts, radii, 9)
    top = pts[-1]
    for k in range(4):
        a = k / 4 * math.tau + rnd.random()
        q = [top, top + Vector((math.cos(a) * 0.9, math.sin(a) * 0.9, 0.9)), top + Vector((math.cos(a) * 1.6, math.sin(a) * 1.6, 1.4))]
        tube(B, M["olive_bark"], q, [0.15, 0.1, 0.05], 6)
    v0, f0 = B._unit_sphere(12, 8)
    for k in range(70):
        a = rnd.random() * math.tau
        r = (rnd.random() ** 0.6) * 2.2
        c = top + Vector((math.cos(a) * r, math.sin(a) * r, 1.0 + rnd.random() * 1.5 - r * 0.25))
        rr = 0.28 + rnd.random() * 0.32
        sd = rnd.random() * 50
        pts = []
        for q in v0:
            n = 1 + 0.35 * noise.noise(Vector((q[0] * 2.5 + sd, q[1] * 2.5, q[2] * 2.5)))
            pts.append((c.x + q[0] * rr * n, c.y + q[1] * rr * n, c.z + q[2] * rr * n * 0.8))
        B._add(M["olive_leaf"], pts, f0, True)


def palace(B, M, cx, cy, rnd):
    """Herod's palace: a raised podium, crenellated perimeter walls, three great towers, colonnaded hall."""
    W, D = 70.0, 42.0
    zs = [H(cx + a, cy + b) for a in (-W / 2, 0, W / 2) for b in (-D / 2, 0, D / 2)]
    base = min(zs) - 1.0
    pod = max(zs) + 3.0
    P = M["palace"]
    B.box(P, (cx, cy, (base + pod) / 2), (W, D, pod - base))
    for k in range(int((pod - base) / 0.9)):
        B.box(P, (cx, cy - D / 2 - 0.03, pod - 0.45 - k * 0.9), (W + 0.04, 0.08, 0.08))
    wallh = 9.0
    for (x0, y0, w, d) in ((0, -D / 2 + 1, W, 2), (0, D / 2 - 1, W, 2), (-W / 2 + 1, 0, 2, D), (W / 2 - 1, 0, 2, D)):
        B.box(P, (cx + x0, cy + y0, pod + wallh / 2), (w, d, wallh))
        n = int(max(w, d) / 1.6)
        for i in range(n):
            if i % 2:
                continue
            t = (i + 0.5) / n - 0.5
            B.box(P, (cx + x0 + (t * w if w > d else 0), cy + y0 + (t * d if d > w else 0), pod + wallh + 0.55), (1.0 if w > d else 2.1, 2.1 if w > d else 1.0, 1.1))
    # gate in the front wall
    B.box(M["wood"], (cx + 8, cy - D / 2 - 0.05, pod + 2.6), (4.0, 0.2, 5.2))
    B.box(M["gold"], (cx + 8, cy - D / 2 - 0.2, pod + 5.4), (4.6, 0.3, 0.4))
    # lit slit windows along the front wall
    for i in range(14):
        x = cx - W / 2 + 4 + i * (W - 8) / 13
        if abs(x - (cx + 8)) < 4:
            continue
        B.box(M["lit"] if rnd.random() < 0.6 else M["dark"], (x, cy - D / 2 - 0.02, pod + 6.0), (0.5, 0.1, 1.6))
    # three towers at the north-west corner (Phasael, Hippicus, Mariamne)
    for (tx, ty, s, th) in ((-W / 2 + 4, D / 2 - 6, 10, 34), (-W / 2 + 18, D / 2 - 5, 8.5, 28), (-W / 2 + 5, -D / 2 + 9, 7.5, 24)):
        x, y = cx + tx, cy + ty
        B.box(P, (x, y, pod + th / 2), (s, s, th))
        for k in range(int(th / 2.2)):
            B.box(P, (x, y, pod + 1 + k * 2.2), (s + 0.12, s + 0.12, 0.12))
        B.box(P, (x, y, pod + th + 0.25), (s + 1.0, s + 1.0, 0.5))
        for i in range(8):
            t = (i + 0.5) / 8 - 0.5
            for sx, sy in ((t * s, -s / 2 - 0.3), (t * s, s / 2 + 0.3), (-s / 2 - 0.3, t * s), (s / 2 + 0.3, t * s)):
                if i % 2 == 0:
                    B.box(P, (x + sx, y + sy, pod + th + 1.1), (0.8, 0.8, 1.2))
        for lv in range(3):
            for sx, sy, ww, dd in ((0, -s / 2 - 0.02, 0.7, 0.1), (-s / 2 - 0.02, 0, 0.1, 0.7)):
                B.box(M["lit"] if rnd.random() < 0.7 else M["dark"], (x + sx, y + sy, pod + th * 0.45 + lv * th * 0.15), (ww, dd, 1.5))
    # colonnaded hall inside, visible over the wall
    hx, hy = cx + 12, cy + 6
    B.box(P, (hx, hy + 6, pod + 7), (34, 3, 14))
    B.box(M["marble"], (hx, hy - 2, pod + 0.3), (36, 14, 0.6))
    for i in range(12):
        x = hx - 16.5 + i * 3
        B.cyl(M["marble"], (x, hy - 7, pod + 6.6), 0.55, 12.0, 16)
        B.box(M["marble"], (x, hy - 7, pod + 12.9), (1.4, 1.4, 0.6))
        B.box(M["marble"], (x, hy - 7, pod + 0.9), (1.4, 1.4, 0.6))
    B.box(M["marble"], (hx, hy - 7, pod + 13.8), (37, 1.8, 1.2))
    B.box(M["roof"], (hx, hy - 0.5, pod + 14.6), (37, 15, 0.5))
    for i in range(10):
        B.box(M["lit"], (hx - 14 + i * 3.1, hy + 4.4, pod + 4), (1.0, 0.1, 3.2))
    # torches on the walls and gate
    for (x, y, z) in ((cx + 4.5, cy - D / 2 - 0.6, pod + 4.5), (cx + 11.5, cy - D / 2 - 0.6, pod + 4.5), (cx - 20, cy - D / 2 - 0.6, pod + 8.0),
                      (cx + 24, cy - D / 2 - 0.6, pod + 8.0), (cx - 2, cy - D / 2 - 0.6, pod + 8.0)):
        B.cyl(M["iron"], (x, y, z - 0.4), 0.06, 0.9, 6)
        B.cyl(M["iron"], (x, y, z + 0.1), 0.18, 0.25, 8, r2=0.24)
        B.sphere(M["flame"], (x, y, z + 0.42), 0.2, 8, 6, (1, 1, 1.9))
    # ramp/stairs up the podium
    for k in range(16):
        z = base + 0.3 + k * (pod - base) / 16
        B.box(P, (cx + 8, cy - D / 2 - 2 - (16 - k) * 0.6, z / 2 + base / 2), (8, 0.62, z - base + 0.3))
    return pod


def town():
    reset()
    M = town_mats()
    rnd = random.Random(7)
    ground(M["ground"])
    B = Builder()
    # houses packed along the ridge (denser near the crest), facing roughly south (-Y) toward the valley
    placed = []
    tries = 0
    while len(placed) < 115 and tries < 6000:
        tries += 1
        x = (rnd.random() - 0.5) * 230
        y = (rnd.random() - 0.5) * 95 + 4
        if (x / 115) ** 2 + ((y - 4) / 48) ** 2 > 1:
            continue
        if abs(x - 30) < 6 and abs(y + 22) < 6:  # the well square
            continue
        w = 5.0 + rnd.random() * 5.0
        d = 4.5 + rnd.random() * 4.0
        if any(abs(x - px) < (w + pw) / 2 + 1.2 and abs(y - py) < (d + pd) / 2 + 1.2 for px, py, pw, pd in placed):
            continue
        placed.append((x, y, w, d))
        rot = (rnd.random() - 0.5) * 0.25
        house(B, M, x, y, rot, rnd, w, d, 2.6 + rnd.random() * 2.2 + (1.6 if rnd.random() < 0.2 else 0))
    print("houses", len(placed), flush=True)
    # well + trough in a small square
    wx, wy = 30, -22
    gz = H(wx, wy)
    B.cyl(M["wall"], (wx, wy, gz + 0.4), 0.9, 1.0, 20)
    B.cyl(M["water"], (wx, wy, gz + 0.91), 0.7, 0.02, 20)
    for sx in (-1, 1):
        B.box(M["beam"], (wx + sx * 0.9, wy, gz + 1.4), (0.12, 0.12, 2.0))
    B.box(M["beam"], (wx, wy, gz + 2.35), (2.1, 0.12, 0.12))
    B.box(M["wall"], (wx + 2.6, wy + 0.3, gz + 0.3), (2.4, 0.8, 0.6))
    B.sphere(M["jar"], (wx - 1.6, wy - 0.6, gz + 0.35), 0.3, 12, 8, (1, 1, 1.25))
    # terrace walls on the south slope, following contours
    for k in range(9):
        y0 = -48 - k * 7
        x = -170.0
        while x < 170:
            seg = 3.0
            y = y0 + fbm(x * 0.02, k, 2, 3.0) * 4
            z = H(x, y)
            B.box(M["wall"], (x, y, z + 0.3), (seg + 0.1, 0.7, 1.2), rot_z=0.0)
            x += seg
            if rnd.random() < 0.04:
                x += 6
    # town wall around the west end with a gate and two towers
    for i in range(40):
        a = math.pi * 0.55 + i / 39 * math.pi * 0.9
        x, y = -40 + math.cos(a) * 95, 4 + math.sin(a) * 52
        z = H(x, y)
        if abs(i - 26) < 2:
            continue
        B.box(M["wall"], (x, y, z + 1.6), (7.8, 1.6, 6.0), rot_z=a + math.pi / 2)
        if i % 2 == 0:
            B.box(M["wall"], (x, y, z + 5.0), (1.6, 1.8, 1.0), rot_z=a + math.pi / 2)
    for i in (24, 28):
        a = math.pi * 0.55 + i / 39 * math.pi * 0.9
        x, y = -40 + math.cos(a) * 95, 4 + math.sin(a) * 52
        z = H(x, y)
        B.box(M["wall"], (x, y, z + 4.0), (5, 5, 10.0), rot_z=a)
        B.box(M["wall"], (x, y, z + 9.2), (5.6, 5.6, 0.5), rot_z=a)
    # boulders and shrubs over the slopes and desert
    for i in range(420):
        a = rnd.random() * math.tau
        r = 20 + rnd.random() ** 0.8 * 420
        x, y = math.cos(a) * r * 1.4, math.sin(a) * r
        if (x / 118) ** 2 + ((y - 4) / 50) ** 2 < 1:
            continue
        s = 0.3 + rnd.random() ** 3 * 2.2
        rock(B, M["rock"], (x, y, H(x, y) + s * 0.15), s, rnd)
        if rnd.random() < 0.6:
            sx, sy = x + rnd.random() * 3, y + rnd.random() * 3
            B.sphere(M["shrub"], (sx, sy, H(sx, sy) + 0.15), 0.35 + rnd.random() * 0.4, 8, 5, (1, 1, 0.55))
    objs = B.finish("town_")
    root = bpy.data.objects.new("town", None)
    bpy.context.collection.objects.link(root)
    for o in objs:
        o.parent = root
    # palace (own group, hidden in Bethlehem shots)
    PB = Builder()
    palace(PB, M, 70, 10, rnd)
    pal = bpy.data.objects.new("palace", None)
    bpy.context.collection.objects.link(pal)
    for o in PB.finish("palace_"):
        o.parent = pal
    # trees: a few variants, then linked copies planted on the ground
    variants = []
    for v in range(3):
        TB = Builder()
        palm(TB, M, random.Random(30 + v), 8 + v * 1.6)
        objs = TB.finish(f"palmsrc{v}_")
        variants.append(("palm", objs))
    for v in range(2):
        TB = Builder()
        olive(TB, M, random.Random(50 + v), 4.2 + v)
        objs = TB.finish(f"olivesrc{v}_")
        variants.append(("olive", objs))
    for _, objs in variants:
        for o in objs:
            o.location = (0, 0, -1000)
    k = 0
    trees = 0
    while trees < 150 and k < 5000:
        k += 1
        x = (rnd.random() - 0.5) * 360
        y = (rnd.random() - 0.5) * 220 - 20
        inside = (x / 115) ** 2 + ((y - 4) / 48) ** 2 < 1
        if inside and rnd.random() < 0.75:
            continue
        if any(abs(x - px) < pw / 2 + 1.5 and abs(y - py) < pd / 2 + 1.5 for px, py, pw, pd in placed):
            continue
        kind = "palm" if (rnd.random() < (0.65 if inside or y < -50 else 0.3)) else "olive"
        choices = [i for i, (kk, _) in enumerate(variants) if kk == kind]
        vi = rnd.choice(choices)
        link_copy(variants[vi][1], f"tree{trees}", (x, y, H(x, y) - 0.1), rnd.random() * math.tau, 0.85 + rnd.random() * 0.35)
        trees += 1
    for _, objs in variants:
        for o in objs:
            bpy.data.objects.remove(o)  # sources hidden: their meshes stay referenced by the copies
    export(os.path.join(OUT, "sob_a_town.glb"))


# ---------------- props ----------------
def superellipsoid(B, m, c, half, e=0.25, seg=40, rings=24, bulge=0.0):
    v, f = [], []
    v0, f0 = B._unit_sphere(seg, rings)
    for p in v0:
        q = [math.copysign(abs(a) ** e, a) for a in p]
        z = q[2] * (1 + bulge * (1 - q[0] ** 2) * (1 - q[1] ** 2))
        v.append((c[0] + q[0] * half[0], c[1] + q[1] * half[1], c[2] + z * half[2]))
    B._add(m, v, f0, True)


def tablet_set():
    B = Builder()
    clay = mat("clay_tablet", (0.62, 0.45, 0.30), 0.85)
    wedge = mat("clay_wedge", (0.22, 0.14, 0.08), 0.95)
    brick = mat("mud_brick", (0.55, 0.42, 0.30), 0.95)
    mortar = mat("mortar", (0.40, 0.33, 0.25), 1.0)
    lamp = mat("clay_lamp", (0.50, 0.28, 0.16), 0.6)
    flame = mat("lamp_flame", (1.0, 0.7, 0.3), 0.5, emit=(1.0, 0.6, 0.2), emit_strength=25.0)
    reed = mat("reed", (0.55, 0.47, 0.30), 0.7)
    rnd = random.Random(3)
    # mud-brick ledge (top at z = 0)
    B.box(mortar, (0, 0, -0.45), (1.6, 0.8, 0.9))
    for row in range(4):
        z = -0.08 - row * 0.2
        off = 0.17 if row % 2 else 0
        for i in range(-4, 5):
            x = i * 0.34 + off
            if abs(x) > 0.82:
                continue
            B.box(brick, (x + (rnd.random() - 0.5) * 0.01, -0.4, z), (0.32, 0.04, 0.17))
    for i in range(-4, 5):
        for j in range(2):
            B.box(brick, (i * 0.34 + j * 0.17 * 0, -0.2 + j * 0.4, -0.04), (0.32, 0.38, 0.08))
    # the almanac tablet (scale: ~11 x 8 cm, 3 cm thick), lying on the ledge, slightly turned
    tw, th, tt = 0.055, 0.04, 0.015
    R = Matrix.Rotation(0.25, 4, "Z")
    superellipsoid(B, clay, (0, 0, tt), (tw, th, tt), e=0.22, bulge=0.25)
    rows = 9
    for r in range(rows):
        y = th * 0.82 - r * (th * 1.64 / (rows - 1))
        x = -tw * 0.85
        while x < tw * 0.85:
            s = 0.0016 + rnd.random() * 0.0012
            kind = rnd.random()
            zt = tt * (2 + 0.25 * (1 - (x / tw) ** 2) * (1 - (y / th) ** 2)) + 0.00025
            if kind < 0.6:  # vertical wedge
                B.poly(wedge, ([(x - s, y + s * 1.2, zt), (x + s, y + s * 1.2, zt), (x, y - s * 2.2, zt), (x, y + s * 0.4, zt + 0.0006)], [(0, 3, 2), (3, 1, 2), (0, 1, 3)]))
            elif kind < 0.85:  # horizontal wedge
                B.poly(wedge, ([(x - s * 1.2, y + s, zt), (x - s * 1.2, y - s, zt), (x + s * 2.2, y, zt), (x - s * 0.4, y, zt + 0.0006)], [(0, 1, 3), (1, 2, 3), (2, 0, 3)]))
            else:  # Winkelhaken
                B.poly(wedge, ([(x - s * 1.4, y + s * 1.4, zt), (x + s * 1.4, y, zt), (x - s * 1.4, y - s * 1.4, zt), (x - s * 0.3, y, zt + 0.0006)], [(0, 3, 1), (1, 3, 2), (2, 3, 0)]))
            x += s * 2.6 + (0.006 if rnd.random() < 0.12 else 0)
        # ruling line between rows
        B.box(wedge, (0, y - th * 0.1, tt * (2 + 0.25 * (1 - (y / th) ** 2)) + 0.0001), (tw * 1.75, 0.0005, 0.0004))
    tab = B.finish("tablet_")
    for o in tab:
        o.matrix_world = Matrix.Translation((0.02, 0.02, 0)) @ R
    # broken second tablet, the stylus, the oil lamp
    B2 = Builder()
    superellipsoid(B2, clay, (-0.2, 0.1, 0.013), (0.045, 0.035, 0.013), e=0.3, bulge=0.2)
    B2.cyl(reed, (0.12, -0.08, 0.005), 0.004, 0.17, 8, rot=Matrix.Rotation(math.pi / 2, 4, "Y") @ Matrix.Rotation(0.6, 4, "X"))
    lx, ly = 0.24, 0.12
    B2.sphere(lamp, (lx, ly, 0.03), 0.06, 20, 12, (1, 0.8, 0.5))
    B2.cyl(lamp, (lx + 0.07, ly, 0.035), 0.016, 0.06, 12, rot=Matrix.Rotation(math.pi / 2, 4, "Y"), r2=0.012)
    B2.torus(lamp, (lx, ly, 0.055), 0.022, 0.006, 20, 8)
    B2.torus(lamp, (lx - 0.07, ly, 0.04), 0.015, 0.005, 16, 6, rot=Matrix.Rotation(math.pi / 2, 4, "X"))
    B2.sphere(flame, (lx + 0.1, ly, 0.06), 0.008, 10, 8, (1, 1, 2.6))
    for o in B2.finish("tablet2_"):
        pass
    root = bpy.data.objects.new("tablet_set", None)
    bpy.context.collection.objects.link(root)
    for o in bpy.data.objects:
        if (o.name.startswith("tablet_") or o.name.startswith("tablet2_")) and o.type == "MESH":
            o.parent = root
    return root


def kepler_room():
    B = Builder()
    plaster = mat("plaster_wall", (0.62, 0.58, 0.5), 0.9)
    oak = mat("oak", (0.30, 0.18, 0.09), 0.55)
    floor = mat("floor_planks", (0.22, 0.14, 0.08), 0.7)
    brass = mat("brass", (0.85, 0.62, 0.3), 0.25, metal=1.0)
    paper = mat("paper_old", (0.86, 0.79, 0.62), 0.9)
    leather = [mat("leather_red", (0.30, 0.07, 0.04), 0.6), mat("leather_brown", (0.20, 0.11, 0.05), 0.6), mat("leather_green", (0.06, 0.14, 0.08), 0.6)]
    wax = mat("candle_wax", (0.92, 0.86, 0.7), 0.5)
    flame = mat("candle_flame", (1.0, 0.7, 0.3), 0.5, emit=(1.0, 0.62, 0.22), emit_strength=30.0)
    glass = mat("ink_glass", (0.02, 0.03, 0.04), 0.05, metal=0.2)
    feather = mat("quill", (0.88, 0.85, 0.78), 0.6)
    stone = mat("sill_stone", (0.5, 0.47, 0.42), 0.85)
    # floor
    for i in range(-10, 10):
        B.box(floor, (i * 0.25, 0.5, -0.02), (0.24, 4.0, 0.04))
    # back wall (y = 1.8) with a window opening 1.0 x 1.5 centred at x = 0.9, z 0.95..2.45
    wy = 1.8
    B.box(plaster, (-1.15, wy, 1.5), (3.1, 0.3, 3.0))
    B.box(plaster, (2.0, wy, 1.5), (1.2, 0.3, 3.0))
    B.box(plaster, (0.9, wy, 0.47), (1.0, 0.3, 0.95))
    B.box(plaster, (0.9, wy, 2.73), (1.0, 0.3, 0.55))
    B.box(stone, (0.9, wy - 0.1, 0.96), (1.2, 0.45, 0.06))
    # window frame + mullions (leaded casement open)
    for x in (0.4, 1.4):
        B.box(oak, (x, wy - 0.12, 1.7), (0.06, 0.08, 1.5))
    B.box(oak, (0.9, wy - 0.12, 2.43), (1.06, 0.08, 0.06))
    B.box(oak, (0.9, wy - 0.12, 1.7), (1.0, 0.05, 0.04))
    # side wall (x = -2.3)
    B.box(plaster, (-2.4, 0.3, 1.5), (0.3, 3.0, 3.0))
    # desk
    dx, dy, dz = -0.2, 1.0, 0.78
    B.box(oak, (dx, dy, dz), (1.6, 0.8, 0.05))
    B.box(oak, (dx, dy, dz - 0.08), (1.5, 0.72, 0.1))
    for sx in (-0.72, 0.72):
        for sy in (-0.32, 0.32):
            for k, (r, z) in enumerate(((0.035, 0.1), (0.05, 0.25), (0.03, 0.4), (0.045, 0.55), (0.035, 0.68))):
                B.cyl(oak, (dx + sx, dy + sy, z), r, 0.16, 12)
    B.box(oak, (dx, dy, 0.12), (1.4, 0.05, 0.05))
    # open book (pages left free for the JS canvas page), stacked books
    B.box(leather[1], (dx - 0.05, dy - 0.05, dz + 0.035), (0.52, 0.36, 0.02))
    for sx in (-1, 1):
        B.box(paper, (dx - 0.05 + sx * 0.125, dy - 0.05, dz + 0.055), (0.24, 0.33, 0.025), rot=Matrix.Rotation(-sx * 0.04, 4, "Y"))
    for i in range(4):
        B.box(leather[i % 3], (dx + 0.55, dy + 0.15, dz + 0.04 + i * 0.055), (0.28 - i * 0.02, 0.2, 0.05), rot_z=0.1 * i)
    # loose papers
    for i in range(3):
        B.box(paper, (dx - 0.55 + i * 0.05, dy + 0.12 - i * 0.04, dz + 0.027 + i * 0.002), (0.21, 0.28, 0.002), rot_z=0.3 - i * 0.25)
    # candle in brass holder
    cx, cy = dx + 0.42, dy - 0.18
    B.cyl(brass, (cx, cy, dz + 0.035), 0.07, 0.01, 24)
    B.cyl(brass, (cx, cy, dz + 0.06), 0.012, 0.05, 12)
    B.cyl(brass, (cx, cy, dz + 0.09), 0.03, 0.012, 16)
    B.cyl(wax, (cx, cy, dz + 0.17), 0.018, 0.15, 16)
    B.sphere(flame, (cx, cy, dz + 0.265), 0.009, 10, 8, (1, 1, 2.4))
    # inkwell and quill
    B.cyl(glass, (dx + 0.25, dy + 0.18, dz + 0.055), 0.03, 0.06, 16)
    tube(B, feather, [Vector((dx + 0.25, dy + 0.18, dz + 0.06)), Vector((dx + 0.29, dy + 0.21, dz + 0.17)), Vector((dx + 0.34, dy + 0.24, dz + 0.3))], [0.003, 0.012, 0.004], 6)
    # armillary sphere on the desk
    ax, ay, az = dx - 0.6, dy + 0.2, dz + 0.24
    B.cyl(brass, (ax, ay, dz + 0.04), 0.06, 0.03, 20)
    B.cyl(brass, (ax, ay, dz + 0.1), 0.01, 0.1, 8)
    for k, rr in enumerate((Matrix.Identity(4), Matrix.Rotation(math.pi / 2, 4, "X"), Matrix.Rotation(math.pi / 2, 4, "Y"), Matrix.Rotation(0.41, 4, "X"), Matrix.Rotation(math.pi / 2, 4, "X") @ Matrix.Rotation(0.6, 4, "Y"))):
        B.torus(brass, (ax, ay, az), 0.11, 0.004, 48, 6, rot=rr)
    B.sphere(brass, (ax, ay, az), 0.02, 12, 8)
    # brass refractor on a wooden tripod near the window, pointing out at the sky
    tx, ty = 1.35, 1.15
    for k in range(3):
        a = k / 3 * math.tau + 0.3
        foot = Vector((tx + math.cos(a) * 0.4, ty + math.sin(a) * 0.4, 0))
        top = Vector((tx, ty, 1.1))
        d = top - foot
        B.cyl(oak, tuple((foot + top) / 2), 0.02, d.length, 8, rot=align(d))
    tel_dir = Vector((-0.15, 0.85, 0.5)).normalized()
    base = Vector((tx, ty, 1.18))
    B.sphere(brass, tuple(base - Vector((0, 0, 0.05))), 0.04, 12, 8)
    for i, (r, L) in enumerate(((0.045, 0.5), (0.038, 0.4), (0.03, 0.3))):
        o = sum((0.5, 0.4, 0.3)[:i]) + L / 2 - 0.45
        B.cyl(brass, tuple(base + tel_dir * o), r, L, 24, rot=align(tel_dir))
        B.torus(brass, tuple(base + tel_dir * (o + L / 2)), r, 0.006, 24, 6, rot=align(tel_dir))
    objs = B.finish("kepler_")
    root = bpy.data.objects.new("kepler_room", None)
    bpy.context.collection.objects.link(root)
    for o in objs:
        o.parent = root
    root.location = (10, 0, 0)
    return root


def scriptorium():
    B = Builder()
    stone = mat("scrip_stone", (0.48, 0.44, 0.38), 0.92)
    flag = mat("flagstone", (0.34, 0.31, 0.27), 0.85)
    wood = mat("scrip_wood", (0.24, 0.15, 0.08), 0.6)
    vellum = mat("vellum", (0.85, 0.78, 0.6), 0.85)
    wax = mat("candle_wax2", (0.9, 0.84, 0.66), 0.5)
    flame = mat("candle_flame2", (1.0, 0.7, 0.3), 0.5, emit=(1.0, 0.62, 0.22), emit_strength=30.0)
    horn = mat("inkhorn", (0.18, 0.12, 0.07), 0.4)
    leather = [mat("codex_red", (0.32, 0.08, 0.05), 0.6), mat("codex_brown", (0.22, 0.12, 0.06), 0.6)]
    rnd = random.Random(9)
    # flagstone floor
    for i in range(-6, 7):
        for j in range(-2, 8):
            B.box(flag, (i * 0.5 + (j % 2) * 0.25 + (rnd.random() - 0.5) * 0.02, j * 0.5, -0.03 + rnd.random() * 0.01), (0.47, 0.47, 0.06))
    # ashlar wall (y = 2.2) with an arched window opening at x = 0.6 (0.6 wide, 1.4 tall from z = 1.2)
    wy = 2.2
    for row in range(14):
        z = 0.12 + row * 0.25
        x = -3.0 + (0.3 if row % 2 else 0)
        while x < 3.0:
            bw = 0.45 + rnd.random() * 0.3
            cxm = x + bw / 2
            inwin = abs(cxm - 0.6) < 0.3 + bw / 2 - 0.05 and 1.2 < z < 2.6 + 0.3 * math.cos(min(1.0, abs(cxm - 0.6) / 0.3) * math.pi / 2)
            if not inwin:
                B.box(stone, (cxm, wy + (rnd.random() - 0.5) * 0.02, z), (bw - 0.02, 0.35, 0.23))
            x += bw
    # arch voussoirs
    for k in range(9):
        a = math.pi * k / 8
        B.box(stone, (0.6 + math.cos(a) * 0.36, wy - 0.05, 2.6 + math.sin(a) * 0.36), (0.12, 0.42, 0.2), rot=Matrix.Rotation(-a + math.pi / 2, 4, "Y"))
    B.box(stone, (0.6, wy - 0.15, 1.17), (0.8, 0.55, 0.08))
    # sloped writing desk
    dx, dy = -0.3, 1.2
    for sx in (-0.4, 0.4):
        B.box(wood, (dx + sx, dy - 0.2, 0.4), (0.06, 0.06, 0.8))
        B.box(wood, (dx + sx, dy + 0.2, 0.5), (0.06, 0.06, 1.0))
    B.box(wood, (dx, dy, 0.92), (1.0, 0.62, 0.04), rot=Matrix.Rotation(0.32, 4, "X"))
    B.box(wood, (dx, dy - 0.3, 0.84), (1.0, 0.04, 0.05))
    B.box(wood, (dx, dy + 0.42, 1.04), (1.1, 0.25, 0.03))
    # stool
    B.cyl(wood, (dx, dy - 0.75, 0.5), 0.2, 0.05, 20)
    for k in range(3):
        a = k / 3 * math.tau
        B.cyl(wood, (dx + math.cos(a) * 0.13, dy - 0.75 + math.sin(a) * 0.13, 0.25), 0.025, 0.5, 8)
    # candle on the shelf, inkhorn
    B.cyl(wax, (dx + 0.4, dy + 0.42, 1.14), 0.025, 0.18, 14)
    B.sphere(flame, (dx + 0.4, dy + 0.42, 1.255), 0.011, 10, 8, (1, 1, 2.4))
    tube(B, horn, [Vector((dx - 0.42, dy + 0.42, 1.06)), Vector((dx - 0.45, dy + 0.42, 1.12)), Vector((dx - 0.5, dy + 0.42, 1.2))], [0.03, 0.022, 0.012], 10)
    # codex shelf on the left wall
    sx = -2.0
    for lv in range(3):
        z = 0.8 + lv * 0.5
        B.box(wood, (sx, wy - 0.25, z), (1.2, 0.3, 0.03))
        x = sx - 0.55
        while x < sx + 0.5:
            t = 0.05 + rnd.random() * 0.05
            hh = 0.25 + rnd.random() * 0.12
            B.box(rnd.choice(leather), (x + t / 2, wy - 0.25, z + 0.015 + hh / 2), (t, 0.2, hh))
            x += t + 0.005
    objs = B.finish("scrip_")
    root = bpy.data.objects.new("scriptorium", None)
    bpy.context.collection.objects.link(root)
    for o in objs:
        o.parent = root
    root.location = (20, 0, 0)
    return root


def props():
    reset()
    tablet_set()
    kepler_room()
    scriptorium()
    export(os.path.join(OUT, "sob_a_props.glb"))


# ---------------- camel ----------------
def camel():
    reset()
    hide = mat("camel_hide", (0.45, 0.33, 0.21), 0.9)
    robe = mat("robe_dark", (0.12, 0.08, 0.10), 0.95)
    robe2 = mat("robe_wrap", (0.55, 0.48, 0.38), 0.95)
    blanket = mat("saddle_cloth", (0.45, 0.07, 0.06), 0.9)
    gold = mat("tassel_gold", (0.8, 0.6, 0.25), 0.4, metal=0.8)
    root = bpy.data.objects.new("camel", None)
    bpy.context.collection.objects.link(root)

    def part(name, build, pivot):
        B = Builder()
        build(B)
        objs = B.finish(name + "_")
        e = bpy.data.objects.new(name, None)
        bpy.context.collection.objects.link(e)
        e.location = pivot
        e.parent = root
        for o in objs:
            o.parent = e
            o.location = (-pivot[0], -pivot[1], -pivot[2])
        return e

    # body (camel faces +X); shoulder height ~1.9 m, hump top ~2.2 m
    def body(B):
        tube(B, hide, [Vector((-0.75, 0, 1.55)), Vector((-0.4, 0, 1.62)), Vector((0.1, 0, 1.66)), Vector((0.55, 0, 1.62)), Vector((0.8, 0, 1.6))], [0.28, 0.4, 0.43, 0.38, 0.3], 16)
        B.sphere(hide, (-0.75, 0, 1.55), 0.28, 14, 8)
        B.sphere(hide, (0.0, 0, 1.95), 0.45, 18, 10, (1.15, 0.75, 0.62))
        # neck & head
        tube(B, hide, [Vector((0.75, 0, 1.62)), Vector((1.05, 0, 1.45)), Vector((1.3, 0, 1.6)), Vector((1.42, 0, 1.95)), Vector((1.45, 0, 2.2))], [0.24, 0.18, 0.13, 0.12, 0.11], 12)
        tube(B, hide, [Vector((1.4, 0, 2.2)), Vector((1.6, 0, 2.22)), Vector((1.82, 0, 2.15))], [0.12, 0.1, 0.075], 12)
        B.sphere(hide, (1.82, 0, 2.15), 0.075, 10, 6)
        for s in (-1, 1):
            B.sphere(hide, (1.46, s * 0.08, 2.34), 0.03, 6, 4, (1, 1, 2))
        # tail
        tube(B, hide, [Vector((-1.0, 0, 1.6)), Vector((-1.08, 0, 1.3)), Vector((-1.1, 0, 1.05))], [0.04, 0.03, 0.02], 6)
        # saddle cloth and saddle
        B.box(blanket, (0.05, 0, 2.15), (0.9, 0.95, 0.06), rot=Matrix.Rotation(0.0, 4, "Z"))
        for s in (-1, 1):
            B.box(blanket, (0.05, s * 0.47, 1.85), (0.9, 0.04, 0.6))
            for k in range(5):
                B.sphere(gold, (-0.32 + k * 0.18, s * 0.49, 1.52), 0.025, 6, 4, (1, 1, 2))
        # rider (robed, hooded/wrapped head; no face detail)
        tube(B, robe, [Vector((0.05, 0, 2.2)), Vector((0.08, 0, 2.55)), Vector((0.1, 0, 2.85))], [0.3, 0.22, 0.17], 14)
        for s in (-1, 1):
            tube(B, robe, [Vector((0.05, s * 0.2, 2.25)), Vector((0.2, s * 0.42, 2.05)), Vector((0.25, s * 0.46, 1.75))], [0.11, 0.09, 0.07], 8)
            tube(B, robe, [Vector((0.08, s * 0.2, 2.75)), Vector((0.25, s * 0.22, 2.55)), Vector((0.4, s * 0.12, 2.5))], [0.07, 0.06, 0.05], 8)
        B.sphere(robe2, (0.12, 0, 3.02), 0.13, 14, 10, (1.05, 1, 1.15))
        tube(B, robe2, [Vector((0.08, 0, 3.05)), Vector((-0.05, 0, 2.95)), Vector((-0.12, 0, 2.7))], [0.11, 0.1, 0.06], 10)

    part("camel_body", body, (0, 0, 0))
    for nm, x, y in (("FL", 0.6, 0.18), ("FR", 0.6, -0.18), ("BL", -0.6, 0.18), ("BR", -0.6, -0.18)):
        def up(B, x=x, y=y):
            tube(B, hide, [Vector((x, y, 1.55)), Vector((x, y, 1.25)), Vector((x, y, 0.95))], [0.12, 0.09, 0.065], 10)
            B.sphere(hide, (x, y, 0.95), 0.07, 8, 6)

        def lo(B, x=x, y=y):
            tube(B, hide, [Vector((x, y, 0.95)), Vector((x, y, 0.5)), Vector((x, y, 0.1))], [0.065, 0.05, 0.05], 10)
            B.sphere(hide, (x + 0.04, y, 0.05), 0.1, 10, 6, (1.3, 1, 0.45))

        u = part(f"camel_leg_{nm}", up, (x, y, 1.55))
        l = part(f"camel_leg_{nm}_lo", lo, (x, y, 0.95))
        l.parent = u
        l.location = (0, 0, -0.6)
    export(os.path.join(OUT, "sob_a_camel.glb"))


if not ONLY or "town" in ONLY:
    town()
if not ONLY or "props" in ONLY:
    props()
if not ONLY or "camel" in ONLY:
    camel()
