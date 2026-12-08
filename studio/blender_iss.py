"""ISS solar-wing Short prop: the International Space Station with the 2021-2026 roll-out solar array upgrade.
Integrated truss (open lattice box beam ~109 m), four pairs of the original gold-bronze solar array wings
(each wing two blankets on a central mast), eight IROSA roll-out arrays mounted above the old wings at an angle,
white radiators, the pressurized modules (Zarya, Zvezda, Unity, Destiny, Harmony, Columbus, Kibo, Tranquility),
plus a separate stand-alone IROSA prop (half-rolled, for the unrolling shot).
Run: cd studio && python3 blender_iss.py assets
Units: metres, Z up in Blender (exported Y up). Station: truss along X, modules along Y (velocity), Z = zenith.
"""
import bpy, math, sys
from mathutils import Vector, Matrix, noise
from blender_assets import Builder, mat, reset, export, OUT, MATS
from blender_quasar import strut, grid_panel, rotX, rotY, rotZ


def mats():
    return dict(
        cell=mat("iss_solar_cell", (0.32, 0.18, 0.06), 0.22, metal=0.7),       # the old arrays read bronze/gold
        cellb=mat("iss_solar_cell_blue", (0.03, 0.05, 0.16), 0.14, metal=0.6),  # IROSA cells
        grid=mat("iss_cell_grid", (0.65, 0.66, 0.7), 0.3, metal=0.9),
        white=mat("iss_white", (0.86, 0.86, 0.87), 0.5),
        mli=mat("iss_silver_mli", (0.78, 0.78, 0.81), 0.28, metal=1.0),
        mod=mat("iss_module_white", (0.82, 0.82, 0.8), 0.55),
        grey=mat("iss_grey", (0.48, 0.49, 0.51), 0.45, metal=0.4),
        dark=mat("iss_dark", (0.06, 0.06, 0.07), 0.5, metal=0.5),
        rad=mat("iss_radiator", (0.93, 0.93, 0.95), 0.2, metal=0.2),
        gold=mat("iss_gold_mli", (0.9, 0.65, 0.26), 0.3, metal=1.0),
    )


def truss_beam(B, M, x0, x1, w=4.6, h=4.6, bay=5.0):
    """Open lattice box beam along X from x0 to x1."""
    n = max(1, int(abs(x1 - x0) / bay))
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        for (y, z) in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)):
            pass
        sq = [(x, -w / 2, -h / 2), (x, w / 2, -h / 2), (x, w / 2, h / 2), (x, -w / 2, h / 2)]
        for k in range(4):
            strut(B, M["grey"], sq[k], sq[(k + 1) % 4], 0.12, 6)
        if i < n:
            xn = x0 + (x1 - x0) * (i + 1) / n
            sqn = [(xn, -w / 2, -h / 2), (xn, w / 2, -h / 2), (xn, w / 2, h / 2), (xn, -w / 2, h / 2)]
            for k in range(4):
                strut(B, M["grey"], sq[k], sqn[k], 0.16, 6)
                strut(B, M["grey"], sq[k], sqn[(k + 1) % 4], 0.08, 5)
    # equipment boxes along the beam
    for i in range(int(abs(x1 - x0) / 7)):
        x = x0 + (x1 - x0) * (i + 0.5) / max(1, int(abs(x1 - x0) / 7))
        B.box(M["mli"] if i % 2 else M["white"], (x, 0, -h / 2 - 0.6), (3.0, 2.2, 1.0))


def old_wing(B, M, base, direction, length=34.0, width=4.6, gap=1.2):
    """One original solar array wing: two blankets either side of a mast, extending along `direction`."""
    base, d = Vector(base), Vector(direction).normalized()
    side = d.cross(Vector((0, 0, 1)))
    if side.length < 0.1:
        side = d.cross(Vector((0, 1, 0)))
    side.normalize()
    strut(B, M["grey"], tuple(base), tuple(base + d * length), 0.18, 8)  # mast
    for s in (-1, 1):
        o = base + side * s * gap / 2 + d * 1.0
        if s < 0:
            o = o - side * width
        grid_panel(B, M["cell"], o, d * (length - 1.5), side * width, 40, 4, flat=True)
        for k in range(17):  # panel fold lines
            p = o + d * (length - 1.5) * k / 16
            strut(B, M["grid"], tuple(p), tuple(p + side * width), 0.03, 4)
        strut(B, M["grid"], tuple(o), tuple(o + d * (length - 1.5)), 0.04, 4)
        strut(B, M["grid"], tuple(o + side * width), tuple(o + side * width + d * (length - 1.5)), 0.04, 4)
    B.box(M["dark"], tuple(base + d * length), (1.0, 1.0, 1.0))  # tip box


def irosa(B, M, base, direction, up, length=18.3, width=6.0, rolled=1.0):
    """IROSA: long blanket between two rolled-tube booms; `rolled` 0..1 = fraction deployed."""
    base, d, u = Vector(base), Vector(direction).normalized(), Vector(up).normalized()
    side = d.cross(u).normalized()
    L = max(0.3, length * rolled)
    # end canisters (rolls) and booms
    strut(B, M["grey"], tuple(base - side * width / 2), tuple(base + side * width / 2), 0.55, 18)
    strut(B, M["grey"], tuple(base - side * width / 2 + d * L), tuple(base + side * width / 2 + d * L), 0.35 + 0.35 * (1 - rolled), 18)
    for s in (-0.5, 0.5):
        strut(B, M["white"], tuple(base + side * width * s), tuple(base + side * width * s + d * L), 0.14, 10)
    o = base - side * (width / 2 - 0.25)
    grid_panel(B, M["cellb"], o + u * 0.02, d * L, side * (width - 0.5), max(4, int(36 * rolled)), 10, flat=True)
    nb = max(2, int(24 * rolled))
    for k in range(nb + 1):
        p = o + d * L * k / nb + u * 0.04
        strut(B, M["grid"], tuple(p), tuple(p + side * (width - 0.5)), 0.025, 4)


def iss():
    reset()
    B = Builder()
    M = mats()
    # integrated truss
    truss_beam(B, M, -54, 54)
    # outboard rotary joints / photovoltaic modules at +-35 and +-50
    pv = [(-50.0, 1), (-36.0, 1), (36.0, 1), (50.0, 1)]
    for x, _ in pv:
        B.cyl(M["mli"], (x, 0, 0), 2.6, 2.4, 24, rot=rotY(math.pi / 2))
        for zs in (-1, 1):
            base = Vector((x, 0, zs * 2.5))
            old_wing(B, M, base, (0, 0, zs), length=33.0)
            # IROSA mounted above the old wing on a mast, angled ~10 deg, covering about half its length
            ib = base + Vector((0, -0.9, zs * 1.0))
            dirv = Vector((0, -0.18, zs)).normalized()
            irosa(B, M, ib + Vector((0, -0.6, 0)), dirv, Vector((0, -1, 0)), rolled=1.0)
            strut(B, M["grey"], tuple(base), tuple(ib + Vector((0, -0.6, 0))), 0.12, 6)
    # radiators (white, perpendicular to truss, pointing -Z and +Y)
    for x in (-14.0, 14.0):
        for k in range(3):
            grid_panel(B, M["rad"], (x - 1.6 + k * 0.05, -2.4, -3.0 - k * 7.2), (3.2, 0, 0), (0, 0, -7.0), 4, 8, flat=True)
            B.box(M["grid"], (x, -2.4, -3.0 - k * 7.2 - 3.5), (3.3, 0.06, 0.08))
    # pressurized modules (along Y): Destiny-Unity-Zarya-Zvezda aft (+Y), Harmony forward with Columbus/Kibo
    def module(y0, y1, r, m=None, x=0.0, z=-6.0):
        m = m or M["mod"]
        B.cyl(m, (x, (y0 + y1) / 2, z), r, abs(y1 - y0), 48, rot=rotX(math.pi / 2))
        for k in range(1, int(abs(y1 - y0) / 1.5)):
            B.torus(M["grey"], (x, y0 + (y1 - y0) * k / int(abs(y1 - y0) / 1.5), z), r + 0.02, 0.03, 48, 4, rot=rotX(math.pi / 2))
    strut(B, M["grey"], (0, 0, -2.3), (0, 0, -4.2), 0.6, 12)
    module(-4.5, 4.5, 2.1)                  # Destiny
    module(4.5, 9.5, 2.3, M["mli"])         # Unity
    module(9.5, 22.0, 2.05, M["white"])     # Zarya
    module(22.0, 35.0, 2.0, M["white"])     # Zvezda
    module(-4.5, -11.5, 2.2)                # Harmony
    module(-11.5, -17.0, 1.6, M["grey"])    # PMA + docked Dragon area
    B.cyl(M["white"], (0, -19.5, -6.0), 1.8, 4.0, 32, r2=1.2, rot=rotX(math.pi / 2))  # Dragon capsule nose
    B.cyl(M["mod"], (-6.5, -8.0, -6.0), 2.2, 7.0, 48, rot=rotY(math.pi / 2))  # Columbus
    B.cyl(M["mod"], (8.5, -8.0, -6.0), 2.2, 11.2, 48, rot=rotY(math.pi / 2))  # Kibo
    B.box(M["mli"], (15.5, -8.0, -6.0), (4.0, 4.0, 1.2))  # Kibo exposed facility
    B.cyl(M["mod"], (-5.5, 7.0, -6.0), 2.2, 6.7, 48, rot=rotY(math.pi / 2))  # Tranquility
    # Zvezda's own small solar wings
    for s in (-1, 1):
        grid_panel(B, M["cellb"], (s * 2.2, 31.0, -6.2), (s * 13.0, 0, 0), (0, 3.0, 0), 12, 3, flat=True)
        grid_panel(B, M["cellb"], (s * 2.2, 15.0, -6.2), (s * 10.5, 0, 0), (0, 3.0, 0), 10, 3, flat=True)
    B.finish("iss_")
    export(f"{OUT}/iss.glb")


def irosa_prop():
    """A single IROSA on a short mount, in several deployment states (exported as separate objects)."""
    for rolled, name in ((0.04, "irosa_rolled"), (0.5, "irosa_half"), (1.0, "irosa_full")):
        reset(); MATS.clear()
        B = Builder(); M = mats()
        irosa(B, M, (0, 0, 0), (0, 0, 1), (0, -1, 0), rolled=rolled)
        B.box(M["grey"], (0, 0, -0.6), (2.0, 1.2, 1.2))
        B.finish(name + "_")
        export(f"{OUT}/{name}.glb")


if __name__ == "__main__":
    iss()
    irosa_prop()
