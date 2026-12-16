"""Hubble-flags Short props (Dec 16, 2026).
  hst.glb        : Hubble Space Telescope — 13.2 m light-shield tube with MLI foil panels, aperture door (open),
                   equipment section bays, aft shroud, two rigid solar arrays (7.1 x 2.45 m) on their masts,
                   two high-gain antenna dishes on booms, handrails, magnetometers. Long axis = +Y (aperture at +Y).
  lro.glb        : Lunar Reconnaissance Orbiter — gold/black MLI bus, instrument deck (LROC narrow-angle cameras
                   pointing -Z = nadir), 3-panel solar array on a boom, high-gain dish on its boom.
  apollo_flag.glb: Apollo flag kit — aluminium pole + horizontal crossbar (node "pole"), separate cloth mesh with
                   rippled folds and UVs (node "cloth", texture applied in three.js), 1.5 x 0.9 m.
Run: cd studio && python3 blender_hubble.py assets
"""
import bpy, math, random
from mathutils import Vector, Matrix
from blender_assets import Builder, mat, reset, export, OUT


def tube(B, m, a, b, r, seg=10):
    a, b = Vector(a), Vector(b); d = b - a
    q = Vector((0, 0, 1)).rotation_difference(d.normalized())
    B.cyl(m, tuple((a + b) / 2), r, d.length, seg, rot=q.to_matrix().to_4x4())


RY = Matrix.Rotation(-math.pi / 2, 4, "X")   # cylinder along +Y


def hst():
    reset()
    foil = mat("hst_foil", (0.82, 0.83, 0.85), 0.22, metal=1.0)
    foil2 = mat("hst_foil_panel", (0.74, 0.75, 0.77), 0.3, metal=1.0)
    seam = mat("hst_seam", (0.35, 0.36, 0.38), 0.5, metal=0.6)
    white = mat("hst_white", (0.88, 0.88, 0.86), 0.45)
    dark = mat("hst_dark", (0.03, 0.03, 0.035), 0.6)
    cell = mat("hst_solar_cell", (0.05, 0.07, 0.16), 0.15, metal=0.6)
    gold = mat("hst_gold", (1.0, 0.72, 0.3), 0.3, metal=1.0)
    grey = mat("hst_grey", (0.5, 0.51, 0.53), 0.4, metal=0.7)
    B = Builder()
    # light shield + forward shell (radius 1.55 m), equipment section (radius 2.1 m), aft shroud
    B.cyl(foil, (0, 5.2, 0), 1.55, 7.2, 64, rot=RY)
    B.cyl(foil, (0, 0.6, 0), 1.6, 2.0, 64, rot=RY)
    B.cyl(foil2, (0, -1.6, 0), 2.1, 2.4, 10, rot=RY, smooth=False)          # 10-sided equipment section
    B.cyl(foil, (0, -4.2, 0), 2.1, 2.8, 64, rot=RY)                          # aft shroud
    B.cyl(dark, (0, -5.66, 0), 1.9, 0.1, 64, rot=RY)
    for k in range(10):                                                        # equipment bay doors
        a = (k + 0.5) / 10 * math.tau
        n = Vector((math.cos(a), 0, math.sin(a)))
        rot = Matrix.Rotation(-a + math.pi / 2, 4, "Y")
        B.box(foil, tuple(n * 2.06 + Vector((0, -1.6, 0))), (1.05, 2.1, 0.05), rot=rot @ Matrix.Rotation(0, 4, "X"))
        for dy in (-0.7, 0.0, 0.7):
            B.box(grey, tuple(n * 2.1 + Vector((0, -1.6 + dy, 0))), (0.25, 0.04, 0.04), rot=rot)
    for y in (2.0, 3.6, 5.2, 6.8, 8.4):                                       # shell seams / MLI panel joins
        B.torus(seam, (0, y, 0), 1.56, 0.025, 96, 4, rot=RY)
    for k in range(16):
        a = k / 16 * math.tau
        B.box(seam, (math.cos(a) * 1.56, 5.2, math.sin(a) * 1.56), (0.03, 7.2, 0.03))
    for k in range(6):                                                         # handrails
        a = k / 6 * math.tau + 0.3
        p0 = Vector((math.cos(a) * 1.68, 1.8, math.sin(a) * 1.68)); p1 = Vector((math.cos(a) * 1.68, 8.4, math.sin(a) * 1.68))
        tube(B, gold, p0, p1, 0.03, 6)
        for y in (2.0, 4.0, 6.0, 8.2):
            tube(B, gold, (math.cos(a) * 1.56, y, math.sin(a) * 1.56), (math.cos(a) * 1.68, y, math.sin(a) * 1.68), 0.025, 6)
    B.cyl(dark, (0, 8.75, 0), 1.45, 0.02, 64, rot=RY)                         # dark interior at the aperture
    # aperture door: hinged at the top, open ~100 degrees
    door = Builder()
    door.cyl(foil, (0, 0, 0), 1.6, 0.12, 64)
    door.cyl(seam, (0, 0, -0.07), 1.45, 0.02, 64)
    for k in range(4):
        door.box(grey, (0, -0.9 + k * 0.6, 0.09), (2.4, 0.06, 0.06))
    hinge = Matrix.Translation((0, 8.85, 1.6)) @ Matrix.Rotation(math.radians(-10), 4, "X") @ Matrix.Translation((0, 0, 1.6))
    dobj = door.finish("door_")
    # solar arrays (rigid SA3), masts at the equipment section, wings along +-X
    for sx in (-1, 1):
        tube(B, grey, (sx * 2.1, -0.3, 0), (sx * 2.9, -0.3, 0), 0.08, 12)
        B.cyl(grey, (sx * 2.95, -0.3, 0), 0.22, 0.3, 16, rot=Matrix.Rotation(math.pi / 2, 4, "Y"))
        for side in (-1, 1):
            cx = sx * 2.95; cy = -0.3 + side * 3.8
            B.box(grey, (cx, cy, 0), (0.12, 7.1, 0.12))
            B.box(cell, (cx, cy, 0.02), (2.45, 7.1, 0.04))
            B.box(grey, (cx, cy, -0.02), (2.5, 7.15, 0.03))
            for k in range(10):
                B.box(seam, (cx, cy - 3.2 + k * 0.71, 0.045), (2.45, 0.02, 0.01))
            for k in range(4):
                B.box(seam, (cx - 0.9 + k * 0.6, cy, 0.045), (0.015, 7.1, 0.01))
    # high-gain antennas on booms (top and bottom)
    for sz in (-1, 1):
        p0 = Vector((0, 0.4, sz * 1.6)); p1 = Vector((0, 0.4, sz * 4.4))
        tube(B, white, p0, p1, 0.07, 10)
        cen = p1 + Vector((0, 0, sz * 0.2))
        dv, df = [], []
        NR, NA = 6, 40
        for i in range(NR + 1):
            r = 0.65 * i / NR
            for j in range(NA):
                a = j / NA * math.tau
                dv.append((cen.x + r * math.cos(a), cen.y + r * math.sin(a), cen.z + sz * (r * r * 0.5)))
        for i in range(NR):
            for j in range(NA):
                k, n = i * NA + j, i * NA + (j + 1) % NA
                df.append((k, n, n + NA, k + NA) if sz > 0 else (k, k + NA, n + NA, n))
        B._add(white, dv, df, True)
        B._add(white, [tuple(Vector(p) - Vector((0, 0, sz * 0.03))) for p in dv], [tuple(reversed(f)) for f in df], True)
        tube(B, grey, cen, cen + Vector((0, 0, sz * 0.45)), 0.03, 6)
    # magnetometers + sun sensors near the front
    for sx in (-1, 1):
        B.box(grey, (sx * 1.0, 8.6, 1.4), (0.25, 0.25, 0.25))
    base = B.finish("hst_")
    root = bpy.data.objects.new("hst", None); bpy.context.collection.objects.link(root)
    for o in base: o.parent = root
    de = bpy.data.objects.new("door", None); bpy.context.collection.objects.link(de); de.parent = root
    de.location = (0, 8.85, 1.6); de.rotation_euler = (math.radians(-100), 0, 0)
    for o in dobj:
        o.parent = de; o.location = (0, 0, -1.6)
        o.rotation_euler = (math.pi / 2, 0, 0)
    export(f"{OUT}/hst.glb")


def lro():
    reset()
    gold = mat("lro_gold", (1.0, 0.7, 0.28), 0.3, metal=1.0)
    black = mat("lro_black_mli", (0.05, 0.05, 0.055), 0.55, metal=0.3)
    silver = mat("lro_silver", (0.8, 0.81, 0.83), 0.25, metal=1.0)
    white = mat("lro_white", (0.88, 0.88, 0.86), 0.45)
    cell = mat("lro_solar_cell", (0.05, 0.07, 0.17), 0.15, metal=0.6)
    grey = mat("lro_grey", (0.5, 0.5, 0.52), 0.4, metal=0.7)
    dark = mat("lro_lens", (0.02, 0.02, 0.025), 0.1, metal=0.5)
    B = Builder()
    B.box(gold, (0, 0, 0), (1.9, 1.9, 2.6))                         # propulsion module
    B.box(black, (0, 0, 1.55), (2.0, 2.0, 0.5))                     # avionics deck
    B.box(silver, (0, 0, -1.4), (1.7, 1.7, 0.2))                    # instrument module plate (nadir side -Z)
    for i, (x, y) in enumerate([(-0.5, -0.4), (-0.2, -0.4), (0.4, 0.3), (0.5, -0.5), (-0.5, 0.45)]):
        B.cyl(white if i < 2 else grey, (x, y, -1.75), 0.14 if i < 2 else 0.18, 0.5, 24)   # LROC NACs + other instruments
        B.cyl(dark, (x, y, -2.01), 0.11 if i < 2 else 0.14, 0.02, 24)
    for k in range(4):
        B.box(grey, (0, -0.96, -0.9 + k * 0.6), (1.7, 0.04, 0.05))
    B.cyl(grey, (0, 0, 1.95), 0.35, 0.3, 24)                        # thruster / tank dome
    # solar array boom (+X) with 3 panels
    tube(B, grey, (0.95, 0, 1.2), (2.6, 0, 1.6), 0.06, 10)
    for k in range(3):
        cx = 3.4 + k * 1.75
        B.box(cell, (cx, 0, 1.6), (1.7, 3.2, 0.04))
        B.box(grey, (cx, 0, 1.57), (1.72, 3.22, 0.02))
        for j in range(6):
            B.box(grey, (cx, -1.35 + j * 0.54, 1.625), (1.7, 0.015, 0.01))
    # high-gain antenna boom (-X)
    tube(B, grey, (-0.95, 0, 1.3), (-2.6, 0, 2.6), 0.05, 10)
    cen = Vector((-2.6, 0, 2.95)); dv, df = [], []
    for i in range(7):
        r = 0.45 * i / 6
        for j in range(32):
            a = j / 32 * math.tau
            dv.append((cen.x + r * math.cos(a), cen.y + r * math.sin(a), cen.z + r * r * 0.7))
    for i in range(6):
        for j in range(32):
            k, n = i * 32 + j, i * 32 + (j + 1) % 32
            df.append((k, n, n + 32, k + 32))
    B._add(white, dv, df, True); B._add(white, [tuple(Vector(p) - Vector((0, 0, 0.02))) for p in dv], [tuple(reversed(f)) for f in df], True)
    o = B.finish("lro_")
    root = bpy.data.objects.new("lro", None); bpy.context.collection.objects.link(root)
    for x in o: x.parent = root
    export(f"{OUT}/lro.glb")


def flag():
    reset()
    alu = mat("flag_pole_alu", (0.82, 0.82, 0.84), 0.28, metal=1.0)
    cloth = mat("flag_cloth", (1, 1, 1), 0.85)
    P = Builder()
    P.cyl(alu, (0, 0, 0.95), 0.016, 2.2, 16)                       # pole, ~0.25 m pushed into the ground
    P.cyl(alu, (0.75, 0, 1.92), 0.012, 1.5, 12, rot=Matrix.Rotation(math.pi / 2, 4, "Y"))   # crossbar
    P.cyl(alu, (0, 0, 1.93), 0.022, 0.06, 12)
    pole = P.finish("pole_")
    # cloth: 1.5 x 0.9 m, hangs from the crossbar with ripples, UV 0..1
    NX, NZ = 60, 36
    v, f, uv = [], [], []
    for j in range(NZ + 1):
        for i in range(NX + 1):
            u, w = i / NX, j / NZ
            x = 0.02 + u * 1.48; z = 1.9 - w * 0.9
            y = 0.035 * math.sin(u * math.tau * 3.2 + 0.4) * (0.3 + 0.7 * w) + 0.02 * math.sin(u * 23) * w
            v.append((x, y, z)); uv.append((u, 1 - w))
    for j in range(NZ):
        for i in range(NX):
            k = j * (NX + 1) + i
            f.append((k, k + NX + 1, k + NX + 2, k + 1))
    me = bpy.data.meshes.new("cloth"); me.from_pydata(v, [], f); me.update()
    me.uv_layers.new(name="UVMap")
    for poly in me.polygons:
        poly.use_smooth = True
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            me.uv_layers[0].data[li].uv = uv[vi]
    co = bpy.data.objects.new("cloth", me); co.data.materials.append(cloth); bpy.context.collection.objects.link(co)
    root = bpy.data.objects.new("apollo_flag", None); bpy.context.collection.objects.link(root)
    pe = bpy.data.objects.new("pole", None); bpy.context.collection.objects.link(pe); pe.parent = root
    for o in pole: o.parent = pe
    co.parent = pe
    export(f"{OUT}/apollo_flag.glb")


if __name__ == "__main__":
    hst(); lro(); flag()
