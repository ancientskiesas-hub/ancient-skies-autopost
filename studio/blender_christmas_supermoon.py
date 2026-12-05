"""'Christmas Supermoon' Short props.
xmas_street.glb: a snowy suburban street on Christmas Eve. Detailed houses (lap siding, trim, muntin windows with warm
interiors, porches with columns, shingled roofs under a thick snow layer with icicles, brick chimneys, gutters, garages),
C9 Christmas-light strings along the eaves and gables, wreaths, lit yard pines, light-wrapped bushes, candy-cane path
lights, lamp posts, mailboxes, a plowed road with snowbanks, bare trees and snowy pines behind. All planted on the ground.
beach.glb: a moonlit shoreline at high tide: sand with dunes, dune grass, slatted dune fence, a wooden pier on pilings,
boulders; the water itself is a three.js shader.
Run: cd studio && python3 blender_christmas_supermoon.py assets [street|beach]
"""
import bpy, math, random, sys, os
from mathutils import Vector, Matrix, noise
from blender_assets import Builder, mat, MATS, reset, export, OUT
from blender_shortest_day import make_ground_fn, ground_mesh, bare_tree, snow_pine, tube, align, link_copy, fbm

ONLY = sys.argv[2:]

LIGHTS = [("xmas_red", (1.0, 0.1, 0.06)), ("xmas_green", (0.1, 1.0, 0.2)), ("xmas_amber", (1.0, 0.55, 0.12)), ("xmas_blue", (0.15, 0.35, 1.0)), ("xmas_gold", (1.0, 0.82, 0.3))]


def light_mats():
    multi = [mat(n, (c[0] * 0.4, c[1] * 0.4, c[2] * 0.4), 0.3, emit=c, emit_strength=8) for n, c in LIGHTS]
    warm = mat("xmas_warmwhite", (1.0, 0.85, 0.6), 0.3, emit=(1.0, 0.78, 0.5), emit_strength=8)
    cool = mat("xmas_coolwhite", (0.9, 0.95, 1.0), 0.3, emit=(0.8, 0.9, 1.0), emit_strength=7)
    return multi, warm, cool


def street_mats():
    return {
        "snow": mat("snow", (0.92, 0.95, 1.0), 0.75),
        "ground": mat("snow_ground", (0.9, 0.93, 1.0), 0.8),
        "road": mat("road_wet", (0.035, 0.035, 0.04), 0.35),
        "curb": mat("concrete", (0.55, 0.55, 0.56), 0.9),
        "found": mat("concrete_found", (0.45, 0.45, 0.46), 0.9),
        "trim": mat("paint_trim", (0.88, 0.88, 0.86), 0.5),
        "roof": mat("roof_shingle", (0.13, 0.13, 0.14), 0.85),
        "brick": mat("brick", (0.42, 0.15, 0.1), 0.9),
        "glass_lit": mat("window_glow", (0.9, 0.62, 0.32), 0.2, emit=(1.0, 0.66, 0.34), emit_strength=2.2),
        "glass_dim": mat("window_dim", (0.5, 0.35, 0.22), 0.2, emit=(0.9, 0.55, 0.28), emit_strength=0.6),
        "glass_dark": mat("glass_dark", (0.02, 0.025, 0.035), 0.05, metal=0.3),
        "door_red": mat("door_red", (0.35, 0.03, 0.03), 0.4),
        "door_green": mat("door_green", (0.03, 0.15, 0.08), 0.4),
        "door_navy": mat("door_navy", (0.03, 0.05, 0.14), 0.4),
        "wreath": mat("wreath_needles", (0.03, 0.14, 0.05), 0.8),
        "bow": mat("bow_red", (0.55, 0.02, 0.02), 0.45),
        "porch_light": mat("lamp_light", (1.0, 0.8, 0.5), 0.3, emit=(1.0, 0.75, 0.45), emit_strength=6),
        "iron": mat("iron", (0.03, 0.03, 0.035), 0.4, metal=0.85),
        "gutter": mat("metal_gutter", (0.8, 0.8, 0.8), 0.35, metal=0.7),
        "garage": mat("paint_garage", (0.85, 0.85, 0.83), 0.5),
        "bark": mat("bark", (0.16, 0.13, 0.11), 0.92),
        "trunk": mat("pine_trunk", (0.12, 0.08, 0.05), 0.9),
        "needle": mat("pine_needles", (0.04, 0.10, 0.06), 0.85),
        "bush": mat("bush_needles", (0.03, 0.09, 0.05), 0.85),
        "cane_red": mat("cane_red", (1.0, 0.1, 0.08), 0.3, emit=(1.0, 0.08, 0.05), emit_strength=4),
        "cane_white": mat("cane_white", (1.0, 1.0, 1.0), 0.3, emit=(1.0, 0.95, 0.9), emit_strength=4),
        "wire": mat("wire", (0.02, 0.05, 0.02), 0.6),
        "ice": mat("ice", (0.75, 0.85, 0.95), 0.08, trans=0.6),
        "mailbox": mat("mailbox", (0.05, 0.05, 0.06), 0.35, metal=0.7),
        "post": mat("wood_post", (0.26, 0.2, 0.15), 0.9),
    }


SIDING = [(0.86, 0.86, 0.83), (0.55, 0.63, 0.72), (0.52, 0.58, 0.48), (0.18, 0.24, 0.36), (0.5, 0.14, 0.11), (0.78, 0.72, 0.6)]


def bulb(B, m, p, s, dirv=Vector((0, 0, -1))):
    """C9-style bulb: stretched sphere pointing down/out, with a small socket."""
    B.sphere(m, tuple(p + dirv * s * 0.9), s, seg=8, rings=6, scale=(1, 1, 1.5))


def light_string(B, ML, wire, pts, spacing, s, k0=0, multi=True, sag=0.05):
    k = k0
    for a, b in zip(pts[:-1], pts[1:]):
        a, b = Vector(a), Vector(b)
        n = max(1, int((b - a).length / spacing))
        prev = a
        for i in range(n + 1):
            t = i / n
            p = a + (b - a) * t - Vector((0, 0, sag * math.sin(((i * 0.999) % 1.0 + t * n % 1.0) * math.pi)))
            if i < n:
                bulb(B, ML[k % len(ML)] if multi else ML[0], p, s)
                k += 1
            if i > 0:
                d = p - prev
                if d.length > 1e-3:
                    B.cyl(wire, (prev + p) / 2, 0.008, d.length, 4, rot=align(d))
            prev = p
    return k


def window(B, M, T, rot, x, z, w, h, glass, shutters=None, fy=0.0):
    B.box(M["trim"], T((x, fy - 0.04, z)), (w + 0.16, 0.08, h + 0.16), rot)
    B.box(glass, T((x, fy - 0.07, z)), (w, 0.03, h), rot)
    for i in (1, 2):
        B.box(M["trim"], T((x - w / 2 + i * w / 3, fy - 0.09, z)), (0.035, 0.03, h), rot)
    B.box(M["trim"], T((x, fy - 0.09, z)), (w, 0.03, 0.04), rot)
    B.box(M["trim"], T((x, fy - 0.12, z - h / 2 - 0.1)), (w + 0.3, 0.16, 0.06), rot)
    B.box(M["snow"], T((x, fy - 0.13, z - h / 2 - 0.055)), (w + 0.26, 0.14, 0.035), rot)
    if shutters:
        for sx in (-1, 1):
            B.box(shutters, T((x + sx * (w / 2 + 0.25), fy - 0.05, z)), (0.36, 0.04, h + 0.1), rot)
            for k in range(6):
                B.box(shutters, T((x + sx * (w / 2 + 0.25), fy - 0.075, z - h / 2 + 0.1 + k * (h - 0.1) / 6)), (0.3, 0.02, 0.03), rot)


def xhouse(B, M, ML, warm, x, y, gz, rot, rnd, stories=2, W=10.0, D=8.0, siding=0, lights="multi", garage=False, porch=True):
    R = Matrix.Translation((x, y, gz)) @ Matrix.Rotation(rot, 4, "Z")
    T = lambda p: R @ Vector(p)
    Rr = lambda m: R.to_3x3().to_4x4() @ m
    sid = mat(f"siding_{siding}", SIDING[siding], 0.7)
    shut = mat(f"shutter_{siding}", [(0.08, 0.1, 0.14), (0.1, 0.1, 0.1), (0.05, 0.12, 0.08)][siding % 3], 0.6)
    fh = 0.55
    WH = 2.9 * stories
    B.box(M["found"], T((0, 0, fh / 2 - 0.2)), (W + 0.1, D + 0.1, fh + 0.4), rot)
    B.box(sid, T((0, 0, fh + WH / 2)), (W - 0.04, D - 0.04, WH), rot)
    # lap siding: overlapping boards on every face
    nb = int(WH / 0.2)
    for i in range(nb):
        z = fh + 0.1 + i * 0.2
        for side in (-1, 1):
            B.box(sid, T((0, side * (D / 2 + 0.006), z)), (W, 0.025, 0.18), rot)
            B.box(sid, T((side * (W / 2 + 0.006), 0, z)), (0.025, D, 0.18), rot)
    for cx in (-1, 1):  # corner boards
        for cy in (-1, 1):
            B.box(M["trim"], T((cx * (W / 2 + 0.02), cy * (D / 2 + 0.02), fh + WH / 2)), (0.16, 0.16, WH), rot)
    B.box(M["trim"], T((0, -D / 2 - 0.03, fh + WH + 0.08)), (W + 0.1, 0.06, 0.2), rot)
    fy = -D / 2 - 0.02
    # windows
    nw = 3 if W > 9 else 2
    lit = [rnd.random() < 0.75 for _ in range(10)]
    for s in range(stories):
        zc = fh + 1.45 + s * 2.9
        for i in range(nw):
            wx = -W / 2 + (i + 0.5) * W / nw
            if s == 0 and porch and abs(wx) < 1.2:
                continue
            window(B, M, T, rot, wx, zc, 1.0, 1.45, M["glass_lit"] if lit[i + s * 3] else M["glass_dim"], shut, fy)
        for side in (-1, 1):  # side windows
            Rs = R @ Matrix.Translation((side * (W / 2 + 0.02), 0, 0)) @ Matrix.Rotation(-side * math.pi / 2, 4, "Z")
            Ts = lambda p, Rs=Rs: Rs @ Vector(p)
            window(B, M, Ts, rot - side * math.pi / 2, 0, zc, 0.9, 1.3, M["glass_lit"] if rnd.random() < 0.5 else M["glass_dark"], None, -0.0)
    # door + sidelights + wreath
    dcol = rnd.choice([M["door_red"], M["door_green"], M["door_navy"]])
    dx = 0.0 if porch else -W / 4
    B.box(M["trim"], T((dx, fy - 0.03, fh + 1.1)), (1.6, 0.08, 2.35), rot)
    B.box(dcol, T((dx, fy - 0.07, fh + 1.05)), (0.95, 0.06, 2.1), rot)
    for px in (-0.23, 0.23):
        for pz in (0.55, 1.45):
            B.box(dcol, T((dx + px, fy - 0.11, fh + pz)), (0.34, 0.03, 0.62), rot)
    for sx in (-0.66, 0.66):
        B.box(M["glass_lit"], T((dx + sx, fy - 0.07, fh + 1.15)), (0.22, 0.03, 1.7), rot)
    B.torus(M["wreath"], T((dx, fy - 0.16, fh + 1.6)), 0.27, 0.085, 20, 8, rot=Rr(Matrix.Rotation(math.pi / 2, 4, "X")))
    for j in range(10):
        a = j / 10 * math.tau
        B.sphere(ML[j % 2] if lights == "multi" else warm, T((dx + math.cos(a) * 0.27, fy - 0.24, fh + 1.6 + math.sin(a) * 0.27)), 0.025, seg=6, rings=4)
    B.box(M["bow"], T((dx, fy - 0.22, fh + 1.36)), (0.22, 0.05, 0.14), rot)
    for sx in (-1, 1):
        B.box(M["bow"], T((dx + sx * 0.06, fy - 0.22, fh + 1.2)), (0.05, 0.04, 0.24), rot + sx * 0.3)
    # porch: slab, steps, columns, shed roof with snow, ceiling light
    if porch:
        pw, pd = 4.2, 2.2
        B.box(M["found"], T((0, fy - pd / 2, fh - 0.1)), (pw, pd, 0.25), rot)
        B.box(M["snow"], T((0, fy - pd / 2 - 0.4, fh + 0.04)), (pw - 0.4, 0.9, 0.04), rot)
        for s in range(2):
            B.box(M["found"], T((0, fy - pd - 0.2 - s * 0.32, fh - 0.25 - s * 0.18)), (1.8, 0.34, 0.2), rot)
        for cx in (-pw / 2 + 0.2, pw / 2 - 0.2):
            B.cyl(M["trim"], T((cx, fy - pd + 0.2, fh + 1.35)), 0.11, 2.7, 14, r2=0.09)
            B.box(M["trim"], T((cx, fy - pd + 0.2, fh + 0.1)), (0.32, 0.32, 0.2), rot)
        sl = Matrix.Rotation(0.22, 4, "X")
        B.box(M["roof"], T((0, fy - pd / 2 - 0.1, fh + 2.85)), (pw + 0.5, pd + 0.5, 0.12), rot=Rr(sl))
        B.box(M["snow"], T((0, fy - pd / 2 - 0.1, fh + 3.02)), (pw + 0.4, pd + 0.4, 0.2), rot=Rr(sl))
        B.box(M["trim"], T((0, fy - pd - 0.12, fh + 2.62)), (pw + 0.5, 0.1, 0.3), rot)
        B.sphere(M["porch_light"], T((0, fy - pd / 2, fh + 2.6)), 0.12, seg=10, rings=6)
        # lights along the porch fascia + wrapped columns
        light_string(B, ML if lights == "multi" else [warm], M["wire"], [T((-pw / 2 - 0.2, fy - pd - 0.2, fh + 2.47)), T((pw / 2 + 0.2, fy - pd - 0.2, fh + 2.47))], 0.3, 0.045, sag=0.0)
        for cx in (-pw / 2 + 0.2, pw / 2 - 0.2):
            pts = [T((cx + 0.14 * math.cos(a * 0.6), fy - pd + 0.2 + 0.14 * math.sin(a * 0.6), fh + 0.3 + a * 0.06)) for a in range(38)]
            for k, p in enumerate(pts[::2]):
                B.sphere((ML if lights == "multi" else [warm])[k % (5 if lights == "multi" else 1)], p, 0.035, seg=6, rings=4)
    # roof: gable along X, shingle courses, thick snow, lip, icicles, gutters
    pitch = math.radians(33)
    ov = 0.5
    ztop = fh + WH
    rise = (D / 2) * math.tan(pitch)
    for side in (-1, 1):
        B.poly(sid, ([T((side * W / 2, -D / 2, ztop)), T((side * W / 2, D / 2, ztop)), T((side * W / 2, 0, ztop + rise))], [(0, 1, 2)]))
        sl = Matrix.Rotation(-side * pitch, 4, "X")
        half = (D / 2 + ov) / math.cos(pitch)
        c = Vector((0, side * (D / 2 + ov) / 2, ztop + rise - (D / 2 + ov) / 2 * math.tan(pitch) + 0.06))
        B.box(M["roof"], T(c), (W + 2 * ov, half, 0.1), rot=Rr(sl))
        for k in range(int(half / 0.32)):  # shingle courses (exposed on the snow-free lower edge)
            off = (Rr(sl) @ Vector((0, side * (-half / 2 + 0.16 + k * 0.32), 0.07))).to_3d()
            B.box(M["roof"], T(c + off), (W + 2 * ov, 0.3, 0.035), rot=Rr(sl @ Matrix.Rotation(side * 0.05, 4, "X")))
        snowk = rnd.uniform(0.75, 0.95)
        for k in range(7):
            xk = -W / 2 - ov + (k + 0.5) * (W + 2 * ov) / 7
            th = 0.24 + 0.06 * math.sin(k * 2.1 + x)
            off = (Rr(sl) @ Vector((xk, -side * half * (1 - snowk) / 2, 0.12 + th / 2))).to_3d()
            B.box(M["snow"], T(c) + (R.to_3x3() @ (off - Vector((0, 0, 0)))) * 0 + T(c + off) - T(c), ((W + 2 * ov) / 7 + 0.02, half * snowk, th), rot=Rr(sl))
        eave = c + Vector((0, side * (half / 2) * math.cos(pitch), -(half / 2) * math.sin(pitch)))
        B.box(M["trim"], T(eave + Vector((0, side * 0.02, -0.1))), (W + 2 * ov, 0.05, 0.22), rot)
        B.cyl(M["gutter"], T(eave + Vector((0, side * 0.1, -0.12))), 0.07, W + 2 * ov, 10, rot=Rr(Matrix.Rotation(math.pi / 2, 4, "Y")))
        if snowk > 0.85:
            lip = eave + Vector((0, -side * 0.05, 0.1))
            B.cyl(M["snow"], T(lip), 0.16, W + 2 * ov - 0.1, 14, rot=Rr(Matrix.Rotation(math.pi / 2, 4, "Y")))
        for i in range(int(W * 3)):
            xi = -W / 2 - ov + rnd.random() * (W + 2 * ov)
            L = 0.06 + rnd.random() ** 2.5 * 0.5
            B.cyl(M["ice"], T(eave + Vector((xi, side * 0.12, -0.2 - L / 2))), 0.03 * (0.6 + rnd.random() * 0.6), L, 6, r2=0.003)
        # front eave + rake lights
        if side == -1 and lights:
            ml = ML if lights == "multi" else [warm]
            e = T(eave + Vector((0, -0.12, -0.24)))
            k = light_string(B, ml, M["wire"], [T(eave + Vector((-W / 2 - ov, -0.14, -0.22))), T(eave + Vector((W / 2 + ov, -0.14, -0.22)))], 0.3, 0.05, multi=lights == "multi")
    if lights:
        ml = ML if lights == "multi" else [warm]
        for sx in (-1, 1):  # gable rakes on the visible side ends
            light_string(B, ml, M["wire"], [T((sx * (W / 2 + ov + 0.05), -D / 2 - ov, ztop - 0.25)), T((sx * (W / 2 + ov + 0.05), 0, ztop + rise + 0.15))], 0.32, 0.045, multi=lights == "multi")
        light_string(B, ml, M["wire"], [T((-W / 2 - ov, 0.02, ztop + rise + 0.42)), T((W / 2 + ov, 0.02, ztop + rise + 0.42))], 0.34, 0.045, multi=lights == "multi", sag=0.0)
    B.cyl(M["snow"], T((0, 0, ztop + rise + 0.3)), 0.2, W + 2 * ov - 0.1, 14, rot=Rr(Matrix.Rotation(math.pi / 2, 4, "Y")))
    # brick chimney
    chx = W / 2 - 1.4
    for k in range(int((rise + 2.4) / 0.25)):
        z = ztop - 0.8 + k * 0.25
        B.box(M["brick"], T((chx, 0.9, z)), (0.9 + (k % 2) * 0.02, 0.9, 0.23), rot)
    zc = ztop - 0.8 + int((rise + 2.4) / 0.25) * 0.25
    B.box(M["found"], T((chx, 0.9, zc + 0.05)), (1.05, 1.05, 0.1), rot)
    B.box(M["snow"], T((chx, 0.9, zc + 0.15)), (1.0, 1.0, 0.1), rot)
    # attached garage with its own roof and lights
    if garage:
        gw = 6.0
        gx = W / 2 + gw / 2
        gh = 2.8
        B.box(M["found"], T((gx, 0.5, 0.05)), (gw, D - 1, 0.5), rot)
        B.box(sid, T((gx, 0.5, fh + gh / 2 - 0.2)), (gw, D - 1, gh), rot)
        for i in range(int(gh / 0.2)):
            B.box(sid, T((gx, -D / 2 + 0.5 - 0.006, fh + i * 0.2)), (gw, 0.025, 0.18), rot)
        B.box(M["trim"], T((gx, -D / 2 + 0.47, fh + 0.95)), (5.0, 0.06, 2.15), rot)
        for i in range(4):
            B.box(M["garage"], T((gx, -D / 2 + 0.43, fh + 0.2 + i * 0.52)), (4.8, 0.05, 0.48), rot)
            for j in range(4):
                B.box(M["trim"], T((gx - 1.8 + j * 1.2, -D / 2 + 0.4, fh + 0.2 + i * 0.52)), (1.0, 0.02, 0.36), rot)
        gs = Matrix.Rotation(0.35, 4, "X")
        B.box(M["roof"], T((gx, 0.1, fh + gh + 0.55)), (gw + 0.6, D, 0.1), rot=Rr(gs))
        B.box(M["snow"], T((gx, 0.1, fh + gh + 0.75)), (gw + 0.5, D - 0.3, 0.26), rot=Rr(gs))
        if lights:
            light_string(B, ML if lights == "multi" else [warm], M["wire"], [T((gx - gw / 2 - 0.3, -D / 2 + 0.25, fh + gh - 0.1)), T((gx + gw / 2 + 0.3, -D / 2 + 0.25, fh + gh - 0.1))], 0.3, 0.05, multi=lights == "multi")
        B.box(M["road"], T((gx, -D / 2 - 4, 0.02)), (5.2, 8, 0.04), rot)  # shoveled driveway
    # front path to the street
    B.box(M["curb"], T((dx, -D / 2 - 5.0, 0.02)), (1.3, 6.5, 0.05), rot)
    # candy-cane path lights
    if lights:
        for k in range(5):
            for sx in (-1, 1):
                p = T((dx + sx * 0.95, -D / 2 - 2.5 - k * 1.1, 0.0))
                for j in range(8):
                    B.cyl(M["cane_red"] if j % 2 else M["cane_white"], p + Vector((0, 0, 0.05 + j * 0.09)), 0.03, 0.09, 8)
                for j in range(7):
                    a = j / 6 * math.pi
                    q = p + (R.to_3x3() @ Vector((sx * (0.12 - 0.12 * math.cos(a)), 0, 0))) + Vector((0, 0, 0.77 + 0.12 * math.sin(a)))
                    B.sphere(M["cane_red"] if j % 2 else M["cane_white"], q, 0.035, seg=6, rings=4)
    # shrubs along the front with net lights
    for sx in (-1, 1):
        for k in range(2):
            p = T((sx * (2.8 + k * 1.6), -D / 2 - 0.8, 0.35))
            B.sphere(M["bush"], p, 0.65, seg=14, rings=9, scale=(1.2, 1.0, 0.85))
            B.sphere(M["snow"], p + Vector((0, 0, 0.32)), 0.55, seg=12, rings=6, scale=(1.1, 0.9, 0.35))
            if lights:
                for j in range(26):
                    a = j * 2.39996
                    zz = -0.2 + (j / 26) * 0.75
                    rr = math.sqrt(max(0.05, 1 - (zz / 0.6) ** 2)) * 0.74
                    B.sphere((ML if lights == "multi" else [warm])[j % (5 if lights == "multi" else 1)], p + (R.to_3x3() @ Vector((math.cos(a) * rr * 1.2, math.sin(a) * rr, zz))), 0.03, seg=6, rings=4)
    return T


def lit_pine(B, M, ML, x, y, gz, H, rnd, multi=True):
    snow_pine(B, M["trunk"], M["needle"], (x, y, gz), H, rnd)
    turns = 5
    n = int(H * 14)
    for j in range(n):
        f = j / n
        z = gz + H * (0.12 + 0.82 * f)
        r = H * 0.27 * (1 - (0.12 + 0.82 * f - 0.1) / 0.9) ** 0.95 * 0.92 + 0.05
        a = f * turns * math.tau
        B.sphere(ML[j % len(ML)] if multi else ML[0], (x + math.cos(a) * r, y + math.sin(a) * r, z - 0.1), 0.045, seg=6, rings=4)
    B.sphere(M["porch_light"], (x, y, gz + H * 1.0), 0.14, seg=8, rings=6)


def lamp_post(B, M, x, y, gz):
    B.cyl(M["iron"], (x, y, gz + 1.7), 0.06, 3.4, 10, r2=0.045)
    B.cyl(M["iron"], (x, y, gz + 0.15), 0.14, 0.3, 10)
    B.box(M["porch_light"], (x, y, gz + 3.55), (0.28, 0.28, 0.38))
    B.cyl(M["iron"], (x, y, gz + 3.8), 0.24, 0.12, 4, r2=0.02)
    B.cyl(M["snow"], (x, y, gz + 3.84), 0.2, 0.05, 8)
    # garland bow
    B.box(M["bow"], (x, y - 0.07, gz + 3.15), (0.2, 0.04, 0.12))


def street():
    reset()
    M = street_mats()
    ML, warm, cool = light_mats()
    rnd = random.Random(21)
    houses = [(-24, 22, 0, 2, 10.0, 0, "multi", False), (-8, 21, 0.03, 1, 13.0, 3, "warm", True), (12, 22, -0.02, 2, 10.5, 1, "multi", False), (29, 21.5, 0.0, 2, 9.5, 4, "warm", False),
              (-41, 22, 0.02, 1, 12.0, 2, "multi", True), (46, 22, -0.03, 2, 10.0, 5, "multi", False)]
    pads = [(hx, hy, 9.0, 0.35) for (hx, hy, *_r) in houses] + [(hx, hy + 40, 8.0, 1.6) for (hx, hy, *_r) in houses[:5]]
    h0 = make_ground_fn(seed=4.1, drift=0.18, hills=0.35, flat_r=pads)
    # road corridor kept flat and low
    def h(x, y):
        v = h0(x, y)
        k = max(0.0, min(1.0, (abs(y - 4) - 6) / 4))
        return v * k
    ground_mesh("snow_ground", h, M["ground"], xr=(-220, 220), yr=(-60, 400), nx=220, ny=200, power=1.6)
    B = Builder()
    B.box(M["road"], (0, 4, 0.02), (400, 8, 0.05))
    for sy in (-0.2, 8.2):
        B.box(M["curb"], (0, sy, 0.08), (400, 0.3, 0.16))
        for i in range(90):  # plowed snowbanks along the curbs
            xx = -200 + i * 4.5 + rnd.uniform(-1, 1)
            B.sphere(M["snow"], (xx, sy + (-0.7 if sy < 1 else 0.7), 0.1), 1.0 + rnd.random() * 0.5, seg=12, rings=7, scale=(2.2, 0.8, 0.45))
    for (hx, hy, rot, st, w, sd, li, gar) in houses:
        xhouse(B, M, ML, warm, hx, hy, h(hx, hy), rot, rnd, stories=st, W=w, siding=sd, lights=li, garage=gar)
        mx = hx + 3.2
        B.box(M["post"], (mx, 9.4, 0.6), (0.1, 0.1, 1.2))
        B.box(M["mailbox"], (mx, 9.4, 1.25), (0.22, 0.5, 0.25))
        B.box(M["snow"], (mx, 9.4, 1.41), (0.24, 0.5, 0.07))
        side = rnd.choice([-1, 1])
        lit_pine(B, M, ML if li == "multi" else [warm], hx + side * (w / 2 + 1.8), hy - 6.5, h(hx, hy - 6.5), rnd.uniform(3.2, 4.6), rnd, multi=li == "multi")
    for lx in (-50, -16, 3.5, 21, 55):
        lamp_post(B, M, lx, 9.0, 0.0)
    # second row of houses behind (lights twinkle between the trees)
    for (hx, hy, rot, st, w, sd, li, gar) in houses[:5]:
        xhouse(B, M, ML, warm, hx + 6, hy + 40, h(hx + 6, hy + 40), rot + 0.05, rnd, stories=1 + (st % 2), W=w * 0.9, siding=(sd + 2) % 6, lights=li, garage=False, porch=False)
    B.finish("street_")
    bares = []
    for i, Ht in enumerate((14.0, 11.0, 16.0)):
        Bt = Builder()
        bare_tree(Bt, M["bark"], (0, 0, 0), Ht, random.Random(140 + i), depth=5)
        bares.append(Bt.finish(f"bare{i}_"))
    pines = []
    for i, Ht in enumerate((12.0, 9.0, 15.0)):
        Bp = Builder()
        snow_pine(Bp, M["trunk"], M["needle"], (0, 0, 0), Ht, random.Random(170 + i))
        pines.append(Bp.finish(f"spine{i}_"))
    k = 0
    for (x, y, v, s, r) in [(-16, 30, 0, 1.0, 0.3), (3, 31, 2, 1.0, 1.4), (21, 31, 1, 1.15, 2.2), (-33, 31, 1, 1.0, 3.0), (38, 30, 0, 0.95, 4.2), (-2, 14.5, 1, 0.8, 5.1)]:
        link_copy(bares[v], f"bt{k}", (x, y, h(x, y)), r, s); k += 1
    for i in range(40):
        x, y = rnd.uniform(-120, 120), rnd.uniform(48, 140)
        link_copy(bares[rnd.randrange(3)], f"bt{k}", (x, y, h(x, y)), rnd.random() * 6, rnd.uniform(0.8, 1.2)); k += 1
    for i in range(70):
        x, y = rnd.uniform(-160, 160), rnd.uniform(34, 200)
        if y < 50 and any(abs(x - hx) < 8 for (hx, *_r) in houses):
            continue
        link_copy(pines[rnd.randrange(3)], f"pt{k}", (x, y, h(x, y) - 0.2), rnd.random() * 6, rnd.uniform(0.8, 1.3)); k += 1
    for objs in bares + pines:
        for o in objs:
            bpy.data.objects.remove(o)
    export(os.path.join(OUT, "xmas_street.glb"))


# ---------------- beach ----------------
def beach():
    reset()
    M = {
        "sand": mat("sand_ground", (0.62, 0.55, 0.45), 0.9),
        "wood": mat("wood_pier", (0.32, 0.25, 0.18), 0.85),
        "wood_dark": mat("wood_piling", (0.18, 0.14, 0.1), 0.9),
        "rock": mat("rock_shore", (0.2, 0.19, 0.18), 0.8),
        "grass": mat("dune_grass", (0.42, 0.40, 0.25), 0.8),
        "fence": mat("wood_fence", (0.45, 0.38, 0.3), 0.85),
        "iron": mat("iron", (0.05, 0.05, 0.05), 0.4, metal=0.85),
        "lamp": mat("lamp_light", (1.0, 0.8, 0.5), 0.3, emit=(1.0, 0.72, 0.4), emit_strength=6),
    }
    rnd = random.Random(8)
    # shoreline runs along X; the sea is +Y (away from the camera). Sand slopes from dunes (y<-8) down under the water (y>0).
    def h(x, y):
        dune = max(0.0, -y - 10) * 0.0 + (2.4 + 1.6 * fbm(x * 0.03, 0.5, 3, 2.0)) * (1 / (1 + math.exp((y + 14) / 2.2)))
        beachz = -y * 0.075 + 0.0
        ripples = 0.04 * math.sin(x * 0.9 + fbm(x * 0.2, y * 0.2, 2) * 4) * max(0.0, min(1.0, (y + 6) / 4))
        return max(beachz, -6) + dune + fbm(x * 0.08, y * 0.08, 3, 5.0) * 0.25 + ripples
    ground_mesh("sand_ground", h, M["sand"], xr=(-160, 160), yr=(-40, 200), nx=200, ny=180, power=1.7)
    B = Builder()
    # pier: pilings marching out to sea, deck, railings, lamp posts
    px = 14.0
    for i in range(26):
        y = -6 + i * 4.0
        for sx in (-1.6, 1.6):
            z0 = h(px + sx, y)
            B.cyl(M["wood_dark"], (px + sx, y, (z0 - 1.0 + 4.2) / 2), 0.2, 4.2 - z0 + 1.0, 10)
        B.box(M["wood"], (px, y, 4.1), (3.8, 0.3, 0.3))
        if i % 2 == 0:
            for sx in (-1.6, 1.6):  # cross bracing
                B.cyl(M["wood_dark"], (px + sx, y + 2, 2.4), 0.07, 4.6, 6, rot=align(Vector((0, 4, 3.2))))
    for k in range(int(100 / 0.25)):
        y = -6 + k * 0.25
        B.box(M["wood"], (px, y, 4.32), (3.6, 0.22, 0.08))
    for sx in (-1.75, 1.75):
        B.box(M["wood"], (px + sx, 44, 5.3), (0.1, 100, 0.12))
        B.box(M["wood"], (px + sx, 44, 4.85), (0.06, 100, 0.08))
        for k in range(51):
            B.box(M["wood"], (px + sx, -6 + k * 2, 4.85), (0.12, 0.12, 1.0))
    for k in range(6):
        y = 2 + k * 16
        B.cyl(M["iron"], (px + 1.75, y, 6.2), 0.05, 2.4, 8)
        B.sphere(M["lamp"], (px + 1.75, y, 7.45), 0.16, seg=10, rings=6)
    # dune fence (slatted, half buried, wavy)
    for i in range(160):
        x = -60 + i * 0.55
        y = -12.5 + math.sin(x * 0.08) * 1.2
        z = h(x, y)
        B.box(M["fence"], (x, y, z + 0.4), (0.09, 0.03, 1.1 + rnd.uniform(-0.15, 0.1)), rot_z=rnd.uniform(-0.1, 0.1))
    for x0 in range(-60, 30, 3):
        y = -12.5 + math.sin(x0 * 0.08) * 1.2
        B.box(M["fence"], (x0 + 1.5, y + 0.03, h(x0, y) + 0.75), (3.0, 0.02, 0.04))
        B.box(M["fence"], (x0 + 1.5, y + 0.03, h(x0, y) + 0.2), (3.0, 0.02, 0.04))
    # dune grass clumps
    for i in range(900):
        x, y = rnd.uniform(-90, 60), rnd.uniform(-34, -10)
        z = h(x, y)
        for b in range(9):
            a = rnd.random() * math.tau
            L = rnd.uniform(0.4, 0.9)
            lean = Vector((math.cos(a) * 0.4, math.sin(a) * 0.4, 1)).normalized()
            p0 = Vector((x + rnd.uniform(-0.15, 0.15), y + rnd.uniform(-0.15, 0.15), z - 0.05))
            sd = Vector((-math.sin(a), math.cos(a), 0)) * 0.018
            tip = p0 + lean * L + Vector((math.cos(a), math.sin(a), 0)) * L * 0.25
            B._add(M["grass"], [tuple(p0 + sd), tuple(p0 - sd), tuple(tip)], [(0, 1, 2)], False)
    # rocks: a jetty of boulders running into the surf on the left
    for i in range(70):
        x = -26 + rnd.uniform(-3, 3)
        y = -4 + i * 0.7 + rnd.uniform(-0.8, 0.8)
        s = rnd.uniform(0.6, 1.6)
        z = h(x, y)
        bm_v, bm_f = [], []
        import bmesh
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
        off = Vector((rnd.random() * 9, rnd.random() * 9, rnd.random() * 9))
        verts = [tuple(Vector((x, y, z + s * 0.2)) + v.co * s * (1 + 0.3 * noise.noise(v.co * 1.5 + off)) * Vector((1.2, 1.0, 0.7))) for v in bm.verts]
        faces = [tuple(v.index for v in f.verts) for f in bm.faces]
        bm.free()
        B._add(M["rock"], verts, faces, True)
    B.finish("beach_")
    export(os.path.join(OUT, "beach.glb"))


if __name__ == "__main__":
    for name, fn in [("street", street), ("beach", beach)]:
        if not ONLY or name in ONLY:
            MATS.clear()
            fn()
