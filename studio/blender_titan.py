"""Dragonfly (NASA Titan rotorcraft lander), wind-tunnel test set, and glider wings for the astronaut.
Run: cd studio && python3 blender_titan.py assets [dragonfly|tunnel|wings]
Blender axes: X forward, Y left, Z up (glTF export maps Z-up to Y-up).
Dragonfly dimensions follow NASA/APL figures: ~3.85 m across, 8 rotors in 4 coaxial pairs, rotor diameter ~1.35 m,
landing skids, MMRTG at the rear, high-gain antenna on top.
"""
import bpy, math, random, sys, os
from mathutils import Matrix, Vector, noise
from blender_assets import Builder, mat, MATS, reset, export, OUT

ONLY = sys.argv[2:]


def box_uv(obj, scale=1.0):
    me = obj.data
    uv = me.uv_layers.new(name="UVMap")
    for poly in me.polygons:
        n = poly.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            if ax == 0:
                u, v = co.y, co.z
            elif ax == 1:
                u, v = co.x, co.z
            else:
                u, v = co.x, co.y
            uv.data[li].uv = (u * scale, v * scale)


def finish(B, prefix="", angle=35, bevel=0.0, parent=None, loc=None):
    objs = B.finish(prefix)
    for o in objs:
        me = o.data
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
        me.set_sharp_from_angle(angle=math.radians(angle))
        box_uv(o)
        if bevel > 0:
            m = o.modifiers.new("bev", "BEVEL")
            m.width = bevel
            m.segments = 2
            m.limit_method = "ANGLE"
            m.angle_limit = math.radians(40)
            m.harden_normals = False
        if parent is not None:
            o.parent = parent
        if loc is not None and parent is None:
            o.location = loc
    return objs


def empty(name, loc=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    e.location = loc
    bpy.context.collection.objects.link(e)
    return e


def rounded_box(B, m, c, half, e=0.22, seg=48, rings=32):
    """Superellipsoid: boxy with rounded edges."""
    v, f = B._unit_sphere(seg, rings)
    pts = []
    for p in v:
        q = [math.copysign(abs(x) ** e, x) for x in p]
        pts.append((c[0] + q[0] * half[0], c[1] + q[1] * half[1], c[2] + q[2] * half[2]))
    B._add(m, pts, f, True)


def beam(B, m, a, b, w, h, up=Vector((0, 0, 1))):
    """Rectangular beam from a to b."""
    a, b = Vector(a), Vector(b)
    d = b - a
    L = d.length
    x = d.normalized()
    y = up.cross(x)
    if y.length < 1e-6:
        y = Vector((0, 1, 0))
    y.normalize()
    z = x.cross(y)
    R = Matrix((x, y, z)).transposed().to_4x4()
    B.box(m, (a + b) / 2, (L, w, h), rot=R)


def tube(B, m, a, b, r, seg=16, r2=None):
    a, b = Vector(a), Vector(b)
    d = b - a
    q = Vector((0, 0, 1)).rotation_difference(d.normalized())
    B.cyl(m, (a + b) / 2, r, d.length, seg, rot=q.to_matrix().to_4x4(), r2=r2)


def airfoil(u, tc):
    return 5 * tc * (0.2969 * math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1036 * u ** 4)


def blade(B, m, mtip, r0, r1, c0, c1, tw0, tw1, ang, flip=1, tc=0.12, n=22):
    us = [0, 0.02, 0.06, 0.12, 0.2, 0.3, 0.42, 0.55, 0.7, 0.85, 1.0]
    sections = []
    for i in range(n + 1):
        s = i / n
        r = r0 + (r1 - r0) * s
        c = c0 + (c1 - c0) * s
        if s > 0.9:  # rounded tip
            c *= math.sqrt(max(0.05, 1 - ((s - 0.9) / 0.1) ** 2 * 0.85))
        tw = math.radians(tw0 + (tw1 - tw0) * s)
        ring = []
        for u in us:  # upper, LE -> TE
            ring.append((u, airfoil(u, tc)))
        for u in reversed(us[1:-1]):  # lower, TE -> LE
            ring.append((u, -airfoil(u, tc) * 0.55))
        pts = []
        for u, t in ring:
            y = (0.3 - u) * c * flip
            z = t * c
            y2 = y * math.cos(tw) - z * math.sin(tw) * flip
            z2 = y * math.sin(tw) * flip + z * math.cos(tw)
            pts.append((r, y2, z2))
        sections.append(pts)
    k = len(sections[0])
    Rz = Matrix.Rotation(ang, 3, "Z")
    for part, (i0, i1) in ((m, (0, int(n * 0.88))), (mtip, (int(n * 0.88), n))):
        verts, faces = [], []
        for si in range(i0, i1 + 1):
            verts += [tuple(Rz @ Vector(p)) for p in sections[si]]
        for si in range(i1 - i0):
            for j in range(k):
                a = si * k + j
                b = si * k + (j + 1) % k
                faces.append((a, b, b + k, a + k))
        faces.append(tuple(range(k))[::-1])
        last = (i1 - i0) * k
        faces.append(tuple(last + j for j in range(k)))
        B._add(part, verts, faces, True)


def rotor(name, loc, M, spin_dir=1, R=0.675, hub_r=0.075):
    """A 2-blade rotor as its own node (origin at the hub) so three.js can spin it."""
    e = empty(name, loc)
    B = Builder()
    for k in range(2):
        blade(B, M["blade"], M["tip"], hub_r * 0.9, R, 0.125, 0.075, 16, 5, k * math.pi, flip=spin_dir)
    B.cyl(M["hub"], (0, 0, 0), hub_r, 0.09, 32)
    B.sphere(M["hub"], (0, 0, 0.045), hub_r * 0.98, seg=32, rings=12, scale=(1, 1, 0.55))
    B.sphere(M["hub"], (0, 0, -0.045), hub_r * 0.98, seg=32, rings=12, scale=(1, 1, 0.55))
    for k in range(2):
        a = k * math.pi
        B.box(M["metal"], (math.cos(a) * hub_r * 1.05, math.sin(a) * hub_r * 1.05, 0), (0.05, 0.06, 0.05), rot_z=a)
        for j in (-1, 1):  # blade-root bolts
            B.cyl(M["bolt"], (math.cos(a) * hub_r * 1.1 + math.cos(a + math.pi / 2) * 0.018 * j, math.sin(a) * hub_r * 1.1 + math.sin(a + math.pi / 2) * 0.018 * j, 0.03), 0.007, 0.012, 8)
    finish(B, prefix=name + "_", parent=e)
    return e


def dragonfly_mats():
    return {
        "white": mat("df_white_mli", (0.80, 0.80, 0.78), 0.62),
        "white2": mat("df_white_panel", (0.88, 0.88, 0.86), 0.42),
        "grey": mat("df_grey_panel", (0.36, 0.37, 0.39), 0.45, metal=0.35),
        "seam": mat("df_seam", (0.18, 0.18, 0.19), 0.6),
        "metal": mat("df_titanium", (0.62, 0.62, 0.64), 0.32, metal=0.95),
        "carbon": mat("df_carbon", (0.06, 0.06, 0.065), 0.38, metal=0.25),
        "blade": mat("df_blade", (0.05, 0.05, 0.055), 0.32, metal=0.2),
        "tip": mat("df_blade_tip", (0.85, 0.85, 0.82), 0.4),
        "hub": mat("df_hub", (0.55, 0.56, 0.58), 0.3, metal=0.9),
        "bolt": mat("df_bolt", (0.75, 0.75, 0.76), 0.25, metal=1.0),
        "rtg": mat("df_mmrtg_fins", (0.11, 0.11, 0.12), 0.45, metal=0.6),
        "rtg2": mat("df_mmrtg_body", (0.32, 0.32, 0.34), 0.35, metal=0.8),
        "gold": mat("df_gold_mli", (0.85, 0.6, 0.2), 0.3, metal=0.95),
        "glass": mat("df_lens", (0.02, 0.03, 0.05), 0.05, metal=0.6),
        "dish": mat("df_dish", (0.9, 0.9, 0.88), 0.35),
        "rad": mat("df_radiator", (0.75, 0.76, 0.78), 0.25, metal=0.85),
    }


def dragonfly():
    reset()
    M = dragonfly_mats()
    root = empty("dragonfly")
    B = Builder()
    # ---- main body: rounded insulated box ----
    BZ = 0.95
    rounded_box(B, M["white"], (0, 0, BZ), (0.95, 0.56, 0.38), e=0.2)
    # top deck panel and quilting seams on the blanket
    rounded_box(B, M["white2"], (0.0, 0, BZ + 0.372), (0.84, 0.47, 0.02), e=0.15)
    for z in (BZ - 0.2, BZ + 0.2):
        for s in (-1, 1):
            B.box(M["seam"], (0, s * 0.563, z), (1.62, 0.006, 0.008))
        for s in (-1, 1):
            B.box(M["seam"], (s * 0.953, 0, z), (0.006, 0.86, 0.008))
    # side radiator panels with louvres
    for s in (-1, 1):
        B.box(M["grey"], (-0.15, s * 0.572, BZ + 0.02), (0.9, 0.02, 0.42))
        for i in range(12):
            B.box(M["rad"], (-0.57 + i * 0.076, s * 0.585, BZ + 0.02), (0.05, 0.012, 0.38))
        B.box(M["seam"], (-0.15, s * 0.583, BZ + 0.245), (0.92, 0.02, 0.02))
        B.box(M["seam"], (-0.15, s * 0.583, BZ - 0.205), (0.92, 0.02, 0.02))
    # ---- front instrument bay (cameras, lidar, gold MLI) ----
    B.box(M["gold"], (0.94, 0, BZ - 0.05), (0.08, 0.7, 0.4))
    B.box(M["grey"], (0.99, 0, BZ + 0.08), (0.08, 0.5, 0.16))
    for y in (-0.16, 0.16):  # stereo camera pair
        B.cyl(M["grey"], (1.05, y, BZ + 0.08), 0.06, 0.1, 32, rot=Matrix.Rotation(math.pi / 2, 4, "Y"))
        B.cyl(M["glass"], (1.105, y, BZ + 0.08), 0.042, 0.02, 32, rot=Matrix.Rotation(math.pi / 2, 4, "Y"))
        B.torus(M["metal"], (1.1, y, BZ + 0.08), 0.05, 0.008, 32, 8, rot=Matrix.Rotation(math.pi / 2, 4, "Y"))
    B.box(M["seam"], (1.04, 0, BZ - 0.08), (0.04, 0.22, 0.08))
    B.box(M["glass"], (1.062, 0, BZ - 0.08), (0.006, 0.18, 0.05))  # lidar window
    for y in (-0.28, 0.28):  # floodlamps
        B.cyl(M["metal"], (1.0, y, BZ - 0.17), 0.035, 0.06, 24, rot=Matrix.Rotation(math.pi / 2, 4, "Y"))
        B.cyl(mat("df_lamp", (0.9, 0.9, 0.8), 0.1, emit=(1.0, 0.95, 0.85), emit_strength=3.0), (1.032, y, BZ - 0.17), 0.026, 0.01, 24, rot=Matrix.Rotation(math.pi / 2, 4, "Y"))
    # mast with camera head at the front of the deck
    tube(B, M["metal"], (0.7, 0.3, BZ + 0.38), (0.7, 0.3, BZ + 0.78), 0.025, 16)
    B.box(M["grey"], (0.72, 0.3, BZ + 0.82), (0.14, 0.22, 0.09))
    for y in (0.23, 0.37):
        B.cyl(M["glass"], (0.795, y, BZ + 0.82), 0.025, 0.012, 24, rot=Matrix.Rotation(math.pi / 2, 4, "Y"))
    # meteorology booms (DraGMet) on both sides
    for s in (-1, 1):
        tube(B, M["metal"], (0.55, s * 0.5, BZ + 0.3), (0.85, s * 0.92, BZ + 0.55), 0.012, 10)
        B.cyl(M["white2"], (0.85, s * 0.92, BZ + 0.58), 0.03, 0.08, 16)
    # ---- high-gain antenna on a gimbal ----
    HG = Vector((-0.25, 0, BZ + 0.5))
    B.cyl(M["metal"], (-0.25, 0, BZ + 0.43), 0.06, 0.12, 24)
    tilt = Matrix.Rotation(math.radians(-32), 4, "Y")
    dish_r, depth = 0.36, 0.09
    rings, seg = 10, 64
    verts, faces = [], []
    for i in range(rings + 1):
        r = dish_r * i / rings
        z = depth * (r / dish_r) ** 2
        for j in range(seg):
            a = j / seg * math.tau
            verts.append(tuple(HG + (tilt @ Vector((math.cos(a) * r, math.sin(a) * r, z)))))
    for i in range(rings):
        for j in range(seg):
            a, b = i * seg + j, i * seg + (j + 1) % seg
            faces.append((a, b, b + seg, a + seg))
            faces.append((a + seg, b + seg, b, a))
    B._add(M["dish"], verts, faces, True)
    B.torus(M["seam"], tuple(HG + tilt @ Vector((0, 0, depth))), dish_r, 0.012, 64, 8, rot=tilt)
    feed = HG + tilt @ Vector((0, 0, 0.3))
    for j in range(3):
        a = j / 3 * math.tau
        tube(B, M["metal"], HG + tilt @ Vector((math.cos(a) * dish_r * 0.9, math.sin(a) * dish_r * 0.9, depth * 0.85)), feed, 0.008, 8)
    B.sphere(M["white2"], tuple(feed), 0.04, seg=16, rings=10)
    # low-gain antennas
    for p in ((0.4, -0.35), (-0.6, 0.35)):
        B.cyl(M["metal"], (p[0], p[1], BZ + 0.44), 0.02, 0.12, 12)
        B.sphere(M["white2"], (p[0], p[1], BZ + 0.52), 0.035, seg=16, rings=8)
    # ---- landing skids ----
    SY, SZ = 0.66, 0.055
    for s in (-1, 1):
        tube(B, M["metal"], (-0.95, s * SY, SZ), (0.95, s * SY, SZ), 0.042, 20)
        tube(B, M["metal"], (0.95, s * SY, SZ), (1.18, s * SY, SZ + 0.14), 0.042, 20)
        tube(B, M["metal"], (-0.95, s * SY, SZ), (-1.15, s * SY, SZ + 0.12), 0.042, 20)
        B.sphere(M["metal"], (0.95, s * SY, SZ), 0.042, seg=16, rings=8)
        B.sphere(M["metal"], (-0.95, s * SY, SZ), 0.042, seg=16, rings=8)
        B.sphere(M["metal"], (1.18, s * SY, SZ + 0.14), 0.042, seg=16, rings=8)
        B.sphere(M["metal"], (-1.15, s * SY, SZ + 0.12), 0.042, seg=16, rings=8)
        for x in (-0.6, 0.6):  # struts (A-frames) up to the body
            tube(B, M["metal"], (x, s * SY, SZ), (x + 0.12, s * 0.42, BZ - 0.34), 0.026, 12)
            tube(B, M["metal"], (x, s * SY, SZ), (x - 0.12, s * 0.42, BZ - 0.34), 0.026, 12)
            B.cyl(M["grey"], (x, s * SY, SZ + 0.06), 0.05, 0.08, 16)  # shock absorber collar
            B.cyl(M["rtg2"], (x, s * SY, SZ + 0.12), 0.03, 0.12, 16)
        # drill sampling heads on the skids (DrACO)
        B.cyl(M["gold"], (0.3, s * SY, SZ + 0.08), 0.05, 0.12, 20)
        B.cyl(M["metal"], (0.3, s * SY, SZ - 0.01), 0.02, 0.06, 12)
    tube(B, M["metal"], (0.6, -0.42, BZ - 0.34), (0.6, 0.42, BZ - 0.34), 0.02, 10)
    tube(B, M["metal"], (-0.6, -0.42, BZ - 0.34), (-0.6, 0.42, BZ - 0.34), 0.02, 10)
    # ---- four arms carrying coaxial rotor pairs ----
    RX, RY, RZu, RZl = 1.2, 1.25, 1.5, 0.92
    for sx in (-1, 1):
        for sy in (-1, 1):
            hub = Vector((sx * RX, sy * RY, (RZu + RZl) / 2))
            root_hi = Vector((sx * 0.62, sy * 0.45, BZ + 0.3))
            root_lo = Vector((sx * 0.7, sy * 0.5, BZ - 0.15))
            beam(B, M["carbon"], root_hi, hub + Vector((0, 0, 0.06)), 0.1, 0.07)
            beam(B, M["carbon"], root_lo, hub - Vector((0, 0, 0.06)), 0.06, 0.05)
            B.box(M["grey"], root_hi, (0.16, 0.16, 0.08), rot_z=math.atan2(sy, sx))
            # cable tray along the top beam
            beam(B, M["seam"], root_hi + Vector((0, 0, 0.04)), hub + Vector((0, 0, 0.1)), 0.03, 0.02)
            # motor nacelle
            B.cyl(M["grey"], tuple(hub), 0.068, 0.36, 32)
            B.sphere(M["grey"], tuple(hub + Vector((0, 0, 0.18))), 0.068, seg=32, rings=12, scale=(1, 1, 0.5))
            B.sphere(M["grey"], tuple(hub - Vector((0, 0, 0.18))), 0.068, seg=32, rings=12, scale=(1, 1, 0.5))
            B.cyl(M["white2"], tuple(hub), 0.074, 0.12, 32)
            for dz in (-0.1, 0.1):
                B.torus(M["metal"], tuple(hub + Vector((0, 0, dz))), 0.07, 0.006, 48, 6)
            for j in range(6):  # cooling fins on the motor housings
                a = j / 6 * math.tau
                for dz in (-0.14, 0.14):
                    B.box(M["metal"], tuple(hub + Vector((math.cos(a) * 0.07, math.sin(a) * 0.07, dz))), (0.02, 0.006, 0.06), rot_z=a)
            B.cyl(M["hub"], tuple(hub + Vector((0, 0, RZu - hub.z - 0.06))), 0.035, 0.08, 16)
            B.cyl(M["hub"], tuple(hub + Vector((0, 0, RZl - hub.z + 0.06))), 0.035, 0.08, 16)
            k = (0 if sx > 0 else 2) + (0 if sy > 0 else 1)
            rotor(f"rotor_U{k}", (hub.x, hub.y, RZu), M, spin_dir=1).parent = root
            rotor(f"rotor_L{k}", (hub.x, hub.y, RZl), M, spin_dir=-1).parent = root
    # ---- MMRTG at the rear, tilted ----
    RT = Vector((-1.2, 0, BZ + 0.12))
    tilt = Matrix.Rotation(math.radians(-55), 4, "Y")  # axis leaning back
    Rm = Matrix.Translation(RT) @ tilt
    B.cyl(M["rtg2"], tuple(RT), 0.17, 0.66, 48, rot=tilt)
    for z in (-0.33, 0.33):
        B.cyl(M["rtg"], tuple(Rm @ Vector((0, 0, z))), 0.2, 0.04, 48, rot=tilt)
    for z in (-0.34, 0.34):
        B.cyl(M["metal"], tuple(Rm @ Vector((0, 0, z * 1.05))), 0.09, 0.05, 24, rot=tilt)
    for j in range(8):
        a = j / 8 * math.tau + math.pi / 8
        R2 = tilt @ Matrix.Rotation(a, 4, "Z")
        B.box(M["rtg"], tuple(RT + R2 @ Vector((0.25, 0, 0))), (0.17, 0.014, 0.62), rot=R2)
        B.box(M["rtg2"], tuple(RT + R2 @ Vector((0.335, 0, 0))), (0.01, 0.03, 0.62), rot=R2)
    for z in (-0.2, 0.0, 0.2):
        B.torus(M["rtg"], tuple(Rm @ Vector((0, 0, z))), 0.172, 0.01, 48, 6, rot=tilt)
    # cradle from the body to the MMRTG
    for y in (-0.22, 0.22):
        tube(B, M["metal"], (-0.9, y, BZ - 0.2), tuple(Rm @ Vector((0.0, y, -0.25))), 0.025, 12)
        tube(B, M["metal"], (-0.9, y, BZ + 0.25), tuple(Rm @ Vector((0.0, y, 0.25))), 0.025, 12)
    B.box(M["grey"], (-0.93, 0, BZ + 0.02), (0.06, 0.6, 0.5))
    # warning placard style stripes on cradle plate
    for i in range(5):
        B.box(M["gold"], (-0.965, -0.2 + i * 0.1, BZ + 0.2), (0.01, 0.04, 0.06))
    finish(B, prefix="df_", parent=root, bevel=0.006)
    export(os.path.join(OUT, "dragonfly.glb"))


def tunnel():
    """Stylised slotted-wall test section of a NASA Langley wind tunnel with a Dragonfly coaxial rotor on a test stand."""
    reset()
    M = dragonfly_mats()
    wall = mat("wt_wall", (0.2, 0.22, 0.25), 0.4, metal=0.7)
    wall2 = mat("wt_wall_dark", (0.07, 0.075, 0.085), 0.5, metal=0.5)
    slot = mat("wt_slot", (0.02, 0.02, 0.025), 0.8)
    floor = mat("wt_floor", (0.14, 0.15, 0.16), 0.35, metal=0.6)
    paint = mat("wt_yellow", (0.9, 0.62, 0.06), 0.45)
    light = mat("wt_light", (0.9, 0.95, 1.0), 0.2, emit=(0.85, 0.92, 1.0), emit_strength=3.0)
    glass = mat("wt_window", (0.25, 0.35, 0.4), 0.05, metal=0.3, alpha=0.35)
    B = Builder()
    Wd, Hh, L = 5.0, 5.0, 30.0  # ~16 ft square test section
    B.box(floor, (0, 0, -0.05), (L, Wd, 0.1))
    B.box(wall, (0, 0, Hh + 0.05), (L, Wd, 0.1))
    for s in (-1, 1):
        B.box(wall, (0, s * (Wd / 2 + 0.05), Hh / 2), (L, 0.1, Hh))
        for k in range(6):  # longitudinal slots in the walls
            z = 0.55 + k * 0.78
            B.box(slot, (0, s * (Wd / 2 - 0.005), z), (L, 0.02, 0.07))
        for i in range(-7, 8):  # frame ribs
            B.box(wall2, (i * 2.0, s * (Wd / 2 - 0.03), Hh / 2), (0.14, 0.06, Hh))
        for i in (-2, 0, 2):  # viewing windows
            B.box(wall2, (i * 2.0 + 1.0, s * (Wd / 2 - 0.03), 2.2), (1.2, 0.06, 1.1))
            B.box(glass, (i * 2.0 + 1.0, s * (Wd / 2 - 0.06), 2.2), (1.0, 0.02, 0.9))
    for k in range(5):
        B.box(slot, (0, -Wd / 2 + 0.8 + k * 0.85, Hh - 0.005), (L, 0.07, 0.02))
        B.box(slot, (0, -Wd / 2 + 0.8 + k * 0.85, 0.003), (L, 0.07, 0.01))
    for i in range(-7, 8):
        B.box(wall2, (i * 2.0, 0, Hh - 0.03), (0.14, Wd, 0.06))
        B.box(light, (i * 2.0 + 1.0, -1.2, Hh - 0.04), (1.4, 0.12, 0.03))
        B.box(light, (i * 2.0 + 1.0, 1.2, Hh - 0.04), (1.4, 0.12, 0.03))
    # turntable + test stand
    B.cyl(wall2, (0, 0, 0.03), 1.6, 0.06, 96)
    B.torus(paint, (0, 0, 0.06), 1.6, 0.025, 128, 8)
    for i in range(24):
        a = i / 24 * math.tau
        B.cyl(M["bolt"], (math.cos(a) * 1.45, math.sin(a) * 1.45, 0.065), 0.025, 0.02, 12)
    B.cyl(wall2, (0, 0, 0.35), 0.45, 0.6, 48)
    B.torus(paint, (0, 0, 0.6), 0.45, 0.03, 64, 8)
    B.cyl(M["grey"], (0, 0, 0.75), 0.28, 0.3, 48)
    tube(B, M["metal"], (0, 0, 0.9), (0, 0, 1.75), 0.11, 48)
    B.cyl(M["grey"], (0, 0, 1.8), 0.16, 0.18, 48)  # force balance
    for j in range(8):
        a = j / 8 * math.tau
        B.cyl(M["bolt"], (math.cos(a) * 0.13, math.sin(a) * 0.13, 1.9), 0.012, 0.02, 8)
    # slim motor nacelle (same as Dragonfly's)
    hub = Vector((0, 0, 2.2))
    B.cyl(M["grey"], tuple(hub), 0.068, 0.42, 32)
    B.sphere(M["grey"], tuple(hub + Vector((0, 0, 0.21))), 0.068, seg=32, rings=12, scale=(1, 1, 0.5))
    B.cyl(M["white2"], tuple(hub), 0.074, 0.12, 32)
    tube(B, M["metal"], (0, 0, 1.88), (0, 0, 2.0), 0.05, 24)
    for k in range(3):  # instrumentation cable
        tube(B, mat("wt_cable", (0.05, 0.05, 0.06), 0.6), (0.12, 0.0, 1.8 - k * 0.0), (0.12, 0.0, 0.9), 0.015, 8)
    # instrumentation boxes and cables on the floor
    B.box(M["grey"], (1.9, 1.3, 0.3), (0.6, 0.5, 0.6))
    B.box(mat("wt_screen", (0.05, 0.2, 0.15), 0.3, emit=(0.2, 0.9, 0.6), emit_strength=1.5), (1.9, 1.04, 0.42), (0.4, 0.01, 0.2))
    tube(B, mat("wt_cable", (0.05, 0.05, 0.06), 0.6), (0.4, 0.2, 0.03), (1.6, 1.2, 0.03), 0.03, 10)
    tube(B, mat("wt_cable", (0.05, 0.05, 0.06), 0.6), (0.4, -0.2, 0.03), (1.6, 1.25, 0.03), 0.025, 10)
    finish(B, prefix="wt_", bevel=0.01)
    rotor("rotor_U0", (0, 0, 2.46), M, spin_dir=1)
    rotor("rotor_L0", (0, 0, 2.0), M, spin_dir=-1)
    export(os.path.join(OUT, "titan_tunnel.glb"))


def wings():
    """Playful strap-on glider wings (frame + sailcloth) to attach to the astronaut's backpack. Span ~6 m, Y = span, X = forward."""
    reset()
    spar = mat("wing_spar", (0.7, 0.72, 0.75), 0.25, metal=0.95)
    cloth = mat("wing_cloth", (0.92, 0.42, 0.08), 0.65)
    cloth2 = mat("wing_cloth_white", (0.92, 0.92, 0.9), 0.6)
    B = Builder()
    for s in (-1, 1):
        # leading edge spar sweeps back slightly; ribs run chordwise
        n = 9
        le = [Vector((0.35 - 0.5 * (i / n) ** 1.6, s * (0.25 + 2.7 * i / n), 0.05 + 0.3 * (i / n) ** 1.3)) for i in range(n + 1)]
        te = [Vector((p.x - (1.7 - 1.25 * (i / n) ** 1.1) - 0.25 * math.sin(i / n * math.pi), p.y, p.z - 0.03)) for i, p in enumerate(le)]
        for a, b in zip(le[:-1], le[1:]):
            tube(B, spar, a, b, 0.03, 12)
        for i, (a, b) in enumerate(zip(le, te)):
            tube(B, spar, a, b, 0.014, 8)
        # sail: cambered panels, alternating colours
        for i in range(n):
            P = []
            F = []
            m_ = cloth if i % 2 == 0 else cloth2
            steps = 6
            for k in range(steps + 1):
                f = k / steps
                for p0, p1 in ((le[i], te[i]), (le[i + 1], te[i + 1])):
                    q = p0.lerp(p1, f)
                    q.z += math.sin(f * math.pi) * 0.06
                    P.append(tuple(q))
            for k in range(steps):
                a = k * 2
                F.append((a, a + 2, a + 3, a + 1) if s > 0 else (a, a + 1, a + 3, a + 2))
                F.append((a + 1, a + 3, a + 2, a) if s > 0 else (a + 2, a + 3, a + 1, a))
            B._add(m_, P, F, True)
        B.sphere(spar, tuple(le[-1]), 0.035, seg=12, rings=8)
    # backpack mount and harness bar
    B.box(spar, (-0.1, 0, 0.05), (0.5, 0.6, 0.12))
    tube(B, spar, (0.25, -0.3, 0.05), (0.25, 0.3, 0.05), 0.035, 12)
    finish(B, prefix="wing_", angle=50)
    export(os.path.join(OUT, "titan_wings.glb"))


if __name__ == "__main__":
    for name, fn in [("dragonfly", dragonfly), ("tunnel", tunnel), ("wings", wings)]:
        if not ONLY or name in ONLY:
            MATS.clear()
            fn()
