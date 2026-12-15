"""Quasi-moon Short props (Kamo'oalewa / Tianwen-2):
- quasi_rock.glb   Kamo'oalewa: elongated (~20 m) solid rocky body, cratered, boulder-strewn, lunar grey-brown
- quasi_bus.glb    an American "conventional" yellow school bus (~11.5 m) for the size comparison
- quasi_probe.glb  a generic sample-return probe: boxy bus with gold MLI, two solar wings, high-gain dish,
                   thrusters and a touch-and-go sampling arm with a brush head
- quasi_capsule.glb  blunt-cone sample-return capsule (ablative heat shield + back shell)
Run: cd studio && python3 blender_quasi.py assets [rock|bus|probe|capsule]
Units: metres, Z up in Blender (exported Y up).
"""
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix, noise
from blender_assets import Builder, mat, MATS, reset, export, OUT
from blender_geminids import rock_body, box_uv, boulders, ico, fbm
from blender_quasar import strut, grid_panel, rotX, rotY, rotZ

ONLY = sys.argv[2:]


def sunk_boulders(B, m, target, n, seed, rmin, rmax):
    """Boulders half-buried in the surface (never floating)."""
    rnd = random.Random(seed)
    me = target.data
    polys = list(me.polygons)
    for _ in range(n):
        p = polys[rnd.randrange(len(polys))]
        s = rmin + rnd.random() ** 3.5 * (rmax - rmin)
        loc = p.center - p.normal * s * 0.25
        bm = ico(2)
        o2 = Vector((rnd.random() * 9, rnd.random() * 9, rnd.random() * 9))
        sc = Vector((1.0, 0.75 + rnd.random() * 0.35, 0.55 + rnd.random() * 0.3))
        R = Matrix.Rotation(rnd.random() * 6, 3, "Z") @ Matrix.Rotation(rnd.random() * 6, 3, "X")
        verts = []
        for v in bm.verts:
            d = v.co.normalized()
            r = s * (1 + 0.3 * fbm(d * 2 + o2, 3) + 0.12 * abs(noise.noise(d * 5 + o2)))
            verts.append(tuple(loc + R @ Vector((d.x * r * sc.x, d.y * r * sc.y, d.z * r * sc.z))))
        B._add(m, verts, [tuple(v.index for v in f.verts) for f in bm.faces], True)
        bm.free()


def rock():
    reset()
    m = mat("qr_rock", (1, 1, 1), 0.9)
    rnd = random.Random(23)
    bm = ico(7)
    cr = []
    for _ in range(55):
        d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
        cr.append((d, 0.05 + rnd.random() ** 2.0 * 0.3, 0.3 + rnd.random() * 0.25))
    off = Vector((3.1, 7.7, 1.3))
    S = Vector((10.0, 5.6, 5.0))  # ~20 m long
    for v in bm.verts:
        d = v.co.normalized()
        r = 1.0 + 0.10 * d.x - 0.08 * (1 - d.x * d.x) ** 3
        r += 0.13 * fbm(d * 1.1 + off, 4) + 0.05 * fbm(d * 3.3 + off, 4) + 0.018 * fbm(d * 10 + off, 3)
        # angular facets: ridged noise gives sharp crests and broken blocks
        rg = 1.0 - abs(noise.noise(d * 2.2 + off * 2, noise_basis="PERLIN_NEW"))
        r += 0.07 * rg ** 4 - 0.03
        r += 0.012 * (1.0 - abs(noise.noise(d * 9.0 + off, noise_basis="PERLIN_NEW"))) ** 3
        for c, rad, depth in cr:
            a = d.angle(c) / rad
            if a < 1.0:
                r += (a * a - 1.0) * rad * depth * 0.8
            elif a < 1.4:
                r += math.sin((a - 1.0) / 0.4 * math.pi) * rad * 0.09
        p = d * r
        v.co = Vector((p.x * S.x, p.y * S.y, p.z * S.z))
    me = bpy.data.meshes.new("kamooalewa")
    bm.to_mesh(me)
    bm.free()
    for poly in me.polygons:
        poly.use_smooth = True
    o = bpy.data.objects.new("kamooalewa", me)
    bpy.context.collection.objects.link(o)
    me.update()
    o.data.materials.append(m)
    box_uv(o, 0.25)
    B = Builder()
    sunk_boulders(B, mat("qr_boulder", (0.27, 0.25, 0.23), 0.92), o, 520, 7, 0.06, 0.6)
    for ob in B.finish("qr_"):
        box_uv(ob, 0.25)
    export(os.path.join(OUT, "quasi_rock.glb"))


def bus():
    reset()
    B = Builder()
    yel = mat("qb_yellow", (0.95, 0.62, 0.02), 0.32, metal=0.0)
    blk = mat("qb_black", (0.02, 0.02, 0.02), 0.45)
    glass = mat("qb_glass", (0.03, 0.04, 0.05), 0.05, metal=0.3)
    chrome = mat("qb_chrome", (0.8, 0.8, 0.82), 0.15, metal=1.0)
    tire = mat("qb_tire", (0.025, 0.025, 0.025), 0.85)
    red = mat("qb_red", (0.5, 0.02, 0.02), 0.3, emit=(1.0, 0.05, 0.03), emit_strength=2.0)
    amber = mat("qb_amber", (0.6, 0.3, 0.0), 0.3, emit=(1.0, 0.55, 0.05), emit_strength=2.0)
    white = mat("qb_white", (0.9, 0.9, 0.88), 0.4, emit=(1, 1, 0.9), emit_strength=1.5)
    L, Wd, H = 9.2, 2.4, 2.25          # passenger body (x from -L/2..L/2), floor at z=0.85
    z0 = 0.85
    x0 = -L / 2
    # body: lower box + upper box with a rounded roof (cylinder segment)
    B.box(yel, (0, 0, z0 + 0.6), (L, Wd, 1.2))
    B.box(yel, (0, 0, z0 + 1.55), (L, Wd - 0.04, 0.7))
    roof = Matrix.Rotation(math.pi / 2, 4, "Y")
    B.cyl(mat("qb_roof", (0.92, 0.9, 0.84), 0.4), (0, 0, z0 + 1.9), Wd / 2 - 0.02, L, 32, rot=roof @ Matrix.Diagonal((0.32, 1, 1, 1)))
    # window band: glass strip with yellow pillars, both sides
    for side in (-1, 1):
        y = side * (Wd / 2 + 0.005)
        B.box(glass, (0.1, y, z0 + 1.55), (L - 0.9, 0.02, 0.62))
        n = 10
        for i in range(n + 1):
            x = x0 + 0.55 + i * (L - 0.9) / n
            B.box(yel, (x, y + side * 0.01, z0 + 1.55), (0.12, 0.03, 0.66))
        # black rub rails (three) and black side trim
        for z in (z0 + 0.25, z0 + 0.62, z0 + 1.08):
            B.box(blk, (0, y + side * 0.012, z), (L - 0.2, 0.025, 0.07))
        # amber/red marker lights
        for x in (x0 + 0.3, 0.0, L / 2 - 0.3):
            B.box(amber, (x, y + side * 0.02, z0 + 1.2), (0.12, 0.02, 0.06))
    # rear: glass emergency door, lights
    B.box(glass, (L / 2 + 0.005, 0, z0 + 1.45), (0.02, 1.0, 0.7))
    B.box(blk, (L / 2 + 0.02, 0, z0 + 0.15), (0.06, Wd + 0.1, 0.22))
    for y in (-0.95, 0.95):
        B.cyl(red, (L / 2 + 0.03, y, z0 + 2.05), 0.11, 0.05, 20, rot=rotY(math.pi / 2))
        B.cyl(amber, (L / 2 + 0.03, y * 0.75, z0 + 2.05), 0.11, 0.05, 20, rot=rotY(math.pi / 2))
        B.cyl(red, (L / 2 + 0.03, y, z0 + 0.55), 0.09, 0.05, 20, rot=rotY(math.pi / 2))
    # front cab wall with windshield + destination sign
    B.box(glass, (x0 - 0.005, 0, z0 + 1.5), (0.02, Wd - 0.25, 0.85))
    B.box(blk, (x0 - 0.01, 0, z0 + 2.05), (0.03, 1.2, 0.2))
    for y in (-0.95, 0.95):
        B.cyl(red, (x0 - 0.02, y, z0 + 2.05), 0.11, 0.05, 20, rot=rotY(math.pi / 2))
        B.cyl(amber, (x0 - 0.02, y * 0.75, z0 + 2.05), 0.11, 0.05, 20, rot=rotY(math.pi / 2))
    # door (right/front, +y side here is curb side) with glass panes
    B.box(glass, (x0 + 0.5, -(Wd / 2 + 0.01), z0 + 0.9), (0.75, 0.02, 1.7))
    B.box(blk, (x0 + 0.5, -(Wd / 2 + 0.015), z0 + 0.9), (0.04, 0.025, 1.7))
    # hood (conventional dog-nose), grille, bumper, headlights
    hl = 1.9
    B.box(yel, (x0 - hl / 2, 0, z0 + 0.55), (hl, 2.0, 1.1))
    B.cyl(yel, (x0 - hl / 2, 0, z0 + 1.1), 1.0, hl, 24, rot=roof @ Matrix.Diagonal((0.18, 1, 1, 1)))
    B.box(blk, (x0 - hl - 0.01, 0, z0 + 0.6), (0.04, 1.0, 0.8))
    for k in range(7):
        B.box(chrome, (x0 - hl - 0.03, 0, z0 + 0.28 + k * 0.1), (0.02, 0.95, 0.025))
    B.box(blk, (x0 - hl - 0.12, 0, z0 - 0.05), (0.22, 2.45, 0.28))
    for y in (-0.75, 0.75):
        B.cyl(white, (x0 - hl - 0.02, y, z0 + 0.62), 0.12, 0.05, 20, rot=rotY(math.pi / 2))
        B.cyl(chrome, (x0 - hl - 0.005, y, z0 + 0.62), 0.15, 0.03, 20, rot=rotY(math.pi / 2))
    # mirrors on arms
    for y in (-1.35, 1.35):
        strut(B, blk, (x0 - 0.1, y * 0.88, z0 + 1.2), (x0 - 0.75, y, z0 + 1.35), 0.025)
        B.box(blk, (x0 - 0.75, y, z0 + 1.35), (0.06, 0.25, 0.4))
    # stop arm (folded) on driver side
    B.box(red, (x0 + 0.6, Wd / 2 + 0.04, z0 + 1.2), (0.45, 0.03, 0.45))
    # wheels: front under hood, rear duals
    for x in (x0 - hl * 0.55, L / 2 - 2.4):
        for side in (-1, 1):
            y = side * (Wd / 2 - 0.12)
            B.cyl(tire, (x, y, 0.5), 0.5, 0.34, 32, rot=rotX(math.pi / 2))
            B.cyl(chrome, (x, y + side * 0.172, 0.5), 0.27, 0.02, 24, rot=rotX(math.pi / 2))
            B.cyl(blk, (x, y + side * 0.18, 0.5), 0.07, 0.02, 12, rot=rotX(math.pi / 2))
        # wheel arch shadow blocks
    B.box(blk, (0, 0, 0.62), (L + hl - 0.4, Wd - 0.3, 0.35))
    B.finish("qb_")
    export(os.path.join(OUT, "quasi_bus.glb"))


def probe():
    reset()
    B = Builder()
    gold = mat("qp_gold_mli", (0.95, 0.68, 0.25), 0.28, metal=1.0)
    silver = mat("qp_silver_mli", (0.82, 0.83, 0.86), 0.25, metal=1.0)
    alu = mat("qp_alu", (0.72, 0.73, 0.76), 0.3, metal=1.0)
    white = mat("qp_white", (0.88, 0.88, 0.86), 0.45)
    cell = mat("qp_cell", (0.03, 0.05, 0.16), 0.15, metal=0.6)
    grid = mat("qp_grid", (0.6, 0.62, 0.66), 0.3, metal=0.9)
    blk = mat("qp_black", (0.02, 0.02, 0.025), 0.6)
    brush = mat("qp_brush", (0.15, 0.13, 0.11), 0.8)
    s = 2.2
    # main bus: crinkled gold MLI on each face over an aluminium frame
    B.box(alu, (0, 0, 0), (s - 0.04, s - 0.04, s - 0.04))
    faces = [((-s / 2, -s / 2, -s / 2), (s, 0, 0), (0, 0, s)), ((s / 2, s / 2, -s / 2), (-s, 0, 0), (0, 0, s)),
             ((-s / 2, s / 2, -s / 2), (0, -s, 0), (0, 0, s)), ((s / 2, -s / 2, -s / 2), (0, s, 0), (0, 0, s)),
             ((-s / 2, -s / 2, s / 2), (s, 0, 0), (0, s, 0))]
    for k, (o, U, V) in enumerate(faces):
        n = Vector(U).cross(Vector(V)).normalized() * 0.012
        grid_panel(B, gold if k != 4 else silver, Vector(o) + n, U, V, 60, 60, amp=0.022, seed=k + 1, freq=6.5, flat=False)
    # frame edges
    for x in (-1, 1):
        for y in (-1, 1):
            strut(B, alu, (x * s / 2, y * s / 2, -s / 2), (x * s / 2, y * s / 2, s / 2), 0.04)
    # top deck: high-gain dish on a mast, star trackers, low-gain antennas
    strut(B, alu, (0.3, 0, s / 2), (0.3, 0, s / 2 + 0.5), 0.06)
    B.cyl(white, (0.3, 0, s / 2 + 0.62), 0.75, 0.12, 48, r2=0.85)
    B.cyl(white, (0.3, 0, s / 2 + 0.7), 0.85, 0.02, 48)
    for a in range(3):
        ang = a * math.tau / 3
        strut(B, alu, (0.3 + 0.8 * math.cos(ang), 0.8 * math.sin(ang), s / 2 + 0.7), (0.3, 0, s / 2 + 1.15), 0.015)
    B.cyl(alu, (0.3, 0, s / 2 + 1.15), 0.08, 0.14, 16)
    # two star trackers with conical baffles, canted outward
    for y, ang in ((0.7, 0.45), (-0.7, -0.45)):
        R_ = rotX(-ang)
        base = Vector((-0.7, y, s / 2 + 0.12))
        B.box(alu, tuple(base), (0.3, 0.3, 0.2))
        B.cyl(blk, tuple(base + R_.to_3x3() @ Vector((0, 0, 0.25))), 0.1, 0.3, 24, rot=R_)
        B.cyl(white, tuple(base + R_.to_3x3() @ Vector((0, 0, 0.5))), 0.11, 0.25, 24, rot=R_, r2=0.2)
    # silver radiator panels with fins on the +/-X faces
    rad = mat("qp_radiator", (0.86, 0.87, 0.9), 0.18, metal=0.85)
    for side in (-1, 1):
        x = side * (s / 2 + 0.05)
        B.box(rad, (x, 0, 0.15), (0.03, 1.5, 1.3))
        for i in range(9):
            B.box(alu, (x + side * 0.03, -0.7 + i * 0.175, 0.15), (0.03, 0.025, 1.3))
    # four thruster clusters (4 canted nozzles each) on the bottom corners
    for x in (-0.85, 0.85):
        for y in (-0.85, 0.85):
            B.box(alu, (x, y, -s / 2 - 0.06), (0.32, 0.32, 0.12))
            for dx, dy in ((-0.08, -0.08), (0.08, -0.08), (-0.08, 0.08), (0.08, 0.08)):
                B.cyl(blk, (x + dx, y + dy, -s / 2 - 0.2), 0.03, 0.16, 12, r2=0.06)
    B.cyl(alu, (0, 0, -s / 2 - 0.25), 0.18, 0.45, 32, r2=0.38)
    B.cyl(blk, (0, 0, -s / 2 - 0.48), 0.36, 0.02, 32)
    # two solar wings, three panels each, on yokes along +/-Y
    for side in (-1, 1):
        y0 = side * s / 2
        strut(B, alu, (0, y0, 0.2), (0, y0 + side * 1.0, 0.2), 0.05)
        B.cyl(alu, (0, y0 + side * 0.1, 0.2), 0.12, 0.25, 20, rot=rotX(math.pi / 2))
        for p in range(3):
            ya = y0 + side * (1.0 + p * 2.05)
            o = Vector((-1.0, ya if side > 0 else ya - 2.0, 0.2))
            B.box(grid, tuple(o + Vector((1.0, 1.0, -0.005))), (2.0, 2.0, 0.01))       # silver substrate shows as grid lines
            nc = 8
            for i in range(nc):
                for j in range(nc):
                    B.box(cell, tuple(o + Vector(((i + 0.5) * 2.0 / nc, (j + 0.5) * 2.0 / nc, 0.006))), (2.0 / nc - 0.022, 2.0 / nc - 0.022, 0.008))
            for e in (0, 2.0):
                strut(B, alu, tuple(o + Vector((e, 0, 0.01))), tuple(o + Vector((e, 2.0, 0.01))), 0.022, 6)
                strut(B, alu, tuple(o + Vector((0, e, 0.01))), tuple(o + Vector((2.0, e, 0.01))), 0.022, 6)
            grid_panel(B, white, o + Vector((2.0, 0, -0.03)), (-2.0, 0, 0), (0, 2.0, 0), 2, 2, flat=True)
    # touch-and-go sampling arm: hinged two-segment boom down from the bottom, brush head at the end
    a0 = Vector((-0.6, 0, -s / 2))
    a1 = a0 + Vector((-0.6, 0, -1.4))
    a2 = a1 + Vector((0.5, 0, -1.6))
    strut(B, alu, tuple(a0), tuple(a1), 0.07)
    strut(B, alu, tuple(a1), tuple(a2), 0.06)
    B.sphere(alu, tuple(a1), 0.12, 16, 10)
    B.cyl(white, tuple(a2 + Vector((0, 0, -0.12))), 0.28, 0.3, 32)
    B.cyl(blk, tuple(a2 + Vector((0, 0, -0.3))), 0.3, 0.06, 32)
    rnd = random.Random(4)
    for i in range(160):
        ang = rnd.random() * math.tau; r = 0.05 + rnd.random() * 0.24
        p = a2 + Vector((math.cos(ang) * r, math.sin(ang) * r, -0.33))
        strut(B, brush, tuple(p), tuple(p + Vector((0.02 * math.cos(ang), 0.02 * math.sin(ang), -0.16))), 0.006, 3)
    # sample canister on the side
    B.cyl(white, (s / 2 + 0.25, 0, 0.3), 0.35, 0.5, 32, rot=rotY(math.pi / 2), r2=0.28)
    B.finish("qp_")
    export(os.path.join(OUT, "quasi_probe.glb"))


def capsule():
    reset()
    B = Builder()
    shield = mat("qc_shield", (0.12, 0.08, 0.05), 0.85)
    back = mat("qc_back", (0.75, 0.75, 0.72), 0.55)
    alu = mat("qc_alu", (0.7, 0.7, 0.72), 0.3, metal=1.0)
    # blunt 60-degree sphere-cone heat shield facing -Z, back shell cone up +Z
    B.cyl(shield, (0, 0, -0.08), 0.12, 0.28, 64, r2=0.6)
    B.sphere(shield, (0, 0, -0.2), 0.16, 32, 16, scale=(1, 1, 0.5))
    B.cyl(back, (0, 0, 0.25), 0.6, 0.38, 64, r2=0.32)
    B.cyl(back, (0, 0, 0.47), 0.32, 0.06, 64)
    B.cyl(alu, (0, 0, 0.53), 0.12, 0.08, 24)
    B.torus(alu, (0, 0, 0.06), 0.6, 0.015, 64, 8)
    B.finish("qc_")
    export(os.path.join(OUT, "quasi_capsule.glb"))


if __name__ == "__main__":
    for name, fn in [("rock", rock), ("bus", bus), ("probe", probe), ("capsule", capsule)]:
        if not ONLY or name in ONLY:
            MATS.clear()
            fn()
