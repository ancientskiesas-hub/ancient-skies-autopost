"""New Year's Short models: skyline, rooftop (table, champagne, hats, string lights), train car, finish flag, early dinosaurs, Triassic plants.
Run: python3 blender_newyear.py assets [names]"""
from bl_kit import *
from bl_kit import M
def skyline():
    """night city, 1 unit = 1 m, viewer near the origin looking toward -Y -> +Y; the ball tower stands at (0, 260)"""
    reset(); r = random.Random(5); W = [mat(f'ny_wall{i}', c, .7) for i, c in enumerate([(.035, .04, .055), (.05, .045, .05), (.03, .035, .05), (.06, .055, .05)])]; roof = mat('ny_roof', (.03, .03, .035), .9); glassd = mat('ny_glass', (.02, .03, .05), .12, .5)
    L = [mat(f'ny_win{i}', c, .5, 0, e) for i, (c, e) in enumerate([((1., .72, .38), 2.2), ((1., .85, .62), 1.7), ((.65, .82, 1.), 1.5), ((1., .6, .25), 1.2)])]; red = mat('ny_beacon', (1., .08, .05), .5, 0, 6); steel = mat('ny_steel', (.4, .42, .46), .35, .9)
    V = {}; 
    def quad(m, pts): d = V.setdefault(m.name, ([], [])); o = len(d[0]); d[0].extend(pts); d[1].append((o, o + 1, o + 2, o + 3))
    def bld(x, y, w, d, h, z0=0, dens=.45):
        m = glassd if r.random() < .3 else r.choice(W); box('b', m, (w, d, h), (x, y, z0 + h / 2), bevel=.25, seg=1)
        fl = 3.6; ww = 1.7; warm = r.choice(L[:2] + [L[2]])
        for side in range(4):
            wid = w if side % 2 == 0 else d; nx = int(wid / 2.7)
            for j in range(1, int(h / fl) - 1):
                lit = r.random() < .12
                for i in range(nx):
                    if r.random() > (dens if not lit else .95): continue
                    u = (i + .5) / nx * wid - wid / 2; z = z0 + j * fl; hh = 2.0; e = .28; mm = warm if r.random() < .8 else r.choice(L)
                    if side == 0: p = [(x + u - ww / 2, y - d / 2 - e, z), (x + u + ww / 2, y - d / 2 - e, z), (x + u + ww / 2, y - d / 2 - e, z + hh), (x + u - ww / 2, y - d / 2 - e, z + hh)]
                    elif side == 1: p = [(x + w / 2 + e, y + u - ww / 2, z), (x + w / 2 + e, y + u + ww / 2, z), (x + w / 2 + e, y + u + ww / 2, z + hh), (x + w / 2 + e, y + u - ww / 2, z + hh)]
                    elif side == 3: p = [(x - w / 2 - e, y + u + ww / 2, z), (x - w / 2 - e, y + u - ww / 2, z), (x - w / 2 - e, y + u - ww / 2, z + hh), (x - w / 2 - e, y + u + ww / 2, z + hh)]
                    else: continue
                    quad(mm, p)
        if h > 60 and r.random() < .6: cyl('an', steel, .4, 18, (x, y, z0 + h + 9), r2=.12, seg=8); box('bc', red, (.9, .9, .9), (x, y, z0 + h + 18.3))
        if r.random() < .5: box('hv', roof, (w * .3, d * .3, 4), (x + w * .15, y, z0 + h + 2)); 
        if r.random() < .3: cyl('wt', W[3], 2.6, 5, (x - w * .25, y - d * .2, z0 + h + 5.5), seg=20); cyl('wtr', roof, 2.8, 2, (x - w * .25, y - d * .2, z0 + h + 9), r2=.1, seg=20)
    for row in range(9):
        y = 120 + row * 62
        for k in range(-9, 10):
            x = k * 36 + r.uniform(-7, 7)
            if abs(x) < 24 + row * 0 and row in (1, 2): continue
            h = r.uniform(28, 75) + row * 9 + (r.random() < .16) * r.uniform(40, 130) - (120 if False else 0); w, d = r.uniform(20, 31), r.uniform(20, 31); bld(x, y + r.uniform(-9, 9), w, d, h)
            if h > 95: bld(x, y, w * .62, d * .62, h * .28, h)
    # the ball tower
    bld(0, 262, 26, 26, 112, dens=.7); bld(0, 262, 17, 17, 26, 112, dens=.8); cyl('pole', steel, .7, 46, (0, 262, 161), r2=.4, seg=16)
    for k in range(12): z = 140 + k * 3.6; lathe('rg', steel, [(1.0, z), (1.25, z + .15), (1.0, z + .3)], 16, (0, 262, 0))
    gnd = mat('ny_street', (.02, .02, .024), .5, .1); box('g', gnd, (1200, 900, 1), (0, 380, -.5), bevel=0)
    for n, (v, f) in V.items(): me = bpy.data.meshes.new(n); me.from_pydata(v, [], f); link(me, n, M[n], False)
    out('ny_skyline')
def ball():
    """the New Year's ball: a geodesic sphere of crystal triangles on a frame (radius 1)"""
    reset(); C = [mat(f'nyb_crystal{i}', c, .08, .1, e) for i, (c, e) in enumerate([((.95, .97, 1.), 1.7), ((.55, .75, 1.), 1.5), ((1., .8, .45), 1.6), ((1., .55, .8), 1.3)])]; fr = mat('nyb_frame', (.55, .57, .62), .25, .95); r = random.Random(2)
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1); 
    for f in list(bm.faces):
        c = f.calc_center_median(); vs = [(c + (v.co - c) * .86) for v in f.verts]; ap = c * 1.035; me = bpy.data.meshes.new('t'); me.from_pydata([tuple(v) for v in vs] + [tuple(ap)], [], [(0, 1, 3), (1, 2, 3), (2, 0, 3)]); link(me, 't', C[(int((c.z + 1) * 5) + int((math.atan2(c.y, c.x) + pi) * 2.2)) % 4 if r.random() < .8 else r.randrange(4)], False)
    lathe('in', fr, [(math.sin(t * pi / 32) * .985, -math.cos(t * pi / 32) * .985) for t in range(33)], 64); lathe('cap', fr, [(.0, 1.0), (.18, 1.0), (.2, 1.06), (.12, 1.12), (0, 1.12)], 32); bm.free(); out('ny_ball')
def flute(x, y, z, fill=.62, name='nyr'):
    g = mat('nyr_glass', (.93, .97, 1.), .02, 0, 0, .16); ch = mat('nyr_champagne', (1., .74, .28), .05, 0, .28, .62); fo = mat('nyr_foam', (1., .95, .82), .6, 0, .3)
    out_ = [(0, .002), (.034, .002), (.0345, .004), (.02, .007), (.0045, .013), (.0036, .03), (.0036, .085), (.006, .092), (.0155, .108), (.0225, .135), (.0245, .17), (.0235, .21), (.0215, .235)]; inn = [(.0205, .235), (.0225, .21), (.0235, .17), (.0212, .135), (.014, .11), (0, .1)]
    lathe('gl', g, out_ + inn, 64, (x, y, z)); zt = .1 + (.235 - .1) * fill
    prof = [(0, .1015)] + [(rr - .0006, zz) for rr, zz in reversed(inn[:-1]) if zz < zt] ; prof += [(.0228, zt), (0, zt)]
    lathe('lq', ch, prof, 64, (x, y, z)); lathe('fm', fo, [(.0228, zt - .001), (.0231, zt + .0012), (.021, zt + .0016), (.0195, zt + .0004)], 48, (x, y, z))
def rooftop():
    """party table on a roof terrace: table top at z = .92, table centred at origin; parapet behind at y = 1.3"""
    reset(); r = random.Random(9); wood = mat('nyr_wood', (.16, .075, .035), .42); iron = mat('nyr_iron', (.03, .03, .035), .45, .7); cloth = mat('nyr_cloth', (.02, .03, .09), .85); brick = mat('nyr_brick', (.20, .075, .05), .9); mort = mat('nyr_mortar', (.12, .11, .1), .95); cap = mat('nyr_cap', (.34, .33, .31), .8); deck = mat('nyr_deck', (.11, .07, .045), .7)
    gold = mat('nyr_gold', (.95, .62, .18), .22, .95); sil = mat('nyr_silver', (.8, .82, .86), .2, .95); red = mat('nyr_red', (.6, .03, .06), .45); blu = mat('nyr_blue', (.05, .15, .6), .45); bulb = mat('nyr_bulb', (1., .74, .38), .4, 0, 7); wire = mat('nyr_wire', (.01, .01, .01), .8); green = mat('nyr_bottle', (.02, .09, .035), .12); white = mat('nyr_white', (.85, .85, .82), .6); ice = mat('nyr_ice', (.8, .9, 1.), .05, 0, 0, .45)
    cyl('tt', wood, .62, .035, (0, 0, .9025), seg=96, bevel=.01); lathe('tc', cloth, [(0, .921), (.56, .921), (.575, .919), (.578, .915)], 96)
    lathe('tcg', gold, [(.55, .9213), (.56, .9222), (.57, .9213)], 96); cyl('tl', iron, .035, .86, (0, 0, .45)); lathe('tb', iron, [(0, .0), (.3, .0), (.3, .015), (.05, .05), (0, .05)], 48)
    flute(0, -.22, .921); flute(.27, .1, .921, .5); flute(-.3, .12, .921, .55); flute(.12, .27, .921, .45)
    # bucket with bottle
    lathe('bk', sil, [(.0, .925), (.075, .925), (.08, .93), (.1, 1.08), (.104, 1.085), (.104, 1.09), (.096, 1.088), (.094, 1.08), (.076, .935), (0, .935)], 72, (-.12, .26, 0))
    for i in range(26): a = r.random() * 6.28; q = r.random() ** .5 * .075; box('ic', ice, (.026, .026, .026), (-.12 + q * math.cos(a), .26 + q * math.sin(a), 1.055 + r.random() * .02), (r.random() * 3, r.random() * 3, r.random() * 3), bevel=.004)
    b = here(); lathe('bt', green, [(0, 0), (.036, 0), (.041, .006), (.041, .15), (.034, .19), (.018, .225), (.0145, .25), (.0145, .29)], 64); lathe('fo', gold, [(.0155, .235), (.0162, .24), (.0162, .3), (.013, .312), (0, .315)], 48); lathe('lb', white, [(.0415, .05), (.0418, .052), (.0418, .118), (.0415, .12)], 64); lathe('lg', gold, [(.0419, .056), (.0421, .058), (.0419, .06)], 64); group(Matrix.Translation((-.10, .26, .965)) @ Euler((.12, .28, 0)).to_matrix().to_4x4(), b)
    # party hats with stripes, blowers, confetti, streamers
    for hx, hy, m1, m2, tilt in ((.33, -.17, blu, gold, 0), (-.36, -.14, red, sil, .0)):
        b = here(); n = 9
        for k in range(n): z0, z1 = k * .02, (k + 1) * .02; R = lambda z: .062 * (1 - z / .185); lathe('ht', m1 if k % 2 else m2, [(max(R(z0), .001), z0), (max(R(z1), .001), z1)], 48)
        blob('pp', gold if m1 is blu else white, [((math.cos(i) * .008, math.sin(i) * .008, .185 + .006 * math.sin(i * 2)), (math.cos(i) * .008, math.sin(i) * .008, .185 + .006 * math.sin(i * 2)), .011, .011) for i in range(7)], res=.004, smooth=1); group(Matrix.Translation((hx, hy, .922)) @ Euler((tilt, 0, 0)).to_matrix().to_4x4(), b)
    for bx, by, a, m in ((-.13, -.33, .5, red), (.2, -.36, -.6, blu)):
        b = here(); pts = [(.012 * (1 + t * .16) * math.cos(t) + .03, 0, .012 * (1 + t * .16) * math.sin(t) + .02) for t in [i * .35 for i in range(48)]]; tube('bl', m, pts, .0035, 4); cyl('mp', gold, .006, .06, (-.03, 0, .008), (0, pi / 2, 0), seg=20); group(Matrix.Translation((bx, by, .921)) @ Matrix.Rotation(a, 4, 'Z'), b)
    cs = [gold, sil, red, blu]
    for i in range(240): a = r.random() * 6.28; q = r.random() ** .5 * .55; box('cf', r.choice(cs), (.009, .005, .0005), (q * math.cos(a), q * math.sin(a), .9222 + r.random() * .0006), (r.uniform(-.2, .2), r.uniform(-.2, .2), r.random() * 3), bevel=0)
    # deck, brick parapet with stone cap, string lights on posts
    for i in range(40): box('dk', deck, (6, .138, .03), (0, -2.8 + i * .143 - .5, -.016), bevel=.004)
    box('pm', mort, (6, .19, 1.0), (0, 1.42, .5), bevel=0)
    for z in range(12):
        for i in range(-13, 14): box('br', brick, (.212, .02, .068), (i * .224 + (z % 2) * .112, 1.318, .045 + z * .08), bevel=.004)
    box('cp', cap, (6.1, .3, .07), (0, 1.42, 1.035), bevel=.012)
    for sx in (-1.75, 1.75): box('po', iron, (.05, .05, 2.75), (sx, 1.32, 1.38), bevel=.006)
    for (p, q, n) in (((-1.75, 1.32, 2.7), (1.75, 1.32, 2.7), 13), ((-1.75, 1.32, 2.7), (-1.3, -2.4, 2.9), 13), ((1.75, 1.32, 2.7), (1.3, -2.4, 2.9), 13)):
        P = [Vector(p).lerp(Vector(q), t / 24) - Vector((0, 0, .32 * 4 * (t / 24) * (1 - t / 24))) for t in range(25)]; tube('wr', wire, P, .005, 6)
        for i in range(1, n): t = i / n; c = Vector(p).lerp(Vector(q), t) - Vector((0, 0, .32 * 4 * t * (1 - t))); cyl('sk', wire, .012, .035, (c.x, c.y, c.z - .02), seg=12); lathe('bu', bulb, [(0, -.085), (.014, -.08), (.024, -.062), (.022, -.045), (.011, -.032)], 20, tuple(c))
    out('ny_rooftop')
def train():
    """bullet-train seat bay: window wall at y=0 looking out to +Y, table at z=.72 under it, seats either side; 1 unit = 1 m"""
    reset(); wall = mat('nyt_wall', (.62, .60, .56), .55); trim = mat('nyt_trim', (.5, .52, .55), .3, .85); seat = mat('nyt_seat', (.035, .07, .20), .9); seat2 = mat('nyt_seat2', (.55, .38, .12), .85); wood = mat('nyt_wood', (.26, .13, .06), .38); blk = mat('nyt_rubber', (.02, .02, .022), .7); lit = mat('nyt_light', (1., .86, .66), .5, 0, 3.0); floor = mat('nyt_floor', (.06, .06, .07), .8); white = mat('nyt_white', (.82, .82, .8), .35); gls = mat('nyt_pane', (.7, .8, .9), .03, 0, 0, .04); cof = mat('nyt_coffee', (.09, .035, .012), .12)
    w, h, zc = 1.25, .82, 1.28; n = 8
    def rr(w, h, r): return [(cx + r * math.cos(a0 + pi / 2 * i / n), cz + r * math.sin(a0 + pi / 2 * i / n)) for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, pi / 2), (-w / 2 + r, -h / 2 + r, pi), (w / 2 - r, -h / 2 + r, 1.5 * pi)) for i in range(n + 1)]
    def loops(nm, m, L):
        v, f = [], []; k = len(L[0][1])
        for y, p in L: v += [(x, y, z + zc) for x, z in p]
        for a in range(len(L) - 1):
            for i in range(k): j = (i + 1) % k; f.append((a * k + i, a * k + j, (a + 1) * k + j, (a + 1) * k + i))
        me = bpy.data.meshes.new(nm); me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); o = link(me, nm, m); e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = .5
    big = [(max(-3, min(3, x * 20)), max(-zc, min(1.25, z * 20))) for x, z in rr(w, h, .12)]
    loops('wall', wall, [(0, rr(w * 1.09, h * 1.13, .15)), (0, big)]); loops('trim', trim, [(.0, rr(w * 1.1, h * 1.14, .155)), (-.016, rr(w * 1.085, h * 1.12, .15)), (-.016, rr(w * 1.02, h * 1.03, .125)), (.07, rr(w, h, .12))]); loops('gk', blk, [(.07, rr(w, h, .12)), (.06, rr(w * .985, h * .98, .115)), (.075, rr(w * .97, h * .96, .11))]); loops('pane', gls, [(.072, rr(w * .98, h * .97, .11)), (.072, rr(.004, .004, .001))])
    box('tab', wood, (1.05, .62, .03), (0, -.34, .72), bevel=.012, seg=4); box('tabe', trim, (1.07, .64, .012), (0, -.34, .705), bevel=.005); cyl('leg', trim, .03, .7, (0, -.2, .35))
    for s in (-1, 1):
        box('sb', seat, (.16, .56, .82), (s * 1.02, -.36, .98), (0, s * .14, 0), bevel=.06, seg=5); box('sc', seat, (.5, .56, .16), (s * .82, -.36, .46), bevel=.05, seg=5); box('hr', seat2, (.13, .40, .2), (s * 1.055, -.36, 1.42), (0, s * .14, 0), bevel=.05, seg=5); box('ar', wood, (.42, .06, .035), (s * .82, -.67, .70), bevel=.014, seg=3)
        for k in range(4): box('st', seat2, (.004, .02, .6), (s * .925, -.17 - k * .125, .98), (0, s * .14, 0), bevel=.001)
    box('ls', lit, (5, .03, .035), (0, -.05, 2.02), bevel=.01); box('lsh', wall, (5, .28, .05), (0, -.15, 2.06), bevel=.02); box('fl', floor, (6, 3, .02), (0, -1.4, -.01)); box('rail', trim, (5, .03, .03), (0, -.03, .60), bevel=.01)
    # coffee cup + saucer
    lathe('sa', white, [(0, .737), (.04, .737), (.07, .746), (.072, .748), (.042, .742), (0, .742)], 64, (.27, -.4, 0)); lathe('cu', white, [(0, .743), (.024, .743), (.036, .765), (.042, .80), (.0425, .812), (.0405, .812), (.039, .80), (.033, .767), (0, .752)], 64, (.27, -.4, 0)); lathe('cf', cof, [(0, .803), (.0388, .803)], 64, (.27, -.4, 0)); tube('ch', white, [(.311, -.4, .80), (.334, -.4, .80), (.334, -.4, .77), (.306, -.4, .766)], .0045)
    flute(-.12, -.42, .735, .62); out('ny_train')
def flag():
    reset(); w = mat('nyf_white', (.88, .88, .86), .8); b = mat('nyf_black', (.02, .02, .022), .8); p = mat('nyf_pole', (.7, .72, .75), .25, .9); g = mat('nyf_gold', (.95, .62, .18), .2, .95); nx, nz = 8, 6
    def P(u, v): return (u * 1.6 + .03, .14 * math.sin(u * 7.0 + v * .8) * (.25 + u), 2.0 + (v - .5) * 1.15 - .1 * u * u)
    for i in range(nx):
        for j in range(nz):
            s = 6; V_ = [P((i + a / s) / nx, (j + c / s) / nz) for c in range(s + 1) for a in range(s + 1)]; F = [(c * (s + 1) + a, c * (s + 1) + a + 1, (c + 1) * (s + 1) + a + 1, (c + 1) * (s + 1) + a) for c in range(s) for a in range(s)]; me = bpy.data.meshes.new('c'); me.from_pydata(V_, [], F); link(me, 'c', b if (i + j) % 2 else w).modifiers.new('so', 'SOLIDIFY').thickness = .012
    cyl('pl', p, .03, 2.75, (0, 0, 1.375)); lathe('fin', g, [(0, 2.74), (.05, 2.76), (.06, 2.81), (.04, 2.86), (0, 2.88)], 32); out('ny_flag')
def dino():
    """an early dinosaur in the style of Coelophysis: slim, two-legged, long tail; faces +X, feet at z = 0, about 2.8 m long"""
    for pose in (0, 1):
        reset(); sk = mat('nyd_skin', (.23, .15, .075), .75); bel = mat('nyd_belly', (.48, .38, .23), .8); st = mat('nyd_stripe', (.055, .035, .022), .8); eye = mat('nyd_eye', (.85, .5, .05), .08); pup = mat('nyd_pupil', (.005, .005, .005), .1); cl = mat('nyd_claw', (.04, .035, .03), .35); th = mat('nyd_tooth', (.8, .76, .65), .4); mo = mat('nyd_mouth', (.35, .08, .07), .5)
        nk = .12 if pose else 0; H = Vector((.98 - nk * .6, 0, 1.22 - nk * 1.3))
        spine = [((.0, 0, .80), (.36, 0, .84), .125, .105), ((.36, 0, .84), (.56, 0, .98 - nk * .3), .085, .05), ((.56, 0, .98 - nk * .3), tuple(H + Vector((-.16, 0, -.03))), .05, .044), ((.0, 0, .80), (-.35, 0, .82), .11, .062), ((-.35, 0, .82), (-.95, 0, .80), .062, .032), ((-.95, 0, .80), (-1.65, .1 if pose else -.1, .92), .032, .011)]
        head = [(tuple(H + Vector((-.14, 0, -.01))), tuple(H + Vector((-.03, 0, 0))), .052, .052), (tuple(H + Vector((-.03, 0, .005))), tuple(H + Vector((.19, 0, -.022))), .044, .021), (tuple(H + Vector((-.08, 0, -.035))), tuple(H + Vector((.16, 0, -.066))), .026, .013)]
        legs = []
        for s in (-1, 1):
            f = (.17 if s > 0 else -.16) * (1 if pose == 0 else -.8); hip = (-.02, s * .085, .78); kn = (.13 + f * .5, s * .115, .52); an = (-.12 + f, s * .115, .24); ft = (.0 + f, s * .115, .035)
            legs += [(hip, kn, .085, .05), (kn, an, .046, .023), (an, ft, .022, .02)]; legs += [(ft, (ft[0] + .13, s * .115 + d, .016), .021, .014) for d in (-.05, 0, .05)]
            sh = (.40, s * .07, .79); el = (.36, s * .11, .64); ha = (.50, s * .10, .60); legs += [(sh, el, .034, .023), (el, ha, .02, .014)]; legs += [(ha, (.56, s * .10 + d, .565), .013, .0095) for d in (-.02, 0, .02)]
            for d in (-.05, 0, .05): cyl('cw', cl, .010, .04, (ft[0] + .152, s * .115 + d * 1.05, .012), (0, pi / 2 + .15, 0), .001, seg=10)
            lathe('ey', eye, [(math.sin(t * pi / 12) * .013, -math.cos(t * pi / 12) * .013) for t in range(13)], 20, tuple(H + Vector((-.025, s * .038, .02)))); lathe('pu', pup, [(math.sin(t * pi / 12) * .0065, -math.cos(t * pi / 12) * .0065) for t in range(13)], 14, tuple(H + Vector((-.021, s * .0478, .021))))
            for k in range(11): cyl('to', th, .0032, .012, tuple(H + Vector((.03 + k * .0135, s * (.026 - k * .0011), -.036 - k * .0022))), (pi, 0, 0), .0004, seg=6)
        displace(blob('b', sk, spine + legs + head, res=.0115, smooth=3), .008, .035, 3, 0)
        
        out('ny_dino%d' % pose)
def plants():
    reset(); r = random.Random(4); g = mat('nyp_frond', (.045, .13, .035), .75); g2 = mat('nyp_frond2', (.09, .17, .04), .75); tr = mat('nyp_trunk', (.10, .065, .04), .95); V = {}
    def leaf(m, p, d, L, w):
        u = d.cross(Vector((0, 0, 1))); u = (u.normalized() if u.length > .01 else Vector((1, 0, 0))) * w; dd = V.setdefault(m.name, ([], [])); o = len(dd[0]); q = p + d * L; mid = p + d * L * .5 + Vector((0, 0, .02 * L)); dd[0].extend([tuple(p), tuple(mid + u), tuple(q), tuple(mid - u)]); dd[1].append((o, o + 1, o + 2, o + 3))
    def frond(m, base, az, L, el, w):
        p = base.copy(); d = Vector((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el))); n = 22; pts = [p.copy()]
        for i in range(n):
            p = p + d * L / n; d = (d + Vector((0, 0, -.095))).normalized(); pts.append(p.copy()); s = d.cross(Vector((0, 0, 1))).normalized(); k = math.sin(pi * (i + 1.5) / (n + 2)) * w
            for q in (-1, 1): leaf(m, p, (s * q + d * .5 + Vector((0, 0, -.1))).normalized(), k, .035 * L)
        tube('rb', tr, pts, .008 * L, 2)
    for (cx, cy, h) in ((0, 0, .0), (3.4, 1.2, 1.5), (-3.1, 1.8, 2.3)):   # cycad-like tree ferns + ground fern
        if h: lathe('tk', tr, [(.2, 0)] + [(.17 + .03 * (k % 2), h * k / 16) for k in range(1, 17)], 18, (cx, cy, 0))
        for k in range(22 if h else 16): frond(r.choice((g, g2)), Vector((cx, cy, h)), k * 2.4, r.uniform(1.0, 1.5) if h else r.uniform(.7, 1.0), r.uniform(.5, 1.15), .3 if h else .2)
    for cx, cy, h in ((-6.5, 7, 9), (5.8, 8.5, 11), (.8, 11, 10)):   # tall conifers (araucaria-like)
        lathe('ct', tr, [(.3, 0), (.24, h * .3), (.13, h * .8), (.03, h)], 16, (cx, cy, 0))
        for k in range(20):
            z = h * (.36 + .62 * k / 20); L = 2.6 * (1 - k / 21) + .35
            for q in range(7): frond(g, Vector((cx, cy, z)), q * .9 + k, L, .28, .34)
    for n, (v, f) in V.items(): me = bpy.data.meshes.new(n); me.from_pydata(v, [], f); link(me, n, M[n], False).data.materials[0].use_backface_culling = False
    out('ny_plants')
F = dict(skyline=skyline, ball=ball, rooftop=rooftop, train=train, flag=flag, dino=dino, plants=plants)
for k in (ONLY or F): F[k]()
