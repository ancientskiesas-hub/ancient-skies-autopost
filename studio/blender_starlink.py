"""Starlink Short prop: a Starlink V2-mini-style satellite. Flat dark chassis with phased-array antenna tiles on the
Earth-facing side, two long solar wings on a hinge boom, laser-link terminals, krypton/argon Hall thruster.
Run: cd studio && python3 blender_starlink.py assets
Units: metres, Z up in Blender (exported Y up). Earth-facing side = -Z.
"""
import bpy, math
from mathutils import Vector
from blender_assets import Builder, mat, reset, export, OUT
from blender_quasar import strut, grid_panel, rotX, rotY


def starlink():
    reset()
    B = Builder()
    body = mat("sl_body", (0.08, 0.085, 0.095), 0.4, metal=0.6)
    tile = mat("sl_antenna_tile", (0.82, 0.82, 0.84), 0.45, metal=0.2)
    alu = mat("sl_alu", (0.72, 0.73, 0.76), 0.3, metal=1.0)
    cell = mat("sl_solar_cell", (0.03, 0.05, 0.15), 0.14, metal=0.6)
    grid = mat("sl_cell_grid", (0.6, 0.62, 0.66), 0.3, metal=0.9)
    black = mat("sl_black", (0.02, 0.02, 0.025), 0.6)
    gold = mat("sl_gold_mli", (0.9, 0.65, 0.26), 0.3, metal=1.0)
    L, Wd, Hh = 4.1, 2.7, 0.35
    B.box(body, (0, 0, 0), (L, Wd, Hh))
    # Earth-facing phased-array tiles (white squares) + feeds
    for i in range(6):
        for j in range(4):
            B.box(tile, (-L / 2 + 0.38 + i * 0.67, -Wd / 2 + 0.38 + j * 0.65, -Hh / 2 - 0.02), (0.55, 0.55, 0.03))
    # top deck: gold MLI patches, laser terminals, star trackers
    B.box(gold, (0.6, 0.0, Hh / 2 + 0.01), (1.6, 1.6, 0.02))
    for x, y in ((-1.6, 0.9), (-1.6, -0.9), (1.6, 0.9), (1.6, -0.9)):
        B.cyl(alu, (x, y, Hh / 2 + 0.18), 0.17, 0.32, 24)
        B.sphere(black, (x, y, Hh / 2 + 0.36), 0.12, 16, 10)
    B.cyl(alu, (-L / 2 - 0.15, 0, 0), 0.12, 0.3, 16, rot=rotY(math.pi / 2), r2=0.18)  # thruster
    # boom + two long solar wings (along +X off the end)
    strut(B, alu, (L / 2, 0, 0.05), (L / 2 + 0.9, 0, 0.05), 0.07, 10)
    for k, (x0, w) in enumerate(((L / 2 + 0.9, 6.6), (L / 2 + 7.6, 6.6))):
        o = Vector((x0, -1.45, 0.06))
        grid_panel(B, cell, o, (w, 0, 0), (0, 2.9, 0), 22, 10, flat=True)
        for i in range(12):
            p = o + Vector((w * i / 11, 0, 0.01)); strut(B, grid, tuple(p), tuple(p + Vector((0, 2.9, 0))), 0.012, 4)
        strut(B, alu, tuple(o), tuple(o + Vector((w, 0, 0))), 0.035, 6)
        strut(B, alu, tuple(o + Vector((0, 2.9, 0))), tuple(o + Vector((w, 2.9, 0))), 0.035, 6)
        grid_panel(B, mat("sl_wing_back", (0.75, 0.75, 0.78), 0.5), o + Vector((w, 0, -0.03)), (-w, 0, 0), (0, 2.9, 0), 2, 2, flat=True)
    B.finish("starlink_")
    export(f"{OUT}/starlink.glb")


if __name__ == "__main__":
    starlink()
