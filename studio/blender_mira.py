"""Mira Short prop: an ALMA 12 m antenna (Chajnantor plateau, Chile).
Parabolic 12 m dish of polished aluminium panels on a white backing shell, quadrupod holding the subreflector,
receiver cabin behind the dish, yoke on a white azimuth pedestal, concrete pad with transporter docking pads.
Run: cd studio && python3 blender_mira.py assets
Units: metres, Z up in Blender (exported Y up). The dish points toward +Y at elevation EL.
"""
import bpy, math
from mathutils import Vector, Matrix
from blender_assets import Builder, mat, reset, export, OUT
from blender_quasar import strut, rotX, rotZ

EL = math.radians(52)
F, R, VZ = 4.8, 6.0, 1.15        # focal length, dish radius, vertex offset from the elevation axis (local +Z)
AXZ = 9.0                          # elevation-axis height


def alma_antenna():
    reset()
    B = Builder()
    white = mat("alma_white_paint", (0.86, 0.87, 0.88), 0.42, metal=0.05)
    white2 = mat("alma_white_shade", (0.78, 0.79, 0.8), 0.5, metal=0.05)
    panel = mat("alma_panel_alu", (0.8, 0.81, 0.83), 0.22, metal=0.9)
    panel2 = mat("alma_panel_alu_b", (0.74, 0.75, 0.77), 0.26, metal=0.9)
    seam = mat("alma_seam", (0.12, 0.12, 0.13), 0.6, metal=0.3)
    steel = mat("alma_steel", (0.55, 0.56, 0.58), 0.35, metal=1.0)
    dark = mat("alma_dark", (0.05, 0.05, 0.06), 0.55)
    conc = mat("alma_concrete", (0.44, 0.42, 0.39), 0.95)
    red = mat("alma_warning_red", (0.55, 0.04, 0.03), 0.5)

    # ---------- ground: concrete pad + three docking pads ----------
    B.cyl(conc, (0, 0, 0.15), 4.6, 0.3, 8, smooth=False)
    for k in range(3):
        a = k * math.tau / 3 + 0.5
        B.box(conc, (math.cos(a) * 3.3, math.sin(a) * 3.3, 0.38), (1.1, 1.1, 0.16), rot_z=a)
        B.box(steel, (math.cos(a) * 3.3, math.sin(a) * 3.3, 0.5), (0.7, 0.7, 0.08), rot_z=a)
    # ---------- azimuth pedestal ----------
    B.cyl(white, (0, 0, 0.3 + 2.6), 2.05, 5.2, 48, r2=1.75)
    B.cyl(white2, (0, 0, 0.55), 2.25, 0.5, 48)
    B.torus(steel, (0, 0, 5.55), 1.85, 0.12, 64, 10)
    B.cyl(dark, (0, 0, 5.6), 1.9, 0.18, 48)
    B.box(white2, (1.95, 0, 2.2), (0.25, 1.2, 1.9))           # access door panel
    B.box(dark, (2.08, 0, 2.2), (0.04, 0.9, 1.6))
    for z in (1.2, 3.2, 4.6):                                   # stair handrail hints
        B.box(red, (0, -1.98 + 0.05 * (z / 5), z), (0.6, 0.06, 0.06))
    # ---------- yoke ----------
    B.box(white, (0, 0, 6.05), (5.6, 3.0, 0.8))
    for sx in (-1, 1):
        B.box(white, (sx * 2.45, 0, 7.4), (0.75, 1.9, 2.9))
        B.box(white2, (sx * 2.45, 0, 8.95), (0.95, 2.1, 0.9))
        B.cyl(steel, (sx * 2.95, 0, AXZ), 0.55, 0.3, 32, rot=Matrix.Rotation(math.pi / 2, 4, "Y"))   # elevation bearing caps
        B.cyl(dark, (sx * 3.12, 0, AXZ), 0.35, 0.08, 24, rot=Matrix.Rotation(math.pi / 2, 4, "Y"))
    # ---------- tilting assembly (built with the dish axis = local +Z, origin on the elevation axis) ----------
    M = Matrix.Translation((0, 0, AXZ)) @ Matrix.Rotation(-(math.pi / 2 - EL), 4, "X")
    T = lambda p: tuple(M @ Vector(p))
    rot = M.to_3x3().to_4x4()
    # receiver cabin
    B.box(white, T((0, 0, -0.55)), (3.3, 3.1, 3.2), rot=rot @ Matrix.Identity(4))
    B.box(white2, T((0, 0, -2.2)), (2.6, 2.4, 0.3), rot=rot)
    B.box(dark, T((1.66, 0.6, -0.4)), (0.04, 0.9, 1.3), rot=rot)
    B.cyl(steel, T((0, 0, 0)), 0.42, 4.6, 24, rot=rot @ Matrix.Rotation(math.pi / 2, 4, "Y"))   # elevation shaft
    # dish surface: polished panels in 7 rings, alternating tones + thin seams
    NR, NS = 7, 48
    zf = lambda r: VZ + r * r / (4 * F)
    rings = [0.75 + (R - 0.75) * i / NR for i in range(NR + 1)]
    for i in range(NR):
        r0, r1 = rings[i], rings[i + 1]
        nseg = NS if i > 2 else NS // 2
        for s in range(nseg):
            a0, a1 = math.tau * s / nseg, math.tau * (s + 1) / nseg
            g = 0.006  # tiny gap so seams read
            pts = []
            for (r, a) in ((r0 + g, a0 + g / r0), (r0 + g, a1 - g / r0), (r1 - g, a1 - g / r1), (r1 - g, a0 + g / r1)):
                pts.append(T((r * math.cos(a), r * math.sin(a), zf(r))))
            B.poly(panel if (i + s) % 2 else panel2, (pts, [(0, 1, 2, 3)]))
    # seam/backing layer just behind the panels (shows through the gaps)
    ns = 96
    ringsF = [0.7 + (R - 0.7) * i / 24 for i in range(25)]
    V, Fc = [], []
    for i, r in enumerate(ringsF):
        for s in range(ns):
            a = math.tau * s / ns
            V.append(T((r * math.cos(a), r * math.sin(a), zf(r) - 0.03)))
    for i in range(len(ringsF) - 1):
        for s in range(ns):
            n = (s + 1) % ns
            Fc.append((i * ns + s, i * ns + n, (i + 1) * ns + n, (i + 1) * ns + s))
    B.poly(seam, (V, Fc))
    # white backing shell (deeper paraboloid meeting the rim)
    zb = lambda r: VZ - 0.55 + r * r / (4 * 3.75)
    V, Fc = [], []
    ringsB = [0.9 + (R + 0.05 - 0.9) * i / 20 for i in range(21)]
    for r in ringsB:
        for s in range(ns):
            a = math.tau * s / ns
            V.append(T((r * math.cos(a), r * math.sin(a), min(zb(r), zf(R) - 0.02))))
    for i in range(len(ringsB) - 1):
        for s in range(ns):
            n = (s + 1) % ns
            Fc.append((i * ns + s, (i + 1) * ns + s, (i + 1) * ns + n, i * ns + n))
    B.poly(white, (V, Fc))
    # radial ribs on the back
    for k in range(16):
        a = math.tau * k / 16
        prev = None
        for j in range(9):
            r = 1.0 + (R - 1.0) * j / 8
            p = T((r * math.cos(a), r * math.sin(a), zb(r) - 0.12))
            if prev:
                strut(B, white2, prev, p, 0.07, 6)
            prev = p
    # rim
    B.torus(white, T((0, 0, zf(R) + 0.02)), R + 0.02, 0.07, 128, 8, rot=rot)
    # central hub cone + feed horn opening
    B.cyl(white, T((0, 0, VZ + 0.2)), 0.72, 0.5, 32, rot=rot, r2=0.55)
    B.cyl(dark, T((0, 0, VZ + 0.47)), 0.42, 0.04, 32, rot=rot)
    # quadrupod + subreflector at the focus
    apex = (0, 0, VZ + F - 0.35)
    for k in range(4):
        a = math.tau * k / 4 + math.pi / 4
        rr = 4.0
        strut(B, white, T((rr * math.cos(a), rr * math.sin(a), zf(rr) + 0.05)), T((0.32 * math.cos(a), 0.32 * math.sin(a), apex[2] - 0.1)), 0.09, 10)
    B.cyl(white, T(apex), 0.375, 0.32, 40, rot=rot, r2=0.42)
    B.cyl(steel, T((0, 0, apex[2] - 0.18)), 0.36, 0.04, 40, rot=rot)
    B.cyl(white2, T((0, 0, apex[2] + 0.28)), 0.18, 0.3, 20, rot=rot, r2=0.1)
    B.finish("alma_")
    export(f"{OUT}/mira_alma_antenna.glb")


if __name__ == "__main__":
    alma_antenna()
