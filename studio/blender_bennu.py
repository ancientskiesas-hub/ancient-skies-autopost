"""Bennu / ATP Short: molecules (ball-and-stick, real bond topology), cell battery, phone, sample tray scale, flat-pack box, delivery box + porch, vial. 
Run: python3 blender_bennu.py assets [names]"""
from bl_kit import *
from bl_kit import M
EL = dict(C=((.055, .06, .07), .20), N=((.03, .10, .85), .21), O=((.85, .03, .03), .20), P=((1., .42, .02), .27), H=((.88, .88, .9), .13))
def ball(e, p, s=1.):
    c, r = EL[e]; m = mat('mol_' + e, c, .16); r *= s; n = 22; lathe('b', m, [(math.sin(t * pi / n) * r, -math.cos(t * pi / n) * r) for t in range(n + 1)], 40, p)
def stick(a, b, double=False, s=1.):
    a, b = Vector(a), Vector(b); d = b - a; q = d.to_track_quat('Z', 'Y'); m = mat('mol_bond', (.42, .44, .48), .28, .1); off = q @ Vector((.055, 0, 0)) if double else Vector((0, 0, 0))
    for o in ((off, -off) if double else (off,)): cyl('k', m, (.036 if double else .052) * s, d.length, tuple((a + b) / 2 + o), q.to_euler(), seg=20, bevel=0)
def build(atoms, bonds, name):
    c = sum((Vector(p) for _, p in atoms), Vector()) / len(atoms); A = [(e, tuple(Vector(p) - c)) for e, p in atoms]
    for e, p in A: ball(e, p)
    for b in bonds: stick(A[b[0]][1], A[b[1]][1], len(b) > 2)
    out(name)
def poly(n, r, a0, cx=0, cy=0): return [(cx + r * math.cos(a0 + 2 * pi * k / n), cy + r * math.sin(a0 + 2 * pi * k / n), 0) for k in range(n)]
def adenine_atoms(ox=0, oy=0, H=True):
    # purine: hexagon (N1 C2 N3 C4 C5 C6) fused with pentagon (C4 C5 N7 C8 N9), amino on C6; planar, unit = 1.4 A / .62
    h = .82; hx = [(h * math.cos(math.radians(a)), h * math.sin(math.radians(a))) for a in (150, 210, 270, 330, 30, 90)]  # N1 C2 N3 C4 C5 C6
    c4, c5 = Vector(hx[3]), Vector(hx[4]); mid = (c4 + c5) / 2; s = (c5 - c4).length; ap = s / (2 * math.tan(pi / 5)); R = s / (2 * math.sin(pi / 5)); cen = mid + Vector((ap, 0)); pn = [cen + Vector((R * math.cos(math.radians(a)), R * math.sin(math.radians(a)))) for a in (72, 0, -72)]  # N7 C8 N9
    P = [('N', hx[0]), ('C', hx[1]), ('N', hx[2]), ('C', hx[3]), ('C', hx[4]), ('C', hx[5]), ('N', tuple(pn[0])), ('C', tuple(pn[1])), ('N', tuple(pn[2])), ('N', (0, h + .8))]
    B = [(0, 1, 2), (1, 2), (2, 3, 2), (3, 4), (4, 5, 2), (5, 0), (4, 6), (6, 7, 2), (7, 8), (8, 3), (5, 9)]
    if H: P += [('H', (hx[1][0] - .5, hx[1][1] - .3)), ('H', (pn[1].x + .56, pn[1].y)), ('H', (-.48, h + 1.12)), ('H', (.48, h + 1.12))]; B += [(1, 10), (7, 11), (9, 12), (9, 13)]
    return [(e, (x + ox, y + oy, 0)) for e, (x, y) in P], B
def ribose_atoms(cx, cy, full=True):
    # furanose ring O4' C1' C2' C3' C4', seen from above, puckered; hydroxyls on C2'/C3', CH2 on C4'
    r = .74; A = [math.radians(a) for a in (90, 18, -54, -126, 162)]; z = (.0, .06, -.14, .14, -.05); P = [('O', (cx + r * math.cos(A[0]), cy + r * math.sin(A[0]), z[0]))] + [('C', (cx + r * math.cos(a), cy + r * math.sin(a), z[i + 1])) for i, a in enumerate(A[1:])]
    B = [(0, 1), (1, 2), (2, 3), (3, 4), (4, 0)]; P += [('O', (cx + .85, cy - 1.32, -.42)), ('O', (cx - .85, cy - 1.32, .42)), ('C', (cx - 1.38, cy + .62, -.1))]; B += [(2, 5), (3, 6), (4, 7)]
    P += [('H', (cx + 1.2, cy - 1.62, -.5)), ('H', (cx - 1.2, cy - 1.62, .5))]; B += [(5, 8), (6, 9)]
    for i, d in ((1, (.1, -.05, .5)), (2, (.12, -.1, .48)), (3, (-.1, -.1, -.48)), (4, (-.25, -.1, .46))): q = P[i][1]; P.append(('H', tuple(q[k] + d[k] for k in range(3)))); B.append((i, len(P) - 1))
    q = P[7][1]
    for d in ((-.1, .3, .4), (-.1, .3, -.4)): P.append(('H', tuple(q[k] + d[k] for k in range(3)))); B.append((7, len(P) - 1))
    return P, B
def phosphates(n, x0, y0, cap=True):
    """chain running toward -X: O5' - P - O - P ... each P with a double-bonded O and an OH/O-"""
    P, B = [('O', (x0, y0, 0))], []; last = 0
    for k in range(n):
        x = x0 - .78 - k * 1.5; y = y0 + (.30 if k % 2 == 0 else .12); P.append(('P', (x, y, 0))); ip = len(P) - 1; B.append((last, ip)); P.append(('O', (x + .05, y + .92, .28))); B.append((ip, len(P) - 1, 2)); P.append(('O', (x - .02, y - .62, .66 if k % 2 else -.66))); B.append((ip, len(P) - 1)); P.append(('O', (x - .75, y - .26, 0))); B.append((ip, len(P) - 1)); last = len(P) - 1
    return P, B
def merge(*parts):
    A, B = [], []
    for P, Q in parts: o = len(A); A += P; B += [tuple([b[0] + o, b[1] + o] + list(b[2:])) for b in Q]
    return A, B
def molecules():
    reset(); a, b = adenine_atoms(); build(a, b, 'bn_adenine')
    reset(); P, B = ribose_atoms(0, 0); P += [('O', (1.42, .62, -.05)), ('H', (1.82, .5, .1)), ('O', (-1.9, 1.32, -.1)), ('H', (-2.32, 1.3, .05))]; B += [(1, len(P) - 4), (len(P) - 4, len(P) - 3), (7, len(P) - 2), (len(P) - 2, len(P) - 1)]; build(P, B, 'bn_ribose')
    reset(); P, B = phosphates(3, 0, 0); build(P, B, 'bn_tri'); reset(); P, B = phosphates(7, 0, 0); build(P, B, 'bn_hepta')
    # whole ATP: adenine (upright, to the right) - ribose - three phosphates, chain to the left
    reset(); ad = adenine_atoms(2.05, 1.62); ri = ribose_atoms(0, 0); n9 = 8; ph = phosphates(3, -2.12, .98); A, B = merge(ad, ri, ph); na, nr = len(ad[0]), len(ri[0]); B += [(n9, na + 1), (na + 7, na + nr)]
    ad_n9 = Vector(A[n9][1]); c1 = Vector(A[na + 1][1]); sh = c1 + Vector((.62, .52, 0)) - ad_n9
    fx = lambda p: Vector((2 * ad_n9.x - p[0], p[1], p[2]))   # turn the base around its bond so it points away from the sugar
    A = [(e, tuple(fx(p) + sh)) if i < na else (e, p) for i, (e, p) in enumerate(A)]; build(A, B, 'bn_atp')
def battery():
    reset(); g = mat('bnb_green', (.03, .42, .18), .3, .2); blk = mat('bnb_black', (.02, .02, .022), .35); ch = mat('bnb_steel', (.72, .73, .76), .2, 1.); wh = mat('bnb_white', (.88, .9, .88), .4); lit = mat('bnb_lit', (.35, 1., .45), .4, 0, 2.6); org = mat('bnb_gold', (.95, .55, .12), .25, .9)
    lathe('b', blk, [(0, -1.5), (.66, -1.5), (.7, -1.46), (.7, -.9)], 96); lathe('b2', g, [(.7, -.9), (.703, -.89), (.703, .95), (.7, .96)], 96); lathe('b3', org, [(.7, .96), (.7, 1.42), (.66, 1.46), (.3, 1.47)], 96); lathe('t', ch, [(.3, 1.47), (.28, 1.5), (.25, 1.52), (.25, 1.66), (.22, 1.69), (0, 1.69)], 64); lathe('rg', ch, [(.7, .92), (.715, .94), (.7, .96)], 96); lathe('bt', ch, [(0, -1.51), (.5, -1.51), (.52, -1.5)], 64)
    def wrap(s, size, z, ac, m, w=.62):
        n = len(s)
        for i, c in enumerate(s): th = ac + (i - (n - 1) / 2) * size * w / .7; text('t', m, c, size, (.705 * math.cos(th), .705 * math.sin(th), z), (pi / 2, 0, th + pi / 2), .006)
    wrap('ATP', .62, .25, -pi / 2, wh, .68); wrap('POWERS EVERY CELL', .105, -.28, -pi / 2, wh, .78); wrap('+', .4, 1.2, -pi / 2, wh)
    for k in range(5): th = -pi / 2 + (k - 2) * .24; box('l', lit if k < 4 else blk, (.02, .12, .2), (.703 * math.cos(th), .703 * math.sin(th), -.58), (0, 0, th), .006)
    out('bn_battery')
def phone():
    """phone lying face up-ish: 7.2 x 15 cm, screen material bnp_screen gets a drawn texture"""
    reset(); fr = mat('bnp_frame', (.30, .32, .36), .22, .95); gl = mat('bnp_glass', (.01, .01, .012), .05); sc = mat('bnp_screen', (.9, .9, .9), .3); cam_ = mat('bnp_cam', (.01, .012, .03), .04)
    box('f', fr, (.074, .152, .008), bevel=.0036, seg=6); box('g', gl, (.0715, .1495, .0012), (0, 0, .0040), bevel=.0005); uvquad('s', sc, .067, .144, (0, 0, .00472)); cyl('c', cam_, .0022, .0003, (0, .0665, .0049), seg=24); box('b1', fr, (.0012, .014, .003), (.0374, .025, 0), bevel=.0005); box('b2', fr, (.0012, .02, .003), (-.0374, .03, 0), bevel=.0005); out('bn_phone')
def bed():
    """dark bedroom: pillow, blanket, nightstand with lamp + clock (2:07); 1 u = 1 m, bed top z=0"""
    reset(); r = random.Random(2); sh = mat('bnd_sheet', (.42, .46, .58), .95); bl = mat('bnd_blanket', (.055, .08, .19), .97); pi_ = mat('bnd_pillow', (.62, .64, .72), .95); wd = mat('bnd_wood', (.20, .10, .05), .45); lamp = mat('bnd_shade', (.75, .60, .42), .8); br = mat('bnd_brass', (.8, .55, .2), .3, .95); blk = mat('bnd_black', (.015, .015, .018), .4); led = mat('bnd_led', (1., .12, .06), .5, 0, 5)
    def cloth(n, m, w, h, f, loc, sub=70):
        v = [((i / sub - .5) * w, (j / sub - .5) * h, f(i / sub - .5, j / sub - .5)) for j in range(sub + 1) for i in range(sub + 1)]; F = [(j * (sub + 1) + i, j * (sub + 1) + i + 1, (j + 1) * (sub + 1) + i + 1, (j + 1) * (sub + 1) + i) for j in range(sub) for i in range(sub)]; me = bpy.data.meshes.new(n); me.from_pydata(v, [], F); o = link(me, n, m, loc=loc); return o
    displace(cloth('sh', sh, 2.2, 2.2, lambda x, y: .008 * math.sin(x * 23 + y * 9) + .006 * math.sin(y * 31), (0, 0, 0)), .02, .16, 1); displace(cloth('bl', bl, 2.3, 1.2, lambda x, y: .06 + .022 * math.sin(x * 15 + y * 6) + .016 * math.sin(x * 32 - y * 11) - 1.6 * max(0, y - .44) ** 1.3, (0, -.62, 0), 90), .035, .2, 2)
    b = box('pl', pi_, (.68, .44, .15), (-.12, .66, .1), (.12, 0, .05), .07, 6); displace(b, .04, .18, 3, 3)
    box('ns', wd, (.46, .42, .04), (.86, .62, -.06), bevel=.008); box('nb', wd, (.42, .38, .5), (.86, .62, -.33), bevel=.008); cyl('kn', br, .014, .02, (.86, .42, -.22), (pi / 2, 0, 0))
    lathe('lb', br, [(0, -.04), (.075, -.04), (.075, -.03), (.02, -.01), (.014, .02), (.022, .08), (.014, .14), (.01, .24)], 48, (.94, .7, 0)); lathe('ls', lamp, [(.13, .2), (.085, .40), (.082, .40), (.127, .2)], 64, (.94, .7, 0))
    box('ck', blk, (.15, .05, .07), (.78, .52, -.005), (0, 0, -.25), .008); text('ct', led, '2:07', .05, (.7735, .4935, -.003), (pi / 2, 0, -.25), .0006); box('wall', mat('bnd_wall', (.13, .15, .22), .95), (4, .05, 3), (0, .98, .9), bevel=0); box('hb', wd, (1.9, .06, .62), (0, .92, .12), bevel=.02); out('bn_bed')
def flatpack():
    """open flat-pack box with loose furniture boards, screws, hex key and a folded manual on the floor; floor z=0"""
    reset(); r = random.Random(6); cd = mat('bnf_card', (.50, .33, .18), .92); cd2 = mat('bnf_card2', (.40, .25, .13), .95); wd = mat('bnf_board', (.80, .74, .62), .5); ed = mat('bnf_edge', (.62, .47, .30), .7); st = mat('bnf_steel', (.55, .56, .6), .3, .95); pp = mat('bnf_paper', (.88, .87, .83), .85); ink = mat('bnf_ink', (.03, .03, .035), .8); fo = mat('bnf_foam', (.86, .87, .9), .9); hole = mat('bnf_hole', (.05, .04, .03), .9); tp = mat('bnf_tape', (.72, .60, .38), .35)
    W_, D, Hh, t = 1.5, .9, .34, .012
    for s in (-1, 1): box('a', cd, (W_, t, Hh), (0, s * D / 2, Hh / 2), bevel=.002); box('b', cd, (t, D, Hh), (s * W_ / 2, 0, Hh / 2), bevel=.002); f = box('fl', cd, (W_ - .02, D / 2, t * .8), (0, D / 2 + D / 4 * .82, Hh - .11), (-.62, 0, 0), .002) if s > 0 else None; g = box('fs', cd, (.3, D - .02, t * .8), (s * (W_ / 2 + .12), 0, Hh - .06), (0, s * .75, 0), .002)
    box('bt', cd2, (W_, D, t), (0, 0, t / 2), bevel=.001); text('lb', ink, 'LIFE', .2, (-.35, -D / 2 - .0075, .17), (pi / 2, 0, 0), .0008); text('lb2', ink, 'SOME ASSEMBLY REQUIRED', .042, (.33, -D / 2 - .0075, .2), (pi / 2, 0, 0), .0006)
    for k in range(3): box('ic', ink, (.05, .0015, .05), (.2 + k * .1, -D / 2 - .0068, .11), bevel=.004)
    def board(loc, sz, rot):
        b = here(); box('bd', wd, sz, bevel=.003); box('be', ed, (sz[0] + .0008, sz[1] - .006, sz[2] - .004), bevel=0)
        for sx in (-1, 1):
            for sy in (-1, 1): cyl('ho', hole, .006, .0015, (sx * (sz[0] / 2 - .04), sy * (sz[1] / 2 - .04), sz[2] / 2 + .0004), seg=20)
        group(Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4(), b)
    board((-.05, .05, .33), (1.25, .34, .025), (.18, -.10, .10)); board((.1, -.12, .37), (1.1, .26, .025), (-.22, .12, -.16)); board((-.2, .2, .29), (.9, .3, .025), (.05, .05, .4)); board((.42, .1, .43), (.62, .24, .025), (.35, -.25, .8))
    for k in range(4): b = here(); lathe('lg', wd, [(.012, 0), (.02, .02), (.026, .3), (.03, .42), (0, .42)], 32); group(Matrix.Translation((-.45 + k * .13, -.22 + .05 * k, .36 + k * .012)) @ Euler((1.35, 0, .5 + k * .3)).to_matrix().to_4x4(), b)
    for k in range(3): displace(box('fm', fo, (.24, .14, .1), (-.5 + k * .48, .33, .22), (r.random(), r.random(), r.random()), .02, 3), .02, .06, k, 1)
    for k in range(16):
        x, y = r.uniform(-.75, .6), r.uniform(-1.12, -.78); a = r.random() * 6.28; b = here(); cyl('sh', st, .0052, .06, (0, 0, .0), (0, pi / 2, 0), seg=16); cyl('hd', st, .011, .008, (.033, 0, 0), (0, pi / 2, 0), seg=24)
        for q in range(9): lathe('th', st, [(.0052, -.0018), (.0068, 0), (.0052, .0018)], 14, (-.026 + q * .0055, 0, 0), (0, pi / 2, 0))
        group(Matrix.Translation((x, y, .011)) @ Matrix.Rotation(a, 4, 'Z'), b)
    tube('hx', st, [(.42, -.92, .009), (.62, -.86, .009), (.655, -.85, .009), (.665, -.88, .009), (.68, -.93, .009)], .0075, 6)
    b = here(); box('mn', pp, (.21, .29, .003), bevel=.0008); box('mn2', pp, (.21, .29, .002), (.004, .003, .0025), (0, 0, .02), .0006); text('mt', ink, 'ATP', .07, (0, .07, .0042), (0, 0, 0), .0004); 
    for k in range(3): ringx = -.055 + k * .055; lathe('mr', ink, [(.017, 0), (.022, 0), (.022, .0012), (.017, .0012)], 24, (ringx, -.02, .0036)); 
    text('mq', ink, '?', .06, (0, -.09, .0042), (0, 0, 0), .0004); group(Matrix.Translation((-.22, -.95, .003)) @ Matrix.Rotation(.3, 4, 'Z'), b); out('bn_flatpack')
def parcel():
    """front porch at dusk with a parcel on the mat; floor z=0, door at y=0 facing -Y"""
    reset(); r = random.Random(8); br = mat('bnq_brick', (.26, .10, .07), .92); mo = mat('bnq_mortar', (.20, .18, .16), .96); dr = mat('bnq_door', (.03, .12, .16), .38); tr = mat('bnq_trim', (.74, .73, .68), .6); bs = mat('bnq_brass', (.85, .58, .2), .25, .95); st = mat('bnq_stone', (.34, .33, .31), .9); ma = mat('bnq_mat', (.20, .12, .06), 1.); ink = mat('bnq_ink', (.02, .02, .022), .8); cd = mat('bnq_card', (.52, .35, .19), .9); tp = mat('bnq_tape', (.30, .42, .78), .4); lb = mat('bnq_label', (.9, .9, .87), .7); lit = mat('bnq_lamp', (1., .78, .45), .4, 0, 5); gl = mat('bnq_glass', (.9, .75, .5), .1, 0, .9); blk = mat('bnq_iron', (.02, .02, .022), .5, .7); gr = mat('bnq_leaf', (.04, .15, .05), .8); pot = mat('bnq_pot', (.45, .2, .12), .85)
    box('w', mo, (5, .2, 3.4), (0, .16, 1.7), bevel=0)
    for z in range(42):
        for i in range(-11, 12):
            x = i * .232 + (z % 2) * .116
            if abs(x) < .66 and z * .08 < 2.35: continue
            box('b', br, (.22, .03, .07), (x, .055 + r.uniform(-.003, .003), .04 + z * .08), bevel=.004, seg=1)
    for s in (-1, 1): box('jt', tr, (.12, .16, 2.3), (s * .56, .06, 1.15), bevel=.012)
    box('jh', tr, (1.36, .18, .16), (0, .05, 2.34), bevel=.02); box('d', dr, (1.0, .06, 2.24), (0, .045, 1.13), bevel=.006)
    for sx in (-1, 1):
        for z, h in ((.42, .5), (1.1, .56)): box('pn', dr, (.36, .03, h), (sx * .23, .012, z), bevel=.014, seg=3)
        box('pg', gl, (.36, .015, .42), (sx * .23, .012, 1.78), bevel=.004)
    cyl('kn', bs, .035, .03, (.4, .005, 1.02), (pi / 2, 0, 0)); lathe('kb', bs, [(0, .04), (.03, .035), (.036, .015), (.02, 0), (.012, -.02)], 32, (.4, -.03, 1.02), (pi / 2, 0, 0)); box('sl', bs, (.24, .012, .05), (0, .012, .84), bevel=.004)
    box('fl', st, (5, 2.6, .12), (0, -1.3, -.06), bevel=.01); box('fs', st, (5, .5, .12), (0, -2.8, -.2), bevel=.012); box('mt', ma, (.95, .58, .022), (0, -.48, .011), bevel=.006); text('mtx', ink, 'EARTH', .2, (0, -.48, .0225), (0, 0, 0), .0012)
    box('lp', blk, (.12, .08, .2), (.86, -.02, 1.72), bevel=.01); box('ll', lit, (.08, .06, .14), (.86, -.065, 1.72), bevel=.006); box('lt', blk, (.15, .14, .02), (.86, -.05, 1.83), bevel=.005)
    b = here(); box('pc', cd, (.44, .34, .27), (0, 0, .135), bevel=.004); box('tp', tp, (.442, .06, .271), (0, 0, .1355), bevel=.0008); box('tp2', tp, (.06, .342, .271), (0, 0, .1355), bevel=.0008) if False else None; box('lb', lb, (.15, .002, .1), (-.11, -.171, .15), bevel=.0006); text('l1', ink, 'TO: EARTH', .02, (-.11, -.1725, .175), (pi / 2, 0, 0), .0003); text('l2', ink, 'FROM: SPACE', .017, (-.11, -.1725, .15), (pi / 2, 0, 0), .0003)
    for k in range(20): box('bc', ink, (.0022 + .002 * (k % 3 == 0), .001, .022), (-.165 + k * .0058, -.1722, .117), bevel=0)
    text('ar', ink, 'FRAGILE', .05, (.12, -.1715, .1), (pi / 2, 0, 0), .0004); group(Matrix.Translation((.02, -.5, .024)) @ Matrix.Rotation(.28, 4, 'Z'), b)
    for sx in (-1, 1):
        lathe('pt', pot, [(0, 0), (.13, 0), (.17, .26), (.19, .27), (.19, .31), (.16, .31), (.15, .27), (0, .27)], 48, (sx * 1.05, -.38, 0))
        for k in range(620): a = r.random() * 6.28; u = r.random(); q = .23 * math.sin(math.acos(1 - 2 * u)); box('lf', gr, (.05, .028, .004), (sx * 1.05 + q * math.cos(a), -.38 + q * math.sin(a), .52 + .24 * (1 - 2 * u)), (r.random() * 3, r.random() * 3, r.random() * 3), bevel=0)
    out('bn_porch')
def scale():
    """kitchen-lab scale with a bar of soap on one pan of a two-pan balance? -> digital scale + sample dish"""
    reset(); wh = mat('bns_white', (.82, .83, .85), .3); st = mat('bns_steel', (.66, .67, .70), .25, .95); blk = mat('bns_black', (.015, .017, .02), .3); led = mat('bns_led', (.35, 1., .6), .5, 0, 3); gl = mat('bns_glass', (.9, .95, 1.), .03, 0, 0, .16); r = random.Random(3); rk = [mat(f'bns_rock{i}', c, .95) for i, c in enumerate([(.022, .021, .021), (.035, .033, .032), (.014, .014, .015)])]
    box('b', wh, (.34, .36, .07), (0, 0, .035), bevel=.018, seg=5); box('p', blk, (.2, .004, .045), (0, -.1795, .037), bevel=.004); text('t', led, '121.6 g', .034, (0, -.1822, .037), (pi / 2, 0, 0), .0004); cyl('pn', st, .13, .012, (0, .01, .083), seg=96, bevel=.004); cyl('ps', st, .03, .02, (0, .01, .072))
    lathe('ds', gl, [(0, .09), (.095, .09), (.1, .095), (.108, .13), (.104, .13), (.096, .097), (0, .094)], 96, (0, .01, 0))
    for k in range(420):
        a = r.random() * 6.28; q = r.random() ** .5 * .086; s = .0022 + r.random() ** 5 * .017; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=s)
        off = [Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized() for _ in range(7)]; dd = [r.uniform(.45, .85) for _ in off]
        for v in bm.verts:
            for o, d in zip(off, dd):
                e = v.co.dot(o) - s * d
                if e > 0: v.co -= o * e
        bmesh.ops.scale(bm, vec=(1, r.uniform(.6, 1), r.uniform(.5, .9)), verts=bm.verts); me = bpy.data.meshes.new('r'); bm.to_mesh(me); link(me, 'r', r.choice(rk), False, loc=(q * math.cos(a), .01 + q * math.sin(a), .096 + s * .5 + (1 - q / .086) * r.random() * .022), rot=(r.random() * 3, r.random() * 3, r.random() * 3))
    out('bn_scale')
def cell():
    """a cutaway cell: membrane bowl, nucleus, mitochondria"""
    reset(); r = random.Random(5); mem = mat('bnc_membrane', (.95, .42, .50), .3); cyt = mat('bnc_inside', (.55, .10, .22), .55); nu = mat('bnc_nucleus', (.42, .16, .72), .32); nu2 = mat('bnc_nucleolus', (.80, .45, 1.), .4); mt = mat('bnc_mito', (.98, .52, .10), .35); cr = mat('bnc_crista', (.75, .18, .05), .5); er = mat('bnc_er', (.20, .45, .85), .4); ve = mat('bnc_ves', (.25, .8, .65), .3); n = 40
    lathe('m', mem, [(math.sin(t) * 1.0, -math.cos(t) * 1.0) for t in [pi * .62 * k / n for k in range(n + 1)]] + [(math.sin(pi * .62) * .965, -math.cos(pi * .62) * .965)], 128); lathe('ci', cyt, [(math.sin(t) * .955, -math.cos(t) * .955) for t in [pi * .62 * k / n for k in range(n + 1)]], 128)
    lathe('nu', nu, [(math.sin(t) * .36, -math.cos(t) * .36) for t in [pi * .7 * k / 24 for k in range(25)]], 72, (-.12, .1, -.08)); lathe('nl', nu2, [(math.sin(t) * .14, -math.cos(t) * .14) for t in [pi * k / 20 for k in range(21)]], 40, (-.1, .06, .02))
    for x, y, z, a in ((.5, -.28, -.1, .4), (.42, .45, -.05, 1.6), (-.45, -.48, -.12, -.6), (-.62, .32, .02, 1.0), (.08, -.66, -.02, .1), (.68, .1, .12, 1.2)):
        b = here(); prof = [(math.sin(t) * .105, -.12 - math.cos(t) * .105) for t in [pi / 2 * k / 12 for k in range(13)]] + [(.105, .12)] + [(math.cos(t) * .105, .12 + math.sin(t) * .105) for t in [pi / 2 * k / 12 for k in range(1, 13)]]; seg = 48; v, f = [], []
        lathe('mo', mt, prof, 48, rot=(pi / 2, 0, 0))
        for k in range(5): tube('cr', cr, [(-.07, -.14 + k * .07, .083), (0, -.115 + k * .07, .108), (.07, -.14 + k * .07, .083)], .013, 4)
        group(Matrix.Translation((x, y, z)) @ Euler((r.uniform(-.3, .3), r.uniform(-.3, .3), a)).to_matrix().to_4x4(), b)
    for k in range(4): R_ = .44 + k * .055; tube('er', er, [(-.12 + R_ * math.cos(t), .1 + R_ * math.sin(t), -.06 + .03 * math.sin(t * 7)) for t in [2.2 + j * .11 for j in range(16)]], .019, 4)
    for k in range(26): a = r.random() * 6.28; q = r.uniform(.45, .8); s = r.uniform(.02, .045); lathe('v', ve, [(math.sin(t) * s, -math.cos(t) * s) for t in [pi * j / 10 for j in range(11)]], 20, (q * math.cos(a), q * math.sin(a), r.uniform(-.2, .15)))
    out('bn_cell')
def asteroid():
    """Bennu: spinning-top shape, equatorial ridge, boulder-strewn; radius about 1"""
    reset(); r = random.Random(14); base = mat('bna_soil', (.060, .056, .053), .96); dk = mat('bna_dark', (.034, .032, .031), .96); lt = mat('bna_light', (.115, .108, .10), .95)
    from mathutils import noise
    def rad(n):
        la = math.asin(max(-1, min(1, n.z))); lo = math.atan2(n.y, n.x); R = .90 + .13 * math.exp(-(la / .30) ** 2) - .015 * abs(n.z) + .022 * math.cos(4 * lo) * math.cos(la) + .02 * math.sin(3 * lo + 1)
        p = n * 1.7; R += .045 * noise.noise(p) + .022 * noise.noise(p * 2.7) + .010 * noise.noise(p * 6.1) + .0045 * noise.noise(p * 14); return R
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=7, radius=1)
    for v in bm.verts: n = v.co.normalized(); v.co = n * rad(n)
    me = bpy.data.meshes.new('b'); bm.to_mesh(me); link(me, 'b', base)
    V_ = {base.name: ([], []), dk.name: ([], []), lt.name: ([], [])}; proto = []
    for q in range(28):
        bb = bmesh.new(); bmesh.ops.create_icosphere(bb, subdivisions=2 if q < 14 else 1, radius=1); pl = [(Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized(), r.uniform(.5, .88)) for _ in range(9)]
        for v in bb.verts:
            for o, d in pl:
                e = v.co.dot(o) - d
                if e > 0: v.co -= o * e
        proto.append(([v.co.copy() for v in bb.verts], [tuple(v.index for v in f.verts) for f in bb.faces]))
    for k in range(5200):
        u = r.uniform(-1, 1); a = r.random() * 6.283; n = Vector((math.sqrt(1 - u * u) * math.cos(a), math.sqrt(1 - u * u) * math.sin(a), u)); s = .0045 * (1 - r.random()) ** (-1 / 2.35); s = min(s, .13); pv, pf = r.choice(proto[:14] if s > .022 else proto[14:]); Q = Matrix.Translation(n * (rad(n) + s * .15)) @ Euler((r.random() * 6, r.random() * 6, r.random() * 6)).to_matrix().to_4x4() @ Matrix.Diagonal((s, s * r.uniform(.6, 1), s * r.uniform(.5, .9), 1)); nm = r.choices((base.name, dk.name, lt.name), (5, 4, 1.3))[0]; d = V_[nm]; o = len(d[0]); d[0].extend([tuple(Q @ p) for p in pv]); d[1].extend([tuple(i + o for i in f) for f in pf])
    for nm, (v, f) in V_.items(): me = bpy.data.meshes.new(nm); me.from_pydata(v, [], f); link(me, nm, M[nm], False)
    out('bn_bennu')
F = dict(asteroid=asteroid, molecules=molecules, battery=battery, phone=phone, bed=bed, flatpack=flatpack, parcel=parcel, scale=scale, cell=cell)
for k in (ONLY or F): F[k]()
