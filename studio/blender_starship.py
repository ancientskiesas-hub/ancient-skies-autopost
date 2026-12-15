"""Starship Flight 16 Short props: SpaceX Starship V3 stack (Super Heavy Block 3 booster + Ship), the Starbase launch
tower ("Mechazilla") with its catch carriage and two chopstick arms, the orbital launch mount, and a background tank farm.
Run: cd studio && python3 blender_starship.py assets [booster|ship|tower|arm|carriage|mount|site]
Metres, Z up in Blender (exported Y up). Each vehicle's origin is at its base, on its axis.
The ship's heat-shield (tile) side faces -X; the payload door ("Pez" slot) is on the +X (leeward) side.
"""
import bpy, math, random, sys
from mathutils import Vector, Matrix
from blender_assets import Builder, mat, MATS, export, OUT
from blender_assets import reset as _reset


def reset():
    MATS.clear(); _reset()
from blender_quasar import strut, rotX, rotY, rotZ

ONLY = sys.argv[2:]
R = 4.5  # 9 m diameter


def steel_mats():
    return dict(
        steel=mat("ss_steel", (0.74, 0.74, 0.76), 0.28, metal=1.0),
        seam=mat("ss_seam", (0.55, 0.55, 0.57), 0.42, metal=1.0),
        dark=mat("ss_dark", (0.16, 0.16, 0.17), 0.5, metal=0.7),
        tiles=mat("ss_tiles", (0.035, 0.035, 0.04), 0.62, metal=0.0),
        bell=mat("ss_bell", (0.34, 0.3, 0.28), 0.38, metal=1.0),
        bellin=mat("ss_bell_inner", (0.09, 0.07, 0.06), 0.55, metal=0.6),
        copper=mat("ss_engine_copper", (0.55, 0.32, 0.18), 0.35, metal=1.0),
        black=mat("ss_black", (0.02, 0.02, 0.022), 0.7),
        grid=mat("ss_gridfin", (0.48, 0.48, 0.5), 0.45, metal=1.0),
    )


def lathe(B, m, prof, seg=96, a0=0.0, a1=math.tau, off=(0, 0, 0), closed=False):
    """Revolve a profile [(r, z), ...] around Z between angles a0..a1."""
    full = abs(a1 - a0 - math.tau) < 1e-6
    na = seg if full else seg + 1
    v, f = [], []
    for i in range(na):
        a = a0 + (a1 - a0) * i / seg
        c, s = math.cos(a), math.sin(a)
        for r, z in prof:
            v.append((off[0] + r * c, off[1] + r * s, off[2] + z))
    n = len(prof)
    for i in range(seg):
        i2 = (i + 1) % na
        for j in range(n - 1):
            f.append((i * n + j, i2 * n + j, i2 * n + j + 1, i * n + j + 1))
    B._add(m, v, f, True)


def ring_seams(B, m, z0, z1, r, step=1.83):
    z = z0 + step
    while z < z1 - 0.3:
        lathe(B, m, [(r - 0.005, z - 0.035), (r + 0.022, z - 0.02), (r + 0.022, z + 0.02), (r - 0.005, z + 0.035)], seg=96)
        z += step


def raptor(B, M, x, y, z, rb=0.62, L=2.4, vac=False):
    """Raptor 3: bell (outer steel, inner dark), throat, powerhead body above. (x,y,z) = exit plane centre."""
    rt = rb * 0.32
    prof = [(rb * (1 - (k / 8) ** 0.6 * 0.68), z + L * k / 8) for k in range(9)]
    prof = [(rb, z)] + prof[1:]
    lathe(B, M["bell"], [(r + 0.03, zz) for r, zz in prof], seg=28, off=(x, y, 0))
    lathe(B, M["bellin"], [(r, zz) for r, zz in prof], seg=28, off=(x, y, 0))
    # lip ring
    B.torus(M["bell"], (x, y, z), rb + 0.02, 0.04, 28, 6)
    # powerhead
    B.cyl(M["copper"], (x, y, z + L + 0.35), rt * 1.4, 0.7, 16, r2=rt * 2.2)
    B.cyl(M["dark"], (x, y, z + L + 1.1), rt * 2.4, 0.9, 16)
    if vac:
        B.torus(M["seam"], (x, y, z + L * 0.35), rb * 0.86, 0.035, 28, 6)


def booster():
    reset(); B = Builder(); M = steel_mats()
    H = 71.0
    # hull
    lathe(B, M["steel"], [(R - 0.25, 1.0), (R, 1.6), (R, H)], seg=128)
    lathe(B, M["dark"], [(R - 0.3, 1.0), (R - 0.25, 1.0)], seg=128)  # aft skirt lip
    # aft heat shield disc with engine bays
    lathe(B, M["dark"], [(0.0, 2.2), (R - 0.25, 2.2)], seg=64)
    ring_seams(B, M["seam"], 1.6, H - 4, R)
    # hot-stage (vented interstage) ring at the top: band + vent slots
    lathe(B, M["steel"], [(R, H), (R, H + 1.8)], seg=128)
    for i in range(24):
        a = math.tau * i / 24
        B.box(M["black"], (math.cos(a) * (R + 0.02), math.sin(a) * (R + 0.02), H + 0.9), (0.12, 0.9, 1.15), rot_z=a)
    B.torus(M["seam"], (0, 0, H + 1.8), R, 0.06, 96, 6)
    B.torus(M["seam"], (0, 0, H), R, 0.06, 96, 6)
    # top dome (visible only when unstacked)
    lathe(B, M["seam"], [(R, H + 1.8), (R * 0.8, H + 2.3), (R * 0.4, H + 2.7), (0.0, H + 2.85)], seg=64)
    # 33 Raptors: 3 + 10 + 20
    for n, rr, ph in ((3, 0.95, 0.3), (10, 2.45, 0.0), (20, 3.85, 0.15)):
        for i in range(n):
            a = math.tau * i / n + ph
            raptor(B, M, math.cos(a) * rr, math.sin(a) * rr, 0.0, rb=0.58, L=2.3)
    # three grid fins near the top, with actuator housings
    for k in range(3):
        a = math.tau * k / 3
        c, s = math.cos(a), math.sin(a)
        rot = rotZ(a)
        hz = H - 4.0
        B.box(M["dark"], (c * (R + 0.35), s * (R + 0.35), hz), (0.7, 1.8, 1.6), rot=rot)
        fw, fh, fd = 5.4, 3.6, 0.55  # span outwards, height, depth
        cx, cy = c * (R + 0.7 + fw / 2), s * (R + 0.7 + fw / 2)
        # frame
        for dz in (-fh / 2, fh / 2):
            B.box(M["grid"], (cx, cy, hz + dz), (fw, fd, 0.16), rot=rot)
        for dr in (-fw / 2, fw / 2):
            B.box(M["grid"], (c * (R + 0.7 + fw / 2 + dr), s * (R + 0.7 + fw / 2 + dr), hz), (0.16, fd, fh), rot=rot)
        # lattice: diagonal waffle
        nb = 9
        for i in range(1, nb):
            u = -fw / 2 + fw * i / nb
            B.box(M["grid"], (c * (R + 0.7 + fw / 2 + u), s * (R + 0.7 + fw / 2 + u), hz), (0.05, fd * 0.95, fh), rot=rot)
        for j in range(1, 6):
            B.box(M["grid"], (cx, cy, hz - fh / 2 + fh * j / 6), (fw, fd * 0.95, 0.05), rot=rot)
    # catch pins (chopstick hardpoints) below the grid fins
    for a in (math.pi / 2, -math.pi / 2):
        B.box(M["dark"], (math.cos(a) * (R + 0.45), math.sin(a) * (R + 0.45), H - 7.0), (0.9, 0.9, 0.9), rot_z=a)
    # cable raceway (chine) along one side
    a = math.pi * 1.25
    B.box(M["seam"], (math.cos(a) * (R + 0.18), math.sin(a) * (R + 0.18), H / 2 + 2), (0.36, 0.9, H - 10), rot_z=a)
    for z in range(6, int(H) - 6, 4):
        B.box(M["dark"], (math.cos(a) * (R + 0.38), math.sin(a) * (R + 0.38), z), (0.08, 0.95, 0.12), rot_z=a)
    # COPV bulges / vents near the aft
    for k in range(6):
        a = math.tau * k / 6 + 0.2
        B.cyl(M["seam"], (math.cos(a) * (R + 0.05), math.sin(a) * (R + 0.05), 4.0), 0.25, 1.2, 12)
    B.finish("booster_")
    export(f"{OUT}/starship_booster.glb")


def ogive_r(Rb, L, z):
    """Tangent ogive radius at height z above its base (full radius Rb at z=0, tip at z=L)."""
    rho = (Rb * Rb + L * L) / (2 * Rb)
    return max(0.0, math.sqrt(max(0.0, rho * rho - z * z)) + Rb - rho)


def ogive(Rb, L, n=72):
    # dense near the tip, with a slightly blunted (rounded) tip like the real nose
    pts = []
    for k in range(n + 1):
        u = 1 - (1 - k / n) ** 1.6 if k < n else 1.0
        z = L * u
        pts.append((ogive_r(Rb, L, z), z))
    r_end = ogive_r(Rb, L, L * 0.985)
    pts = [p for p in pts if p[1] < L * 0.985] + [(r_end, L * 0.985), (r_end * 0.6, L * 0.996), (0.0, L * 1.0)]
    return pts


def flap(B, M, z0, z1, w0, w1, az, rIn, tilt=0.0, thick=0.45, rf=None):
    """Flap plate: root along hull at azimuth az from z0..z1, spans outward w0 (at z0) .. w1 (at z1)."""
    c, s = math.cos(az), math.sin(az)
    rad = Vector((c, s, 0)); tan = Vector((-s, c, 0))
    rad = (Matrix.Rotation(tilt, 3, Vector((0, 0, 1))) @ rad)
    pts2 = [(0, z0), (w0, z0 + 0.6), (w1, z1 - 0.8), (w1 * 0.6, z1), (0, z1)]
    v = []
    for side in (-1, 1):
        for (u, z) in pts2:
            rr = rf(z) if rf else rIn
            p = Vector((c * rr, s * rr, z)) + rad * u + tan * (side * thick / 2)
            v.append(tuple(p))
    n = len(pts2)
    f = [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        f.append((i, j, n + j, n + i))
    # windward (tile) face is the -X-ish side: colour the whole flap black-tiled on the face toward -X
    B._add(M["steel"], v, [f[1]] + f[2:], False)
    B._add(M["tiles"], v, [f[0]], False)
    # hinge fairing
    if rf is None:
        B.box(M["seam"], (c * (rIn + 0.15), s * (rIn + 0.15), (z0 + z1) / 2), (0.5, 0.7, (z1 - z0) * 0.85), rot_z=az)
    else:
        for k in range(6):
            z = z0 + (z1 - z0) * (k + 0.5) / 6; rr = rf(z) + 0.12
            B.box(M["seam"], (c * rr, s * rr, z), (0.45, 0.7, (z1 - z0) / 6 * 0.95), rot_z=az)


def ship():
    reset(); B = Builder(); M = steel_mats()
    Hc, L = 33.5, 18.6  # cylinder height, nose length (52.1 m total)
    TA0, TA1 = math.pi / 2 + 0.18, 3 * math.pi / 2 - 0.18  # tile side centred on -X
    # steel cylinder (leeward half) + tiled half
    lathe(B, M["steel"], [(R - 0.2, 0.0), (R, 0.5), (R, Hc)], seg=128, a0=TA1 - math.tau, a1=TA0)
    lathe(B, M["tiles"], [(R - 0.15, 0.0), (R + 0.04, 0.5), (R + 0.04, Hc)], seg=128, a0=TA0, a1=TA1)
    nose = ogive(R, L)
    lathe(B, M["steel"], [(r, Hc + z) for r, z in nose], seg=128, a0=TA1 - math.tau, a1=TA0)
    # tiles wrap the windward side of the nose up to the tip cap
    nose_t = [(r + 0.04 * (1 - z / L), Hc + z) for r, z in nose if z <= L * 0.9]
    lathe(B, M["tiles"], nose_t, seg=128, a0=TA0, a1=TA1)
    lathe(B, M["steel"], [(r, Hc + z) for r, z in nose if z >= L * 0.9 - 1e-6], seg=128, a0=TA0, a1=TA1)
    # tile edge trims
    for a in (TA0, TA1):
        B.box(M["seam"], (math.cos(a) * (R + 0.02), math.sin(a) * (R + 0.02), Hc / 2), (0.12, 0.12, Hc), rot_z=a)
    # ring seams on the steel side
    z = 1.83
    while z < Hc - 0.3:
        lathe(B, M["seam"], [(R - 0.005, z - 0.035), (R + 0.022, z - 0.02), (R + 0.022, z + 0.02), (R - 0.005, z + 0.035)], seg=40, a0=TA1 - math.tau, a1=TA0)
        z += 1.83
    # aft skirt + heat shield
    lathe(B, M["dark"], [(0.0, 0.35), (R - 0.2, 0.35)], seg=48)
    # engines: 3 sea-level centre + 3 vacuum
    for i in range(3):
        a = math.tau * i / 3 + 0.3
        raptor(B, M, math.cos(a) * 1.05, math.sin(a) * 1.05, -0.5, rb=0.62, L=2.2)
        a2 = a + math.pi / 3
        raptor(B, M, math.cos(a2) * 3.0, math.sin(a2) * 3.0, -1.0, rb=1.18, L=3.6, vac=True)
    # aft flaps (large) and forward flaps (small) on the ±Y sides, swept slightly leeward
    for sgn in (1, -1):
        az = sgn * math.pi / 2
        flap(B, M, 1.2, 12.5, 3.4, 3.0, az, R - 0.1, tilt=-sgn * 0.22)
        # forward flaps on the nose
        zf0, zf1 = Hc + 1.2, Hc + 9.5
        flap(B, M, zf0, zf1, 2.6, 1.6, az, R, tilt=-sgn * 0.25, thick=0.38, rf=lambda z: ogive_r(R, L, z - Hc) - 0.1)
    # payload door ("Pez dispenser" slot) on the leeward +X side
    B.box(M["black"], (R + 0.01, 0, Hc - 5.5), (0.1, 6.6, 1.0))
    B.box(M["seam"], (R + 0.04, 0, Hc - 4.95), (0.08, 6.9, 0.1))
    B.box(M["seam"], (R + 0.04, 0, Hc - 6.05), (0.08, 6.9, 0.1))
    # catch pins near the forward flaps
    for sgn in (1, -1):
        a = sgn * math.pi / 2 + sgn * 0.5
        B.box(M["dark"], (math.cos(a) * (R + 0.3), math.sin(a) * (R + 0.3), Hc + 0.6), (0.7, 0.6, 0.7), rot_z=a)
    # header-tank vents and raceway on the leeward side
    B.box(M["seam"], (R + 0.12, -1.6, Hc / 2), (0.3, 0.6, Hc - 6))
    for zz in (8, 15, 22):
        B.cyl(M["dark"], (R + 0.12, 1.8, zz), 0.18, 0.3, 12, rot=rotY(math.pi / 2))
    B.finish("ship_")
    export(f"{OUT}/starship_ship.glb")


def tower_mats():
    return dict(
        beam=mat("tw_beam", (0.42, 0.43, 0.45), 0.55, metal=0.85),
        brace=mat("tw_brace", (0.36, 0.37, 0.39), 0.6, metal=0.8),
        pipe=mat("tw_pipe", (0.7, 0.7, 0.72), 0.35, metal=1.0),
        dark=mat("tw_dark", (0.1, 0.1, 0.11), 0.6, metal=0.5),
        yellow=mat("tw_yellow", (0.85, 0.62, 0.08), 0.5, metal=0.2),
        concrete=mat("tw_concrete", (0.55, 0.54, 0.51), 0.9),
        red=mat("tw_light_red", (0.3, 0.02, 0.02), 0.5, emit=(1.0, 0.05, 0.03), emit_strength=8.0),
    )


def lattice_box(B, M, x, y, z0, z1, w, d, step, col=0.9, br=0.18, diag=True, top=True):
    hw, hd = w / 2, d / 2
    corners = [(x - hw, y - hd), (x + hw, y - hd), (x + hw, y + hd), (x - hw, y + hd)]
    for cx, cy in corners:
        B.box(M["beam"], (cx, cy, (z0 + z1) / 2), (col, col, z1 - z0))
    n = max(1, round((z1 - z0) / step))
    for i in range(n + 1):
        z = z0 + (z1 - z0) * i / n
        for k in range(4):
            a, b = corners[k], corners[(k + 1) % 4]
            mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
            ln = math.hypot(b[0] - a[0], b[1] - a[1])
            rz = math.atan2(b[1] - a[1], b[0] - a[0])
            B.box(M["beam"], (mid[0], mid[1], z), (ln, col * 0.6, col * 0.6), rot_z=rz)
        if diag and i < n:
            zb = z0 + (z1 - z0) * (i + 1) / n
            for k in range(4):
                a, b = corners[k], corners[(k + 1) % 4]
                strut(B, M["brace"], (a[0], a[1], z), (b[0], b[1], zb), br, 6)
                strut(B, M["brace"], (b[0], b[1], z), (a[0], a[1], zb), br, 6)


def tower():
    reset(); B = Builder(); M = tower_mats()
    TW = 12.0
    lattice_box(B, M, 0, 0, 0, 140, TW, TW, 6.0, col=1.1, br=0.22)
    # inner second lattice (the tower is a double-walled truss) for depth
    lattice_box(B, M, 0, 0, 0, 140, TW - 3.2, TW - 3.2, 9.0, col=0.6, br=0.14)
    # crown + lightning mast
    B.box(M["beam"], (0, 0, 141), (TW + 1.2, TW + 1.2, 2.0))
    strut(B, M["pipe"], (0, 0, 142), (0, 0, 160), 0.35, 12)
    B.sphere(M["red"], (0, 0, 160.4), 0.5, 10, 6)
    for z in (40, 80, 120):
        for cx, cy in ((-TW / 2, -TW / 2), (TW / 2, TW / 2)):
            B.sphere(M["red"], (cx, cy, z), 0.35, 8, 5)
    # carriage rails on the front (+Y) face
    for x in (-TW / 2 - 0.6, TW / 2 + 0.6):
        B.box(M["pipe"], (x, TW / 2 + 0.2, 70), (0.5, 0.5, 138))
    # pipes / ducts running up the back face
    for i, x in enumerate((-3.5, -2.6, -1.7, 2.4)):
        B.cyl(M["pipe"], (x, -TW / 2 - 0.7, 70), 0.28 if i < 3 else 0.5, 140, 12)
        for z in range(4, 140, 8):
            B.box(M["dark"], (x, -TW / 2 - 0.35, z), (0.25, 0.7, 0.2))
    # stair / elevator shaft on the side
    lattice_box(B, M, TW / 2 + 2.4, -2.0, 0, 128, 3.6, 3.6, 4.0, col=0.35, br=0.08, diag=False)
    for z in range(2, 128, 4):
        B.box(M["dark"], (TW / 2 + 2.4, -2.0, z + 0.2), (3.4, 3.4, 0.12))
    # ship quick-disconnect arm (swung back against the tower) at ~ z 103
    for dz in (0, 3.0):
        B.box(M["beam"], (TW / 2 + 9, TW / 2 - 1.0, 103 + dz), (18, 1.0, 0.8))
    for i in range(10):
        x = TW / 2 + 0.5 + i * 1.8
        strut(B, M["brace"], (x, TW / 2 - 1.0, 103), (x + 1.8, TW / 2 - 1.0, 106), 0.12, 6)
    B.box(M["dark"], (TW / 2 + 17.5, TW / 2 - 1.0, 104.5), (2.0, 2.5, 4.0))
    # base footing
    B.box(M["concrete"], (0, 0, 0.6), (TW + 6, TW + 6, 1.2))
    B.finish("tower_")
    export(f"{OUT}/starship_tower.glb")


def carriage():
    """Ring that rides up the tower; the arm hinges are at (±(TW/2+1), TW/2+2.0, 0)."""
    reset(); B = Builder(); M = tower_mats()
    TW = 12.0; a = TW / 2 + 1.6
    for z in (-2.0, 2.0):
        for (x0, y0, x1, y1) in ((-a, -a, a, -a), (a, -a, a, a), (a, a, -a, a), (-a, a, -a, -a)):
            ln = math.hypot(x1 - x0, y1 - y0); rz = math.atan2(y1 - y0, x1 - x0)
            B.box(M["beam"], ((x0 + x1) / 2, (y0 + y1) / 2, z), (ln + 1.0, 1.2, 1.2), rot_z=rz)
    for x in (-a, a):
        for y in (-a, a):
            B.box(M["beam"], (x, y, 0), (1.2, 1.2, 5.2))
            strut(B, M["brace"], (x, y, -2), (x, y if x < 0 else -y, 2), 0.2, 6)
    # hinge drums at the front corners
    for x in (-a, a):
        B.cyl(M["pipe"], (x, a + 0.6, 0), 1.0, 6.0, 20)
        B.cyl(M["dark"], (x, a + 0.6, 3.2), 0.6, 0.6, 16)
    # winch cables up the tower
    for x in (-a + 0.5, a - 0.5):
        strut(B, M["pipe"], (x, a, 2.5), (x, a, 60), 0.05, 4)
    B.finish("carriage_")
    export(f"{OUT}/starship_carriage.glb")


def arm():
    """One chopstick arm: hinge at the origin, extends along +X (~38 m). Symmetric in Y so it can be reused for both sides."""
    reset(); B = Builder(); M = tower_mats()
    Lr, Wd, Ht = 38.0, 2.2, 3.4
    # top + bottom chords (box beams), tapered at the tip
    for z, w in ((Ht / 2, 0.9), (-Ht / 2, 0.9)):
        for y in (-Wd / 2, Wd / 2):
            B.box(M["beam"], (Lr / 2, y, z), (Lr, w * 0.7, w))
    # side lattice
    n = 16
    for i in range(n):
        x0, x1 = Lr * i / n, Lr * (i + 1) / n
        for y in (-Wd / 2, Wd / 2):
            strut(B, M["brace"], (x0, y, -Ht / 2), (x1, y, Ht / 2), 0.14, 6)
            strut(B, M["brace"], (x0, y, -Ht / 2), (x0, y, Ht / 2), 0.12, 6)
        strut(B, M["brace"], (x0, -Wd / 2, Ht / 2), (x0, Wd / 2, Ht / 2), 0.1, 6)
        strut(B, M["brace"], (x0, -Wd / 2, -Ht / 2), (x0, Wd / 2, -Ht / 2), 0.1, 6)
    # catch rail on top (yellow-edged) with the shock-absorbing carts
    B.box(M["pipe"], (Lr / 2 + 2, 0, Ht / 2 + 0.55), (Lr - 6, 1.2, 0.35))
    B.box(M["yellow"], (Lr / 2 + 2, 0, Ht / 2 + 0.78), (Lr - 6, 1.0, 0.1))
    for x in (12.0, 22.0):
        B.box(M["dark"], (x, 0, Ht / 2 + 1.25), (2.6, 1.6, 1.0))
        B.box(M["yellow"], (x, 0, Ht / 2 + 1.8), (2.4, 1.4, 0.12))
    # hinge knuckle + hydraulic actuator
    B.cyl(M["pipe"], (0, 0, 0), 1.1, Ht + 1.6, 20)
    strut(B, M["pipe"], (-0.5, 0.0, -Ht / 2 - 0.2), (7.0, 0.0, -Ht / 2 + 0.2), 0.28, 12)
    # tip plate
    B.box(M["yellow"], (Lr, 0, 0), (0.3, Wd + 0.6, Ht + 0.4))
    B.finish("arm_")
    export(f"{OUT}/starship_arm.glb")


def mount():
    """Orbital launch mount: ring table on six legs, hold-down clamps, flame deflector, booster QD."""
    reset(); B = Builder(); M = tower_mats()
    H = 19.0
    lathe(B, M["beam"], [(5.2, H - 1.5), (11.0, H - 1.5), (11.0, H + 0.3), (5.2, H + 0.3), (5.2, H - 1.5)], seg=96)
    lathe(B, M["dark"], [(5.0, H - 1.6), (5.0, H + 0.35)], seg=64)
    for i in range(20):
        a = math.tau * i / 20
        B.box(M["dark"], (math.cos(a) * 5.6, math.sin(a) * 5.6, H + 0.9), (1.1, 0.7, 1.4), rot_z=a)
    for i in range(6):
        a = math.tau * i / 6 + 0.26
        c, s = math.cos(a), math.sin(a)
        B.box(M["concrete"], (c * 9.0, s * 9.0, (H - 1.5) / 2), (3.2, 3.2, H - 1.5), rot_z=a)
        B.box(M["beam"], (c * 9.0, s * 9.0, H - 2.5), (4.0, 4.0, 1.4), rot_z=a)
        strut(B, M["brace"], (c * 9.0, s * 9.0, 2), (math.cos(a + 0.52) * 9.0, math.sin(a + 0.52) * 9.0, H - 3), 0.3, 8)
    # water-cooled steel flame deflector (perforated plate)
    lathe(B, M["pipe"], [(0.0, 1.6), (6.0, 1.2), (8.5, 0.6)], seg=64)
    for i in range(36):
        a = math.tau * i / 36
        B.cyl(M["dark"], (math.cos(a) * 4.0, math.sin(a) * 4.0, 1.42), 0.12, 0.08, 8)
    # booster QD box on the mount
    B.box(M["beam"], (0, 11.5, H + 2.5), (3.0, 2.5, 5.0))
    # pad slab
    B.box(M["concrete"], (0, 0, 0.3), (60, 60, 0.6))
    B.finish("mount_")
    export(f"{OUT}/starship_mount.glb")


def site():
    """Background tank farm + hangar-ish buildings (placed ~150-400 m away)."""
    reset(); B = Builder(); M = tower_mats()
    white = mat("site_tank_white", (0.82, 0.83, 0.85), 0.35, metal=0.3)
    steel = mat("ss_steel", (0.74, 0.74, 0.76), 0.28, metal=1.0)
    for i in range(6):
        x = -40 + i * 13
        B.cyl(white, (x, 0, 15), 5.2, 30, 40)
        lathe(B, white, [(5.2, 30), (4.0, 31.6), (2.0, 32.6), (0.0, 33.0)], seg=40, off=(x, 0, 0))
        for z in (6, 14, 22):
            B.torus(M["dark"], (x, 0, z), 5.25, 0.06, 40, 4)
        strut(B, M["pipe"], (x + 5.4, 0, 1), (x + 5.4, 0, 29), 0.15, 6)
    for i in range(4):
        B.cyl(steel, (-30 + i * 14, 22, 4.0), 3.6, 26, 32, rot=rotY(math.pi / 2))
    # pipe rack
    for x in range(-50, 50, 6):
        B.box(M["beam"], (x, -12, 3), (0.5, 0.5, 6))
    for k in range(4):
        B.cyl(M["pipe"], (0, -12, 5.6 + k * 0.6 - 0.6), 0.25, 100, 10, rot=rotY(math.pi / 2))
    # high bay buildings
    B.box(white, (-110, 30, 40), (40, 50, 80))
    B.box(M["dark"], (-110, 4.9, 38), (26, 0.4, 72))
    B.box(white, (-175, 50, 25), (60, 40, 50))
    B.finish("site_")
    export(f"{OUT}/starship_site.glb")


if __name__ == "__main__":
    for name, fn in (("booster", booster), ("ship", ship), ("tower", tower), ("carriage", carriage), ("arm", arm), ("mount", mount), ("site", site)):
        if not ONLY or name in ONLY:
            fn()


def sat():
    """Starlink V3-style satellite as stowed in the payload stack: flat chassis, antenna tiles, folded solar array on top."""
    reset(); B = Builder()
    body = mat("sat_body", (0.07, 0.075, 0.085), 0.4, metal=0.6)
    tile = mat("sat_tile", (0.8, 0.8, 0.82), 0.45, metal=0.2)
    gold = mat("sat_gold_mli", (0.9, 0.65, 0.26), 0.3, metal=1.0)
    cell = mat("sat_solar_cell", (0.03, 0.05, 0.16), 0.14, metal=0.6)
    alu = mat("sat_alu", (0.72, 0.73, 0.76), 0.3, metal=1.0)
    L, Wd, Hh = 5.6, 3.0, 0.32
    B.box(body, (0, 0, 0), (L, Wd, Hh))
    for i in range(8):
        for j in range(4):
            B.box(tile, (-L / 2 + 0.38 + i * 0.69, -Wd / 2 + 0.4 + j * 0.73, -Hh / 2 - 0.02), (0.6, 0.62, 0.03))
    # folded solar array stack on the top deck
    for k in range(3):
        B.box(cell if k == 2 else alu, (0.3, 0, Hh / 2 + 0.05 + k * 0.05), (L * 0.82, Wd * 0.86, 0.04))
    B.box(gold, (-L / 2 + 0.45, 0, Hh / 2 + 0.06), (0.7, Wd * 0.8, 0.1))
    for x, y in ((-L / 2 + 0.3, Wd / 2 - 0.3), (-L / 2 + 0.3, -Wd / 2 + 0.3)):
        B.cyl(alu, (x, y, Hh / 2 + 0.2), 0.14, 0.3, 16)
    B.finish("sat_")
    export(f"{OUT}/starship_sat.glb")


if __name__ == "__main__" and "sat" in ONLY:
    sat()
