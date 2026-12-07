"""Roman first-images Short prop: NASA's Nancy Grace Roman Space Telescope (flight configuration).
Hexagonal spacecraft bus (silver/gold MLI, radiators, thrusters, star trackers), gimballed high-gain antenna,
instrument carrier with the Wide Field Instrument radiator and coronagraph box, silver-MLI outer barrel with
panel seams and stiffener rings, 2.4 m primary mirror + spider-held secondary inside a black baffle,
hinged deployable aperture cover, and the three-panel Solar Array Sun Shield.
Run: cd studio && python3 blender_roman.py assets
Sizes are metres, Z up in Blender (exported Y up).
"""
import bpy, math, sys
from mathutils import Vector, Matrix, noise
from blender_assets import Builder, mat, reset, export, OUT
from blender_quasar import strut, grid_panel, rotX, rotZ


def roman():
    reset()
    B = Builder()
    silv = mat("ro_silver_mli", (0.80, 0.80, 0.83), 0.24, metal=1.0)
    silv2 = mat("ro_silver_mli_dull", (0.62, 0.63, 0.66), 0.38, metal=1.0)
    gold = mat("ro_gold_mli", (0.92, 0.66, 0.27), 0.3, metal=1.0)
    white = mat("ro_white_paint", (0.86, 0.86, 0.87), 0.5)
    grey = mat("ro_grey", (0.5, 0.51, 0.53), 0.45, metal=0.35)
    black = mat("ro_black", (0.018, 0.018, 0.022), 0.65)
    blackm = mat("ro_black_metal", (0.05, 0.05, 0.06), 0.35, metal=0.7)
    alu = mat("ro_alu", (0.74, 0.75, 0.78), 0.28, metal=1.0)
    mirror = mat("ro_gold_mirror", (0.93, 0.93, 0.95), 0.04, metal=1.0)  # Roman's mirror is silver-coated
    rad = mat("ro_radiator", (0.92, 0.92, 0.94), 0.12, metal=0.85)
    cell = mat("ro_solar_cell", (0.025, 0.045, 0.16), 0.14, metal=0.6)
    cellgrid = mat("ro_cell_grid", (0.62, 0.64, 0.68), 0.3, metal=0.9)

    # ---------------------------------------------------------------- spacecraft bus (hexagonal), z 0..1.5
    Rb, Hb = 2.05, 1.5
    for k in range(6):
        a0, a1 = k / 6 * math.tau, (k + 1) / 6 * math.tau
        p0 = Vector((math.cos(a0) * Rb, math.sin(a0) * Rb, 0))
        p1 = Vector((math.cos(a1) * Rb, math.sin(a1) * Rb, 0))
        m = silv if k % 3 else gold
        grid_panel(B, m, p0, p1 - p0, (0, 0, Hb), 56, 28, amp=0.008, seed=40 + k, freq=5, flat=False)
        mid = (p0 + p1) / 2
        q = Vector((1, 0, 0)).rotation_difference((p1 - p0).normalized()).to_matrix().to_4x4()
        if k % 3:
            B.box(rad, tuple(mid * 1.008 + Vector((0, 0, Hb * 0.55))), (1.3, 0.02, 0.75), rot=q)
            for z in (-0.3, -0.15, 0.0, 0.15, 0.3):
                B.box(alu, tuple(mid * 1.012 + Vector((0, 0, Hb * 0.55 + z))), (1.3, 0.012, 0.016), rot=q)
        # corner longerons
        B.box(grey, tuple(p0 * 1.005 + Vector((0, 0, Hb / 2))), (0.07, 0.07, Hb + 0.04), rot_z=a0)
    B.cyl(grey, (0, 0, -0.04), Rb, 0.08, 6, smooth=False)
    B.cyl(grey, (0, 0, Hb + 0.04), Rb, 0.08, 6, smooth=False)
    for k in range(6):  # thruster clusters
        a = (k + 0.5) / 6 * math.tau
        for d in (-0.12, 0.12):
            p = Vector((math.cos(a + d * 0.3) * Rb * 0.86, math.sin(a + d * 0.3) * Rb * 0.86, -0.15))
            B.cyl(blackm, tuple(p), 0.05, 0.18, 12, r2=0.09)
    # star trackers on the anti-sun side
    for sx in (-0.5, 0.5):
        B.box(blackm, (sx, -Rb * 0.9, Hb + 0.18), (0.25, 0.25, 0.3))
        B.cyl(black, (sx, -Rb * 0.9 - 0.12, Hb + 0.42), 0.11, 0.35, 16, r2=0.16, rot=rotX(-0.7))

    # ---------------------------------------------------------------- high-gain antenna on a boom below the bus
    strut(B, alu, (0.4, -0.6, -0.05), (0.9, -1.4, -1.3), 0.05)
    strut(B, alu, (-0.2, -0.6, -0.05), (0.9, -1.4, -1.3), 0.04)
    B.cyl(blackm, (0.9, -1.4, -1.35), 0.12, 0.2, 16)
    dish_rot = rotX(2.3) @ rotZ(0.3)
    B.cyl(white, (0.95, -1.55, -1.55), 0.85, 0.12, 48, r2=0.15, rot=dish_rot)
    B.cyl(grey, (0.95, -1.55, -1.55), 0.87, 0.03, 48, rot=dish_rot)
    strut(B, alu, (0.95, -1.55, -1.55), (1.0, -1.95, -1.9), 0.025)
    B.sphere(blackm, (1.0, -1.95, -1.9), 0.07, 10, 6)

    # ---------------------------------------------------------------- instrument carrier, z 1.5..3.2
    z0, z1 = Hb + 0.05, Hb + 1.75
    B.box(silv2, (0, 0, (z0 + z1) / 2), (3.1, 3.1, z1 - z0))
    grid_panel(B, silv, (-1.56, -1.56, z0), (3.12, 0, 0), (0, 0, z1 - z0), 48, 26, amp=0.01, seed=7, freq=6, flat=False)
    grid_panel(B, silv, (1.56, 1.56, z0), (-3.12, 0, 0), (0, 0, z1 - z0), 48, 26, amp=0.01, seed=8, freq=6, flat=False)
    grid_panel(B, silv, (1.56, -1.56, z0), (0, 3.12, 0), (0, 0, z1 - z0), 48, 26, amp=0.01, seed=9, freq=6, flat=False)
    grid_panel(B, silv, (-1.56, 1.56, z0), (0, -3.12, 0), (0, 0, z1 - z0), 48, 26, amp=0.01, seed=10, freq=6, flat=False)
    # Wide Field Instrument radiator: big white panel angled off the anti-sun (-Y) side
    q = rotX(-0.25)
    B.box(rad, (0, -1.85, (z0 + z1) / 2 + 0.1), (2.6, 0.05, 1.5), rot=q)
    for x in (-1.0, -0.5, 0.0, 0.5, 1.0):
        B.box(alu, (x, -1.88, (z0 + z1) / 2 + 0.1), (0.02, 0.06, 1.45), rot=q)
    strut(B, alu, (-1.2, -1.56, z0 + 0.2), (-1.2, -1.8, z0 + 0.4), 0.025)
    strut(B, alu, (1.2, -1.56, z0 + 0.2), (1.2, -1.8, z0 + 0.4), 0.025)
    # coronagraph instrument box (gold MLI) on the +X side
    B.box(gold, (1.75, 0.3, (z0 + z1) / 2), (0.4, 1.4, 1.1))
    B.box(blackm, (1.97, 0.3, (z0 + z1) / 2), (0.04, 1.2, 0.9))
    # truss struts from bus to carrier corners (visible in the gaps)
    for k in range(4):
        a = k / 4 * math.tau + math.pi / 4
        strut(B, alu, (math.cos(a) * 1.7, math.sin(a) * 1.7, Hb + 0.02), (math.cos(a + 0.4) * 1.5, math.sin(a + 0.4) * 1.5, z0 + 0.2), 0.035)

    # ---------------------------------------------------------------- outer barrel (telescope), z 3.2..8.6
    Rt, H0, H1 = 1.75, z1 + 0.02, z1 + 5.4
    segs, rings = 160, 96
    off = Vector((3, 5, 7))
    verts, faces = [], []
    for j in range(rings + 1):
        z = H0 + (H1 - H0) * j / rings
        for i in range(segs):
            a = i / segs * math.tau
            d = Vector((math.cos(a), math.sin(a), 0))
            wr = 0.012 * noise.noise(d * 9 + Vector((0, 0, z * 9)) + off, noise_basis="PERLIN_NEW") + 0.006 * noise.noise(d * 23 + Vector((0, 0, z * 23)) + off, noise_basis="PERLIN_NEW")
            verts.append(tuple(d * (Rt + wr) + Vector((0, 0, z))))
    for j in range(rings):
        for i in range(segs):
            n = (i + 1) % segs
            faces.append((j * segs + i, j * segs + n, (j + 1) * segs + n, (j + 1) * segs + i))
    B._add(silv, verts, faces, True)
    B.cyl(black, (0, 0, (H0 + H1) / 2 + 0.05), Rt * 0.965, (H1 - H0) - 0.05, 64)  # inner liner
    for z in (1.2, 2.2, 3.2, 4.2):  # baffle vanes
        B.torus(blackm, (0, 0, H0 + z), Rt * 0.9, 0.05, 72, 6)
    for z in (H0 + 0.02, H0 + 1.35, H0 + 2.7, H0 + 4.05, H1 - 0.02):  # stiffener rings
        B.torus(grey, (0, 0, z), Rt + 0.015, 0.03 if z in (H0 + 0.02, H1 - 0.02) else 0.016, 128, 6)
    for i in range(16):  # longitudinal seams
        a = i / 16 * math.tau
        B.box(grey, (math.cos(a) * (Rt + 0.012), math.sin(a) * (Rt + 0.012), (H0 + H1) / 2), (0.018, 0.018, H1 - H0 - 0.1), rot_z=a)
    # primary mirror (2.4 m, silver) with black cell, secondary on a 3-leg spider
    B.cyl(mirror, (0, 0, H0 + 0.35), 1.2, 0.06, 96, r2=1.2)
    B.cyl(blackm, (0, 0, H0 + 0.25), 1.25, 0.14, 96)
    B.cyl(black, (0, 0, H0 + 0.6), 0.22, 0.5, 32)  # central baffle
    zs = H0 + 3.1
    B.cyl(mirror, (0, 0, zs - 0.06), 0.27, 0.05, 48)
    B.cyl(blackm, (0, 0, zs + 0.08), 0.32, 0.25, 48)
    for k in range(3):
        a = k / 3 * math.tau + 0.3
        strut(B, blackm, (math.cos(a) * 0.3, math.sin(a) * 0.3, zs + 0.05), (math.cos(a) * Rt * 0.95, math.sin(a) * Rt * 0.95, zs + 0.2), 0.03)

    # ---------------------------------------------------------------- deployable aperture cover (hinged on the +Y sun side)
    hinge = Vector((0, Rt, H1))
    open_ang = 1.72  # radians from closed: stands up on the sun side, shading the aperture
    Mcov = Matrix.Translation(hinge) @ Matrix.Rotation(open_ang, 4, "X") @ Matrix.Translation(-hinge)
    cv, cf = [], []
    nR, nA = 10, 64
    for j in range(nR + 1):
        r = (Rt + 0.12) * j / nR
        for i in range(nA):
            a = i / nA * math.tau
            p = Vector((math.cos(a) * r, math.sin(a) * r, H1 + 0.06 + 0.06 * (1 - (r / (Rt + 0.12)) ** 2)))
            cv.append(tuple(Mcov @ p))
    for j in range(nR):
        for i in range(nA):
            n = (i + 1) % nA
            cf.append((j * nA + i, j * nA + n, (j + 1) * nA + n, (j + 1) * nA + i))
    B._add(silv, cv, cf, True)
    # underside (black) + rim + ribs
    under = [tuple(Mcov @ Vector((math.cos(i / nA * math.tau) * (Rt + 0.12), math.sin(i / nA * math.tau) * (Rt + 0.12), H1 + 0.03))) for i in range(nA)]
    B._add(black, under + [tuple(Mcov @ Vector((0, 0, H1 + 0.03)))], [((i + 1) % nA, i, nA) for i in range(nA)], False)
    for i in range(nA):
        a0, a1 = i / nA * math.tau, (i + 1) / nA * math.tau
        p0 = Mcov @ Vector((math.cos(a0) * (Rt + 0.12), math.sin(a0) * (Rt + 0.12), H1 + 0.06))
        p1 = Mcov @ Vector((math.cos(a1) * (Rt + 0.12), math.sin(a1) * (Rt + 0.12), H1 + 0.06))
        strut(B, grey, tuple(p0), tuple(p1), 0.035, 6)
    for k in range(5):
        x = -1.2 + k * 0.6
        strut(B, grey, tuple(Mcov @ Vector((x, -math.sqrt(max(0.0, (Rt + 0.1) ** 2 - x * x)), H1 + 0.1))), tuple(Mcov @ Vector((x, math.sqrt(max(0.0, (Rt + 0.1) ** 2 - x * x)), H1 + 0.1))), 0.025, 6)
    for sx in (-0.6, 0.6):  # hinge brackets
        B.box(alu, (sx, Rt + 0.08, H1 - 0.05), (0.2, 0.18, 0.25))

    # ---------------------------------------------------------------- Solar Array Sun Shield: 3 panels on the +Y side
    Hs = 5.6
    zb = -0.2
    yb = Rb + 0.45
    panels = [((-1.6, yb, zb), (3.2, 0, 0)),
              ((-1.6, yb, zb), (-2.4, -1.9, 0)),
              ((1.6, yb, zb), (2.4, -1.9, 0))]
    for k, (o, u) in enumerate(panels):
        O, U = Vector(o), Vector(u)
        if k == 1:
            O, U = O + U, -U  # keep cells facing outward (+Y-ish)
        V = Vector((0, 0, Hs))
        N = U.cross(V).normalized()
        if N.y < 0:
            N = -N
        grid_panel(B, cell, O + N * 0.03, U, V, 32, 56, flat=True)
        # back face (white) and frame
        grid_panel(B, white, O + U, -U, V, 4, 4, flat=True)
        nu = 8
        for i in range(nu + 1):
            p = O + U * (i / nu) + N * 0.04
            strut(B, cellgrid, tuple(p), tuple(p + V), 0.012, 4)
        for j in range(15):
            p = O + V * (j / 14) + N * 0.04
            strut(B, cellgrid, tuple(p), tuple(p + U), 0.01, 4)
        for e in (O, O + U):
            strut(B, alu, tuple(e), tuple(e + V), 0.045, 8)
        strut(B, alu, tuple(O + V), tuple(O + U + V), 0.045, 8)
        strut(B, alu, tuple(O), tuple(O + U), 0.045, 8)
    # stand-off struts from the sun shield to the barrel/bus
    for z in (0.6, 2.8, 4.6):
        strut(B, alu, (0, yb, z), (0, Rt * 0.98 if z > H0 else Rb * 0.9, z), 0.04)
        strut(B, alu, (-1.3, yb, z), (-0.9, Rt * 0.85 if z > H0 else Rb * 0.8, z + 0.3), 0.03)
        strut(B, alu, (1.3, yb, z), (0.9, Rt * 0.85 if z > H0 else Rb * 0.8, z + 0.3), 0.03)

    B.finish("roman_")
    export(f"{OUT}/roman.glb")


if __name__ == "__main__":
    roman()
