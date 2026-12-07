"""Star of Bethlehem, part C props (Herod / Jupiter-Venus / eclipse section).
  sob_c_city.glb    Jerusalem on its hill at night: terraced flat-roof stone houses, city wall + towers,
                    Herod's palace with three towers, a large temple platform, palms, torch sconces.
                    (+ sob_c_city.json: torch + window-glow positions in glTF/three.js coords)
  sob_c_hall.glb    torch-lit Herodian audience hall: marble floor, two colonnades, coffered ceiling,
                    dais + throne, braziers, drapes, silhouette figures (seated king, three visitors, guards).
  sob_c_caravan.glb three camels with riders + two walkers (separately animatable legs).
  sob_c_desk.glb    an old wooden table: open scroll, parchment sheets, Roman coins, oil lamp, jar, lens.
  sob_c_roof.glb    a flat rooftop with parapet, jars, ladder, low table + clay tablet, two sky-watchers.
Run: cd studio && python3 blender_sob_c.py assets [city|hall|caravan|desk|roof]
"""
import bpy, math, random, sys, os, json
from mathutils import Vector, Matrix, noise
from blender_assets import Builder, mat, MATS, reset, export, OUT

ONLY = sys.argv[2:]
RX = lambda a: Matrix.Rotation(a, 4, "X")
RY = lambda a: Matrix.Rotation(a, 4, "Y")
RZ = lambda a: Matrix.Rotation(a, 4, "Z")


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


def finish_uv(B, scale=0.25, prefix=""):
    objs = B.finish(prefix)
    for o in objs:
        box_uv(o, scale)
    return objs


def gl(v):  # blender -> glTF/three coords
    return [round(v[0], 3), round(v[2], 3), round(-v[1], 3)]


# ---------------------------------------------------------------- figures
def figure(B, robe, skin, x, y, z=0.0, rot=0.0, h=1.75, seated=False, hat="turban", hatm=None, arm_up=False, staff=None, cloak=None):
    R = Matrix.Translation((x, y, z)) @ RZ(rot)
    T = lambda p: R @ Vector(p)
    s = h / 1.75
    if seated:
        B.box(robe, T((0, 0.05 * s, 0.25 * s)), (0.46 * s, 0.5 * s, 0.5 * s))  # lap / knees block
        B.cyl(robe, T((0, -0.22 * s, 0.25 * s)), 0.2 * s, 0.5 * s, 14, r2=0.17 * s)  # shins
        B.cyl(robe, T((0, 0.15 * s, 0.82 * s)), 0.24 * s, 0.64 * s, 16, r2=0.17 * s)
        top = 1.14 * s
        yo = 0.15 * s
    else:
        B.cyl(robe, T((0, 0, 0.55 * s)), 0.3 * s, 1.1 * s, 18, r2=0.2 * s)  # skirt of the robe
        B.cyl(robe, T((0, 0, 1.22 * s)), 0.2 * s, 0.36 * s, 16, r2=0.17 * s)  # chest
        top = 1.4 * s
        yo = 0.0
    if cloak:
        B.cyl(cloak, T((0, yo + 0.04 * s, top - 0.5 * s)), 0.27 * s, 0.95 * s, 16, r2=0.21 * s)
    B.sphere(robe, T((0, yo, top)), 0.2 * s, 14, 8, scale=(1.1, 0.75, 0.45))  # shoulders
    B.cyl(skin, T((0, yo, top + 0.07 * s)), 0.055 * s, 0.1 * s, 10)  # neck
    B.sphere(skin, T((0, yo, top + 0.21 * s)), 0.105 * s, 14, 10, scale=(0.9, 1.0, 1.15))
    hm = hatm or robe
    if hat == "turban":
        B.torus(hm, T((0, yo, top + 0.27 * s)), 0.09 * s, 0.045 * s, 20, 8)
        B.sphere(hm, T((0, yo, top + 0.31 * s)), 0.1 * s, 12, 8, scale=(1, 1, 0.7))
    elif hat == "tall":
        B.cyl(hm, T((0, yo, top + 0.36 * s)), 0.1 * s, 0.26 * s, 14, r2=0.05 * s)
    elif hat == "hood":
        B.sphere(hm, T((0, yo + 0.02 * s, top + 0.22 * s)), 0.135 * s, 14, 8, scale=(1, 1.05, 1.15))
        B.cyl(hm, T((0, yo + 0.04 * s, top + 0.02 * s)), 0.17 * s, 0.3 * s, 14, r2=0.12 * s)
    elif hat == "crown":
        B.cyl(hm, T((0, yo, top + 0.3 * s)), 0.1 * s, 0.07 * s, 16, r2=0.11 * s)
    # arms
    for sx in (-1, 1):
        sh = T((sx * 0.21 * s, yo, top - 0.04 * s))
        if arm_up and sx == 1:
            hand = T((sx * 0.32 * s, yo - 0.45 * s, top + 0.5 * s))
        elif seated:
            hand = T((sx * 0.26 * s, yo - 0.32 * s, top - 0.48 * s))
        else:
            hand = T((sx * 0.27 * s, yo - 0.12 * s, top - 0.6 * s))
        d = hand - sh
        L = d.length
        q = d.normalized().to_track_quat("Z", "Y").to_matrix().to_4x4()
        B.cyl(robe, (sh + hand) / 2, 0.06 * s, L, 10, rot=q, r2=0.05 * s)
        B.sphere(skin, hand, 0.045 * s, 8, 6)
    if staff:
        B.cyl(staff, T((0.36 * s, -0.12 * s, 0.95 * s)), 0.02 * s, 1.9 * s, 8)
        B.cyl(staff, T((0.36 * s, -0.12 * s, 1.95 * s)), 0.015 * s, 0.25 * s, 6, r2=0.0)


# ---------------------------------------------------------------- city
def hill(x, y):
    r = math.hypot(x, y)
    h = 30 * math.exp(-(r / 170) ** 2)
    h += 6 * noise.fractal(Vector((x * 0.006, y * 0.006, 0.3)), 0.6, 2.0, 4, noise_basis="PERLIN_NEW")
    # Kidron-like valley to the east, Hinnom to the south-west
    h -= 9 * math.exp(-((x - 170) / 26) ** 2) * (1 if r > 120 else 0.3)
    h -= 7 * math.exp(-((math.hypot(x + 60, y + 150) - 40) / 22) ** 2)
    return h


def palm(B, trunk, frond, x, y, z, hgt, rnd):
    lean = Vector((rnd.uniform(-0.12, 0.12), rnd.uniform(-0.12, 0.12), 1)).normalized()
    n = 9
    for i in range(n):
        a = Vector((x, y, z)) + lean * hgt * i / n
        q = lean.to_track_quat("Z", "Y").to_matrix().to_4x4()
        B.cyl(trunk, a + lean * hgt / n / 2, 0.24 - 0.08 * i / n, hgt / n * 1.02, 10, rot=q, r2=0.2 - 0.08 * i / n)
    top = Vector((x, y, z)) + lean * hgt
    for k in range(14):
        az = k / 14 * math.tau + rnd.uniform(-0.15, 0.15)
        L = rnd.uniform(2.6, 3.6)
        droop = rnd.uniform(0.25, 0.75)
        pts = []
        for j in range(7):
            f = j / 6
            r = L * f
            pts.append(top + Vector((math.cos(az) * r, math.sin(az) * r, 0.5 * f - droop * f * f * 2.2)))
        side = Vector((-math.sin(az), math.cos(az), 0))
        verts, faces = [], []
        for j, p in enumerate(pts):
            w = 0.42 * math.sin(math.pi * min(0.95, j / 6 + 0.08))
            verts += [tuple(p - side * w + Vector((0, 0, 0.05))), tuple(p + Vector((0, 0, 0.12 * w))), tuple(p + side * w + Vector((0, 0, 0.05)))]
            if j:
                b = 3 * (j - 1)
                faces += [(b, b + 3, b + 4, b + 1), (b + 1, b + 4, b + 5, b + 2)]
        B.poly(frond, (verts, faces))
    B.sphere(trunk, top, 0.32, 10, 6)


def city():
    reset()
    rnd = random.Random(11)
    B = Builder()
    stones = [mat(f"stone_{i}", c, 0.88) for i, c in enumerate([(0.62, 0.55, 0.43), (0.55, 0.5, 0.41), (0.67, 0.6, 0.48), (0.5, 0.44, 0.35), (0.6, 0.57, 0.5)])]
    dark = mat("doorway", (0.03, 0.025, 0.02), 0.9)
    win = mat("lamp_window", (0.9, 0.55, 0.2), 0.4, emit=(1.0, 0.58, 0.22), emit_strength=5.0)
    wallm = mat("citywall", (0.58, 0.5, 0.38), 0.9)
    palm_t = mat("palm_trunk", (0.2, 0.14, 0.09), 0.95)
    palm_f = mat("palm_frond", (0.09, 0.16, 0.06), 0.8)
    torch = mat("torch_flame", (1.0, 0.5, 0.15), 0.5, emit=(1.0, 0.5, 0.12), emit_strength=18.0)
    iron = mat("iron", (0.08, 0.07, 0.06), 0.5, metal=0.8)
    marble = mat("temple_white", (0.8, 0.76, 0.66), 0.55)
    gold = mat("gold_trim", (0.9, 0.68, 0.3), 0.3, metal=1.0)
    lights, glows = [], []

    # ground
    N, S = 220, 900.0
    verts = []
    for j in range(N + 1):
        for i in range(N + 1):
            x, y = -S / 2 + S * i / N, -S / 2 + S * j / N
            verts.append((x, y, hill(x, y)))
    faces = [(j * (N + 1) + i, j * (N + 1) + i + 1, (j + 1) * (N + 1) + i + 1, (j + 1) * (N + 1) + i) for j in range(N) for i in range(N)]
    B.poly(mat("ground", (0.42, 0.36, 0.28), 0.97), (verts, faces))

    palace_c, temple_c = Vector((-95, -5)), Vector((70, 30))

    def busy(x, y):
        if abs(x - palace_c.x) < 42 and abs(y - palace_c.y) < 34: return True
        if abs(x - temple_c.x) < 62 and abs(y - temple_c.y) < 47: return True
        return False

    # city wall outline
    def wall_r(a):
        return 150 + 18 * math.sin(a * 3 + 0.5) + 9 * math.sin(a * 5 + 1.3)

    # houses
    for gx in range(-30, 31):
        for gy in range(-30, 31):
            x, y = gx * 5.2 + rnd.uniform(-1, 1), gy * 5.2 + rnd.uniform(-1, 1)
            a = math.atan2(y, x)
            if math.hypot(x, y) > wall_r(a) - 9 or busy(x, y) or rnd.random() < 0.16:
                continue
            if abs(y + 2 * math.sin(x / 30)) < 2.0 or abs(x - 10 + 3 * math.sin(y / 25)) < 1.8:  # two streets
                continue
            w, d = rnd.uniform(3.6, 5.0), rnd.uniform(3.6, 5.0)
            hh = rnd.uniform(3.2, 5.5) + (3.0 if rnd.random() < 0.15 else 0)
            z0 = min(hill(x - w / 2, y - d / 2), hill(x + w / 2, y + d / 2), hill(x, y)) - 2.5
            ztop = hill(x, y) + hh
            rot = rnd.uniform(-0.12, 0.12)
            sm = rnd.choice(stones)
            R = Matrix.Translation((x, y, 0)) @ RZ(rot)
            T = lambda p: R @ Vector(p)
            B.box(sm, T((0, 0, (z0 + ztop) / 2)), (w, d, ztop - z0), rot)
            for sx, sy, ww, dd in ((0, -d / 2 + 0.12, w, 0.24), (0, d / 2 - 0.12, w, 0.24), (-w / 2 + 0.12, 0, 0.24, d), (w / 2 - 0.12, 0, 0.24, d)):
                B.box(sm, T((sx, sy, ztop + 0.35)), (ww, dd, 0.7), rot)  # parapet
            if rnd.random() < 0.3:  # upper room
                B.box(sm, T((w * 0.2, d * 0.15, ztop + 1.2)), (w * 0.45, d * 0.5, 2.4), rot)
            side = rnd.choice([-1, 1])
            gz = hill(x, y)
            B.box(dark, T((rnd.uniform(-0.8, 0.8), side * (d / 2 + 0.02), gz + 0.95)), (0.9, 0.06, 1.9), rot)
            for k in range(rnd.choice([0, 1, 1, 2])):
                wx = rnd.uniform(-w / 2 + 0.8, w / 2 - 0.8)
                wz = gz + rnd.uniform(2.2, hh - 0.8)
                lit = rnd.random() < 0.38
                B.box(win if lit else dark, T((wx, -side * (d / 2 + 0.02), wz)), (0.55, 0.06, 0.7), rot)
                if lit:
                    glows.append(gl(T((wx, -side * (d / 2 + 0.3), wz))))
            if rnd.random() < 0.05:
                palm(B, palm_t, palm_f, x + w / 2 + 1.2, y, gz, rnd.uniform(6, 9), rnd)

    # city wall + towers
    NW = 260
    ring = []
    for i in range(NW):
        a = i / NW * math.tau
        r = wall_r(a)
        ring.append((math.cos(a) * r, math.sin(a) * r))
    for i in range(NW):
        (x0, y0), (x1, y1) = ring[i], ring[(i + 1) % NW]
        mx, my = (x0 + x1) / 2, (y0 + y1) / 2
        L = math.hypot(x1 - x0, y1 - y0) + 0.2
        ang = math.atan2(y1 - y0, x1 - x0)
        g = hill(mx, my)
        B.box(wallm, (mx, my, g + 2.5), (L, 3.2, 15), ang)
        for c in range(int(L / 1.6)):
            f = (c + 0.5) / int(L / 1.6) - 0.5
            B.box(wallm, (mx + math.cos(ang) * L * f, my + math.sin(ang) * L * f, g + 10.6), (0.8, 3.3, 1.2), ang)
        if i % 13 == 0:
            B.box(wallm, (mx, my, g + 4), (8, 8, 20), ang)
            for c in range(4):
                for sx in (-1, 1):
                    B.box(wallm, (mx + math.cos(ang) * (c * 2.2 - 3.3) + sx * math.sin(ang) * 3.7, my + math.sin(ang) * (c * 2.2 - 3.3) - sx * math.cos(ang) * 3.7, g + 14.6), (1.1, 0.8, 1.2), ang)
            # torch on the tower's outer face
            out = Vector((math.cos(math.atan2(my, mx)), math.sin(math.atan2(my, mx)), 0))
            p = Vector((mx, my, g + 11)) + out * 4.4
            B.cyl(iron, p - Vector((0, 0, 0.5)), 0.06, 1.0, 8)
            B.sphere(torch, p + Vector((0, 0, 0.15)), 0.3, 10, 6, scale=(1, 1, 1.6))
            lights.append(gl(p + out * 0.6 + Vector((0, 0, 0.3))))

    # Herod's palace: raised podium, wings around a court, colonnades, three towers
    pc = palace_c
    g = hill(pc.x, pc.y)
    pm = mat("palace_stone", (0.7, 0.63, 0.5), 0.8)
    B.box(pm, (pc.x, pc.y, g - 2), (78, 60, 10))
    for (ox, oy, w, d) in ((0, -24, 70, 10), (0, 24, 70, 10), (-30, 0, 10, 40), (30, 0, 10, 40)):
        B.box(pm, (pc.x + ox, pc.y + oy, g + 8), (w, d, 10))
        B.box(gold, (pc.x + ox, pc.y + oy, g + 13.1), (w + 0.4, d + 0.4, 0.3))
    for k in range(18):  # inner colonnades
        for oy in (-18, 18):
            B.cyl(marble, (pc.x - 25 + k * 3, pc.y + oy, g + 6), 0.45, 9, 14)
    B.box(marble, (pc.x, pc.y, g + 3.1), (50, 26, 0.3))
    for (tx, ty, tw, th) in ((-36, -34, 13, 42), (-36, 30, 11, 34), (-22, -34, 9, 30)):
        x, y = pc.x + tx, pc.y + ty
        gg = hill(x, y)
        B.box(pm, (x, y, gg + th / 2 - 4), (tw, tw, th + 8))
        B.box(pm, (x, y, gg + th + 0.6), (tw + 1, tw + 1, 1.2))
        for c in range(5):
            for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                f = (c - 2) / 2.5 * tw / 2
                B.box(pm, (x + sx * (tw / 2 + 0.2) + abs(sy) * f, y + sy * (tw / 2 + 0.2) + abs(sx) * f, gg + th + 1.9), (1.2, 1.2, 1.6))
        for lv in range(3):
            for sx in (-1, 1):
                B.box(win, (x + tw / 2 + 0.05, y + sx * tw * 0.22, gg + th * (0.5 + lv * 0.15)), (0.1, 1.0, 1.6))
                glows.append(gl((x + tw / 2 + 0.8, y + sx * tw * 0.22, gg + th * (0.5 + lv * 0.15))))
        lights.append(gl((x + tw / 2 + 1.5, y, gg + th + 2)))
    for k in range(8):  # palace torches along the front
        p = Vector((pc.x + 36, pc.y - 21 + k * 6, g + 14.2))
        B.cyl(iron, p - Vector((0, 0, 0.6)), 0.07, 1.2, 8)
        B.sphere(torch, p + Vector((0, 0, 0.2)), 0.35, 10, 6, scale=(1, 1, 1.6))
        lights.append(gl(p + Vector((0.8, 0, 0.4))))
    for k in range(12):
        palm(B, palm_t, palm_f, pc.x + rnd.uniform(-22, 22), pc.y + rnd.choice([-1, 1]) * rnd.uniform(5, 12), g + 3.2, rnd.uniform(7, 10), rnd)

    # temple platform (generic monumental court with porticoes)
    tc = temple_c
    g = hill(tc.x, tc.y)
    B.box(wallm, (tc.x, tc.y, g - 6), (116, 86, 30))
    for k in range(40):
        for oy in (-41, 41):
            B.cyl(marble, (tc.x - 55 + k * 2.8, tc.y + oy, g + 12.5), 0.5, 7, 12)
        if k < 30:
            for ox in (-56, 56):
                B.cyl(marble, (tc.x + ox, tc.y - 40 + k * 2.75, g + 12.5), 0.5, 7, 12)
    for oy in (-41, 41):
        B.box(marble, (tc.x, tc.y + oy, g + 16.5), (114, 4, 1.2))
    for ox in (-56, 56):
        B.box(marble, (tc.x + ox, tc.y, g + 16.5), (4, 84, 1.2))
    B.box(marble, (tc.x + 8, tc.y, g + 14), (34, 22, 10))
    B.box(marble, (tc.x + 14, tc.y, g + 22), (20, 26, 26))
    B.box(gold, (tc.x + 14, tc.y, g + 35.2), (20.6, 26.6, 0.6))
    for k in range(6):
        lights.append(gl((tc.x - 58, tc.y - 30 + k * 12, g + 17)))
        B.sphere(torch, (tc.x - 57.5, tc.y - 30 + k * 12, g + 16.5), 0.35, 10, 6, scale=(1, 1, 1.6))

    # palms + scrub outside the walls
    for k in range(60):
        a = rnd.uniform(0, math.tau)
        r = wall_r(a) + rnd.uniform(15, 90)
        x, y = math.cos(a) * r, math.sin(a) * r
        palm(B, palm_t, palm_f, x, y, hill(x, y) - 0.2, rnd.uniform(6, 11), rnd)
    scrub = mat("scrub", (0.12, 0.13, 0.07), 0.95)
    for k in range(500):
        a = rnd.uniform(0, math.tau)
        r = wall_r(a) + rnd.uniform(8, 260)
        x, y = math.cos(a) * r, math.sin(a) * r
        B.sphere(scrub, (x, y, hill(x, y) + 0.2), rnd.uniform(0.5, 1.4), 8, 5, scale=(1, 1, 0.6))

    finish_uv(B, 0.25)
    export(os.path.join(OUT, "sob_c_city.glb"))
    json.dump({"torches": lights, "windows": glows}, open(os.path.join(OUT, "sob_c_city.json"), "w"))


# ---------------------------------------------------------------- hall
def column(B, m, cap, x, y, h, r=0.55):
    B.box(m, (x, y, 0.25), (r * 2.6, r * 2.6, 0.5))
    B.torus(m, (x, y, 0.62), r * 1.05, 0.14, 28, 8)
    n = 20
    # fluted shaft: ring of thin cylinders around a core
    B.cyl(m, (x, y, h / 2 + 0.3), r * 0.92, h - 0.8, 28)
    for k in range(n):
        a = k / n * math.tau
        B.cyl(m, (x + math.cos(a) * r * 0.9, y + math.sin(a) * r * 0.9, h / 2 + 0.3), 0.07, h - 0.9, 8)
    B.torus(cap, (x, y, h - 0.45), r * 1.0, 0.12, 28, 8)
    B.cyl(cap, (x, y, h - 0.2), r * 1.0, 0.4, 24, r2=r * 1.45)
    B.box(m, (x, y, h + 0.12), (r * 3.0, r * 3.0, 0.3))


def hall():
    reset()
    rnd = random.Random(5)
    B = Builder()
    L, Wd, Hh = 40.0, 20.0, 11.0
    floorA = mat("marble_floor_a", (0.62, 0.56, 0.48), 0.25)
    floorB = mat("marble_floor_b", (0.32, 0.18, 0.14), 0.22)
    wall = mat("hall_wall", (0.55, 0.46, 0.36), 0.85)
    plaster = mat("hall_plaster", (0.42, 0.18, 0.12), 0.8)
    colm = mat("column_marble", (0.78, 0.72, 0.62), 0.35)
    gold = mat("hall_gold", (0.95, 0.7, 0.32), 0.28, metal=1.0)
    wood = mat("ceiling_wood", (0.18, 0.1, 0.05), 0.7)
    cloth = mat("drape_red", (0.4, 0.04, 0.04), 0.85)
    ember = mat("ember", (1.0, 0.4, 0.1), 0.5, emit=(1.0, 0.42, 0.1), emit_strength=22.0)
    bronze = mat("bronze", (0.5, 0.32, 0.16), 0.35, metal=1.0)
    robeD = [mat(f"robe_{i}", c, 0.9) for i, c in enumerate([(0.06, 0.05, 0.06), (0.1, 0.06, 0.05), (0.05, 0.06, 0.09), (0.09, 0.08, 0.05)])]
    skin = mat("silhouette_skin", (0.05, 0.035, 0.03), 0.8)
    lights = []
    # floor tiles
    t = 2.0
    for i in range(int(Wd / t)):
        for j in range(int(L / t)):
            x, y = -Wd / 2 + t * (i + 0.5), -L / 2 + t * (j + 0.5)
            B.box(floorA if (i + j) % 2 == 0 else floorB, (x, y, -0.1), (t - 0.03, t - 0.03, 0.2))
    B.box(mat("grout", (0.1, 0.08, 0.07), 0.9), (0, 0, -0.18), (Wd, L, 0.2))
    # walls with pilasters and niches
    for sx in (-1, 1):
        B.box(wall, (sx * (Wd / 2 + 0.5), 0, Hh / 2), (1.0, L, Hh))
        B.box(plaster, (sx * (Wd / 2 - 0.02), 0, 1.6), (0.06, L, 3.2))
        B.box(gold, (sx * (Wd / 2 - 0.05), 0, 3.25), (0.08, L, 0.12))
        for j in range(9):
            y = -L / 2 + 2.5 + j * 4.4
            B.box(colm, (sx * (Wd / 2 - 0.2), y, Hh / 2), (0.5, 0.9, Hh))
            if j < 8:
                ny = y + 2.2
                B.box(mat("niche_dark", (0.08, 0.05, 0.04), 0.9), (sx * (Wd / 2 - 0.03), ny, 5.2), (0.05, 1.4, 2.6))
                # wall torch
                p = Vector((sx * (Wd / 2 - 0.45), ny, 4.0))
                B.cyl(bronze, p - Vector((0, 0, 0.35)), 0.09, 0.7, 10, r2=0.17)
                B.sphere(ember, p + Vector((0, 0, 0.12)), 0.16, 10, 6, scale=(1, 1, 1.5))
                lights.append(gl(p + Vector((-sx * 0.5, 0, 0.4))))
    B.box(wall, (0, L / 2 + 0.5, Hh / 2), (Wd + 2, 1.0, Hh))
    B.box(wall, (-Wd / 2 + 3, -L / 2 - 0.5, Hh / 2), (6, 1.0, Hh))
    B.box(wall, (Wd / 2 - 3, -L / 2 - 0.5, Hh / 2), (6, 1.0, Hh))
    B.box(wall, (0, -L / 2 - 0.5, Hh - 2), (Wd, 1.0, 4))
    # end wall: big draped arch behind the throne
    B.box(plaster, (0, L / 2 - 0.05, 4.5), (7, 0.1, 9))
    for sx in (-1, 1):
        verts, faces = [], []
        for k in range(15):
            x = sx * (2.2 + k * 0.18)
            for zz in (0.0, 8.6):
                verts.append((x, L / 2 - 0.3 - 0.18 * math.sin(k * 1.3) ** 2, zz))
        for k in range(14):
            faces.append((2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1))
        B.poly(cloth, (verts, faces))
    B.box(gold, (0, L / 2 - 0.2, 8.8), (7.4, 0.3, 0.3))
    # colonnades
    for sx in (-1, 1):
        for j in range(8):
            column(B, colm, gold, sx * 5.5, -L / 2 + 4 + j * 4.6, Hh - 1.2)
        B.box(colm, (sx * 5.5, 0, Hh - 0.6), (1.6, L, 1.2))
        B.box(gold, (sx * 5.5, 0, Hh - 1.25), (1.7, L, 0.12))
    # coffered ceiling
    B.box(wood, (0, 0, Hh + 0.3), (Wd + 2, L + 2, 0.4))
    for j in range(21):
        B.box(wood, (0, -L / 2 + j * 2, Hh - 0.05), (Wd, 0.3, 0.5))
    for i in range(11):
        B.box(wood, (-Wd / 2 + i * 2, 0, Hh - 0.05), (0.3, L, 0.5))
    # dais + steps + throne
    for k in range(4):
        B.box(colm, (0, L / 2 - 3.6 + k * 0.0, 0.2 + k * 0.4), (9 - k * 1.2, 7 - k * 1.0, 0.4))
    B.box(cloth, (0, L / 2 - 7.2, 0.21), (2.4, 8, 0.02))
    tz, ty = 1.6, L / 2 - 2.4
    B.box(gold, (0, ty, tz + 0.25), (1.5, 1.2, 0.5))
    B.box(gold, (0, ty + 0.55, tz + 1.4), (1.5, 0.15, 2.4))
    for sx in (-1, 1):
        B.box(gold, (sx * 0.8, ty, tz + 0.8), (0.15, 1.1, 0.6))
        B.sphere(gold, (sx * 0.8, ty - 0.5, tz + 1.15), 0.12, 10, 6)
    B.box(cloth, (0, ty - 0.05, tz + 0.53), (1.3, 1.0, 0.06))
    # braziers
    for (bx, by) in ((-3.2, L / 2 - 6.5), (3.2, L / 2 - 6.5), (-3.0, 2), (3.0, 2), (-3.0, -8), (3.0, -8)):
        for k in range(3):
            a = k / 3 * math.tau
            p0 = Vector((bx + math.cos(a) * 0.45, by + math.sin(a) * 0.45, 0))
            p1 = Vector((bx, by, 1.05))
            d = p1 - p0
            B.cyl(bronze, (p0 + p1) / 2, 0.04, d.length, 8, rot=d.normalized().to_track_quat("Z", "Y").to_matrix().to_4x4())
        B.cyl(bronze, (bx, by, 1.2), 0.25, 0.3, 20, r2=0.55)
        B.torus(bronze, (bx, by, 1.35), 0.55, 0.04, 24, 6)
        for k in range(9):
            B.sphere(ember, (bx + rnd.uniform(-0.3, 0.3), by + rnd.uniform(-0.3, 0.3), 1.38 + rnd.uniform(0, 0.08)), rnd.uniform(0.08, 0.15), 8, 5)
        lights.append(gl((bx, by, 1.9)))
    # figures: seated king, guards, three visitors
    figure(B, robeD[1], skin, 0, ty - 0.1, tz + 0.5, rot=0, h=1.8, seated=True, hat="crown", hatm=gold, cloak=cloth)
    for sx in (-1, 1):
        figure(B, robeD[0], skin, sx * 3.0, L / 2 - 4.4, 1.6, rot=sx * 0.3, h=1.85, hat="tall", hatm=bronze, staff=bronze)
    figure(B, robeD[2], skin, -1.6, 7.0, 0, rot=math.pi + 0.15, h=1.78, hat="turban", cloak=robeD[3])
    figure(B, robeD[3], skin, 0.2, 7.6, 0, rot=math.pi, h=1.86, hat="tall", hatm=robeD[0], cloak=robeD[1])
    figure(B, robeD[0], skin, 1.8, 6.8, 0, rot=math.pi - 0.2, h=1.72, hat="hood", cloak=robeD[2])
    finish_uv(B, 0.5)
    export(os.path.join(OUT, "sob_c_hall.glb"))
    json.dump({"torches": lights}, open(os.path.join(OUT, "sob_c_hall.json"), "w"))


# ---------------------------------------------------------------- caravan
def camel(prefix, robe, hatm, rider=True, seed=0):
    rnd = random.Random(seed)
    body = mat("camel_hide", (0.36, 0.26, 0.16), 0.9)
    blanket = mat(f"blanket_{seed % 3}", [(0.35, 0.06, 0.05), (0.08, 0.12, 0.3), (0.32, 0.25, 0.08)][seed % 3], 0.85)
    skin = mat("rider_skin", (0.3, 0.2, 0.14), 0.7)
    B = Builder()
    B.sphere(body, (0, 0, 2.0), 1.0, 20, 12, scale=(1.25, 0.5, 0.5))
    B.sphere(body, (-0.1, 0, 2.45), 0.6, 16, 10, scale=(1, 0.75, 0.8))
    # neck: chain of spheres forward-down-up
    pts = [(1.1, 0, 2.05), (1.5, 0, 1.85), (1.85, 0, 1.95), (2.05, 0, 2.3), (2.15, 0, 2.7)]
    for i, p in enumerate(pts):
        B.sphere(body, p, 0.3 - 0.03 * i, 12, 8)
    for i in range(len(pts) - 1):
        a, b = Vector(pts[i]), Vector(pts[i + 1])
        d = b - a
        B.cyl(body, (a + b) / 2, 0.26 - 0.03 * i, d.length, 12, rot=d.normalized().to_track_quat("Z", "Y").to_matrix().to_4x4())
    B.sphere(body, (2.4, 0, 2.8), 0.22, 12, 8, scale=(1.7, 0.8, 0.85))
    for sy in (-0.1, 0.1):
        B.sphere(body, (2.2, sy, 3.0), 0.05, 6, 4, scale=(1, 1, 1.8))
    B.cyl(body, (-1.25, 0, 1.75), 0.06, 0.9, 8, rot=RY(0.35))
    # saddle + load
    B.box(blanket, (-0.1, 0, 2.55), (1.2, 1.15, 0.5))
    for sy in (-0.65, 0.65):
        B.box(blanket, (-0.1, sy, 2.0), (1.0, 0.1, 0.9))
        B.sphere(mat("bag", (0.25, 0.18, 0.1), 0.9), (-0.7, sy * 1.05, 2.0), 0.3, 10, 6, scale=(1, 0.6, 1.2))
    objs = B.finish(prefix + "_body_")
    if rider:
        R = Builder()
        figure(R, robe, skin, -0.05, 0, 2.55, rot=-math.pi / 2, h=1.75, seated=True, hat=rnd.choice(["turban", "tall", "hood"]), hatm=hatm, cloak=hatm)
        objs += R.finish(prefix + "_rider_")
    # legs: separate objects with the hip as origin
    for k, (lx, ly) in enumerate([(0.95, -0.28), (0.95, 0.28), (-0.95, -0.28), (-0.95, 0.28)]):
        Lb = Builder()
        Lb.cyl(body, (0, 0, -0.45), 0.17, 0.9, 10, r2=0.13)
        Lb.sphere(body, (0, 0, -0.95), 0.12, 8, 6)
        Lb.cyl(body, (0, 0, -1.4), 0.08, 0.9, 8, r2=0.075)
        Lb.sphere(body, (0.04, 0, -1.86), 0.13, 8, 6, scale=(1.4, 1.2, 0.5))
        lo = Lb.finish(f"{prefix}_leg{k}_")
        for o in lo:
            o.location = (lx, ly, 1.9)
        objs += lo
    return objs


def caravan():
    reset()
    robes = [mat("c_robe_0", (0.32, 0.1, 0.12), 0.9), mat("c_robe_1", (0.12, 0.18, 0.32), 0.9), mat("c_robe_2", (0.45, 0.38, 0.25), 0.9)]
    hats = [mat("c_hat_0", (0.6, 0.55, 0.45), 0.85), mat("c_hat_1", (0.3, 0.06, 0.25), 0.85), mat("c_hat_2", (0.1, 0.1, 0.12), 0.85)]
    for i in range(3):
        objs = camel(f"camel{i}", robes[i], hats[i], True, seed=i)
        for o in objs:
            o.location.x -= i * 5.2
            o.location.y += (i % 2) * 0.6
    # walkers (two attendants)
    skin = mat("rider_skin", (0.3, 0.2, 0.14), 0.7)
    for k, (x, y) in enumerate([(3.0, 1.2), (-13.5, -0.8)]):
        B = Builder()
        figure(B, mat(f"walker_{k}", [(0.25, 0.2, 0.14), (0.18, 0.12, 0.1)][k], 0.9), skin, 0, 0, 0, rot=-math.pi / 2, h=[1.7, 1.66][k], hat=["hood", "turban"][k], staff=mat("staff_wood", (0.22, 0.14, 0.08), 0.8))
        for o in B.finish(f"walker{k}_"):
            o.location = (x, y, 0)
    export(os.path.join(OUT, "sob_c_caravan.glb"))


# ---------------------------------------------------------------- desk
def coin(B, m, rel, x, y, z, r, tilt=0.0, seed=0):
    rnd = random.Random(seed)
    M = Matrix.Translation((x, y, z)) @ RX(tilt) @ RZ(rnd.uniform(0, 6))
    T = lambda p: M @ Vector(p)
    th = r * 0.16
    B.cyl(m, T((0, 0, th / 2)), r, th, 40)
    B.torus(rel, T((0, 0, th)), r * 0.93, r * 0.05, 40, 6)
    # beaded border + a simple wreath + central boss (no faces)
    for k in range(28):
        a = k / 28 * math.tau
        B.sphere(rel, T((math.cos(a) * r * 0.8, math.sin(a) * r * 0.8, th)), r * 0.035, 6, 4)
    for k in range(16):
        a = k / 16 * math.tau * 0.85 + 0.45
        B.sphere(rel, T((math.cos(a) * r * 0.6, math.sin(a) * r * 0.6, th + r * 0.01)), r * 0.07, 8, 5, scale=(1.6, 0.8, 0.5))
    B.sphere(rel, T((0, 0, th)), r * 0.28, 14, 8, scale=(1, 1, 0.3))


def desk():
    reset()
    rnd = random.Random(3)
    B = Builder()
    wood = mat("wood", (0.28, 0.16, 0.08), 0.55)
    darkwood = mat("wood_dark", (0.14, 0.08, 0.04), 0.6)
    parch = mat("parchment", (0.78, 0.66, 0.46), 0.8)
    ink = mat("ink_sheet", (0.75, 0.63, 0.44), 0.8)
    bronze = mat("coin_bronze", (0.55, 0.33, 0.17), 0.38, metal=1.0)
    bronze2 = mat("coin_bronze_rel", (0.62, 0.4, 0.22), 0.3, metal=1.0)
    silver = mat("coin_silver", (0.72, 0.72, 0.7), 0.3, metal=1.0)
    silver2 = mat("coin_silver_rel", (0.8, 0.8, 0.78), 0.22, metal=1.0)
    clay = mat("clay", (0.48, 0.26, 0.15), 0.75)
    flame = mat("lamp_flame", (1.0, 0.6, 0.2), 0.5, emit=(1.0, 0.62, 0.25), emit_strength=30.0)
    stone = mat("back_stone", (0.4, 0.34, 0.27), 0.9)
    brass = mat("brass", (0.8, 0.6, 0.3), 0.25, metal=1.0)
    lights = []
    # table
    B.box(wood, (0, 0, 0.85), (2.6, 1.3, 0.08))
    for k in range(13):
        B.box(darkwood, (-1.3 + k * 0.2167 + 0.1, 0, 0.892), (0.004, 1.3, 0.004))
    for sx in (-1, 1):
        for sy in (-1, 1):
            B.box(darkwood, (sx * 1.15, sy * 0.52, 0.41), (0.1, 0.1, 0.82))
    B.box(darkwood, (0, 0, 0.74), (2.4, 1.1, 0.12))
    B.box(stone, (0, 1.6, 1.5), (8, 0.3, 4))
    B.box(stone, (0, 0, -0.05), (8, 6, 0.1))
    # open scroll (left): two rollers with a curved sheet
    sx0, sx1, sy = -1.05, -0.05, -0.05
    for x in (sx0, sx1):
        B.cyl(parch, (x, sy, 0.94), 0.045, 0.52, 24, rot=RX(math.pi / 2))
        B.cyl(darkwood, (x, sy, 0.94), 0.015, 0.68, 10, rot=RX(math.pi / 2))
    verts, faces = [], []
    n = 24
    for i in range(n + 1):
        x = sx0 + (sx1 - sx0) * i / n
        z = 0.94 - 0.04 * math.sin(math.pi * i / n) ** 0.5 - 0.0
        for yy in (-0.24, 0.24):
            verts.append((x, sy + yy, z - 0.004))
    for i in range(n):
        faces.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    B.poly(mat("scroll_sheet", (0.8, 0.68, 0.48), 0.8), (verts, faces))
    # stacked parchment sheets (right-back)
    for k in range(5):
        B.box(ink, (0.75 + rnd.uniform(-0.03, 0.03), 0.3 + rnd.uniform(-0.03, 0.03), 0.895 + k * 0.004), (0.5, 0.36, 0.003), rnd.uniform(-0.08, 0.08))
    # coins (right-front), some stacked
    k = 0
    for i in range(14):
        x, y = 0.5 + rnd.uniform(-0.25, 0.45), -0.25 + rnd.uniform(-0.2, 0.18)
        sv = rnd.random() < 0.35
        coin(B, silver if sv else bronze, silver2 if sv else bronze2, x, y, 0.89, rnd.uniform(0.022, 0.03), 0.0, seed=i)
    for j in range(5):
        coin(B, bronze, bronze2, 0.3, -0.05, 0.89 + j * 0.0052, 0.027, 0.0, seed=40 + j)
    coin(B, silver, silver2, 0.42, -0.06, 0.895, 0.028, 0.2, seed=60)
    # oil lamp (clay) with flame
    B.sphere(clay, (-0.2, 0.38, 0.92), 0.09, 20, 10, scale=(1.3, 1.0, 0.45))
    B.cyl(clay, (-0.08, 0.38, 0.925), 0.025, 0.12, 10, rot=RY(math.pi / 2))
    B.torus(clay, (-0.22, 0.38, 0.955), 0.035, 0.012, 16, 6)
    B.sphere(flame, (-0.015, 0.38, 0.965), 0.018, 10, 6, scale=(1, 1, 2.4))
    lights.append(gl((-0.015, 0.38, 1.0)))
    # tall jar
    for i in range(10):
        f = i / 9
        r = 0.08 + 0.07 * math.sin(math.pi * f * 0.95)
        B.cyl(clay, (-1.0, 0.45, 0.89 + f * 0.42), r, 0.05, 20)
    # magnifying lens
    B.torus(brass, (0.95, -0.2, 0.9), 0.07, 0.008, 32, 8)
    B.cyl(mat("lens_glass", (0.8, 0.85, 0.9), 0.05, trans=0.9), (0.95, -0.2, 0.9), 0.066, 0.006, 32)
    B.cyl(darkwood, (1.08, -0.3, 0.9), 0.012, 0.16, 10, rot=RZ(0.9) @ RY(math.pi / 2))
    finish_uv(B, 4.0)
    export(os.path.join(OUT, "sob_c_desk.glb"))
    json.dump({"lamp": lights}, open(os.path.join(OUT, "sob_c_desk.json"), "w"))


# ---------------------------------------------------------------- roof
def roof():
    reset()
    rnd = random.Random(9)
    B = Builder()
    st = mat("roof_stone", (0.52, 0.45, 0.35), 0.9)
    st2 = mat("roof_plaster", (0.6, 0.53, 0.42), 0.88)
    clay = mat("clay", (0.48, 0.26, 0.15), 0.75)
    wood = mat("wood", (0.28, 0.16, 0.08), 0.7)
    robe = [mat("r_robe_0", (0.08, 0.07, 0.1), 0.9), mat("r_robe_1", (0.14, 0.07, 0.05), 0.9)]
    skin = mat("rider_skin", (0.3, 0.2, 0.14), 0.7)
    tablet = mat("tablet_clay", (0.55, 0.42, 0.3), 0.85)
    B.box(st2, (0, 0, -1.5), (9, 9, 3))
    for sx, sy, w, d in ((0, -4.4, 9, 0.3), (0, 4.4, 9, 0.3), (-4.4, 0, 0.3, 9), (4.4, 0, 0.3, 9)):
        B.box(st, (sx, sy, 0.45), (w, d, 0.9))
    pass  # (upper room removed: it blocked the sky view)
    for i in range(3):
        x, y = -3.4 + i * 0.6, 3.6
        for j in range(8):
            f = j / 7
            r = 0.12 + 0.12 * math.sin(math.pi * f * 0.95)
            B.cyl(clay, (x, y, f * 0.7 + 0.04), r, 0.1, 16)
    for sx in (-0.25, 0.25):
        B.box(wood, (-3.6 + sx, -3.2, 0.4), (0.07, 0.07, 2.2))
    for k in range(5):
        B.box(wood, (-3.6, -3.2, -0.3 + k * 0.32), (0.5, 0.05, 0.05))
    # low table with clay tablet + small lamp
    B.box(wood, (0.2, 0.8, 0.35), (1.1, 0.6, 0.06))
    for sx in (-1, 1):
        for sy in (-1, 1):
            B.box(wood, (0.2 + sx * 0.48, 0.8 + sy * 0.24, 0.16), (0.06, 0.06, 0.32))
    B.box(tablet, (0.1, 0.8, 0.41), (0.22, 0.3, 0.05), 0.2)
    B.sphere(clay, (0.55, 0.85, 0.42), 0.06, 14, 8, scale=(1.3, 1, 0.45))
    B.sphere(mat("lamp_flame", (1.0, 0.6, 0.2), 0.5, emit=(1.0, 0.62, 0.25), emit_strength=30.0), (0.62, 0.85, 0.46), 0.014, 8, 5, scale=(1, 1, 2.4))
    B.box(mat("mat_rug", (0.3, 0.12, 0.08), 0.95), (0.2, 0.2, 0.01), (2.4, 1.6, 0.02))
    figure(B, robe[0], skin, -0.6, 0.0, 0.0, rot=math.pi + 0.5, h=1.8, hat="tall", hatm=robe[1], arm_up=True, cloak=robe[1])
    figure(B, robe[1], skin, 0.6, 0.15, 0.02, rot=math.pi - 0.3, h=1.7, seated=True, hat="turban", hatm=mat("r_hat", (0.5, 0.45, 0.35), 0.85))
    finish_uv(B, 0.5)
    export(os.path.join(OUT, "sob_c_roof.glb"))
    json.dump({"lamp": [gl((0.62, 0.85, 0.5))]}, open(os.path.join(OUT, "sob_c_roof.json"), "w"))


def palms():
    """sob_c_palms.glb: four date palms (palm0..3) and two desert shrubs (shrub0..1), each at its own origin."""
    reset()
    rnd = random.Random(21)
    palm_t = mat("palm_trunk", (0.2, 0.14, 0.09), 0.95)
    palm_f = mat("palm_frond", (0.09, 0.16, 0.06), 0.8)
    scrub = mat("scrub", (0.12, 0.13, 0.07), 0.95)
    for k in range(4):
        B = Builder()
        palm(B, palm_t, palm_f, 0, 0, 0, [7, 9, 10.5, 8][k], rnd)
        objs = B.finish(f"palm{k}_")
        par = bpy.data.objects.new(f"palm{k}", None)
        bpy.context.collection.objects.link(par)
        for o in objs:
            o.parent = par
    for k in range(2):
        B = Builder()
        for j in range(7):
            B.sphere(scrub, (rnd.uniform(-0.6, 0.6), rnd.uniform(-0.6, 0.6), rnd.uniform(0.2, 0.5)), rnd.uniform(0.35, 0.6), 10, 6, scale=(1, 1, 0.7))
        objs = B.finish(f"shrub{k}_")
        par = bpy.data.objects.new(f"shrub{k}", None)
        bpy.context.collection.objects.link(par)
        for o in objs:
            o.parent = par
    export(os.path.join(OUT, "sob_c_palms.glb"))


for name, fn in (("city", city), ("hall", hall), ("caravan", caravan), ("desk", desk), ("roof", roof), ("palms", palms)):
    if not ONLY or name in ONLY:
        fn()
