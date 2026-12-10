"""Dec 9 (batch 2) Shorts props (Blender, PBR) -> GLB.
  moon_hab : pressurized Moon Base habitation module (Italy-built style) standing on a lander deck with four legs,
             MLI-wrapped barrel with ring frames, end-cone hatches, windows, radiators, handrails and a vertical solar mast.
  imap     : NASA's IMAP spacecraft (flat 16-sided deck, top solar array, side-mounted sensors, magnetometer boom).
Run: python3 blender_dec9b.py assets [names...]
"""
import bpy, bmesh, math, sys, os
from mathutils import Vector

OUT = sys.argv[1] if len(sys.argv) > 1 else "assets"
ONLY = sys.argv[2:]
os.makedirs(OUT, exist_ok=True)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mat(name, color, rough=0.5, metal=0.0, emit=None, emit_k=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = emit_k
    return m


def lathe(name, prof, seg, m, smooth=True, axis="Z"):
    bm = bmesh.new(); rings = []
    for (r, z) in prof:
        ring = []
        for s in range(seg):
            a = math.tau * s / seg
            ring.append(bm.verts.new((r * math.cos(a), r * math.sin(a), z)))
        rings.append(ring)
    for i in range(len(rings) - 1):
        for s in range(seg):
            n = (s + 1) % seg
            bm.faces.new((rings[i][s], rings[i][n], rings[i + 1][n], rings[i + 1][s]))
    if prof[0][0] > 1e-4: bm.faces.new(list(reversed(rings[0])))
    if prof[-1][0] > 1e-4: bm.faces.new(rings[-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = smooth
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    return o


def box(name, loc, size, m, rot=(0, 0, 0), bevel=0.08):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.name = name
    o.scale = size; bpy.ops.object.transform_apply(scale=True); o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new("b", "BEVEL"); b.width = min(size) * bevel; b.segments = 2
    return o


def tube(name, a, b, r, m, seg=16):
    a, b = Vector(a), Vector(b); d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=d.length, location=(a + b) / 2)
    o = bpy.context.object; o.name = name; o.rotation_mode = "QUATERNION"; o.rotation_quaternion = d.to_track_quat("Z", "Y")
    o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o


def export(path):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_apply=True)
    print("exported", path, flush=True)


def group_rotate(objs, rot):
    piv = bpy.data.objects.new("pivot", None); bpy.context.collection.objects.link(piv)
    for o in objs: o.parent = piv
    piv.rotation_euler = rot
    return piv


# ---------------------------------------------------------------- Moon habitat
def moon_hab():
    reset()
    mli = mat("mli_white", (0.86, 0.86, 0.83), rough=0.72)
    mli2 = mat("mli_beige", (0.80, 0.77, 0.70), rough=0.78)
    alu = mat("alu", (0.78, 0.79, 0.80), rough=0.28, metal=1.0)
    dark = mat("dark_metal", (0.16, 0.17, 0.19), rough=0.45, metal=0.8)
    gold = mat("gold_foil", (1.0, 0.70, 0.25), rough=0.22, metal=1.0)
    glass = mat("window_glass", (0.02, 0.03, 0.05), rough=0.04, metal=0.6)
    rad = mat("radiator", (0.93, 0.93, 0.92), rough=0.35, metal=0.1)
    cell = mat("solar_cell", (0.05, 0.08, 0.2), rough=0.18, metal=0.6)
    yellow = mat("handrail_yellow", (0.95, 0.68, 0.08), rough=0.45)
    R, L = 1.6, 6.0
    hab = []
    # barrel (axis along Z for the lathe, rotated horizontal later): cylinder + cones + hatch rings
    prof = [(0.0, -L / 2 - 1.05), (0.55, -L / 2 - 1.05), (0.6, -L / 2 - 0.95), (0.62, -L / 2 - 0.85), (1.0, -L / 2 - 0.55), (R, -L / 2 - 0.1), (R, L / 2 + 0.1),
            (1.0, L / 2 + 0.55), (0.62, L / 2 + 0.85), (0.6, L / 2 + 0.95), (0.55, L / 2 + 1.05), (0.0, L / 2 + 1.05)]
    hab.append(lathe("hab_shell", prof, 96, mli))
    # MLI blanket panels: alternating slightly raised bands + ring frames
    for i in range(7):
        z = -L / 2 + i * L / 6
        bpy.ops.mesh.primitive_torus_add(major_radius=R + 0.02, minor_radius=0.045, major_segments=96, minor_segments=8, location=(0, 0, z)); o = bpy.context.object; o.data.materials.append(alu); hab.append(o)
    for i in range(6):
        if i % 2: continue
        z0 = -L / 2 + i * L / 6
        hab.append(lathe(f"band{i}", [(R + 0.012, z0 + 0.06), (R + 0.012, z0 + L / 6 - 0.06)], 96, mli2))
    # end hatch rings (docking / berthing rings)
    for s in (-1, 1):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.6, minor_radius=0.07, major_segments=64, minor_segments=10, location=(0, 0, s * (L / 2 + 0.97))); o = bpy.context.object; o.data.materials.append(alu); hab.append(o)
        for k in range(8):
            a = math.tau * k / 8
            hab.append(box(f"latch{s}{k}", (0.62 * math.cos(a), 0.62 * math.sin(a), s * (L / 2 + 1.0)), (0.12, 0.12, 0.12), dark))
    # windows: two round ports with frames on the +X side
    for zz in (-1.2, 1.4):
        a = 0.35
        p = Vector((math.cos(a) * (R + 0.02), math.sin(a) * (R + 0.02), zz))
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.32, depth=0.12, location=p); o = bpy.context.object
        o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((math.cos(a), math.sin(a), 0)).to_track_quat("Z", "Y"); o.data.materials.append(alu); hab.append(o)
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.24, depth=0.14, location=p * 1.002); o = bpy.context.object
        o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((math.cos(a), math.sin(a), 0)).to_track_quat("Z", "Y"); o.data.materials.append(glass); hab.append(o)
    # radiator panels on the "top" (-X side once laid down they face up)
    for zz in (-1.6, 1.6):
        a = math.pi
        o = box(f"radiator{zz}", (math.cos(a) * (R + 0.08), 0, zz), (0.06, 1.6, 2.2), rad, bevel=0.2); hab.append(o)
        for j in range(9):
            hab.append(box(f"rfin{zz}{j}", (math.cos(a) * (R + 0.12), -0.72 + j * 0.18, zz), (0.03, 0.03, 2.1), alu, bevel=0))
    # handrails along the barrel
    for a in (0.9, -0.9, 2.3, -2.3):
        x, y = math.cos(a) * (R + 0.16), math.sin(a) * (R + 0.16)
        hab.append(tube(f"rail{a}", (x, y, -L / 2 + 0.3), (x, y, L / 2 - 0.3), 0.025, yellow, seg=10))
        for zz in (-L / 2 + 0.3, 0.0, L / 2 - 0.3):
            hab.append(tube(f"rs{a}{zz}", (math.cos(a) * R, math.sin(a) * R, zz), (x, y, zz), 0.02, yellow, seg=8))
    # lay the barrel horizontal (Z -> X) and lift it onto the lander deck
    piv = group_rotate(hab, (0, math.pi / 2, 0)); piv.location = (0, 0, 3.4)
    # lander deck: octagonal frame + gold-foil tanks + four legs with footpads
    deck = lathe("deck", [(0, 1.45), (2.3, 1.45), (2.4, 1.6), (2.4, 1.75), (2.3, 1.85), (0, 1.85)], 8, dark, smooth=False)
    for k in range(4):
        a = math.tau * k / 4 + math.pi / 4
        lathe(f"tank{k}", [(0, 0.35), (0.35, 0.45), (0.55, 0.7), (0.55, 1.1), (0.35, 1.35), (0, 1.45)], 32, gold).location = (1.15 * math.cos(a), 1.15 * math.sin(a), 0)
    lathe("engine_bell", [(0.15, 1.45), (0.2, 1.0), (0.45, 0.55), (0.5, 0.5)], 32, dark).location = (0, 0, 0)
    for k in range(4):
        a = math.tau * k / 4
        top = (2.1 * math.cos(a), 2.1 * math.sin(a), 1.6); foot = (3.4 * math.cos(a), 3.4 * math.sin(a), 0.12)
        tube(f"leg{k}", top, foot, 0.09, alu)
        tube(f"strut{k}", (1.6 * math.cos(a + 0.35), 1.6 * math.sin(a + 0.35), 1.5), (2.9 * math.cos(a), 2.9 * math.sin(a), 0.55), 0.05, alu)
        tube(f"strut2{k}", (1.6 * math.cos(a - 0.35), 1.6 * math.sin(a - 0.35), 1.5), (2.9 * math.cos(a), 2.9 * math.sin(a), 0.55), 0.05, alu)
        lathe(f"pad{k}", [(0, 0), (0.45, 0.0), (0.5, 0.06), (0.42, 0.14), (0.1, 0.18), (0, 0.18)], 32, gold).location = foot[0], foot[1], 0.0
    # saddle supports between deck and barrel
    for x in (-2.0, 2.0):
        box(f"saddle{x}", (x, 0, 2.0), (0.25, 1.9, 0.5), alu)
    # vertical solar mast + array (sun at the pole sits low on the horizon)
    tube("mast", (-2.6, 0, 4.8), (-2.6, 0, 9.0), 0.08, alu)
    arr = box("solar_array", (-2.6, 0, 8.0), (0.05, 2.6, 2.6), cell, bevel=0.02)
    for j in range(6):
        box(f"grid{j}", (-2.57, -1.3 + j * 0.52, 8.0), (0.02, 0.02, 2.6), alu, bevel=0)
    box("array_frame_t", (-2.6, 0, 9.3), (0.08, 2.7, 0.06), alu, bevel=0); box("array_frame_b", (-2.6, 0, 6.7), (0.08, 2.7, 0.06), alu, bevel=0)
    # antenna dish on the end
    lathe("dish", [(0, 0), (0.45, 0.12), (0.5, 0.16)], 48, rad).location = (3.2, 0, 5.4)
    tube("dish_arm", (2.6, 0, 4.6), (3.2, 0, 5.4), 0.04, alu)
    # entry ladder
    tube("ladder_l", (2.2, -1.0, 3.0), (3.6, -1.0, 0.05), 0.035, alu); tube("ladder_r", (2.2, -0.4, 3.0), (3.6, -0.4, 0.05), 0.035, alu)
    for j in range(8):
        t = (j + 0.5) / 8; x = 2.2 + 1.4 * t; z = 3.0 - 2.95 * t
        tube(f"rung{j}", (x, -1.0, z), (x, -0.4, z), 0.025, alu)
    export(os.path.join(OUT, "moon_hab.glb"))


# ---------------------------------------------------------------- IMAP spacecraft
def imap():
    reset()
    mli = mat("mli_black", (0.06, 0.06, 0.07), rough=0.55, metal=0.2)
    gold = mat("gold_mli", (1.0, 0.72, 0.28), rough=0.25, metal=1.0)
    silver = mat("silver_mli", (0.85, 0.86, 0.88), rough=0.2, metal=1.0)
    alu = mat("alu", (0.75, 0.76, 0.78), rough=0.3, metal=1.0)
    white = mat("white_paint", (0.88, 0.88, 0.86), rough=0.5)
    cell = mat("solar_cell", (0.04, 0.07, 0.18), rough=0.15, metal=0.6)
    dark = mat("dark", (0.1, 0.1, 0.11), rough=0.5, metal=0.5)
    # 16-sided deck drum, ~2.4 m across, 0.9 m tall
    lathe("drum", [(0, 0), (1.2, 0), (1.2, 0.9), (0, 0.9)], 16, gold, smooth=False)
    lathe("drum_lip_b", [(1.18, -0.03), (1.24, -0.03), (1.24, 0.04), (1.18, 0.04)], 16, alu, smooth=False)
    lathe("drum_lip_t", [(1.18, 0.86), (1.24, 0.86), (1.24, 0.93), (1.18, 0.93)], 16, alu, smooth=False)
    # solar array on the sun-facing top deck, with a cell grid
    lathe("top_array", [(0, 0.93), (1.16, 0.93), (1.16, 0.97), (0, 0.97)], 16, cell, smooth=False)
    for j in range(9):
        y = -1.0 + j * 0.25
        box(f"cgrid{j}", (0, y, 0.975), (2.2 * math.sqrt(max(0.0, 1 - (y / 1.16) ** 2)), 0.015, 0.01), alu, bevel=0)
    # side instruments (ENA cameras, particle sensors) at different azimuths
    specs = [(0.0, 0.55, 0.42, 0.6, white), (1.2, 0.45, 0.3, 0.5, silver), (2.3, 0.5, 0.36, 0.4, white), (3.3, 0.45, 0.26, 0.6, silver), (4.4, 0.5, 0.38, 0.45, white), (5.4, 0.45, 0.3, 0.35, silver)]
    for k, (a, z, r, ln, m) in enumerate(specs):
        base = Vector((1.2 * math.cos(a), 1.2 * math.sin(a), z)); tip = base + Vector((math.cos(a), math.sin(a), 0.05)) * ln
        tube(f"sensor{k}", base, tip, r, m, seg=32)
        tube(f"aperture{k}", tip, tip + Vector((math.cos(a), math.sin(a), 0.02)) * 0.05, r * 0.82, dark, seg=32)
        bpy.ops.mesh.primitive_torus_add(major_radius=r * 0.9, minor_radius=0.025, location=tip); o = bpy.context.object
        o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((math.cos(a), math.sin(a), 0)).to_track_quat("Z", "Y"); o.data.materials.append(alu)
    # boxy electronics on the bottom + thruster nozzles
    for k in range(4):
        a = math.tau * k / 4 + 0.4
        box(f"ebox{k}", (0.6 * math.cos(a), 0.6 * math.sin(a), -0.15), (0.45, 0.35, 0.3), silver)
        lathe(f"thr{k}", [(0.02, 0), (0.05, -0.08), (0.07, -0.12)], 16, dark).location = (1.05 * math.cos(a + 0.6), 1.05 * math.sin(a + 0.6), 0)
    # magnetometer boom
    tube("mag_boom", (1.2, 0.3, 0.6), (3.6, 0.9, 0.7), 0.03, alu)
    box("magnetometer", (3.65, 0.92, 0.7), (0.16, 0.16, 0.16), white)
    # high-gain antenna underneath
    lathe("hga", [(0, -0.35), (0.35, -0.5), (0.38, -0.54)], 48, white).location = (0, 0, -0.05)
    export(os.path.join(OUT, "imap.glb"))


for name, fn in (("moon_hab", moon_hab), ("imap", imap)):
    if not ONLY or name in ONLY:
        fn()
