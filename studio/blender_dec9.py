"""Dec 9 Shorts props (Blender, PBR) -> GLB.
  coin      : gold coin for the Milky Way / Andromeda "coin flip" (Andromeda Short): raised rim, reeded edge,
              embossed text CRASH on one face and MISS on the other.
  radio_dish: 1960s-style 26 m (85 ft) radio telescope (Project Ozma era) on a yoke mount with a concrete base (Hail Mary Short).
  spin_top  : striped wooden spinning top with a steel tip (TOI-1355 b Short).
Run: python3 blender_dec9.py assets [names...]
"""
import bpy, bmesh, math, sys, os
from mathutils import Matrix, Vector

OUT = sys.argv[1] if len(sys.argv) > 1 else "assets"
ONLY = sys.argv[2:]
os.makedirs(OUT, exist_ok=True)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mat(name, color, rough=0.5, metal=0.0, clearcoat=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if clearcoat: b.inputs["Coat Weight"].default_value = clearcoat
    return m


def lathe(name, prof, seg, m, smooth=True):
    """prof: list of (r, z) from bottom to top."""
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


def box(name, loc, size, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.name = name
    o.scale = size; bpy.ops.object.transform_apply(scale=True); o.data.materials.append(m)
    bev = o.modifiers.new("b", "BEVEL"); bev.width = min(size) * 0.08; bev.segments = 2
    return o


def tube(name, a, b, r, m, seg=16):
    a, b = Vector(a), Vector(b); d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=d.length, location=(a + b) / 2)
    o = bpy.context.object; o.name = name; o.rotation_mode = "QUATERNION"; o.rotation_quaternion = d.to_track_quat("Z", "Y")
    o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o


def text_mesh(s, size, depth, loc, rot, m):
    bpy.ops.object.text_add(location=loc, rotation=rot); t = bpy.context.object
    t.data.body = s; t.data.size = size; t.data.extrude = depth; t.data.align_x = "CENTER"; t.data.align_y = "CENTER"
    t.data.bevel_depth = depth * 0.3; t.data.bevel_resolution = 2
    bpy.ops.object.convert(target="MESH"); t.data.materials.append(m); return t


def export(path):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_apply=True)
    print("exported", path, flush=True)


# ---------------------------------------------------------------- coin
def coin():
    reset()
    gold = mat("coin_gold", (1.0, 0.76, 0.33), rough=0.28, metal=1.0)
    gold_d = mat("coin_gold_deep", (0.50, 0.30, 0.10), rough=0.55, metal=1.0)
    R, T = 1.0, 0.16
    # body: flat field slightly recessed, raised rim on both faces (lathe profile around Z)
    prof = [(0.0, -T / 2 + 0.02), (0.84, -T / 2 + 0.02), (0.86, -T / 2), (0.97, -T / 2), (R, -T / 2 + 0.03), (R, T / 2 - 0.03), (0.97, T / 2), (0.86, T / 2), (0.84, T / 2 - 0.02), (0.0, T / 2 - 0.02)]
    body = lathe("coin_body", prof, 160, gold)
    bev = body.modifiers.new("b", "BEVEL"); bev.width = 0.006; bev.segments = 2; bev.limit_method = "ANGLE"
    # reeded edge: 120 small ribs around the rim
    for i in range(120):
        a = math.tau * i / 120
        o = box(f"reed{i}", (math.cos(a) * (R + 0.004), math.sin(a) * (R + 0.004), 0), (0.016, 0.022, T - 0.07), gold_d, rot=(0, 0, a))
    # inner bead rings
    for z, sgn in ((T / 2 - 0.02, 1), (-T / 2 + 0.02, -1)):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.76, minor_radius=0.012, major_segments=128, minor_segments=8, location=(0, 0, z)); bpy.context.object.data.materials.append(gold_d)
        # small star emblem dots
        for k in range(16):
            a = math.tau * k / 16
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.018, segments=12, ring_count=6, location=(math.cos(a) * 0.68, math.sin(a) * 0.68, z)); bpy.context.object.data.materials.append(gold_d)
    text_mesh("CRASH", 0.36, 0.018, (0, 0, T / 2 - 0.02), (0, 0, 0), gold_d)
    text_mesh("MISS", 0.40, 0.018, (0, 0, -T / 2 + 0.02), (math.pi, 0, 0), gold_d)
    export(os.path.join(OUT, "coin_flip.glb"))


# ---------------------------------------------------------------- radio dish
def radio_dish():
    reset()
    white = mat("dish_white", (0.86, 0.87, 0.85), rough=0.42, metal=0.15)
    steel = mat("dish_steel", (0.33, 0.34, 0.36), rough=0.5, metal=0.85)
    panel = mat("dish_panel", (0.80, 0.81, 0.80), rough=0.33, metal=0.35)
    conc = mat("dish_concrete", (0.48, 0.47, 0.45), rough=0.92)
    D = 26.0; Rd = D / 2; f = 0.42 * D   # focal ratio ~0.42
    # dish surface: paraboloid z = r^2/(4f), as a lathe with thickness; panel seams via 24 radial ribs + 4 hoops on the back
    prof = []
    N = 40
    for i in range(N + 1):
        r = Rd * i / N; prof.append((r, r * r / (4 * f)))
    back = [(r * 0.995, z - 0.18) for (r, z) in reversed(prof)]
    shell = lathe("dish_shell", prof + back, 144, panel)
    zr = Rd * Rd / (4 * f)
    # rim ring
    bpy.ops.mesh.primitive_torus_add(major_radius=Rd, minor_radius=0.14, major_segments=144, minor_segments=10, location=(0, 0, zr)); bpy.context.object.data.materials.append(white)
    # back structure: radial trusses and hoops
    for k in range(24):
        a = math.tau * k / 24
        pts = [(Rd * t * math.cos(a), Rd * t * math.sin(a), (Rd * t) ** 2 / (4 * f) - 0.25 - 1.2 * (1 - t)) for t in (0.08, 0.5, 1.0)]
        tube(f"rib{k}a", pts[0], pts[1], 0.09, white); tube(f"rib{k}b", pts[1], pts[2], 0.08, white)
    for t in (0.35, 0.65, 0.9):
        r = Rd * t; z = r * r / (4 * f) - 0.25 - 1.2 * (1 - t)
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.07, major_segments=96, minor_segments=8, location=(0, 0, z)); bpy.context.object.data.materials.append(white)
    # panel seam lines on the front (thin raised hoops + radials)
    for t in (0.25, 0.45, 0.65, 0.85):
        r = Rd * t; bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.025, major_segments=128, minor_segments=6, location=(0, 0, r * r / (4 * f) + 0.01)); bpy.context.object.data.materials.append(white)
    # hub
    hub = lathe("dish_hub", [(1.6, -1.6), (1.6, 0.0), (1.2, 0.25), (0.0, 0.3)], 48, white)
    # quadrupod feed legs to the focus + feed box
    for k in range(4):
        a = math.tau * k / 4 + math.pi / 4; p = (Rd * 0.78 * math.cos(a), Rd * 0.78 * math.sin(a), (Rd * 0.78) ** 2 / (4 * f))
        tube(f"leg{k}", p, (0, 0, f - 0.6), 0.12, white)
    box("feed_box", (0, 0, f - 0.2), (1.3, 1.3, 1.4), white)
    tube("feed_horn", (0, 0, f - 1.2), (0, 0, f - 0.85), 0.35, steel)
    dish = [o for o in bpy.data.objects]
    # group the dish and tilt it (elevation ~55 deg toward +Y), pivot at elevation axle
    piv = bpy.data.objects.new("dish_pivot", None); bpy.context.collection.objects.link(piv)
    for o in dish: o.parent = piv
    piv.location = (0, 0, 17.5); piv.rotation_euler = (math.radians(-35), 0, 0)
    # yoke / mount
    for sx in (-1, 1):
        box(f"yoke{sx}", (sx * 8.6, 0, 12.0), (1.1, 2.4, 11.5), white)
        tube(f"axle{sx}", (sx * 9.4, 0, 17.5), (sx * 6.0, 0, 17.5), 0.55, steel)
    box("yoke_base", (0, 0, 6.6), (18.4, 3.2, 1.4), white)
    tube("turntable", (0, 0, 5.2), (0, 0, 6.0), 3.4, steel, seg=48)
    pedestal = lathe("pedestal", [(5.0, 0.0), (5.0, 0.4), (3.6, 0.8), (3.0, 5.3), (0, 5.3)], 48, white, smooth=False)
    box("base_slab", (0, 0, -0.25), (16, 16, 0.6), conc)
    # small equipment hut + stairs rail
    box("hut", (10.5, -7.5, 1.4), (4.5, 3.2, 2.8), mat("hut", (0.62, 0.58, 0.5), rough=0.8))
    box("hut_roof", (10.5, -7.5, 2.95), (4.9, 3.6, 0.3), steel)
    export(os.path.join(OUT, "radio_dish.glb"))


# ---------------------------------------------------------------- spinning top
def spin_top():
    reset()
    wood = mat("top_wood", (0.62, 0.40, 0.21), rough=0.45, clearcoat=0.6)
    red = mat("top_red", (0.72, 0.06, 0.04), rough=0.3, clearcoat=0.8)
    blue = mat("top_blue", (0.06, 0.2, 0.62), rough=0.3, clearcoat=0.8)
    gold = mat("top_gold", (1.0, 0.75, 0.3), rough=0.3, metal=1.0)
    steel = mat("top_steel", (0.8, 0.8, 0.82), rough=0.2, metal=1.0)
    # body profile (r, z): tip at z=0, widest at ~0.55, crown, handle
    pts = [(0.0, 0.0), (0.06, 0.06), (0.2, 0.18), (0.36, 0.3), (0.5, 0.42), (0.58, 0.52), (0.6, 0.58), (0.58, 0.64), (0.5, 0.7), (0.34, 0.76), (0.16, 0.8), (0.1, 0.82)]
    bands = [(0, 2, steel), (2, 4, wood), (4, 6, red), (6, 7, gold), (7, 9, blue), (9, 11, wood)]
    for i, (a, b, m) in enumerate(bands):
        lathe(f"top_b{i}", pts[a:b + 1], 96, m)
    lathe("top_handle", [(0.1, 0.82), (0.08, 0.84), (0.08, 1.12), (0.1, 1.16), (0.06, 1.2), (0.0, 1.2)], 48, wood)
    export(os.path.join(OUT, "spin_top.glb"))


for name, fn in (("coin", coin), ("radio_dish", radio_dish), ("spin_top", spin_top)):
    if not ONLY or name in ONLY:
        fn()
