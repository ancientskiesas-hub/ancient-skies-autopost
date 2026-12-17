"""Europa Clipper (Dec 16 Short): detailed spacecraft model, metres, Z up (exported Y up).
- tall propulsion module (white MLI cylinder) with the gold-MLI electronics vault and instruments
- 3 m high-gain dish on top, two low/medium-gain antennas
- two 14.2 m solar wings (5 panels each, ~4.1 m wide), real span ~30.5 m (100 ft)
- REASON radar antennas (long thin dipoles along the wings), 8.5 m magnetometer boom, engine nozzles underneath
Run: cd studio && python3 blender_clipper.py assets
"""
import bpy, math, sys
from mathutils import Vector
from blender_assets import Builder, mat, reset, export, OUT
from blender_quasar import strut, grid_panel, rotX, rotY, rotZ


def clipper():
    reset()
    B = Builder()
    gold = mat("ec_gold_mli", (0.95, 0.68, 0.25), 0.28, metal=1.0)
    white = mat("ec_white_mli", (0.9, 0.9, 0.88), 0.5)
    silver = mat("ec_silver_mli", (0.82, 0.83, 0.86), 0.25, metal=1.0)
    alu = mat("ec_alu", (0.72, 0.73, 0.76), 0.3, metal=1.0)
    dark = mat("ec_dark", (0.05, 0.05, 0.06), 0.55)
    cell = mat("ec_solar_cell", (0.03, 0.05, 0.16), 0.15, metal=0.6)
    grid = mat("ec_grid", (0.6, 0.62, 0.66), 0.3, metal=0.9)
    dish = mat("ec_dish", (0.93, 0.93, 0.9), 0.4)
    # --- propulsion module: tall cylinder wrapped in white MLI with gold bands
    H, R = 3.2, 0.78
    B.cyl(white, (0, 0, 0), R, H, 48)
    grid_panel(B, white, Vector((-R - 0.012, -R, -H / 2)), (0, 2 * R, 0), (0, 0, H), 30, 40, amp=0.015, seed=3, freq=7.0, flat=False)
    for z in (-H / 2 + 0.25, H / 2 - 0.25):
        B.cyl(gold, (0, 0, z), R + 0.02, 0.18, 48)
    # --- electronics vault: gold-MLI box on the side, radiator panels
    B.box(alu, (0, -R - 0.55, 0.3), (1.5, 1.1, 1.6))
    o = Vector((-0.75, -R - 1.11, -0.5))
    grid_panel(B, gold, o, (1.5, 0, 0), (0, 0, 1.6), 50, 50, amp=0.02, seed=7, freq=6.5, flat=False)
    for side in (-1, 1):
        grid_panel(B, gold, Vector((side * 0.76, -R - 1.1, -0.5)), (0, 1.1, 0), (0, 0, 1.6), 30, 40, amp=0.02, seed=9 + side, freq=6.0, flat=False)
    rad = mat("ec_radiator", (0.86, 0.87, 0.9), 0.18, metal=0.85)
    B.box(rad, (0, R + 0.06, 0.2), (1.2, 0.04, 1.4))
    for i in range(10):
        B.box(alu, (-0.55 + i * 0.122, R + 0.1, 0.2), (0.025, 0.04, 1.4))
    # instrument deck: cameras / spectrometers (boxes with dark apertures) pointing -X (nadir side)
    for k, (z, w) in enumerate(((0.9, 0.45), (0.35, 0.35), (-0.2, 0.5))):
        B.box(silver, (-R - 0.22, -0.2 + 0.25 * k, z), (0.45, w, 0.35))
        B.cyl(dark, (-R - 0.48, -0.2 + 0.25 * k, z), 0.09, 0.08, 20, rot=rotY(math.pi / 2))
        B.cyl(white, (-R - 0.6, -0.2 + 0.25 * k, z), 0.1, 0.25, 20, rot=rotY(math.pi / 2), r2=0.15)
    # --- 3 m high-gain dish on top, feed tripod, medium-gain horns
    top = H / 2
    B.cyl(alu, (0, 0, top + 0.2), 0.35, 0.4, 32)
    B.cyl(dish, (0, 0, top + 0.55), 0.35, 0.35, 64, r2=1.5)
    B.cyl(dish, (0, 0, top + 0.73), 1.5, 0.03, 64)
    B.torus(alu, (0, 0, top + 0.74), 1.5, 0.025, 96, 8)
    for a in range(3):
        ang = a * math.tau / 3
        strut(B, alu, (1.35 * math.cos(ang), 1.35 * math.sin(ang), top + 0.74), (0, 0, top + 1.5), 0.02)
    B.cyl(white, (0, 0, top + 1.55), 0.12, 0.2, 20)
    for y in (-0.55, 0.55):
        B.cyl(silver, (0.55, y, top + 0.15), 0.12, 0.3, 20, r2=0.18)
    # --- bottom: engine cluster
    B.cyl(alu, (0, 0, -H / 2 - 0.15), 0.6, 0.3, 40)
    for a in range(4):
        ang = a * math.tau / 4 + math.pi / 4
        B.cyl(dark, (0.35 * math.cos(ang), 0.35 * math.sin(ang), -H / 2 - 0.45), 0.08, 0.35, 20, r2=0.16)
    # --- two solar wings along +/-Y: yoke + 5 panels each (2.84 m x 4.1 m), total span ~30.5 m
    PW, PL = 4.1, 2.8
    for side in (-1, 1):
        y0 = side * R
        strut(B, alu, (0, y0, 0.0), (0, y0 + side * 1.0, 0.0), 0.08)
        B.cyl(alu, (0, y0 + side * 0.9, 0.0), 0.16, 0.3, 24, rot=rotX(math.pi / 2))
        for p in range(5):
            ya = y0 + side * (1.05 + p * (PL + 0.06))
            yA = ya if side > 0 else ya - PL
            o = Vector((-PW / 2, yA, -0.0))
            B.box(grid, tuple(o + Vector((PW / 2, PL / 2, -0.006))), (PW, PL, 0.012))
            nx, ny = 14, 10
            for i in range(nx):
                for j in range(ny):
                    B.box(cell, tuple(o + Vector(((i + 0.5) * PW / nx, (j + 0.5) * PL / ny, 0.005))), (PW / nx - 0.03, PL / ny - 0.03, 0.008))
            for e in (0, PW):
                strut(B, alu, tuple(o + Vector((e, 0, 0.01))), tuple(o + Vector((e, PL, 0.01))), 0.03, 6)
            for e in (0, PL):
                strut(B, alu, tuple(o + Vector((0, e, 0.01))), tuple(o + Vector((PW, e, 0.01))), 0.03, 6)
            grid_panel(B, white, o + Vector((PW, 0, -0.035)), (-PW, 0, 0), (0, PL, 0), 2, 2, flat=True)
        # REASON radar: two long thin antennas along each wing's edges
        for x in (-PW / 2 - 0.25, PW / 2 + 0.25):
            strut(B, white, (x, y0 + side * 1.0, 0.0), (x, y0 + side * 15.4, 0.0), 0.035, 8)
            strut(B, alu, (x, y0 + side * 1.0, 0.0), (x * 0.4, y0 + side * 1.0, 0.0), 0.03, 6)
    # --- magnetometer boom (folding lattice), 8.5 m along -Z/+X diagonal from the base
    b0 = Vector((0.5, 0.0, -H / 2 + 0.2)); d = Vector((1, 0, -0.25)).normalized()
    for i in range(3):
        off = rotZ(i * math.tau / 3).to_3x3() @ Vector((0, 0.08, 0))
        off = Vector((0, off.y, off.x))
        strut(B, alu, tuple(b0 + off), tuple(b0 + d * 8.5 + off), 0.012, 6)
    for k in range(18):
        p = b0 + d * (k * 8.5 / 17)
        B.torus(alu, tuple(p), 0.09, 0.008, 12, 4, rot=rotY(math.pi / 2 + math.atan2(0.25, 1)))
    B.box(white, tuple(b0 + d * 8.6), (0.2, 0.2, 0.2))
    B.box(white, tuple(b0 + d * 5.0), (0.15, 0.15, 0.15))
    B.finish("clipper_")
    export(f"{OUT}/europa_clipper.glb")


if __name__ == "__main__":
    clipper()
