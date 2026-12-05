"""Distant-quasar Short props: NASA/ESA/CSA James Webb Space Telescope (18 gold hexagonal segments on a curved
backplane, folded-out wings, secondary mirror on a 3-strut tripod, aft optics, 5-layer diamond sunshield with
spreader booms, spacecraft bus, solar array, antenna, trim flap) and ESA Euclid (white baffled telescope tube,
solar-cell sunshield, hexagonal service module with MLI, radiators, antenna, star trackers).
Run: cd studio && python3 blender_quasar.py assets [jwst|euclid]
Sizes are metres, Z up in Blender (exported Y up).
"""
import bpy, math, random, sys, os
from mathutils import Vector, Matrix, noise
from blender_assets import Builder, mat, MATS, reset, export, OUT

ONLY = sys.argv[2:]


def rotY(a):
    return Matrix.Rotation(a, 4, "Y")


def rotX(a):
    return Matrix.Rotation(a, 4, "X")


def rotZ(a):
    return Matrix.Rotation(a, 4, "Z")


def strut(B, m, a, b, r, seg=10):
    """Cylinder from point a to point b."""
    a, b = Vector(a), Vector(b)
    d = b - a
    q = Vector((0, 0, 1)).rotation_difference(d.normalized())
    B.cyl(m, tuple((a + b) / 2), r, d.length, seg, rot=q.to_matrix().to_4x4())


def grid_panel(B, m, origin, U, V, nu, nv, amp=0.0, seed=0, freq=3.0, zfun=None, mask=None, flat=True):
    """Displaced grid spanning origin + s*U + t*V (s,t in 0..1); crinkled along the normal (MLI / membranes)."""
    O, U, V = Vector(origin), Vector(U), Vector(V)
    N = U.cross(V).normalized()
    off = Vector((seed * 1.7, seed * 3.1, seed * 0.7))
    verts, idx = [], {}
    for j in range(nv + 1):
        for i in range(nu + 1):
            s, t = i / nu, j / nv
            p = O + U * s + V * t
            h = 0.0
            if amp:
                q = Vector((s * U.length, t * V.length, 0)) * freq + off
                h = amp * (noise.noise(q, noise_basis="PERLIN_NEW") + 0.5 * noise.noise(q * 2.3, noise_basis="PERLIN_NEW"))
            if zfun:
                h += zfun(s, t)
            idx[(i, j)] = len(verts)
            verts.append(tuple(p + N * h))
    faces = []
    for j in range(nv):
        for i in range(nu):
            if mask and not mask((i + 0.5) / nu, (j + 0.5) / nv):
                continue
            faces.append((idx[(i, j)], idx[(i + 1, j)], idx[(i + 1, j + 1)], idx[(i, j + 1)]))
    B._add(m, verts, faces, not flat)


def hex_prism(B, m_face, m_side, center, normal_rot, R, depth, face_off=0.0):
    """Flat-top hexagon (vertices at +-u) in a local frame given by normal_rot (3x3); face toward local +z."""
    C = Vector(center)
    top, bot = [], []
    for k in range(6):
        a = k / 6 * math.tau
        p = Vector((math.cos(a) * R, math.sin(a) * R, 0))
        top.append(tuple(C + normal_rot @ (p + Vector((0, 0, face_off)))))
        bot.append(tuple(C + normal_rot @ (p + Vector((0, 0, -depth)))))
    B._add(m_face, top + [tuple(C + normal_rot @ Vector((0, 0, face_off)))], [(k, (k + 1) % 6, 6) for k in range(6)], False)
    sides = []
    for k in range(6):
        n = (k + 1) % 6
        sides.append((k + 6, n + 6, n, k))
    B._add(m_side, bot + top, sides + [tuple(range(5, -1, -1))], False)


# ------------------------------------------------------------------------------------------------ JWST
def jwst():
    reset()
    B = Builder()
    gold = mat("jw_gold_mirror", (1.0, 0.77, 0.34), 0.07, metal=1.0)
    beryl = mat("jw_beryllium_back", (0.18, 0.18, 0.19), 0.4, metal=0.85)
    black = mat("jw_black_composite", (0.025, 0.026, 0.03), 0.55, metal=0.1)
    blackm = mat("jw_black_metal", (0.05, 0.05, 0.055), 0.35, metal=0.7)
    strutm = mat("jw_strut", (0.07, 0.07, 0.08), 0.35, metal=0.5)
    alu = mat("jw_alu", (0.75, 0.76, 0.78), 0.28, metal=1.0)
    kap_top = mat("jw_shield_silver", (0.86, 0.86, 0.9), 0.22, metal=1.0)
    kap_mid = mat("jw_shield_lilac", (0.82, 0.74, 0.9), 0.24, metal=1.0)
    kap_sun = mat("jw_shield_purple", (0.72, 0.56, 0.82), 0.26, metal=1.0)
    goldmli = mat("jw_gold_mli", (0.92, 0.66, 0.26), 0.3, metal=1.0)
    silvmli = mat("jw_silver_mli", (0.8, 0.8, 0.83), 0.3, metal=1.0)
    cell = mat("jw_solar_cell", (0.03, 0.05, 0.16), 0.16, metal=0.6)
    cellgrid = mat("jw_cell_grid", (0.6, 0.62, 0.66), 0.3, metal=0.9)
    white = mat("jw_white", (0.86, 0.86, 0.87), 0.5)

    # ---- sunshield: 5 crinkled Kapton layers, elongated-hexagon "diamond", layers fanning apart toward the edges
    Lx, Wy = 10.6, 7.1
    hexpts = [(Lx, 0), (3.6, Wy), (-3.6, Wy), (-Lx, 0), (-3.6, -Wy), (3.6, -Wy)]

    def inside(x, y, s):
        # point in the scaled hexagon
        for k in range(6):
            ax, ay = hexpts[k][0] * s, hexpts[k][1] * s
            bx, by = hexpts[(k + 1) % 6][0] * s, hexpts[(k + 1) % 6][1] * s
            if (bx - ax) * (y - ay) - (by - ay) * (x - ax) < 0:
                return False
        return True

    for L in range(5):
        s = 1.0 - L * 0.012
        m = kap_sun if L == 0 else kap_mid if L < 3 else kap_top
        base = L * 0.09

        def zf(u, v, L=L):
            x, y = (u - 0.5) * 2 * Lx, (v - 0.5) * 2 * Wy
            e = min(1.0, max(abs(x) / Lx, abs(y) / Wy))
            return base + L * 0.3 * e * e

        grid_panel(B, m, (-Lx, -Wy, 0), (2 * Lx, 0, 0), (0, 2 * Wy, 0), 150, 100, amp=0.022, seed=L + 1, freq=2.2, zfun=zf,
                   mask=lambda u, v, s=s: inside((u - 0.5) * 2 * Lx, (v - 0.5) * 2 * Wy, s * 0.995), flat=False)
        # edge tension cables along the outline
        for k in range(6):
            a = Vector((hexpts[k][0] * s, hexpts[k][1] * s, base + L * 0.3))
            b = Vector((hexpts[(k + 1) % 6][0] * s, hexpts[(k + 1) % 6][1] * s, base + L * 0.3))
            strut(B, alu, a, b, 0.018, 6)
    # spreader bars at the long tips and mid booms along the long axis
    for sx in (1, -1):
        strut(B, blackm, (sx * Lx * 0.99, 0, -0.15), (sx * Lx * 0.99, 0, 1.6), 0.06, 10)
        strut(B, blackm, (sx * 2.2, 0, 0.05), (sx * Lx * 0.97, 0, 0.05), 0.07, 10)
    for sy in (1, -1):
        strut(B, blackm, (3.6 * sy * 0.98, Wy * sy * 0.98, -0.1), (3.6 * sy * 0.98, Wy * sy * 0.98, 1.4), 0.05, 8)
        strut(B, blackm, (-3.6 * sy * 0.98, Wy * sy * 0.98, -0.1), (-3.6 * sy * 0.98, Wy * sy * 0.98, 1.4), 0.05, 8)
        strut(B, blackm, (0, 1.6 * sy, 0.0), (0, Wy * sy * 0.97, 0.0), 0.06, 8)
    # forward / aft unitized pallet structures (folded shield housings)
    B.box(goldmli, (5.0, 0, -0.35), (2.6, 3.2, 0.5))
    B.box(goldmli, (-5.0, 0, -0.35), (2.6, 3.2, 0.5))
    # momentum trim flap at the aft end
    grid_panel(B, cell, (-Lx - 0.1, -1.2, 0.5), (-1.4, 0, 1.0), (0, 2.4, 0), 6, 8)
    strut(B, blackm, (-Lx * 0.99, -1.1, 0.4), (-Lx - 1.4, -1.1, 1.5), 0.03)
    strut(B, blackm, (-Lx * 0.99, 1.1, 0.4), (-Lx - 1.4, 1.1, 1.5), 0.03)

    # ---- spacecraft bus under the shield (gold + silver MLI, black radiators)
    B.box(silvmli, (0, 0, -1.25), (2.2, 2.2, 1.6))
    grid_panel(B, goldmli, (-1.12, -1.12, -2.05), (2.24, 0, 0), (0, 0, 1.6), 44, 32, amp=0.008, seed=9, freq=5, flat=False)
    grid_panel(B, goldmli, (1.12, 1.12, -2.05), (-2.24, 0, 0), (0, 0, 1.6), 44, 32, amp=0.008, seed=10, freq=5, flat=False)
    B.box(black, (1.13, 0, -1.25), (0.04, 1.9, 1.3))
    B.box(black, (-1.13, 0, -1.25), (0.04, 1.9, 1.3))
    for z in (-0.7, -1.0, -1.3, -1.6, -1.9):
        B.box(alu, (1.16, 0, z), (0.02, 1.9, 0.03))
    # solar array: long panel angled down from the bus
    arr0 = Vector((0.0, -1.15, -1.9))
    U = Vector((0, -5.9, -1.4))
    V = Vector((2.5, 0, 0))
    grid_panel(B, cell, arr0 - V / 2, U, V, 24, 10)
    for k in range(1, 12):
        p = arr0 - V / 2 + U * (k / 12)
        strut(B, cellgrid, p + Vector((0, 0, -0.01)), p + V + Vector((0, 0, -0.01)), 0.012, 4)
    strut(B, alu, arr0 - V / 2 + Vector((0, 0, -0.02)), arr0 - V / 2 + U + Vector((0, 0, -0.02)), 0.03, 6)
    strut(B, alu, arr0 + V / 2 + Vector((0, 0, -0.02)), arr0 + V / 2 + U + Vector((0, 0, -0.02)), 0.03, 6)
    # high-gain antenna dish below
    strut(B, alu, (0.6, 0.6, -2.05), (0.9, 0.9, -2.8), 0.05)
    dish = Builder.sphere
    B.cyl(white, (0.9, 0.9, -2.95), 0.6, 0.06, 32, r2=0.18)
    B.cyl(alu, (0.9, 0.9, -2.82), 0.05, 0.3, 8)
    # star tracker / thruster pods
    for a in range(4):
        ang = a / 4 * math.tau + 0.4
        B.cyl(blackm, (math.cos(ang) * 1.0, math.sin(ang) * 1.0, -2.1), 0.07, 0.15, 10, r2=0.12)

    # ---- deployable tower + telescope (OTE). Primary faces +X.
    strut(B, blackm, (-2.4, 0, 1.4), (-2.4, 0, 2.3), 0.22, 20)
    strut(B, alu, (-2.4, 0, 1.4), (-2.4, 0, 1.9), 0.26, 20)
    B.box(black, (-2.6, 0, 2.4), (1.4, 2.2, 0.35))
    f = 7.8  # focal length for the sag of the primary
    Cm = Vector((-1.6, 0, 4.4))
    R = 1.32 / math.sqrt(3) * 0.975
    cols = {-2: [-1, 0, 1], -1: [-1.5, -0.5, 0.5, 1.5], 0: [-2, -1, 1, 2], 1: [-1.5, -0.5, 0.5, 1.5], 2: [-1, 0, 1]}
    for c, rows in cols.items():
        for r in rows:
            u = c * 1.5 * 1.32 / math.sqrt(3)
            v = r * 1.32
            wing = abs(c) == 2
            sag = (u * u + v * v) / (4 * f)
            # local frame: face normal tilted toward the optical axis (pointing to focus)
            n = Vector((f, -u, -v)).normalized()
            q = Vector((0, 0, 1)).rotation_difference(n)
            Rm = q.to_matrix()
            # orient the hex so a vertex points along +-Y (flat-top look from the front)
            Rm = Rm @ Matrix.Rotation(0, 3, "Z")
            # map local x->world Y-ish: rotate the flat-top hex into the Y-Z plane
            center = Cm + Vector((-sag, u, v))
            hex_prism(B, gold, beryl, center, Rm @ Matrix.Rotation(math.pi / 2, 3, "Z"), R, 0.12, 0.0)
            # ribbed backing behind each segment
            B.cyl(beryl, tuple(center - n * 0.2), R * 0.8, 0.14, 6, rot=q.to_matrix().to_4x4() @ rotZ(math.pi / 2), smooth=False)
            # actuator / hexapod legs to the backplane
            for k in range(3):
                a = k / 3 * math.tau + 0.5
                off = Vector((0, math.cos(a) * R * 0.45, math.sin(a) * R * 0.45))
                strut(B, strutm, center - n * 0.25 + off, Vector((Cm.x - 0.65, center.y * 0.97 + off.y * 0.5, center.z * 0.98 + Cm.z * 0.02 + off.z * 0.5)), 0.025, 5)
    # backplane: black truss structure behind the mirror
    B.box(black, (Cm.x - 0.95, 0, Cm.z), (0.6, 2.9, 6.2))
    B.box(black, (Cm.x - 1.0, 2.55, Cm.z), (0.4, 1.2, 3.6))
    B.box(black, (Cm.x - 1.0, -2.55, Cm.z), (0.4, 1.2, 3.6))
    for z in (-2.6, -1.3, 0, 1.3, 2.6):
        strut(B, blackm, (Cm.x - 1.3, -1.4, Cm.z + z), (Cm.x - 1.3, 1.4, Cm.z + z), 0.035, 6)
    for y in (-1.4, 0, 1.4):
        strut(B, blackm, (Cm.x - 1.3, y, Cm.z - 3.1), (Cm.x - 1.3, y, Cm.z + 3.1), 0.035, 6)
    # ISIM instrument module box behind the backplane (black, with silver radiators)
    B.box(black, (Cm.x - 2.1, 0, Cm.z - 0.7), (1.6, 2.2, 2.6))
    B.box(silvmli, (Cm.x - 2.92, 0, Cm.z - 0.7), (0.04, 2.0, 2.4))
    for z in (-1.6, -1.0, -0.4, 0.2):
        B.box(alu, (Cm.x - 2.95, 0, Cm.z + z), (0.02, 2.0, 0.04))
    # aft optics: tertiary/fine-steering mirror housing poking out of the central hole
    B.cyl(blackm, tuple(Cm + Vector((0.25, 0, 0))), 0.55, 0.9, 6, rot=rotY(math.pi / 2) @ rotZ(math.pi / 6), r2=0.42, smooth=False)
    B.cyl(black, tuple(Cm + Vector((0.72, 0, 0))), 0.36, 0.06, 24, rot=rotY(math.pi / 2))
    # secondary mirror on three struts, 7.2 m in front
    Sm = Cm + Vector((7.0, 0, 0.0))
    B.cyl(gold, tuple(Sm + Vector((-0.03, 0, 0))), 0.37, 0.04, 48, rot=rotY(math.pi / 2))
    B.cyl(blackm, tuple(Sm + Vector((0.12, 0, 0))), 0.42, 0.22, 24, rot=rotY(math.pi / 2))
    B.cyl(blackm, tuple(Sm + Vector((0.4, 0, 0))), 0.2, 0.4, 12, rot=rotY(math.pi / 2), r2=0.12)
    feet = [Cm + Vector((-0.1, -3.05, -0.75)), Cm + Vector((-0.1, 3.05, -0.75)), Cm + Vector((-0.2, 0, -3.15))]
    for p in feet:
        strut(B, strutm, p, Sm + Vector((0.2, 0, 0)), 0.06, 10)
        B.sphere(blackm, tuple(p), 0.1, 10, 6)
    # secondary-mirror hinge struts
    strut(B, strutm, feet[2], Sm + Vector((0.2, 0, 0)) + (feet[0] - Sm) * 0.35, 0.035, 8)
    B.finish("jwst_")
    export(os.path.join(OUT, "jwst.glb"))


# ------------------------------------------------------------------------------------------------ EUCLID
def euclid():
    reset()
    B = Builder()
    white = mat("eu_white_mli", (0.88, 0.88, 0.9), 0.55)
    grey = mat("eu_grey", (0.55, 0.56, 0.58), 0.45, metal=0.3)
    silv = mat("eu_silver_mli", (0.82, 0.82, 0.85), 0.25, metal=1.0)
    gold = mat("eu_gold_mli", (0.9, 0.64, 0.25), 0.3, metal=1.0)
    black = mat("eu_black", (0.02, 0.02, 0.025), 0.6)
    blackm = mat("eu_black_metal", (0.05, 0.05, 0.06), 0.35, metal=0.7)
    alu = mat("eu_alu", (0.72, 0.73, 0.76), 0.3, metal=1.0)
    cell = mat("eu_solar_cell", (0.03, 0.05, 0.17), 0.15, metal=0.6)
    cellgrid = mat("eu_cell_grid", (0.62, 0.64, 0.68), 0.3, metal=0.9)
    rad = mat("eu_radiator", (0.9, 0.9, 0.92), 0.15, metal=0.9)

    # ---- service module: hexagonal prism, 3.1 m across, gold/silver MLI with radiator panels
    Rs, Hs = 1.6, 1.1
    for k in range(6):
        a0, a1 = k / 6 * math.tau, (k + 1) / 6 * math.tau
        p0 = Vector((math.cos(a0) * Rs, math.sin(a0) * Rs, 0))
        p1 = Vector((math.cos(a1) * Rs, math.sin(a1) * Rs, 0))
        m = gold if k % 2 == 0 else silv
        grid_panel(B, m, p0, p1 - p0, (0, 0, Hs), 48, 24, amp=0.006, seed=20 + k, freq=5, flat=False)
        if k % 2 == 1:
            mid = (p0 + p1) / 2 * 1.006
            q = Vector((1, 0, 0)).rotation_difference((p1 - p0).normalized()).to_matrix().to_4x4()
            B.box(rad, tuple(mid + Vector((0, 0, Hs / 2))), (1.2, 0.02, 0.7), rot=q)
            for z in (-0.25, -0.12, 0.0, 0.12, 0.25):
                B.box(alu, tuple(mid * 1.004 + Vector((0, 0, Hs / 2 + z))), (1.2, 0.01, 0.015), rot=q)
    B.cyl(grey, (0, 0, -0.03), Rs * 1.0, 0.06, 6, smooth=False)
    B.cyl(grey, (0, 0, Hs + 0.03), Rs * 1.0, 0.06, 6, smooth=False)
    # thrusters, antenna, star trackers on the SVM
    for k in range(6):
        a = (k + 0.5) / 6 * math.tau
        B.cyl(blackm, (math.cos(a) * Rs * 0.85, math.sin(a) * Rs * 0.85, -0.12), 0.05, 0.15, 10, r2=0.09)
    strut(B, alu, (0.6, -0.6, -0.05), (0.9, -0.9, -0.75), 0.04)
    B.cyl(white, (0.95, -0.95, -0.85), 0.35, 0.06, 32, r2=0.1, rot=rotX(0.35))
    B.cyl(alu, (0.95, -0.95, -0.72), 0.04, 0.25, 8)

    # ---- payload module: bipod/hexapod struts and baseplate
    B.cyl(blackm, (0, 0, Hs + 0.12), 1.3, 0.12, 48)
    for k in range(6):
        a = k / 6 * math.tau
        strut(B, alu, (math.cos(a) * 1.25, math.sin(a) * 1.25, Hs + 0.06), (math.cos(a + 0.5) * 1.05, math.sin(a + 0.5) * 1.05, Hs + 0.5), 0.035)
    # telescope baffle: white MLI cylinder with panel seams, black inside, slanted aperture
    Rt, H0, H1 = 1.05, Hs + 0.45, Hs + 3.45
    segs, rings = 64, 30
    off = Vector((3, 5, 7))
    verts, faces = [], []
    for j in range(rings + 1):
        z = H0 + (H1 - H0) * j / rings
        for i in range(segs):
            a = i / segs * math.tau
            # slanted top: lower on the -Y side (sunshield side is +Y, keeps aperture shaded)
            cut = H1 - 0.45 * (1 - math.sin(a)) * 0.5
            zz = min(z, cut) if j == rings else min(z, cut)
            d = Vector((math.cos(a), math.sin(a), 0))
            wr = 0.005 * noise.noise(d * 3 + Vector((0, 0, zz * 3)) + off, noise_basis="PERLIN_NEW")
            verts.append(tuple(d * (Rt + wr) + Vector((0, 0, zz))))
    for j in range(rings):
        for i in range(segs):
            n = (i + 1) % segs
            faces.append((j * segs + i, j * segs + n, (j + 1) * segs + n, (j + 1) * segs + i))
    B._add(white, verts, faces, True)
    # inner black liner + baffle vanes
    B.cyl(black, (0, 0, (H0 + H1) / 2 - 0.1), Rt * 0.97, (H1 - H0) - 0.25, 48)
    for z in (0.6, 1.2, 1.8, 2.4):
        B.torus(blackm, (0, 0, H0 + z), Rt * 0.9, 0.04, 64, 6)
    # top rim ring (follows the slant roughly)
    for i in range(segs):
        a0, a1 = i / segs * math.tau, (i + 1) / segs * math.tau
        z0 = H1 - 0.45 * (1 - math.sin(a0)) * 0.5
        z1 = H1 - 0.45 * (1 - math.sin(a1)) * 0.5
        strut(B, grey, (math.cos(a0) * Rt, math.sin(a0) * Rt, z0), (math.cos(a1) * Rt, math.sin(a1) * Rt, z1), 0.035, 6)
    # MLI seams
    for z in (H0 + 0.75, H0 + 1.5, H0 + 2.25):
        B.torus(grey, (0, 0, z), Rt + 0.01, 0.012, 96, 5)
    for i in range(12):
        a = i / 12 * math.tau
        B.box(grey, (math.cos(a) * (Rt + 0.01), math.sin(a) * (Rt + 0.01), (H0 + H1) / 2 - 0.15), (0.015, 0.015, H1 - H0 - 0.35), rot_z=a)
    # instrument box (VIS/NISP) at the back of the payload, black MLI
    B.box(black, (0, -1.25, H0 + 0.6), (1.6, 0.6, 1.2))
    B.box(silv, (0, -1.56, H0 + 0.6), (1.4, 0.02, 1.0))
    # star trackers
    for sx in (-1, 1):
        B.cyl(blackm, (sx * 0.9, -1.2, H0 + 1.35), 0.09, 0.3, 16, r2=0.14, rot=rotX(-0.6))

    # ---- sunshield / solar array on +Y side: tall flat panel covered in solar cells, framed
    Wsh, Hsh = 3.6, 3.9
    y0 = Rt + 0.55
    z0 = Hs - 0.05
    grid_panel(B, cell, (-Wsh / 2, y0 + 0.02, z0), (Wsh, 0, 0), (0, 0, Hsh), 36, 39)
    # cell strings
    for k in range(1, 18):
        z = z0 + Hsh * k / 18
        strut(B, cellgrid, (-Wsh / 2, y0 + 0.04, z), (Wsh / 2, y0 + 0.04, z), 0.006, 4)
    for k in range(1, 6):
        x = -Wsh / 2 + Wsh * k / 6
        strut(B, cellgrid, (x, y0 + 0.045, z0), (x, y0 + 0.045, z0 + Hsh), 0.01, 4)
    # back of shield: silver MLI, frame
    grid_panel(B, silv, (Wsh / 2, y0 - 0.04, z0), (-Wsh, 0, 0), (0, 0, Hsh), 60, 60, amp=0.008, seed=40, freq=4, flat=False)
    for a, b in [((-Wsh / 2, 0, 0), (Wsh / 2, 0, 0)), ((-Wsh / 2, 0, Hsh), (Wsh / 2, 0, Hsh)), ((-Wsh / 2, 0, 0), (-Wsh / 2, 0, Hsh)), ((Wsh / 2, 0, 0), (Wsh / 2, 0, Hsh))]:
        strut(B, grey, Vector(a) + Vector((0, y0, z0)), Vector(b) + Vector((0, y0, z0)), 0.045, 8)
    # support struts from shield to payload/SVM
    for sx in (-1.2, 1.2):
        strut(B, alu, (sx, y0 - 0.05, z0 + 0.4), (sx * 0.6, Rs * 0.8, Hs - 0.05), 0.04)
        strut(B, alu, (sx, y0 - 0.05, z0 + 2.8), (sx * 0.5, Rt * 0.98, H0 + 2.2), 0.035)
    B.finish("euclid_")
    export(os.path.join(OUT, "euclid.glb"))


if __name__ == "__main__":
    for name, fn in [("jwst", jwst), ("euclid", euclid)]:
        if not ONLY or name in ONLY:
            MATS.clear()
            fn()
