"""SETI / MeerKAT Short props.
  seti_meerkat_dish.glb : MeerKAT-style 13.5 m offset-Gregorian antenna (feed-low). White steel pedestal on a concrete
                          pad, turning head + yoke, unblocked offset main reflector with panel seams and a rear
                          backing truss, feed boom from the lower rim to the 3.8 m sub-reflector, receiver indexer.
                          The steerable part is the node "head" (rotate it about X for elevation; 0 = zenith).
  seti_scrub.glb        : three low Karoo shrubs (scrub0..2), dusty olive/grey, for instancing.
Run: cd studio && python3 blender_seti.py assets
Units metres, Z up in Blender (exported Y up).
"""
import bpy, math, random
from mathutils import Vector, Matrix, noise
from blender_assets import Builder, mat, reset, export, OUT


def tube(B, m, a, b, r, seg=10):
    a, b = Vector(a), Vector(b)
    d = b - a
    q = Vector((0, 0, 1)).rotation_difference(d.normalized())
    B.cyl(m, tuple((a + b) / 2), r, d.length, seg, rot=q.to_matrix().to_4x4())


def parent_to(objs, empty):
    for o in objs:
        o.parent = empty


def dish():
    reset()
    white = mat("seti_white_paint", (0.86, 0.87, 0.86), 0.38, metal=0.05)
    white2 = mat("seti_white_panel", (0.9, 0.9, 0.89), 0.28, metal=0.1)
    seam = mat("seti_panel_seam", (0.55, 0.56, 0.57), 0.5, metal=0.3)
    steel = mat("seti_steel", (0.55, 0.57, 0.6), 0.32, metal=0.9)
    dark = mat("seti_dark", (0.05, 0.05, 0.055), 0.55, metal=0.2)
    conc = mat("seti_concrete", (0.42, 0.4, 0.37), 0.92)
    yellow = mat("seti_warning", (0.95, 0.72, 0.08), 0.5)
    red = mat("seti_beacon", (0.3, 0.02, 0.01), 0.4, emit=(1.0, 0.08, 0.04), emit_strength=8)

    # ---------- fixed base ----------
    B = Builder()
    B.cyl(conc, (0, 0, 0.25), 3.4, 0.7, 48)
    B.cyl(conc, (0, 0, 0.72), 2.3, 0.3, 48)
    for i in range(16):  # anchor bolts
        a = i / 16 * math.tau
        B.cyl(steel, (math.cos(a) * 1.95, math.sin(a) * 1.95, 0.95), 0.06, 0.18, 8)
    B.cyl(white, (0, 0, 4.4), 1.25, 7.0, 48, r2=0.95)          # tapered pedestal tower
    B.cyl(white, (0, 0, 1.05), 1.5, 0.3, 48)                    # base flange
    B.box(dark, (0, -1.08, 1.9), (0.9, 0.3, 1.7))               # access door
    B.box(steel, (0, -1.24, 2.6), (0.08, 0.05, 0.1))
    B.box(white, (1.15, 0, 3.0), (0.5, 0.9, 1.0))               # services cabinet
    for k in range(5):
        B.box(seam, (1.41, 0, 2.62 + k * 0.18), (0.02, 0.7, 0.04))
    B.cyl(steel, (0, 0, 7.95), 1.05, 0.25, 48)                  # azimuth bearing ring
    B.torus(yellow, (0, 0, 7.85), 1.0, 0.035, 64, 6)
    base = B.finish("base_")

    # ---------- steerable head (local frame: elevation axle at origin, dish looks +Z) ----------
    H = Builder()
    H.cyl(white, (0, 0, -0.95), 1.15, 0.9, 48)                  # turning head
    H.box(white, (0, 0, -0.35), (3.2, 2.0, 0.6))                # alidade
    for sx in (-1, 1):                                         # yoke arms + bearings
        H.box(white, (sx * 1.45, 0, 0.0), (0.3, 1.5, 1.4))
        H.cyl(steel, (sx * 1.66, 0, 0.0), 0.42, 0.16, 32, rot=Matrix.Rotation(math.pi / 2, 4, "Y"))
        H.cyl(dark, (sx * 1.76, 0, 0.0), 0.2, 0.06, 24, rot=Matrix.Rotation(math.pi / 2, 4, "Y"))
    H.cyl(steel, (0, 0, 0.0), 0.28, 2.7, 24, rot=Matrix.Rotation(math.pi / 2, 4, "Y"))   # elevation axle
    H.box(white, (0, 0.95, -0.2), (1.4, 0.5, 0.8))              # elevation drive housing
    H.box(seam, (0, 1.21, -0.2), (1.2, 0.02, 0.6))

    # offset paraboloid: z = (x^2 + y^2)/(4F); aperture circle centred at (0, Y0), radius R
    F, Y0, R = 5.6, 7.2, 6.75
    zc = (Y0 * Y0) / (4 * F)
    lift = 2.15
    def P(x, y):
        return Vector((x, y - Y0, (x * x + y * y) / (4 * F) - zc + lift))
    def Nrm(x, y):
        return Vector((-x / (2 * F), -y / (2 * F), 1.0)).normalized()
    NR, NA = 22, 96
    front, back = [], []
    for i in range(NR + 1):
        r = R * i / NR
        for j in range(NA):
            a = j / NA * math.tau
            x, y = r * math.cos(a), Y0 + r * math.sin(a)
            p = P(x, y)
            # very subtle panel bow so seams catch light
            bow = 0.004 * math.sin(i * math.pi * 3 / NR) * math.sin(j * math.pi * 16 / NA)
            front.append(tuple(p + Nrm(x, y) * bow))
            back.append(tuple(p - Nrm(x, y) * 0.09))
    def idx(i, j):
        return i * NA + (j % NA)
    ff, bf = [], []
    for i in range(NR):
        for j in range(NA):
            bf.append((idx(i, j), idx(i, j + 1), idx(i + 1, j + 1), idx(i + 1, j)))
            ff.append((idx(i, j), idx(i + 1, j), idx(i + 1, j + 1), idx(i, j + 1)))
    H._add(white2, front, ff, True)
    H._add(white, back, bf, True)
    # rim band
    rim, rf = [], []
    for j in range(NA):
        a = j / NA * math.tau
        x, y = R * math.cos(a), Y0 + R * math.sin(a)
        p = P(x, y); n = Nrm(x, y)
        rim += [tuple(p + n * 0.01), tuple(p - n * 0.13)]
    for j in range(NA):
        k, k2 = 2 * j, 2 * ((j + 1) % NA)
        rf.append((k + 1, k2 + 1, k2, k))
    H._add(white, rim, rf, True)
    # panel seams (radial + rings) floating 3 mm above the surface
    for j in range(0, NA, 6):
        a = j / NA * math.tau
        pts = [P(R * t * math.cos(a), Y0 + R * t * math.sin(a)) + Nrm(R * t * math.cos(a), Y0 + R * t * math.sin(a)) * 0.004 for t in [k / 12 for k in range(2, 13)]]
        for p0, p1 in zip(pts, pts[1:]):
            tube(H, seam, p0, p1, 0.012, 4)
    for t in (0.33, 0.55, 0.78):
        pts = []
        for j in range(0, NA + 1, 2):
            a = j / NA * math.tau
            x, y = R * t * math.cos(a), Y0 + R * t * math.sin(a)
            pts.append(P(x, y) + Nrm(x, y) * 0.004)
        for p0, p1 in zip(pts, pts[1:]):
            tube(H, seam, p0, p1, 0.012, 4)
    # rear backing truss: radial ribs + ring girder + struts down to the axle
    for j in range(0, NA, 8):
        a = j / NA * math.tau
        pts = [P(R * t * math.cos(a), Y0 + R * t * math.sin(a)) - Nrm(R * t * math.cos(a), Y0 + R * t * math.sin(a)) * (0.12 + 0.55 * (1 - t)) for t in (0.15, 0.4, 0.65, 0.9)]
        for p0, p1 in zip(pts, pts[1:]):
            tube(H, steel, p0, p1, 0.06, 8)
        tube(H, steel, pts[0], Vector((0, 0, 0.55)), 0.07, 8)
    ring = []
    for j in range(0, NA + 1, 4):
        a = j / NA * math.tau
        x, y = R * 0.62 * math.cos(a), Y0 + R * 0.62 * math.sin(a)
        ring.append(P(x, y) - Nrm(x, y) * 0.35)
    for p0, p1 in zip(ring, ring[1:]):
        tube(H, steel, p0, p1, 0.07, 8)
    H.box(white, (0, 0, 0.75), (2.6, 2.0, 0.7))                 # hub frame on top of the yoke

    # feed boom: from the lower rim, out past the focus, to the sub-reflector
    low = P(0, Y0 - R)
    N0 = Nrm(0, Y0)
    sub_c = low + N0 * 6.2 + Vector((0, -1.2, 0))
    for dx in (-0.45, 0.45):
        tube(H, white, low + Vector((dx, 0.1, -0.2)), sub_c + Vector((dx * 0.6, -0.9, -0.2)), 0.13, 12)
    tube(H, white, low + Vector((0, -0.4, -0.45)), sub_c + Vector((0, -1.2, -0.5)), 0.11, 12)
    for k in range(1, 6):                                        # lattice cross-braces
        t = k / 6
        a = low.lerp(sub_c, t)
        tube(H, steel, a + Vector((-0.45 * (1 - 0.4 * t), 0.1, -0.2)), a + Vector((0.45 * (1 - 0.4 * t), 0.1, -0.2)), 0.04, 6)
    # sub-reflector: ellipsoidal dish ~3.8 m, facing back toward the main reflector
    sdir = (P(0, Y0) - sub_c).normalized()
    q = Vector((0, 0, 1)).rotation_difference(sdir)
    M = Matrix.Translation(sub_c) @ q.to_matrix().to_4x4()
    sv, sf = [], []
    SN, SA, SR = 8, 48, 1.9
    for i in range(SN + 1):
        r = SR * i / SN
        for j in range(SA):
            a = j / SA * math.tau
            sv.append(tuple(M @ Vector((r * math.cos(a), r * math.sin(a), (r * r) / 9.0))))
    for i in range(SN):
        for j in range(SA):
            sf.append(((i + 1) * SA + j, (i + 1) * SA + (j + 1) % SA, i * SA + (j + 1) % SA, i * SA + j))
    H._add(white2, sv, sf, True)
    back_s = [tuple(Vector(p) - sdir * 0.12) for p in sv]
    H._add(white, back_s, [tuple(reversed(f)) for f in sf], True)
    H.cyl(white, tuple(sub_c - sdir * 0.45), 0.9, 0.6, 32, rot=q.to_matrix().to_4x4(), r2=0.5)
    # receiver indexer + cryo boxes near the lower rim (feed-low)
    rx = low + Vector((0, -0.9, 0.55))
    H.box(white, tuple(rx), (1.6, 1.2, 1.4))
    H.box(seam, tuple(rx + Vector((0.81, 0, 0))), (0.02, 1.0, 1.1))
    for k, dx in enumerate((-0.5, 0.0, 0.5)):
        H.cyl(dark, tuple(rx + Vector((dx, 0.2, 0.85))), 0.16, 0.4, 20, r2=0.24)   # feed horns
    H.box(steel, tuple(rx + Vector((0, 0.7, -0.4))), (0.9, 0.4, 0.5))
    H.sphere(red, tuple(sub_c + sdir * -0.95), 0.09, 12, 8)
    head = H.finish("head_")

    e = bpy.data.objects.new("head", None)
    e.location = (0, 0, 9.35)
    bpy.context.collection.objects.link(e)
    parent_to(head, e)
    root = bpy.data.objects.new("seti_dish", None)
    bpy.context.collection.objects.link(root)
    parent_to(base, root)
    e.parent = root
    export(f"{OUT}/seti_meerkat_dish.glb")


def scrub():
    reset()
    random.seed(4)
    leaf = [mat("seti_scrub_leaf_a", (0.26, 0.25, 0.12), 0.9), mat("seti_scrub_leaf_b", (0.33, 0.27, 0.14), 0.92),
            mat("seti_scrub_leaf_c", (0.21, 0.23, 0.11), 0.9)]
    wood = mat("seti_scrub_wood", (0.18, 0.13, 0.09), 0.9)
    for k in range(3):
        B = Builder()
        n = 9 + k * 3
        for i in range(n):
            a = random.random() * math.tau
            d = random.random() ** 0.7 * (0.45 + 0.12 * k)
            h = 0.18 + random.random() * (0.35 + 0.1 * k) * (1 - d * 0.8)
            c = Vector((math.cos(a) * d, math.sin(a) * d, h))
            tube(B, wood, (c.x * 0.3, c.y * 0.3, 0), c, 0.012, 5)
            # lumpy foliage blob
            v, f = B._unit_sphere(12, 8)
            rr = 0.12 + random.random() * 0.13
            o = Vector((random.random() * 9, random.random() * 9, k * 3.0))
            pts = []
            for p in v:
                p = Vector(p)
                dsp = 1 + 0.35 * noise.noise(p * 2.7 + o) + 0.15 * noise.noise(p * 6.1 + o)
                pts.append(tuple(c + Vector((p.x * rr * 1.3, p.y * rr * 1.3, p.z * rr * 0.8)) * dsp))
            B._add(leaf[(i + k) % 3], pts, f, True)
        objs = B.finish(f"scrub{k}_")
        e = bpy.data.objects.new(f"scrub{k}", None)
        e.location = (k * 3.0, 0, 0)
        bpy.context.collection.objects.link(e)
        parent_to(objs, e)
        for o in objs:
            o.location = (0, 0, 0)
    export(f"{OUT}/seti_scrub.glb")


if __name__ == "__main__":
    dish()
    scrub()
