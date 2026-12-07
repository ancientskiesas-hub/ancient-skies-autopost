"""Star of Bethlehem, part d (Molnar's coin -> outro) props.
sob_d_coin.glb      : Antioch bronze coin (reverse: ram leaping right, looking back at a star, beaded border,
                      Greek legend) as a displaced relief mesh on a draped velvet cloth. The same heightfield is
                      written to tex/sob_d_coin_{color,normal,orm}.png for the fine detail in three.js.
sob_d_coinshow.glb  : a 1990 coin-show table: felt cloth, velvet trays of coins, price tags, brass desk lamp,
                      magnifier, more dealer tables behind. The hero coin slot (centre tray) is left empty.
sob_d_town.glb      : a Judean hill town: terrain, flat-roof limestone houses with parapets, outside stairs, beams,
                      a few domes, lit windows, terraces, palms and olive trees. Everything sits on the ground.
sob_d_study.glb     : an astrologer's study: stone room with an arched window, table with scrolls, clay tablet,
                      wax tablet, reed pens, ink pot, oil lamps, armillary sphere, jars, and a blank chart sheet.
Run: cd studio && python3 blender_sob_d.py assets [coin coinshow town study]
"""
import bpy, math, random, sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from mathutils import Vector, Matrix, noise
from blender_assets import Builder, mat, MATS, reset, export, OUT
from blender_shortest_day import fbm, align, tube

ONLY = sys.argv[2:]
TEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex")


# ======================================================================
# Coin heightfield (shared by the mesh and the textures)
# ======================================================================
N = 1024


def _blur(a, r):
    im = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(r)), dtype=np.float32) / 255.0


def _fbm_img(scale, seed, octaves=5):
    rng = np.random.default_rng(seed)
    out = np.zeros((N, N), np.float32)
    amp = 1.0
    tot = 0
    for o in range(octaves):
        n = max(2, int(scale * 2 ** o))
        g = rng.random((n, n)).astype(np.float32)
        im = Image.fromarray((g * 255).astype(np.uint8)).resize((N, N), Image.BICUBIC)
        out += np.asarray(im, np.float32) / 255.0 * amp
        tot += amp
        amp *= 0.5
    return out / tot


def coin_height():
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
    u, v = xx / N * 2 - 1, yy / N * 2 - 1
    r = np.hypot(u, v)
    th = np.arctan2(v, u)
    R = 0.955 + 0.022 * np.sin(3 * th + 1.0) + 0.012 * np.sin(7 * th + 2.0) + 0.006 * np.sin(13 * th)
    flan = (r < R).astype(np.float32)
    # --- relief layers drawn as masks ---
    ram = Image.new("L", (N, N), 0)
    d = ImageDraw.Draw(ram)
    d.ellipse((345, 470, 655, 640), fill=255)  # body
    d.ellipse((575, 440, 705, 595), fill=255)  # chest
    d.ellipse((318, 478, 455, 640), fill=255)  # haunch
    d.polygon([(600, 505), (692, 482), (668, 392), (612, 352), (566, 398)], fill=255)  # neck, turning back
    d.polygon([(486, 352), (515, 328), (580, 316), (628, 340), (636, 380), (606, 404), (548, 396), (500, 384)], fill=255)  # head, muzzle to the left
    for (a, b, w) in [((360, 610), (318, 668), 30), ((318, 668), (300, 735), 24), ((412, 620), (398, 690), 30), ((398, 690), (372, 748), 22),
                      ((640, 575), (712, 640), 28), ((712, 640), (772, 612), 22), ((612, 590), (652, 680), 28), ((652, 680), (724, 704), 22),
                      ((338, 505), (300, 468), 22)]:
        d.line([a, b], fill=255, width=w)
        d.ellipse((b[0] - w / 2, b[1] - w / 2, b[0] + w / 2, b[1] + w / 2), fill=255)
    ram_m = np.asarray(ram, np.float32) / 255.0
    horn = Image.new("L", (N, N), 0)
    dh = ImageDraw.Draw(horn)
    # curled horn: a spiral of fat dots
    for i in range(70):
        f = i / 69
        a = math.pi * 0.95 + f * math.pi * 1.75
        rr = 52 * (1 - f * 0.7)
        cx, cy = 606 + math.cos(a) * rr, 356 + math.sin(a) * rr
        w = 11 * (1 - f * 0.45)
        dh.ellipse((cx - w, cy - w, cx + w, cy + w), fill=255)
    horn_m = np.asarray(horn, np.float32) / 255.0
    star = Image.new("L", (N, N), 0)
    ds = ImageDraw.Draw(star)
    sx, sy = 372, 262
    pts = []
    for k in range(16):
        a = k / 16 * math.tau - math.pi / 2
        rr = 74 if k % 2 == 0 else 24
        pts.append((sx + math.cos(a) * rr, sy + math.sin(a) * rr))
    ds.polygon(pts, fill=255)
    ds.ellipse((sx - 20, sy - 20, sx + 20, sy + 20), fill=255)
    star_m = np.asarray(star, np.float32) / 255.0
    # exergue line
    ex = Image.new("L", (N, N), 0)
    ImageDraw.Draw(ex).line([(290, 772), (740, 772)], fill=255, width=12)
    ex_m = np.asarray(ex, np.float32) / 255.0
    # beaded border
    bead = Image.new("L", (N, N), 0)
    db = ImageDraw.Draw(bead)
    for k in range(84):
        a = k / 84 * math.tau
        cx, cy = 512 + math.cos(a) * 452, 512 + math.sin(a) * 452
        db.ellipse((cx - 11, cy - 11, cx + 11, cy + 11), fill=255)
    bead_m = np.asarray(bead, np.float32) / 255.0
    # Greek legend around the edge
    leg = Image.new("L", (N, N), 0)
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", 58)
    text = "ΑΝΤΙΟΧΕΩΝ ΜΗΤΡΟΠΟΛΕΩΣ"
    a0, a1 = math.radians(150), math.radians(390)
    for i, ch in enumerate(text):
        if ch == " ":
            continue
        a = a0 + (a1 - a0) * i / (len(text) - 1)
        tile = Image.new("L", (90, 90), 0)
        ImageDraw.Draw(tile).text((45, 45), ch, fill=255, font=font, anchor="mm")
        tile = tile.rotate(-math.degrees(a) - 90, resample=Image.BICUBIC)
        cx, cy = 512 + math.cos(a) * 392, 512 + math.sin(a) * 392
        ix, iy = int(cx) - 45, int(cy) - 45
        leg.paste(Image.fromarray(np.maximum(np.asarray(leg.crop((ix, iy, ix + 90, iy + 90))), np.asarray(tile))), (ix, iy))
    leg_m = np.asarray(leg, np.float32) / 255.0
    # --- heights ---
    body = 0.62 * _blur(ram_m, 14) + 0.38 * _blur(ram_m, 4)
    body = np.minimum(body * 1.25, 1.0)
    wool = _fbm_img(40, 3, 3)
    curls = (np.sin(xx * 0.35 + wool * 9) * np.sin(yy * 0.35 - wool * 7)) * 0.5 + 0.5
    body += _blur(ram_m, 6) * (curls - 0.5) * 0.18
    h = body * 0.9
    h = np.maximum(h, (0.5 * _blur(star_m, 6) + 0.5 * _blur(star_m, 2)) * 0.75)
    h = np.maximum(h, _blur(ex_m, 2.5) * 0.45)
    h = np.maximum(h, _blur(bead_m, 3) * 0.5)
    h = np.maximum(h, _blur(leg_m, 1.6) * 0.42)
    eye = np.exp(-(((xx - 538) ** 2 + (yy - 352) ** 2) / 50.0))
    h -= eye * 0.25
    # wear: highs flattened, worn patches, corrosion pits
    wearN = _fbm_img(6, 11)
    h = np.where(h > 0.62, 0.62 + (h - 0.62) * 0.35, h) * (0.8 + 0.35 * wearN)
    # curled horn as a raised ridge on top of the head (after wear so it stays crisp)
    hr = 0.5 * _blur(horn_m, 4) + 0.5 * _blur(horn_m, 1.5)
    h = np.maximum(h, h * (1 - hr) + hr * 0.78) + hr * 0.12
    rng = np.random.default_rng(5)
    pits = np.zeros((N, N), np.float32)
    for _ in range(260):
        px, py, pr = rng.integers(60, 964), rng.integers(60, 964), rng.uniform(1.5, 6)
        x0, x1, y0, y1 = max(0, px - 20), min(N, px + 20), max(0, py - 20), min(N, py + 20)
        pits[y0:y1, x0:x1] += np.exp(-(((xx[y0:y1, x0:x1] - px) ** 2 + (yy[y0:y1, x0:x1] - py) ** 2) / (pr * pr))) * rng.uniform(0.04, 0.12)
    field = 0.05 * (1 - (r / 0.95) ** 2) + (_fbm_img(10, 21) - 0.5) * 0.06
    rim = np.exp(-((r - R + 0.03) / 0.025) ** 2) * 0.12
    H = (field + h * 0.85 + rim - pits) * flan
    # flan edge falls off
    H *= np.clip((R - r) / 0.025, 0, 1)
    return H, flan, wearN, r, R


def coin_textures(H, flan, wearN):
    gy, gx = np.gradient(H)
    s = 90.0
    nx, ny, nz = -gx * s, gy * s, np.ones_like(H)
    ln = np.sqrt(nx * nx + ny * ny + nz * nz)
    nrm = np.stack([nx / ln, ny / ln, nz / ln], -1) * 0.5 + 0.5
    Image.fromarray((nrm * 255).astype(np.uint8)).save(os.path.join(TEX, "sob_d_coin_normal.png"))
    # cavity: low relative to the local neighbourhood => dirt/patina
    cav = np.clip((_blur(np.clip(H * 2, 0, 1), 6) - np.clip(H * 2, 0, 1)) * 6 + 0.5, 0, 1)
    hi = np.clip(H * 2.0, 0, 1)
    pat = np.clip((_fbm_img(5, 33) - 0.56) * 4.0, 0, 1) * (1 - hi * 0.9) * 0.8
    grain = _fbm_img(60, 44, 3)
    bronze = np.array([0.42, 0.26, 0.13])
    worn = np.array([0.78, 0.55, 0.32])
    dark = np.array([0.17, 0.10, 0.06])
    verd = np.array([0.16, 0.30, 0.23])
    c = bronze[None, None] * (0.75 + 0.5 * grain[..., None])
    c = c * (1 - hi[..., None] * 0.6) + worn[None, None] * hi[..., None] * 0.6 * (0.7 + 0.6 * wearN[..., None])
    c = c * (1 - cav[..., None] * 0.7) + dark[None, None] * cav[..., None] * 0.7
    c = c * (1 - pat[..., None] * 0.75) + verd[None, None] * pat[..., None] * 0.75 * (0.8 + 0.4 * grain[..., None])
    c = np.clip(c, 0, 1)
    Image.fromarray((c * 255).astype(np.uint8)).save(os.path.join(TEX, "sob_d_coin_color.png"))
    ao = 1 - cav * 0.6
    rough = np.clip(0.42 + pat * 0.45 + cav * 0.25 - hi * 0.12 + (grain - 0.5) * 0.1, 0.2, 1)
    metal = np.clip(0.85 - pat * 0.75 - cav * 0.3, 0, 1)
    orm = np.stack([ao, rough, metal], -1)
    Image.fromarray((orm * 255).astype(np.uint8)).save(os.path.join(TEX, "sob_d_coin_orm.png"))


def coin_mesh(H, R_img, name="coin", radius=1.0, thick=0.11, relief=0.075, rings=170, segs=420):
    """Polar grid sampled from the heightfield; image (px,py) -> blender x=(px/N)*2-1, y=1-(py/N)*2."""
    def samp(x, y):
        fx, fy = (x + 1) / 2 * (N - 1), (1 - y) / 2 * (N - 1)
        i, j = int(fx), int(fy)
        i, j = max(0, min(N - 2, i)), max(0, min(N - 2, j))
        a, b = fx - i, fy - j
        return (H[j, i] * (1 - a) * (1 - b) + H[j, i + 1] * a * (1 - b) + H[j + 1, i] * (1 - a) * b + H[j + 1, i + 1] * a * b)

    def edge_r(th):  # th measured in image space (y down) -> flip sign for blender
        t = -th
        return 0.955 + 0.022 * math.sin(3 * t + 1.0) + 0.012 * math.sin(7 * t + 2.0) + 0.006 * math.sin(13 * t)
    verts, faces = [(0, 0, thick / 2 + samp(0, 0) * relief)], []
    for ri in range(1, rings + 1):
        f = ri / rings
        for si in range(segs):
            th = si / segs * math.tau
            rr = edge_r(th) * f * 0.995
            x, y = math.cos(th) * rr, math.sin(th) * rr
            verts.append((x * radius, y * radius, thick / 2 + samp(x, y) * relief))
    for si in range(segs):
        faces.append((0, 1 + si, 1 + (si + 1) % segs))
    for ri in range(rings - 1):
        for si in range(segs):
            a = 1 + ri * segs + si
            b = 1 + ri * segs + (si + 1) % segs
            faces.append((a, a + segs, b + segs, b))
    top_outer = 1 + (rings - 1) * segs
    # rounded, slightly irregular edge: 5 rings down the side
    side_start = len(verts)
    prof = [(0.995, 0.0), (1.0, -0.25), (1.004, -0.5), (1.0, -0.75), (0.99, -1.0)]
    for k, (sc, zz) in enumerate(prof):
        for si in range(segs):
            th = si / segs * math.tau
            rr = edge_r(th) * sc
            wob = noise.noise(Vector((math.cos(th) * 3, math.sin(th) * 3, k * 0.3))) * 0.006
            verts.append((math.cos(th) * (rr + wob) * radius, math.sin(th) * (rr + wob) * radius, thick / 2 + zz * thick))
    for si in range(segs):
        s2 = (si + 1) % segs
        faces.append((top_outer + si, side_start + si, side_start + s2, top_outer + s2))
    for k in range(len(prof) - 1):
        for si in range(segs):
            s2 = (si + 1) % segs
            a, b = side_start + k * segs + si, side_start + k * segs + s2
            faces.append((a, a + segs, b + segs, b))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.polygons.foreach_set("use_smooth", [True] * len(faces))
    me.update()
    o = bpy.data.objects.new(name, me)
    o.data.materials.append(mat("coin_bronze", (0.5, 0.32, 0.17), 0.45, metal=0.85))
    bpy.context.collection.objects.link(o)
    # back face (obverse, very worn): a flat dome
    B = Builder()
    back = mat("coin_back", (0.36, 0.24, 0.13), 0.6, metal=0.7)
    v2, f2 = [(0, 0, -thick / 2 - 0.02)], []
    for ri in range(1, 25):
        f = ri / 24
        for si in range(segs // 4):
            th = si / (segs // 4) * math.tau
            rr = edge_r(th) * 0.99 * f
            v2.append((math.cos(th) * rr * radius, math.sin(th) * rr * radius, -thick / 2 - 0.02 * (1 - f * f)))
    sg = segs // 4
    for si in range(sg):
        f2.append((0, 1 + (si + 1) % sg, 1 + si))
    for ri in range(23):
        for si in range(sg):
            a = 1 + ri * sg + si
            b = 1 + ri * sg + (si + 1) % sg
            f2.append((a, b, b + sg, a + sg))
    B.poly(back, (v2, f2))
    B.finish()
    return o


def velvet(B, m, size=6.0, n=140, z0=0.0, flat_r=1.25):
    verts, faces = [], []
    for j in range(n + 1):
        for i in range(n + 1):
            x, y = (i / n - 0.5) * size, (j / n - 0.5) * size
            d = math.hypot(x, y)
            k = min(1.0, max(0.0, (d - flat_r) / 1.2))
            fold = (math.sin(x * 2.1 + fbm(x * 0.4, y * 0.4, 2, 3) * 4) * 0.08 + fbm(x * 0.6, y * 0.6, 3, 7) * 0.22) * k
            verts.append((x, y, z0 + fold - 0.006 * (1 - k)))
    for j in range(n):
        for i in range(n):
            a = j * (n + 1) + i
            faces.append((a, a + 1, a + n + 2, a + n + 1))
    B._add(m, verts, faces, True)


def coin():
    reset()
    H, flan, wearN, r, R = coin_height()
    coin_textures(H, flan, wearN)
    coin_mesh(H, R)
    B = Builder()
    velvet(B, mat("velvet_red", (0.22, 0.02, 0.04), 0.9), z0=-0.07)
    B.finish()
    export(os.path.join(OUT, "sob_d_coin.glb"))


# ======================================================================
# Coin show table (1990)
# ======================================================================
def coinshow():
    reset()
    rnd = random.Random(4)
    B = Builder()
    felt = mat("felt_green", (0.03, 0.12, 0.07), 0.95)
    cloth = mat("tablecloth_navy", (0.03, 0.04, 0.09), 0.9)
    tray_v = mat("tray_velvet", (0.015, 0.012, 0.02), 0.95)
    tray_f = mat("tray_wood", (0.22, 0.12, 0.06), 0.5)
    floor = mat("hall_floor", (0.2, 0.19, 0.18), 0.6)
    tag = mat("price_tag", (0.62, 0.6, 0.55), 0.9)
    brass = mat("lamp_brass", (0.75, 0.55, 0.25), 0.3, metal=1.0)
    bulb = mat("lamp_bulb", (1.0, 0.9, 0.7), 0.2, emit=(1.0, 0.85, 0.6), emit_strength=4)
    glass = mat("magnifier_glass", (0.9, 0.95, 1.0), 0.02, alpha=0.25)
    black = mat("handle_black", (0.02, 0.02, 0.02), 0.4)
    metals = [mat("coin_silver", (0.72, 0.72, 0.74), 0.32, metal=1.0), mat("coin_bronze_a", (0.45, 0.28, 0.14), 0.45, metal=0.85),
              mat("coin_bronze_b", (0.32, 0.24, 0.14), 0.6, metal=0.7), mat("coin_patina", (0.2, 0.3, 0.24), 0.8, metal=0.2),
              mat("coin_gold", (0.95, 0.72, 0.3), 0.25, metal=1.0), mat("coin_dark_silver", (0.42, 0.42, 0.45), 0.5, metal=0.9)]
    B.box(floor, (0, 0, -0.01), (40, 40, 0.02))
    COINS = []

    def table(x, y, w=3.2, d=1.2, h=0.76, top=felt, trays=True, hero=False):
        B.box(cloth, (x, y, h - 0.02), (w + 0.1, d + 0.1, 0.04))
        B.box(cloth, (x, y - d / 2 - 0.04, h / 2), (w + 0.1, 0.02, h))  # skirt
        B.box(top, (x, y, h + 0.003), (w, d, 0.006))
        for lx in (-w / 2 + 0.1, w / 2 - 0.1):
            for ly in (-d / 2 + 0.1, d / 2 - 0.1):
                B.box(black, (x + lx, y + ly, h / 2), (0.04, 0.04, h))
        if not trays:
            return
        for ti in range(3):
            for tj in range(2):
                tx, ty = x + (ti - 1) * 1.0, y + (tj - 0.5) * 0.5
                tz = h + 0.006
                B.box(tray_f, (tx, ty, tz + 0.012), (0.92, 0.46, 0.024))
                B.box(tray_v, (tx, ty, tz + 0.02), (0.86, 0.4, 0.012))
                for ci in range(7):
                    for cj in range(3):
                        if hero and ti == 1 and tj == 0 and ci == 3 and cj == 1:
                            continue
                        cx, cy = tx + (ci - 3) * 0.115, ty + (cj - 1) * 0.12
                        rr = rnd.uniform(0.026, 0.04)
                        # coins are instanced in three.js (relief textures); record them: three x, y, z + radius, metal, spin
                        COINS.append([round(cx + rnd.uniform(-0.006, 0.006), 4), round(tz + 0.027, 4), round(-(cy + rnd.uniform(-0.006, 0.006)), 4), round(rr, 4), rnd.randrange(6), round(rnd.uniform(0, 6.28), 3)])
                        if rnd.random() < 0.5:
                            B.box(tag, (cx, cy - 0.048, tz + 0.027), (0.045, 0.014, 0.001), rot_z=rnd.uniform(-0.15, 0.15))
    table(0, 0, hero=True)
    for k, (x, y) in enumerate([(-4.2, 2.4), (0.2, 3.6), (4.4, 2.6), (-3.6, 6.2), (3.8, 6.8), (0, 9.5), (-6, 4.4), (6.5, 5)]):
        table(x, y, trays=True)
    # brass desk lamp on the hero table
    lx, ly = 1.25, 0.42
    B.cyl(brass, (lx, ly, 0.776), 0.09, 0.03, 32)
    arm = [Vector((lx, ly, 0.78)), Vector((lx - 0.05, ly - 0.02, 1.08)), Vector((lx - 0.3, ly - 0.15, 1.22))]
    tube(B, brass, arm, [0.012, 0.012, 0.012], 10)
    B.cyl(brass, (lx - 0.33, ly - 0.17, 1.17), 0.11, 0.16, 32, rot=align((0.2, 0.15, 0.6)), r2=0.03)
    B.sphere(bulb, (lx - 0.35, ly - 0.18, 1.12), 0.035, seg=16, rings=10)
    # magnifier
    mx, my = -0.62, -0.38
    B.torus(black, (mx, my, 0.79), 0.07, 0.008, 48, 10)
    B.cyl(glass, (mx, my, 0.79), 0.068, 0.006, 48)
    B.cyl(black, (mx + 0.13, my - 0.04, 0.79), 0.012, 0.13, 12, rot=Matrix.Rotation(math.pi / 2, 4, "Y") @ Matrix.Rotation(0.3, 4, "X"))
    # hall: back wall and ceiling lights
    B.box(mat("hall_wall", (0.5, 0.48, 0.45), 0.8), (0, 14, 3), (40, 0.2, 6))
    pan = mat("ceiling_panel", (1, 1, 1), 0.3, emit=(1.0, 0.95, 0.85), emit_strength=4)
    for x in (-6, 0, 6):
        for y in (2, 7, 12):
            B.box(pan, (x, y, 4.2), (1.2, 0.5, 0.04))
    B.finish()
    export(os.path.join(OUT, "sob_d_coinshow.glb"))
    import json
    json.dump(COINS, open(os.path.join(OUT, "sob_d_coinshow_coins.json"), "w"))


# ======================================================================
# Judean hill town
# ======================================================================
def town_ground(x, y):
    d = math.hypot(x, y - 70)
    far = max(0.0, min(1.0, (math.hypot(x, y) - 60) / 400))
    base = fbm(x * 0.008, y * 0.008, 4, 2.0) * 14 + fbm(x * 0.03, y * 0.03, 3, 5.0) * 2.5
    hill = 16 * math.exp(-(d / 70) ** 2)  # the town's hill
    ridge = far * far * 40 + far * 20 * (fbm(x * 0.004, y * 0.004, 3, 9.0) + 0.5)
    return base + hill + ridge + fbm(x * 0.4, y * 0.4, 2, 1.0) * 0.12


def town_ground_mesh(m):
    verts, faces = [], []
    nx, ny = 230, 230
    for j in range(ny + 1):
        v = j / ny * 2 - 1
        y = 80 + v * abs(v) ** 0.6 * 700
        for i in range(nx + 1):
            u = i / nx * 2 - 1
            x = u * abs(u) ** 0.6 * 700
            verts.append((x, y, town_ground(x, y)))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    me = bpy.data.meshes.new("ground")
    me.from_pydata(verts, [], faces)
    me.polygons.foreach_set("use_smooth", [True] * len(faces))
    me.update()
    o = bpy.data.objects.new("ground", me)
    o.data.materials.append(m)
    bpy.context.collection.objects.link(o)


def stone_house(B, M, x, y, rot, rnd):
    w, d = rnd.uniform(4.5, 7.5), rnd.uniform(4.5, 7.0)
    h = rnd.uniform(3.2, 4.6)
    R = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(rot, 4, "Z")
    T = lambda p: R @ Vector(p)
    cs = [town_ground(*(T((sx * w / 2, sy * d / 2, 0)).xy)) for sx in (-1, 1) for sy in (-1, 1)]
    z0, z1 = min(cs) - 0.6, max(cs)
    wall = rnd.choice(M["walls"])
    B.box(wall, T((0, 0, (z0 + z1 + h) / 2)), (w, d, z1 + h - z0), rot)
    # roof slab + parapet
    top = z1 + h
    B.box(M["plaster"], T((0, 0, top + 0.08)), (w + 0.12, d + 0.12, 0.16), rot)
    pw = 0.22
    for (px, py, sx, sy) in [(0, -d / 2, w, pw), (0, d / 2, w, pw), (-w / 2, 0, pw, d), (w / 2, 0, pw, d)]:
        B.box(wall, T((px, py, top + 0.42)), (sx + 0.1, sy + 0.1, 0.55), rot)
    # protruding roof beams
    for k in range(int(w / 0.7)):
        bx = -w / 2 + 0.35 + k * 0.7
        B.cyl(M["beam"], T((bx, -d / 2 - 0.12, top - 0.18)), 0.07, 0.35, 8, rot=R.to_3x3().to_4x4() @ Matrix.Rotation(math.pi / 2, 4, "X"))
    # door
    B.box(M["door"], T((rnd.uniform(-w / 4, w / 4), -d / 2 - 0.03, z1 + 1.0)), (0.95, 0.08, 2.0), rot)
    # windows: small, deep; some lit
    for k in range(rnd.randint(1, 3)):
        wx = rnd.uniform(-w / 2 + 0.6, w / 2 - 0.6)
        wz = z1 + rnd.uniform(2.0, h - 0.8)
        lit = rnd.random() < 0.45
        B.box(M["lit"] if lit else M["dark"], T((wx, -d / 2 - 0.02, wz)), (0.5, 0.06, 0.6), rot)
        B.box(M["beam"], T((wx, -d / 2 - 0.08, wz - 0.36)), (0.7, 0.14, 0.08), rot)
    side = rnd.choice([-1, 1])
    if rnd.random() < 0.6:  # outside stair up to the roof
        n = 9
        for k in range(n):
            sh = (k + 1) / n * h
            B.box(wall, T((side * (w / 2 + 0.45), -d / 2 + 0.4 + k * (d - 0.8) / n, z0 + (z1 - z0 + sh) / 2)), (0.9, (d - 0.8) / n + 0.02, z1 - z0 + sh), rot)
    if rnd.random() < 0.35:  # upper room
        uw, ud = w * rnd.uniform(0.35, 0.5), d * rnd.uniform(0.35, 0.55)
        ux, uy = rnd.uniform(-w / 2 + uw / 2 + 0.3, w / 2 - uw / 2 - 0.3), d / 2 - ud / 2 - 0.3
        B.box(wall, T((ux, uy, top + 1.3)), (uw, ud, 2.6), rot)
        B.box(M["plaster"], T((ux, uy, top + 2.66)), (uw + 0.12, ud + 0.12, 0.12), rot)
        if rnd.random() < 0.5:
            B.box(M["lit"], T((ux, uy - ud / 2 - 0.02, top + 1.5)), (0.4, 0.05, 0.5), rot)
    elif rnd.random() < 0.25:  # small dome
        B.sphere(M["plaster"], tuple(T((0, 0, top + 0.1))), min(w, d) * 0.3, seg=24, rings=12, scale=(1, 1, 0.75))
    if rnd.random() < 0.3:  # rooftop clutter: jars, a lamp, a mat
        B.cyl(M["clay"], T((rnd.uniform(-1, 1), rnd.uniform(-1, 1), top + 0.45)), 0.22, 0.6, 12, r2=0.12)
        if rnd.random() < 0.5:
            B.sphere(M["flame"], tuple(T((rnd.uniform(-w / 3, w / 3), -d / 2 + 0.3, top + 0.75))), 0.05, seg=8, rings=6)
    return top


def palm(B, M, x, y, H, rnd):
    z = town_ground(x, y) - 0.3
    lean = Vector((rnd.uniform(-0.25, 0.25), rnd.uniform(-0.25, 0.25), 1)).normalized()
    pts, rad = [], []
    for k in range(18):
        f = k / 17
        p = Vector((x, y, z)) + lean * H * f + Vector((lean.x, lean.y, 0)) * H * 0.12 * f * f
        pts.append(p)
        rad.append(0.24 * (1 - f * 0.35) * (1.0 + 0.08 * (k % 2)))
    tube(B, M["palm_trunk"], pts, rad, 10)
    top = pts[-1]
    nf = 16
    for i in range(nf):
        a = i / nf * math.tau + rnd.uniform(-0.15, 0.15)
        up = rnd.uniform(0.15, 0.85)
        L = H * rnd.uniform(0.32, 0.42)
        dirv = Vector((math.cos(a), math.sin(a), 0))
        side = Vector((-math.sin(a), math.cos(a), 0))
        verts, faces = [], []
        segn = 10
        for s in range(segn + 1):
            f = s / segn
            c = top + dirv * L * f + Vector((0, 0, L * (up * f - 0.9 * f * f)))
            wdt = 0.55 * math.sin(math.pi * min(1, f * 1.15)) + 0.05
            droop = Vector((0, 0, -wdt * 0.35))
            verts += [tuple(c - side * wdt + droop), tuple(c), tuple(c + side * wdt + droop)]
        for s in range(segn):
            a0 = s * 3
            faces += [(a0, a0 + 3, a0 + 4, a0 + 1), (a0 + 1, a0 + 4, a0 + 5, a0 + 2)]
        B._add(M["frond"], verts, faces, True)
    for k in range(5):  # date clusters
        a = k / 5 * math.tau
        B.sphere(M["dates"], tuple(top + Vector((math.cos(a) * 0.35, math.sin(a) * 0.35, -0.45))), 0.22, seg=8, rings=6)


def olive(B, M, x, y, rnd, s=1.0):
    z = town_ground(x, y) - 0.2
    pts = [Vector((x, y, z)) + Vector((math.sin(k * 1.3) * 0.25 * s, math.cos(k * 0.9) * 0.2 * s, k * 0.45 * s)) for k in range(6)]
    tube(B, M["olive_bark"], pts, [0.3 * s, 0.26 * s, 0.22 * s, 0.2 * s, 0.16 * s, 0.12 * s], 9)
    top = pts[-1]
    for k in range(14):
        p = top + Vector((rnd.uniform(-1.6, 1.6) * s, rnd.uniform(-1.6, 1.6) * s, rnd.uniform(-0.5, 1.0) * s))
        B.sphere(M["olive_leaf"], tuple(p), rnd.uniform(0.6, 1.1) * s, seg=10, rings=7, scale=(1, 1, 0.75))


def town_mats():
    return {
        "ground": mat("ground_limestone_soil", (0.36, 0.30, 0.22), 0.97),
        "walls": [mat(f"limestone_{i}", c, 0.92) for i, c in enumerate([(0.72, 0.64, 0.5), (0.66, 0.58, 0.46), (0.78, 0.7, 0.56), (0.6, 0.52, 0.4)])],
        "plaster": mat("roof_plaster", (0.7, 0.64, 0.54), 0.95),
        "beam": mat("wood_beam", (0.22, 0.14, 0.08), 0.85),
        "door": mat("wood_door", (0.16, 0.1, 0.06), 0.8),
        "dark": mat("window_dark", (0.03, 0.025, 0.02), 0.9),
        "lit": mat("window_lamp", (1.0, 0.6, 0.25), 0.4, emit=(1.0, 0.55, 0.2), emit_strength=5),
        "flame": mat("oil_flame", (1.0, 0.7, 0.3), 0.3, emit=(1.0, 0.6, 0.2), emit_strength=20),
        "clay": mat("terracotta", (0.55, 0.3, 0.18), 0.85),
        "palm_trunk": mat("palm_trunk", (0.3, 0.22, 0.14), 0.95),
        "frond": mat("palm_frond", (0.16, 0.24, 0.08), 0.8),
        "dates": mat("palm_dates", (0.45, 0.22, 0.08), 0.7),
        "olive_bark": mat("olive_bark", (0.26, 0.22, 0.18), 0.95),
        "olive_leaf": mat("olive_leaf", (0.2, 0.24, 0.16), 0.9),
        "terrace": mat("terrace_stone", (0.55, 0.49, 0.4), 0.95),
    }


def town():
    reset()
    M = town_mats()
    rnd = random.Random(12)
    town_ground_mesh(M["ground"])
    B = Builder()
    placed = []
    for k in range(260):
        a = rnd.uniform(0, math.tau)
        rr = 9 + 55 * math.sqrt(rnd.random())
        x, y = math.cos(a) * rr * 1.25, 70 + math.sin(a) * rr
        if y < 32:
            continue
        if any(math.hypot(x - px, y - py) < 8.2 for px, py in placed):
            continue
        placed.append((x, y))
        stone_house(B, M, x, y, rnd.choice([0, math.pi / 2, math.pi, -math.pi / 2]) * 0 + rnd.uniform(-0.12, 0.12), rnd)
        if len(placed) > 95:
            break
    # terraces (dry-stone walls along contours) below the town
    for k in range(40):
        x = rnd.uniform(-90, 90)
        y = rnd.uniform(12, 40)
        L = rnd.uniform(6, 16)
        for s in range(int(L / 0.8)):
            xx = x + s * 0.8
            B.box(M["terrace"], (xx, y, town_ground(xx, y) + 0.25), (0.85, 0.5, 0.9 + rnd.uniform(-0.1, 0.1)))
    for k in range(45):
        x, y = rnd.uniform(-90, 90), rnd.uniform(16, 125)
        if any(math.hypot(x - px, y - py) < 5.5 for px, py in placed):
            continue
        palm(B, M, x, y, rnd.uniform(8, 13), rnd)
    for k in range(120):
        x, y = rnd.uniform(-140, 140), rnd.uniform(8, 160)
        if any(math.hypot(x - px, y - py) < 6 for px, py in placed):
            continue
        olive(B, M, x, y, rnd, rnd.uniform(0.8, 1.3))
    # scattered boulders near the camera
    for k in range(80):
        x, y = rnd.uniform(-40, 40), rnd.uniform(-10, 30)
        s = rnd.uniform(0.2, 0.9)
        B.sphere(M["terrace"], (x, y, town_ground(x, y) + s * 0.2), s, seg=8, rings=6, scale=(1.2, 1, 0.6))
    B.finish()
    export(os.path.join(OUT, "sob_d_town.glb"))


# ======================================================================
# Astrologer's study
# ======================================================================
def lathe(B, m, base, prof, seg=28):
    verts, faces = [], []
    for (r, z) in prof:
        for s in range(seg):
            a = s / seg * math.tau
            verts.append((base[0] + math.cos(a) * r, base[1] + math.sin(a) * r, base[2] + z))
    for k in range(len(prof) - 1):
        for s in range(seg):
            s2 = (s + 1) % seg
            faces.append((k * seg + s, k * seg + s2, (k + 1) * seg + s2, (k + 1) * seg + s))
    B._add(m, verts, faces, True)


def oil_lamp(B, M, p):
    x, y, z = p
    lathe(B, M["clay"], (x, y, z), [(0.0, 0.0), (0.05, 0.0), (0.075, 0.015), (0.08, 0.03), (0.06, 0.045), (0.02, 0.05), (0.015, 0.055), (0.0, 0.055)], 32)
    B.cyl(M["clay"], (x + 0.085, y, z + 0.03), 0.018, 0.07, 12, rot=Matrix.Rotation(math.pi / 2, 4, "Y"), r2=0.014)
    B.sphere(M["flame"], (x + 0.12, y, z + 0.075), 0.016, seg=12, rings=8, scale=(1, 1, 2.4))
    B.sphere(M["flame_core"], (x + 0.12, y, z + 0.062), 0.008, seg=8, rings=6, scale=(1, 1, 1.8))


def scroll(B, M, p, L, r, rot):
    Rm = Matrix.Rotation(rot, 4, "Z") @ Matrix.Rotation(math.pi / 2, 4, "Y")
    B.cyl(M["papyrus"], p, r, L, 24, rot=Rm)
    for s in (-1, 1):
        q = Vector(p) + Matrix.Rotation(rot, 4, "Z") @ Vector((s * (L / 2 + 0.015), 0, 0))
        B.cyl(M["wood"], tuple(q), r * 0.35, 0.04, 12, rot=Rm)
        B.cyl(M["wood"], tuple(q), r * 1.15, 0.01, 16, rot=Rm)


def study():
    reset()
    rnd = random.Random(9)
    M = {
        "floor": mat("floor_stone", (0.42, 0.36, 0.28), 0.9),
        "grout": mat("grout", (0.12, 0.1, 0.08), 1.0),
        "wall": mat("wall_limestone", (0.62, 0.54, 0.42), 0.95),
        "wood": mat("table_wood", (0.3, 0.18, 0.09), 0.65),
        "wood_dark": mat("wood_dark", (0.14, 0.08, 0.04), 0.7),
        "papyrus": mat("papyrus", (0.78, 0.66, 0.44), 0.85),
        "clay": mat("terracotta", (0.55, 0.3, 0.18), 0.85),
        "tablet": mat("clay_tablet", (0.6, 0.48, 0.34), 0.9),
        "wedge": mat("clay_wedge", (0.3, 0.22, 0.14), 0.95),
        "wax": mat("wax_black", (0.05, 0.04, 0.03), 0.35),
        "bronze": mat("bronze", (0.65, 0.42, 0.2), 0.3, metal=1.0),
        "flame": mat("lamp_flame", (1.0, 0.65, 0.25), 0.3, emit=(1.0, 0.55, 0.18), emit_strength=25),
        "flame_core": mat("lamp_flame_core", (1.0, 0.95, 0.8), 0.3, emit=(1.0, 0.92, 0.7), emit_strength=40),
        "ink": mat("ink", (0.01, 0.01, 0.01), 0.1),
        "reed": mat("reed", (0.55, 0.45, 0.25), 0.7),
        "rug": mat("rug_wool", (0.35, 0.08, 0.06), 1.0),
        "rug2": mat("rug_wool_2", (0.55, 0.38, 0.12), 1.0),
        "chart": mat("chart_sheet", (0.85, 0.75, 0.55), 0.85),
        "linen": mat("linen", (0.7, 0.62, 0.5), 0.95),
    }
    B = Builder()
    # floor: irregular flagstones
    for i in range(-8, 9):
        for j in range(-6, 8):
            w, d = rnd.uniform(0.5, 0.62), rnd.uniform(0.5, 0.62)
            B.box(M["floor"], (i * 0.6 + rnd.uniform(-0.02, 0.02), j * 0.6 + rnd.uniform(-0.02, 0.02), -0.03 + rnd.uniform(-0.008, 0.008)), (w - 0.03, d - 0.03, 0.06))
    B.box(M["grout"], (0, 0.6, -0.05), (10.5, 9, 0.04))
    # walls: back wall (y=3.2) with an arched window centred at x=0.4, side wall (x=-3.2)
    wz, wy = 3.6, 3.2
    win_x, win_w, win_z0, win_z1 = 0.4, 1.5, 1.0, 2.5
    lx0, lx1 = -3.4, win_x - win_w / 2
    B.box(M["wall"], ((lx0 + lx1) / 2, wy, wz / 2), (lx1 - lx0, 0.5, wz))
    rx0, rx1 = win_x + win_w / 2, 4.2
    B.box(M["wall"], ((rx0 + rx1) / 2, wy, wz / 2), (rx1 - rx0, 0.5, wz))
    B.box(M["wall"], (win_x, wy, win_z0 / 2), (win_w, 0.5, win_z0))
    # arch: voussoirs + wall above
    na = 13
    for k in range(na):
        a0, a1 = math.pi * k / na, math.pi * (k + 1) / na
        am = (a0 + a1) / 2
        rr = win_w / 2
        cx, cz = win_x + math.cos(am) * (rr + 0.12), win_z1 + math.sin(am) * (rr + 0.12)
        B.box(M["wall"], (cx, wy - 0.02, cz), (0.26, 0.56, 0.26 * math.pi / na * 3.2), rot=Matrix.Rotation(-am + math.pi / 2, 4, "Y"))
    for k in range(24):  # fill above the arch with stepped blocks following the curve
        x = win_x - win_w / 2 + (k + 0.5) * win_w / 24
        top = win_z1 + math.sqrt(max(0.0, (win_w / 2) ** 2 - (x - win_x) ** 2))
        B.box(M["wall"], (x, wy, (top + wz) / 2), (win_w / 24 + 0.002, 0.5, wz - top))
    B.box(M["wall"], (win_x, wy - 0.2, win_z0 - 0.04), (win_w + 0.3, 0.3, 0.08))  # sill
    B.box(M["wall"], (-3.2, 0.5, wz / 2), (0.5, 6, wz))
    B.box(M["wood_dark"], (0, 0.6, wz + 0.05), (8, 6.5, 0.1))
    for k in range(6):
        B.box(M["wood_dark"], (-3 + k * 1.2, 0.6, wz - 0.1), (0.18, 6.5, 0.22))
    # table
    tx, ty, th = 0.2, 1.6, 0.78
    B.box(M["wood"], (tx, ty, th - 0.03), (2.1, 1.0, 0.06))
    for lx in (-0.95, 0.95):
        for ly in (-0.42, 0.42):
            B.box(M["wood"], (tx + lx, ty + ly, (th - 0.06) / 2), (0.08, 0.08, th - 0.06))
    B.box(M["wood"], (tx, ty, 0.18), (1.9, 0.05, 0.05))
    top = th
    # the chart sheet (blank: the chart is drawn in three.js)
    B.box(M["chart"], (tx - 0.05, ty - 0.12, top + 0.002), (0.62, 0.46, 0.003), rot_z=0.06)
    # open scroll to the right
    B.box(M["papyrus"], (tx + 0.55, ty - 0.05, top + 0.002), (0.3, 0.42, 0.003), rot_z=-0.1)
    scroll(B, M, (tx + 0.55 - 0.01, ty + 0.19, top + 0.022), 0.34, 0.022, -0.1)
    scroll(B, M, (tx + 0.56 + 0.01, ty - 0.29, top + 0.022), 0.34, 0.022, -0.1)
    # rolled scrolls pile
    for k in range(5):
        scroll(B, M, (tx - 0.75 + k * 0.03, ty + 0.25 + k * 0.012, top + 0.03 + (0.045 if k in (3, 4) else 0)), rnd.uniform(0.32, 0.42), rnd.uniform(0.025, 0.035), rnd.uniform(0.1, 0.5))
    # clay tablet with cuneiform wedges
    cx, cy = tx - 0.55, ty - 0.22
    B.box(M["tablet"], (cx, cy, top + 0.018), (0.16, 0.22, 0.036), rot_z=0.25)
    Rt = Matrix.Translation((cx, cy, top + 0.037)) @ Matrix.Rotation(0.25, 4, "Z")
    for row in range(11):
        xk = -0.065
        while xk < 0.065:
            w = rnd.uniform(0.004, 0.012)
            p = Rt @ Vector((xk, 0.09 - row * 0.017, 0))
            B.box(M["wedge"], tuple(p), (w, 0.004, 0.004), rot_z=0.25 + rnd.choice([0, 0, math.pi / 2, 0.8]))
            xk += w + rnd.uniform(0.004, 0.012)
    # wax tablet diptych + stylus
    wx, wy2 = tx + 0.15, ty + 0.3
    for k, ox in enumerate((-0.11, 0.11)):
        B.box(M["wood"], (wx + ox, wy2, top + 0.008), (0.2, 0.26, 0.016), rot_z=0.05)
        B.box(M["wax"], (wx + ox, wy2, top + 0.0165), (0.16, 0.22, 0.002), rot_z=0.05)
    B.cyl(M["bronze"], (wx + 0.05, wy2 - 0.18, top + 0.008), 0.004, 0.16, 8, rot=Matrix.Rotation(math.pi / 2, 4, "Y") @ Matrix.Rotation(0.3, 4, "X"), r2=0.002)
    # ink pot and reed pens
    lathe(B, M["clay"], (tx + 0.32, ty - 0.36, top), [(0.0, 0), (0.035, 0), (0.042, 0.02), (0.038, 0.045), (0.025, 0.055), (0.022, 0.06), (0.0, 0.06)], 24)
    B.cyl(M["ink"], (tx + 0.32, ty - 0.36, top + 0.058), 0.02, 0.004, 16)
    for k in range(3):
        B.cyl(M["reed"], (tx + 0.18 + k * 0.025, ty - 0.42, top + 0.006), 0.004, 0.24, 8, rot=Matrix.Rotation(math.pi / 2, 4, "Y") @ Matrix.Rotation(0.2 + k * 0.1, 4, "X"))
    # oil lamps
    for p in [(tx - 0.35, ty + 0.32, top), (tx + 0.85, ty + 0.3, top), (win_x + 0.45, wy - 0.25, win_z0)]:
        oil_lamp(B, M, p)
    # armillary sphere on a stand
    ax, ay, az = tx - 0.82, ty + 0.05, top
    lathe(B, M["bronze"], (ax, ay, az), [(0.0, 0), (0.09, 0), (0.09, 0.015), (0.03, 0.03), (0.015, 0.1), (0.0, 0.1)], 32)
    c = Vector((ax, ay, az + 0.24))
    for k, rm in enumerate([Matrix.Identity(4), Matrix.Rotation(math.pi / 2, 4, "X"), Matrix.Rotation(math.pi / 2, 4, "X") @ Matrix.Rotation(math.pi / 2, 4, "Y"),
                            Matrix.Rotation(math.radians(23.4), 4, "X")]):
        B.torus(M["bronze"], tuple(c), 0.14 if k < 3 else 0.135, 0.006 if k < 3 else 0.011, 72, 8, rot=rm)
    B.sphere(M["bronze"], tuple(c), 0.025, seg=16, rings=10)
    # shelves with jars on the side wall
    for sz in (1.1, 1.8):
        B.box(M["wood_dark"], (-2.85, 1.0, sz), (0.3, 2.6, 0.05))
        for k in range(6):
            jy = 0.0 + k * 0.4 + rnd.uniform(-0.05, 0.05)
            h = rnd.uniform(0.2, 0.36)
            lathe(B, M["clay"], (-2.85, jy, sz + 0.025), [(0.0, 0), (0.06, 0), (0.1, h * 0.35), (0.09, h * 0.75), (0.04, h * 0.9), (0.045, h), (0.0, h)], 24)
    # stool and rug
    B.cyl(M["wood"], (tx + 0.1, ty - 0.95, 0.45), 0.2, 0.05, 24)
    for k in range(3):
        a = k / 3 * math.tau
        B.cyl(M["wood"], (tx + 0.1 + math.cos(a) * 0.13, ty - 0.95 + math.sin(a) * 0.13, 0.22), 0.025, 0.45, 8)
    B.box(M["rug"], (tx, ty - 0.2, 0.005), (3.0, 2.2, 0.01))
    B.box(M["rug2"], (tx, ty - 0.2, 0.011), (2.6, 1.8, 0.004))
    B.box(M["rug"], (tx, ty - 0.2, 0.014), (2.3, 1.5, 0.004))
    # a linen cloth draped over a chest in the corner
    B.box(M["wood_dark"], (2.6, 2.6, 0.3), (1.0, 0.6, 0.6))
    B.box(M["linen"], (2.6, 2.6, 0.61), (1.04, 0.64, 0.02))
    B.finish()
    export(os.path.join(OUT, "sob_d_study.glb"))


if __name__ == "__main__":
    for name, fn in [("coin", coin), ("coinshow", coinshow), ("town", town), ("study", study)]:
        if not ONLY or name in ONLY:
            MATS.clear()
            fn()
