"""Solar-wind (PUNCH) and Alaknanda Short models. Run: python3 blender_solar_alak.py assets [names]"""
from bl_kit import *
from bl_kit import M
def sph(n, m, r, loc=(0, 0, 0), seg=48, k=24): return lathe(n, m, [(math.sin(t * pi / k) * r, -math.cos(t * pi / k) * r) for t in range(k + 1)], seg, loc)
def punch():
    """PUNCH-style small satellite: suitcase-sized bus, two solar wings, wide-field imager with stacked baffles; 1 u = 1 m, camera looks +Z"""
    reset(); gold = mat('sw_gold', (.95, .62, .22), .3, .95); alu = mat('sw_alu', (.66, .67, .70), .32, .9); blk = mat('sw_black', (.018, .018, .02), .55); wh = mat('sw_white', (.82, .83, .84), .45); cell = mat('sw_cell', (.02, .045, .17), .14, .5); lens = mat('sw_lens', (.02, .03, .09), .04, .3); r = random.Random(4)
    box('b', gold, (.58, .42, .36), bevel=.012)
    for s in (-1, 1):
        for i in range(3):
            for j in range(2): box('p', wh if (i + j) % 2 else alu, (.17, .012, .15), (-.19 + i * .19, s * .214, -.085 + j * .17), bevel=.004)
        for k in range(8): cyl('s', blk, .005, .006, (-.26 + k * .074, s * .212, .172), (pi / 2, 0, 0), seg=6)
    for i in range(4): box('fr', alu, (.018, .44, .018), ((-1) ** i * .285, 0, (.175 if i < 2 else -.175)), bevel=.003)
    # wide-field imager: baffle trough
    box('wb', blk, (.46, .32, .02), (0, 0, .19), bevel=.004)
    for k in range(7): h = .05 + k * .028; box('bf', blk, (.44, .006, h), (0, -.13 + k * .042, .2 + h / 2), bevel=.001); box('bfe', alu, (.44, .0075, .004), (0, -.13 + k * .042, .2 + h), bevel=.0005)
    for s in (-1, 1): box('wsd', blk, (.008, .32, .2), (s * .224, 0, .27), bevel=.002)
    cyl('le', alu, .05, .07, (0, -.15, .235), (-.5, 0, 0)); cyl('lg', lens, .038, .008, (0, -.133, .268), (-.5, 0, 0))
    for s in (-1, 1):
        cyl('hg', alu, .014, .4, (s * .31, 0, 0), (pi / 2, 0, 0))
        for i in range(2):
            cx = s * (.60 + i * .56); box('pf', alu, (.54, .5, .012), (cx, 0, 0), bevel=.003)
            for a in range(6):
                for c in range(5): box('ce', cell, (.08, .09, .004), (cx - .22 + a * .088, -.195 + c * .0975, .0085), bevel=.001); box('cb', wh, (.08, .09, .002), (cx - .22 + a * .088, -.195 + c * .0975, -.007), bevel=.0005)
    for x, y in ((.2, .15), (-.2, -.15)): cyl('an', wh, .02, .05, (x, y, -.2)); lathe('ac', wh, [(0, -.24), (.03, -.235), (.034, -.22), (.02, -.2)], 24, (x, y, 0))
    out('sw_punch')
def suitcase():
    """hard-shell rolling suitcase standing on z=0"""
    for nm, col in (('a', (.55, .04, .05)), ('b', (.04, .14, .42)), ('c', (.80, .45, .05)), ('d', (.04, .30, .20))):
        reset(); sh = mat('sc_shell_' + nm, col, .28, .1); blk = mat('sc_black', (.02, .02, .022), .55); alu = mat('sc_alu', (.7, .71, .74), .25, .95)
        for s in (-1, 1):
            box('h', sh, (.46, .125, .64), (0, s * .066, .39), bevel=.05, seg=6)
            for k in range(7): box('r', sh, (.022, .016, .5), (-.165 + k * .055, s * .126, .39), bevel=.007, seg=3)
        box('z', blk, (.465, .012, .645), (0, 0, .39), bevel=.05, seg=5)
        for x in (-.17, .17):
            for y in (-.075, .075): cyl('w', blk, .028, .022, (x, y, .03), (pi / 2, 0, 0), seg=28); box('wf', alu, (.03, .035, .04), (x, y, .062), bevel=.005)
        for s in (-1, 1): cyl('t', alu, .008, .36, (s * .09, .075, .87)); 
        box('hd', blk, (.23, .032, .035), (0, .075, 1.05), bevel=.014, seg=4); tube('hg', blk, [(-.07, 0, .71), (-.06, 0, .75), (.06, 0, .75), (.07, 0, .71)], .011); box('lk', alu, (.05, .02, .07), (.235, 0, .45), bevel=.005)
        b = here(); box('tg', mat('sc_tag', (.9, .88, .8), .8), (.05, .003, .085), bevel=.004); group(Matrix.Translation((-.1, -.02, .68)) @ Euler((.2, .35, 0)).to_matrix().to_4x4(), b)
        out('sc_' + nm)
def glasses():
    reset(); fr = mat('sg_frame', (.02, .02, .023), .18, .1); ln = mat('sg_lens', (.035, .05, .085), .04, .35, 0, .72); ch = mat('sg_hinge', (.75, .76, .78), .2, 1.); n = 40
    def sh(k): 
        P = []
        for i in range(n): t = 2 * pi * i / n; c, s = math.cos(t), math.sin(t); x = .272 * math.copysign(abs(c) ** .78, c); y = .215 * math.copysign(abs(s) ** .82, s) - .03 * (c * .5) * k; P.append((x * (1 + .06 * s), y))
        return P
    for s in (-1, 1):
        P = sh(s); cx = s * .335; f = lambda x: -.16 * (x) ** 2
        tube('rim', fr, [(cx + x, y, f(cx + x)) for x, y in P] + [(cx + P[0][0], P[0][1], f(cx + P[0][0]))], .026, 6)
        v = [(cx, 0, f(cx) + .02)] + [(cx + x * q, y * q, f(cx + x * q) + .02 * (1 - q * q)) for q in (.33, .66, .99) for x, y in P]; F = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + a * n + i, 1 + (a + 1) * n + i, 1 + (a + 1) * n + (i + 1) % n, 1 + a * n + (i + 1) % n) for a in range(2) for i in range(n)]; me = bpy.data.meshes.new('l'); me.from_pydata(v, [], F); link(me, 'l', ln).modifiers.new('so', 'SOLIDIFY').thickness = .012
        x0 = s * .635; z0 = f(x0); box('hb', fr, (.05, .075, .05), (x0, .1, z0 - .02), bevel=.014); cyl('hs', ch, .012, .04, (x0 + s * .02, .1, z0 - .04), (pi / 2, 0, 0)); tube('arm', fr, [(x0 + s * .012, .1, z0 - .05), (x0 + s * .02, .1, z0 - .5), (x0, .095, z0 - .92), (x0 - s * .02, .02, z0 - 1.18), (x0 - s * .03, -.12, z0 - 1.32)], .021, 8)
    tube('br', fr, [(-.085, .07, .004), (-.03, .115, .016), (.03, .115, .016), (.085, .07, .004)], .024, 6); 
    for s in (-1, 1): sph('np', mat('sg_pad', (.2, .2, .22), .4), .026, (s * .085, -.045, -.045))
    out('sw_glasses')
def urchin():
    reset(); r = random.Random(2); bd = mat('su_body', (.07, .012, .06), .6); sp = mat('su_spine', (.20, .035, .17), .38); tp = mat('su_tip', (.70, .32, .62), .35); sk = mat('su_sucker', (.75, .40, .35), .5); N = 620; ga = pi * (3 - math.sqrt(5)); sph('b', bd, .5, seg=72, k=36)
    for i in range(N):
        z = 1 - 2 * (i + .5) / N; a = i * ga; d = Vector((math.sqrt(1 - z * z) * math.cos(a), math.sqrt(1 - z * z) * math.sin(a), z)); d = (d + Vector((r.gauss(0, .06), r.gauss(0, .06), r.gauss(0, .06)))).normalized(); L = r.uniform(.5, .95) if r.random() < .75 else r.uniform(.25, .45); q = d.to_track_quat('Z', 'Y').to_euler(); cyl('s', sp, .017, L * .8, tuple(d * (.48 + L * .4)), q, .008, seg=8, bevel=0); cyl('t', tp, .008, L * .22, tuple(d * (.48 + L * .8 + L * .11)), q, .0012, seg=8, bevel=0)
        if i % 3 == 0: sph('k', bd, .03, tuple(d * .49), 10, 6)
    out('sw_urchin')
def stopwatch():
    for nm, hrs in (('watch', 0),):
        reset(); ch = mat('wt_chrome', (.78, .79, .82), .16, 1.); fc = mat('wt_face', (.90, .89, .85), .5); ink = mat('wt_ink', (.015, .015, .02), .6); red = mat('wt_red', (.80, .05, .04), .35); grn = mat('wt_green', (.10, .68, .28), .4); gl = mat('wt_glass', (.9, .95, 1.), .02, 0, 0, .07)
        lathe('c', ch, [(0, -.16), (.9, -.16), (1.02, -.1), (1.06, 0), (1.04, .08), (.98, .13), (.93, .13), (.92, .06)], 128); cyl('f', fc, .925, .02, (0, 0, .05), seg=128); lathe('g', gl, [(.93, .11), (.6, .14), (0, .155)], 96)
        for k in range(60): t = 2 * pi * k / 60; L = .12 if k % 5 == 0 else .055; box('tk', ink, (.02 if k % 5 == 0 else .009, L, .004), ((.86 - L / 2) * math.sin(t), (.86 - L / 2) * math.cos(t), .062), (0, 0, -t), bevel=0)
        for k in range(12): t = 2 * pi * k / 12; text('n', ink, str(k * 5 if k else 60), .125, (.63 * math.sin(t), .63 * math.cos(t), .061), (0, 0, 0), .002)
        # green wedge: the first 30 minutes
        v = [(0, 0, .0635)] + [(.52 * math.sin(pi * i / 40), .52 * math.cos(pi * i / 40), .0635) for i in range(41)]; me = bpy.data.meshes.new('w'); me.from_pydata(v, [], [(0, i + 2, i + 1) for i in range(40)]); link(me, 'w', grn, False)
        cyl('st', ch, .1, .2, (0, 1.13, 0), (pi / 2, 0, 0)); cyl('cr', ch, .16, .16, (0, 1.3, 0), (pi / 2, 0, 0), seg=48)
        for k in range(28): t = 2 * pi * k / 28; box('kn', ch, (.016, .15, .02), (.162 * math.cos(t), 1.3, .162 * math.sin(t)), (0, -t, 0), .004)
        for s in (-1, 1): b = here(); cyl('b1', ch, .05, .16, (0, 1.12, 0), (pi / 2, 0, 0)); cyl('b2', red, .085, .08, (0, 1.22, 0), (pi / 2, 0, 0)); group(Matrix.Rotation(s * .7, 4, 'Z'), b)
        tube('rg', ch, [(.12 * math.cos(t), 1.3 + .22 * math.sin(t) + .02, 0) for t in [pi * k / 14 for k in range(15)]], .022); out('sw_watch')
    reset(); red = mat('wt_red', (.80, .05, .04), .35); box('h', red, (.03, .84, .012), (0, .33, .085), bevel=.004); cyl('hc', red, .055, .03, (0, 0, .088)); out('sw_hand')
def pylon():
    """lattice transmission tower, z up, 40 m tall; arms along X; insulators; plus a substation-less line"""
    reset(); st = mat('py_steel', (.40, .42, .44), .45, .8); ins = mat('py_ins', (.30, .10, .05), .25); red = mat('py_red', (1., .08, .05), .5, 0, 6)
    def bar(p, q, r=.09): p, q = Vector(p), Vector(q); d = q - p; cyl('b', st, r, d.length, tuple((p + q) / 2), d.to_track_quat('Z', 'Y').to_euler(), seg=6, bevel=0)
    def w(z): return 3.6 * (1 - z / 30) + .75 * (z / 30) if z < 30 else .75
    Z = [0, 5, 9.6, 13.8, 17.6, 21, 24, 26.8, 30, 32.5, 35, 37.5, 40]; C = lambda z: [(s * w(z), t * w(z), z) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for a, b in zip(Z, Z[1:]):
        A, B = C(a), C(b)
        for i in range(4): j = (i + 1) % 4; bar(A[i], B[i], .13); bar(A[i], B[j], .06); bar(A[j], B[i], .06); bar(B[i], B[j], .06)
    for z, L in ((27, 8), (32, 9.5), (37, 7)):
        for s in (-1, 1):
            for t in (-1, 1): bar((s * w(z), t * w(z), z), (s * L, 0, z + .3), .09); bar((s * w(z + 2.4), t * w(min(40, z + 2.4)), z + 2.4), (s * L, 0, z + .3), .07)
            for q in (.35, .65): x = s * (w(z) + (L - w(z)) * q); bar((x, -w(z) * (1 - q), z + .1), (x, w(z) * (1 - q), z + .1), .05); bar((x, 0, z + .1), (x, 0, z + 2.4 * (1 - q)), .05)
            for k in range(9): lathe('i', ins, [(.05, 0), (.24, -.05), (.2, -.1), (.05, -.14)], 20, (s * L, 0, z + .2 - k * .24))
    bar((0, 0, 40), (0, 0, 42), .1); sph('l', red, .28, (0, 0, 42.2), 20, 12); out('sw_pylon')
def bulb():
    reset(); gl = mat('bl_glass', (1., .82, .5), .2, 0, 1.0); me_ = mat('bl_base', (.6, .58, .52), .3, .95)
    lathe('g', gl, [(.4 * math.sin(t), .62 + .4 * -math.cos(t) * -1) for t in [pi * k / 40 for k in range(27)]] + [(.27, .34), (.225, .26), (.19, .18), (.17, .08)], 40); lathe('b', me_, [(.18, .1), (.19, .06), (.17, .03), (.19, 0), (.17, -.03), (.19, -.06), (.17, -.09), (.12, -.15), (0, -.17)], 24); out('sw_bulb')
def drawer():
    """an open kitchen junk drawer from above; inside floor z=0, 1 u = 1 dm-ish"""
    reset(); r = random.Random(17); wd = mat('jd_wood', (.40, .23, .11), .5); wd2 = mat('jd_front', (.55, .57, .55), .45); ch = mat('jd_chrome', (.76, .77, .8), .18, 1.); liner = mat('jd_liner', (.30, .32, .30), .9); red = mat('jd_red', (.75, .04, .04), .35); blu = mat('jd_blue', (.03, .16, .62), .35); yel = mat('jd_yellow', (.95, .68, .06), .4); blk = mat('jd_black', (.02, .02, .022), .5); wh = mat('jd_white', (.88, .87, .84), .55); grn = mat('jd_green', (.05, .45, .16), .45); cop = mat('jd_copper', (.80, .38, .16), .3, .95); rub = mat('jd_rubber', (.72, .45, .25), .7); org = mat('jd_orange', (.95, .33, .03), .4); lens = mat('jd_lens', (.8, .85, .7), .1); X, Y, Hh = 4.4, 5.4, 1.1
    box('fl', liner, (X, Y, .06), (0, 0, -.03), bevel=0)
    for s in (-1, 1): box('sd', wd, (.12, Y, Hh), (s * X / 2, 0, Hh / 2), bevel=.02)
    box('bk', wd, (X, .12, Hh), (0, Y / 2, Hh / 2), bevel=.02); box('ft', wd2, (X + .9, .2, Hh + .5), (0, -Y / 2 - .06, Hh / 2 - .08), bevel=.04, seg=4); tube('hn', ch, [(-.8, -Y / 2 - .16, .6), (-.8, -Y / 2 - .42, .6), (.8, -Y / 2 - .42, .6), (.8, -Y / 2 - .16, .6)], .06)
    items = []
    def put(fn, x, y, z, a, tl=(0, 0)): b = here(); fn(); group(Matrix.Translation((x, y, z)) @ Euler((tl[0], tl[1], a)).to_matrix().to_4x4(), b)
    def battery(c=cop):
        cyl('b', blk, .145, .95, rot=(0, pi / 2, 0), seg=32, bevel=.02); cyl('b2', c, .147, .32, (.32, 0, 0), (0, pi / 2, 0), seg=32); cyl('b3', ch, .05, .06, (.5, 0, 0), (0, pi / 2, 0))
    def key():
        lathe('k', ch, [(.09, -.02), (.21, -.02), (.21, .02), (.09, .02), (.09, -.02)], 32); box('ks', ch, (.62, .09, .035), (.48, 0, 0), bevel=.006)
        for q in range(4): box('kt', ch, (.05, .06 + .03 * (q % 2), .035), (.5 + q * .08, -.06, 0), bevel=.004)
    def screwdriver(): cyl('h', red, .13, .95, (-.45, 0, 0), (0, pi / 2, 0), .1, seg=8, bevel=.03); cyl('s', ch, .04, 1.2, (.62, 0, 0), (0, pi / 2, 0)); box('t', ch, (.14, .1, .02), (1.24, 0, 0), bevel=.004)
    def tape(): lathe('t', wh, [(.3, -.13), (.55, -.13), (.55, .13), (.3, .13), (.3, -.13)], 64); lathe('t2', yel, [(.27, -.14), (.31, -.14), (.31, .14), (.27, .14), (.27, -.14)], 64)
    def scissors():
        for s in (-1, 1): b = here(); tube('l', org, [(.27 * math.cos(t) - 1.0, .19 * math.sin(t) + s * .22, 0) for t in [2 * pi * k / 16 for k in range(17)]], .05); box('ar', org, (.5, .1, .07), (-.52, s * .1, 0), (0, 0, -s * .22), .02); box('bl', ch, (1.35, .13, .025), (.45, -s * .04, s * .014), (0, 0, -s * .06), .008); group(Matrix.Rotation(s * .13, 4, 'Z'), b)
        cyl('pv', ch, .05, .07, (-.22, 0, 0))
    def clip(): tube('c', ch, [(-.2, .05, 0), (.17, .05, 0), (.22, 0, 0), (.17, -.05, 0), (-.13, -.05, 0), (-.17, -.02, 0), (-.13, .015, 0), (.1, .015, 0)], .012, 5)
    def pen(m): cyl('p', m, .055, 1.25, rot=(0, pi / 2, 0), seg=20); cyl('pt', ch, .055, .14, (.69, 0, 0), (0, pi / 2, 0), .012); box('pc', ch, (.4, .02, .03), (-.4, 0, .07), bevel=.004)
    def ringb(m): R_ = r.uniform(.2, .34); tube('r', m, [(R_ * math.cos(t) * (1 + .2 * math.sin(2 * t)), R_ * math.sin(t), .02 * math.sin(3 * t)) for t in [2 * pi * k / 20 for k in range(21)]], .018, 5)
    def bottlecap(): lathe('bc', red, [(0, .09), (.2, .09), (.24, .05), (.26, -.02), (.24, -.02), (.22, .05), (0, .07)], 40)
    def dice():
        box('d', wh, (.3, .3, .3), bevel=.045, seg=4)
        for x, y in ((-.08, -.08), (.08, .08), (0, 0), (-.08, .08), (.08, -.08)): cyl('dp', blk, .027, .006, (x, y, .151), seg=16)
    def yoyo():
        for q in (-1, 1): lathe('yy', red if q > 0 else yel, [(0, q * .24), (.3, q * .24), (.4, q * .19), (.42, q * .1), (.3, q * .03), (0, q * .03)], 56); lathe('yr', wh, [(.12, q * .243), (.2, q * .243), (.2, q * .247), (.12, q * .247)], 40)
        cyl('ya', ch, .06, .08); tube('ys', wh, [(.1, 0, 0), (.6, .1, -.1), (.9, -.3, -.2), (1.0, -.9, -.2)], .014, 8)
    def torch(): cyl('t', blu, .17, 1.3, (-.2, 0, 0), (0, pi / 2, 0)); lathe('th', blu, [(.17, .4), (.27, .62), (.27, .84), (.22, .84)], 40, rot=(0, pi / 2, 0)); cyl('tl', lens, .23, .02, (.8, 0, 0), (0, pi / 2, 0)); box('ts', yel, (.2, .1, .06), (.1, 0, .17), bevel=.02)
    def plug():
        box('pl', wh, (.5, .5, .32), bevel=.06, seg=4)
        for s in (-1, 1): box('pp', ch, (.22, .025, .1), (.34, s * .1, 0), bevel=.004)
        tube('cb', wh, [(-.25, 0, 0), (-.7, .1, -.05), (-1.0, .6, -.1), (-.5, 1.0, -.1), (.1, .8, -.08), (.0, 1.4, -.1), (-.8, 1.7, -.1)], .045, 10)
    def measure(): lathe('m', yel, [(0, -.17), (.42, -.17), (.46, -.13), (.46, .13), (.42, .17), (0, .17)], 48); cyl('mc', blk, .25, .36, seg=40); box('mt', yel, (.9, .02, .16), (.78, -.44, 0), bevel=.003); box('mh', ch, (.03, .06, .18), (1.23, -.45, 0), bevel=.004)
    put(plug, -1.0, .6, .2, .4); put(scissors, .55, .35, .3, .95, (.05, -.08)); put(tape, -1.35, -1.55, .2, .3, (.3, .1)); put(yoyo, 1.35, 1.55, .3, .5, (.5, .2)); put(torch, .5, -1.75, .3, .35); put(measure, -.95, 1.9, .24, 2.1); put(screwdriver, 1.25, -.35, .42, 1.75, (.1, .05))
    for k in range(5): put(lambda: battery(r.choice((cop, grn, org))), r.uniform(-1.6, 1.6), r.uniform(-2.2, 2.2), .2 + r.random() * .25, r.random() * 6)
    for k in range(5): put(key, r.uniform(-1.6, 1.5), r.uniform(-2.2, 2.2), .32 + r.random() * .25, r.random() * 6, (r.uniform(-.2, .2), r.uniform(-.2, .2)))
    for m in (blu, red, blk, grn): put(lambda: pen(m), r.uniform(-1.3, 1.3), r.uniform(-1.9, 1.9), .4 + r.random() * .2, r.random() * 6, (0, r.uniform(-.12, .12)))
    for k in range(34): put(clip, r.uniform(-1.9, 1.9), r.uniform(-2.45, 2.45), .04 + r.random() * .5, r.random() * 6, (r.uniform(-.3, .3), r.uniform(-.3, .3)))
    for k in range(16): put(lambda: ringb(r.choice((rub, blu, red, grn))), r.uniform(-1.7, 1.7), r.uniform(-2.2, 2.2), .1 + r.random() * .5, r.random() * 6, (r.uniform(-.3, .3), r.uniform(-.3, .3)))
    for k in range(5): put(bottlecap, r.uniform(-1.7, 1.7), r.uniform(-2.2, 2.2), .1 + r.random() * .3, r.random() * 6, (r.uniform(-.4, .4), 0))
    for k in range(3): put(dice, r.uniform(-1.6, 1.6), r.uniform(-2.2, 2.2), .3 + r.random() * .25, r.random() * 6, (r.uniform(-.5, .5), .2))
    for k in range(26): x, y = r.uniform(-1.9, 1.9), r.uniform(-2.4, 2.4); cyl('cn', r.choice((cop, ch)), r.uniform(.14, .2), .03, (x, y, .03 + r.random() * .3), (r.uniform(-.3, .3), r.uniform(-.3, .3), 0), seg=40, bevel=.006)
    out('ak_drawer')
def blocks():
    """one glass timeline block, 1 x 1 x 1 rounded"""
    reset(); box('b', mat('ak_block', (.5, .6, .8), .12, .1), (1, 1, 1), bevel=.12, seg=6); out('ak_block')
F = dict(punch=punch, suitcase=suitcase, glasses=glasses, urchin=urchin, stopwatch=stopwatch, pylon=pylon, bulb=bulb, drawer=drawer, blocks=blocks)
for k in (ONLY or F): F[k]()
