"""Dec 28, 2026: "One Cooling Loop" Short. pm_pump (ISS external pump module), pm_line (ammonia lines + quick disconnects + bail clamp),
pm_clamp (the moving clamp handle, pivot at origin), pm_allen (L hex key), pm_shelf (half-built bookshelf), pm_fridge (kitchen fridge), pm_fan.
Run: python3 blender_isspump.py assets [names]"""
from bl_kit import *
W_ = lambda: mat('white_paint', (.82, .83, .84), .42, .05)
def base():
    return dict(wh=W_(), al=mat('alu', (.62, .64, .67), .32, .9), dk=mat('dark_metal', (.09, .095, .105), .45, .7), st=mat('steel', (.72, .73, .75), .2, 1.),
        gold=mat('gold_foil', (.83, .56, .2), .28, 1.), blk=mat('black_rubber', (.02, .02, .022), .7), yel=mat('handrail', (.86, .6, .08), .45, .1), red=mat('red_paint', (.62, .04, .03), .4, .1),
        mli=mat('mli_blanket', (.78, .79, .8), .75), blue=mat('blue_anod', (.05, .16, .48), .3, .8))
def bolt(m, p, r=.012, h=.012, ax=(0, 0, 0)): cyl('b', m, r, h, p, ax, seg=6, bevel=.002)
def handrail(m, a, b, off, r=.014):
    a, b, off = Vector(a), Vector(b), Vector(off); tube('hr', m, [a, a + off, a + off], r) if 0 else None
    tube('hr', m, [a, a + off * .75, a + off + (b - a) * .06, a + off + (b - a) * .5, b + off - (b - a) * .06, b + off * .75, b], r, 12)
def qd(B, p, L=.42, d=.06, body='st'):
    """fluid quick disconnect along +Y at p: collar, knurl, bail lugs"""
    x, y, z = p; R = (-pi / 2, 0, 0)
    lathe('qd', B[body], [(0, 0), (d * .9, 0), (d * .9, .05), (d * 1.25, .06), (d * 1.25, .12), (d, .13), (d, .2), (d * 1.45, .21), (d * 1.45, .28), (d * 1.05, .29), (d * 1.05, L - .06), (d * .8, L - .05), (d * .8, L), (0, L)], 48, p, R, True)
    for i in range(28): a = 2 * pi * i / 28; box('kn', B['dk'], (.008, .06, .012), (x + math.cos(a) * d * 1.47, y + .245, z + math.sin(a) * d * 1.47), (0, -a, 0), .002)
    cyl('ring', B['blue'], d * 1.12, .022, (x, y + .165, z), R, seg=48, bevel=.004)
    for s in (-1, 1): cyl('lug', B['dk'], .022, .03, (x + s * d * 1.4, y + .09, z), (0, pi / 2, 0), seg=24, bevel=.004)
def hose(B, pts, r=.05):
    tube('h', B['mli'], pts, r, 24); P = [Vector(p) for p in pts]
    for i in range(len(P) - 1):
        n = max(1, int((P[i + 1] - P[i]).length / .22))
        for k in range(n):
            q = P[i].lerp(P[i + 1], (k + .5) / n); d = (P[i + 1] - P[i]).normalized(); e = d.to_track_quat('Z', 'Y').to_euler()
            if i in (0, len(P) - 2): cyl('strap', B['al'], r * 1.06, .018, q, tuple(e), seg=36, bevel=.003)
def pump():
    B = base()   # 1.68 wide(X) x 0.95 deep(Y) x 1.25 high(Z)
    X, Y, Z = 1.68, .95, 1.25
    box('body', B['wh'], (X, Y, Z), (0, 0, 0), bevel=.035, seg=4)
    for s in (-1, 1):   # frame rails + corner blocks
        for u in (-1, 1): box('rail', B['al'], (X + .07, .07, .07), (0, s * (Y / 2 + .01), u * (Z / 2)), bevel=.012); box('post', B['al'], (.07, .07, Z + .05), (u * (X / 2), s * (Y / 2 + .01), 0), bevel=.012)
    F = -Y / 2 - .012   # front face -Y
    for i, (px, pz, w, h) in enumerate([(-.5, .3, .56, .5), (.14, .3, .62, .5), (.62, .3, .26, .5), (-.5, -.3, .56, .56), (.3, -.3, .96, .56)]):
        box('panel', B['wh'] if i != 2 else B['mli'], (w, .02, h), (px, F, pz), bevel=.008)
        for a in (-1, 1):
            for b in (-1, 0, 1): bolt(B['st'], (px + a * (w / 2 - .03), F - .014, pz + b * (h / 2 - .035)), .011, .01, (pi / 2, 0, 0))
    # pump barrel + motor on the front lower right
    cyl('barrel', B['al'], .17, .56, (.3, F - .13, -.3), (0, pi / 2, 0), seg=64, bevel=.012)
    for i in range(13): cyl('fin', B['dk'], .182, .008, (.3 - .24 + i * .04, F - .13, -.3), (0, pi / 2, 0), seg=64, bevel=.001)
    for s in (-1, 1): cyl('cap', B['st'], .19, .035, (.3 + s * .295, F - .13, -.3), (0, pi / 2, 0), seg=64, bevel=.006); [bolt(B['dk'], (.3 + s * .317, F - .13 + math.cos(a) * .155, -.3 + math.sin(a) * .155), .012, .012, (0, pi / 2, 0)) for a in [k * pi / 5 for k in range(10)]]
    box('saddle', B['dk'], (.36, .12, .06), (.3, F - .05, -.49), bevel=.01)
    # accumulator sphere, elbows
    lathe('acc', B['gold'], [(.15 * math.sin(pi * i / 24), .15 * math.cos(pi * i / 24)) for i in range(25)], 64, (-.5, F - .1, -.3)); cyl('acr', B['al'], .157, .03, (-.5, F - .1, -.3), seg=64)
    tube('p1', B['st'], [(-.36, F - .1, -.3), (-.25, F - .12, -.3), (-.15, F - .13, -.3), (0, F - .13, -.3)], .028, 16)
    tube('p2', B['st'], [(.62, F - .13, -.3), (.7, F - .14, -.28), (.71, F - .13, -.1), (.68, F - .06, .1), (.68, F, .14)], .028, 16)
    tube('p3', B['st'], [(-.5, F - .1, -.14), (-.5, F - .12, -.02), (-.44, F - .08, .04), (-.42, F, .06)], .022, 16)
    # electrical connectors on upper left panel
    for i in range(5): c = (-.7 + i * .1, F - .035, .3); cyl('ec', B['dk'], .034, .06, c, (pi / 2, 0, 0), seg=36, bevel=.004); cyl('ecr', B['st'], .04, .018, (c[0], F - .02, c[2]), (pi / 2, 0, 0), seg=36, bevel=.003); tube('ecw', B['blk'], [(c[0], F - .06, .3), (c[0], F - .13, .29), (c[0] + .02, F - .14, .14), (c[0] + .03, F - .06, .09), (c[0] + .03, F, .08)], .014, 14)
    # four QDs along the top front edge pointing out (-Y)
    for i in range(4):
        b4 = here(); qd(B, (0, 0, 0), .3, .05, 'st' if i % 2 else 'al'); group(Matrix.Translation((-.06 + i * .15 + (.12 if i > 1 else 0), F - .01, .3)) @ Matrix.Rotation(pi, 4, 'Z'), b4)
    # warning label + handrails + grapple bar + feet
    box('lab', B['yel'], (.2, .004, .05), (.62, F - .013, .47), bevel=.001); text('t', B['blk'], 'AMMONIA', .036, (.62, F - .017, .47), (pi / 2, 0, 0)); text('t2', B['blk'], 'PUMP MODULE', .06, (-.5, F - .014, .5), (pi / 2, 0, 0))
    for s in (-1, 1): handrail(B['yel'], (s * (X / 2), -.32, .05), (s * (X / 2), .32, .05), (s * .1, 0, 0)); handrail(B['yel'], (s * (X / 2), 0, -.48), (s * (X / 2), 0, -.05), (s * .1, 0, 0))
    handrail(B['yel'], (-.5, -.2, Z / 2), (.5, -.2, Z / 2), (0, 0, .1))
    cyl('gf', B['al'], .2, .03, (0, .18, Z / 2 + .03), seg=64); cyl('gp', B['st'], .014, .2, (0, .18, Z / 2 + .13)); lathe('gk', B['st'], [(0, 0), (.02, 0), (.028, .02), (.02, .04), (0, .045)], 32, (0, .18, Z / 2 + .22))
    for a in range(3): q = a * 2 * pi / 3; box('cam', B['dk'], (.05, .03, .05), (math.cos(q) * .15, .18 + math.sin(q) * .15, Z / 2 + .06), (0, 0, q), .006)
    for sx in (-1, 1):
        for sy in (-1, 1): box('foot', B['dk'], (.16, .16, .08), (sx * .66, sy * .33, -Z / 2 - .06), bevel=.014); bolt(B['st'], (sx * .66, sy * .33, -Z / 2 - .02), .03, .1)
    out('pm_pump')
def line():
    B = base()   # valve panel in XZ plane facing -Y with four QDs + insulated hoses coming toward camera and curving down
    box('plate', B['wh'], (2.6, .06, 1.5), (0, .05, .1), bevel=.02, seg=3)
    for x in [-1.2 + .2 * i for i in range(13)]:
        for z in (-.6, .8): bolt(B['st'], (x, .012, z), .016, .014, (pi / 2, 0, 0))
    for x in (-.95, -.32, .32, .95):
        cyl('fl', B['al'], .13, .05, (x, 0, .1), (pi / 2, 0, 0), seg=64, bevel=.008)
        for k in range(8): a = k * pi / 4 + .2; bolt(B['dk'], (x + math.cos(a) * .108, -.03, .1 + math.sin(a) * .108), .011, .014, (pi / 2, 0, 0))
        b4 = here(); qd(B, (0, 0, 0), .42, .062); group(Matrix.Translation((x, -.02, .1)) @ Matrix.Rotation(pi, 4, 'Z'), b4)
        hose(B, [(x, -.43, .1), (x, -.62, .1), (x * 1.02, -.84, .04), (x * 1.06, -.96, -.2), (x * 1.08, -.98, -.6), (x * 1.09, -.95, -1.6), (x * 1.1, -.9, -3.2), (x * 1.1, -.9, -5.5)], .062)
        box('tag', B['yel'], (.17, .004, .06), (x, .015, .34), bevel=.001); text('t', B['blk'], 'NH3', .045, (x, .011, .34), (pi / 2, 0, 0))
    handrail(B['yel'], (-1.0, .02, .62), (1.0, .02, .62), (0, -.12, 0)); 
    tube('w', B['blk'], [(-1.2, .0, -.45), (-.8, -.05, -.42), (-.2, -.06, -.5), (.5, -.05, -.42), (1.2, 0, -.48)], .018, 20); tube('w2', B['dk'], [(-1.2, .0, -.5), (-.7, -.06, -.5), (0, -.05, -.44), (.6, -.06, -.52), (1.2, 0, -.44)], .014, 20)
    out('pm_line')
def clamp_():
    B = base()   # bail handle: pivots about X axis at origin, arms go to -Y/+Z
    for s in (-1, 1): box('arm', B['st'], (.018, .3, .034), (s * .105, -.13, 0), bevel=.006); cyl('pv', B['dk'], .03, .03, (s * .105, 0, 0), (0, pi / 2, 0), seg=32, bevel=.005)
    cyl('bar', B['red'], .024, .25, (0, -.28, 0), (0, pi / 2, 0), seg=36, bevel=.006)
    for i in range(9): cyl('grip', B['blk'], .027, .008, (-.08 + i * .02, -.28, 0), (0, pi / 2, 0), seg=36, bevel=.002)
    for s in (-1, 1): bolt(B['al'], (s * .124, 0, 0), .017, .016, (0, pi / 2, 0))
    out('pm_clamp')
def allen():
    m = mat('hex_steel', (.16, .165, .175), .28, 1.); r = .02   # long arm along X, short arm down -Z, real hex section
    n, pts = 6, []; R = .07
    path = [(1.0 - i * .06, 0) for i in range(16)] + [(.1 - R * 0 - R * math.sin(a) , -R + R * math.cos(a)) for a in [k * pi / 24 for k in range(1, 13)]] + [(.1 - R, -R - .3 * i / 6) for i in range(1, 7)]
    v, f = [], []
    for i, (x, z) in enumerate(path):
        a, b = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]; d = Vector((b[0] - a[0], 0, b[1] - a[1])).normalized(); u = Vector((0, 1, 0)); w = d.cross(u)
        for k in range(n): q = k * pi / 3; p = Vector((x, 0, z)) + u * math.cos(q) * r + w * math.sin(q) * r; v.append(tuple(p))
    for i in range(len(path) - 1):
        for k in range(n): j = (k + 1) % n; f.append((i * n + k, i * n + j, (i + 1) * n + j, (i + 1) * n + k))
    f += [tuple(range(n)), tuple(reversed(range(len(v) - n, len(v))))]
    me = bpy.data.meshes.new('allen'); me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); link(me, 'allen', m, False, .003)
    out('pm_allen')
def shelf():
    wd, wd2 = mat('oak', (.56, .36, .19), .5), mat('oak_edge', (.72, .55, .36), .6); st = mat('steel', (.72, .73, .75), .2, 1.); card = mat('cardboard', (.5, .35, .21), .85); pap = mat('paper', (.88, .87, .83), .8); fl = mat('floor', (.33, .2, .12), .38); wl = mat('wall', (.32, .4, .5), .85); rug = mat('rug', (.55, .22, .16), .95); dk = mat('dowel', (.8, .65, .44), .7); gr = mat('leaf', (.08, .3, .1), .6); pot = mat('pot', (.75, .72, .68), .5); ln = mat('ink', (.1, .1, .12), .7); lamp = mat('lampshade', (1., .82, .55), .7, 0, 1.6)
    random.seed(4)
    for i in range(14):
        for j in range(3): box('fb', fl, (.236, 1.95, .03), (-1.65 + i * .24, -1.9 + j * 2 + (i % 3) * .3 - .3, -.015), bevel=.004)
    box('wall', wl, (6, .05, 3.4), (0, 1.42, 1.7)); box('sk', pap, (6, .03, .14), (0, 1.385, .07), bevel=.008)
    cyl('rug', rug, 1.25, .016, (0, -.05, .008), seg=96, bevel=.006)
    # shelf: two sides, bottom, one shelf in, one shelf crooked, top missing
    for s in (-1, 1): box('side', wd, (.035, .34, 1.7), (s * .48, .55, .87), (0, s * .012, 0), .004); box('se', wd2, (.037, .006, 1.7), (s * .48, .378, .87), (0, s * .012, 0), .002)
    for z, r in ((.12, 0), (.62, 0), (1.12, .13)): box('sh', wd, (.925, .33, .032), (0, .55, z), (0, r, 0), .004); box('she', wd2, (.925, .006, .034), (0, .383, z), (0, r, 0), .002)
    box('back', wd2, (.93, .01, 1.0), (0, .718, .6), bevel=.001)
    for s in (-1, 1):
        for z in (.12, .62): cyl('hx', st, .013, .006, (s * .5, .47, z), (0, pi / 2, 0), seg=6)
    box('loose', wd, (.925, .33, .032), (.95, .1, .1), (.12, .16, .5), .004); box('loose2', wd, (.8, .3, .03), (.92, .02, .035), (0, 0, -.2), .004)
    # flat-pack box, instructions, screws, dowels, plant, lamp
    for (w, d, h, x, y, z, rx, ry) in ((.9, .5, .012, -1.05, .15, .02, 0, 0), (.9, .012, .16, -1.05, .4, .09, 0, 0), (.9, .012, .16, -1.05, -.1, .09, 0, 0), (.012, .5, .16, -1.5, .15, .09, 0, 0), (.9, .26, .01, -1.05, -.21, .12, .5, 0)): box('cb', card, (w, d, h), (x, y, z), (rx, ry, .15), .002)
    b4 = here(); uvquad('sheet', pap, .3, .42, (0, 0, .004)); 
    for i in range(3): box('il', ln, (.2, .003, .001), (0, .16 - i * .02, .006)); box('ip', ln, (.08, .003, .001), (-.05, .02 - i * .05, .006), (0, 0, .5)); box('iq', ln, (.003, .1, .001), (.05, -.02 - i * .02, .006), (0, 0, .2))
    group(Matrix.Translation((-.12, -.42, .018)) @ Matrix.Rotation(.3, 4, 'Z'), b4)
    for i in range(16): a = random.random() * 6.28; r = random.random() * .2; p = (.38 + math.cos(a) * r, -.42 + math.sin(a) * r * .7, .026); (cyl('dw', dk, .006, .045, p, (pi / 2, 0, random.random() * 6), seg=16) if i % 2 else (cyl('sc', st, .004, .04, p, (pi / 2, 0, a), seg=12), cyl('sh', st, .008, .006, (p[0] - math.sin(a) * -.02, p[1] - math.cos(a) * .02, p[2]), (pi / 2, 0, a), seg=20)))
    lathe('pot', pot, [(0, 0), (.11, 0), (.15, .24), (.155, .26), (.14, .26), (.13, .22), (0, .22)], 64, (-1.45, 1.05, 0))
    for i in range(26):
        a = i * 2.4; L = .35 + random.random() * .35; p = [(-1.45 + math.cos(a) * L * t * .7, 1.05 + math.sin(a) * L * t * .45, .22 + L * (1.5 * t - .75 * t * t)) for t in (0, .35, .7, 1)]
        v = []; [v.extend([(q[0] - math.sin(a) * w, q[1] + math.cos(a) * w, q[2]), (q[0] + math.sin(a) * w, q[1] - math.cos(a) * w, q[2])]) for q, w in zip(p, (.008, .04, .035, .002))]
        me = bpy.data.meshes.new('lf'); me.from_pydata(v, [], [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 7, 6)]); o = link(me, 'lf', gr, sub=2); s = o.modifiers.new('so', 'SOLIDIFY'); s.thickness = .003
    cyl('lb', st, .13, .02, (1.45, 1.05, .01), seg=64); cyl('lp', st, .011, 1.5, (1.45, 1.05, .76)); lathe('ls', lamp, [(.2, 0), (.13, .27), (.127, .27), (.196, 0)], 64, (1.45, 1.05, 1.42))
    out('pm_shelf')
def fridge():
    w = mat('fridge_white', (.8, .81, .82), .3, .1); st = mat('steel', (.72, .73, .75), .2, 1.); dk = mat('dark_metal', (.09, .095, .105), .45, .7); red = mat('red_paint', (.62, .04, .03), .4); yel = mat('handrail', (.86, .6, .08), .45); pap = mat('paper', (.88, .87, .83), .8)
    box('b', w, (.91, .7, 1.75), (0, .04, .9), bevel=.02, seg=4)
    for s in (-1, 1): box('d', w, (.445, .06, 1.12), (s * .228, -.35, 1.2), bevel=.018, seg=4); tube('h', st, [(s * .04, -.38, .75), (s * .04, -.45, .78), (s * .04, -.45, 1.2), (s * .04, -.45, 1.55), (s * .04, -.38, 1.58)], .013, 14)
    box('fz', w, (.9, .06, .55), (0, -.35, .34), bevel=.018, seg=4); tube('h', st, [(-.3, -.38, .53), (-.29, -.45, .53), (0, -.45, .53), (.29, -.45, .53), (.3, -.38, .53)], .013, 14); box('k', dk, (.86, .05, .06), (0, -.3, .035)); 
    box('n', pap, (.12, .003, .16), (.24, -.383, 1.35), (0, .06, 0), .0005); cyl('m1', red, .016, .012, (.24, -.39, 1.42), (pi / 2, 0, 0)); cyl('m2', yel, .016, .012, (.33, -.386, 1.5), (pi / 2, 0, 0)); box('disp', dk, (.2, .02, .32), (-.24, -.377, 1.32), bevel=.008)
    out('pm_fridge')
for n, f in dict(pm_pump=pump, pm_line=line, pm_clamp=clamp_, pm_allen=allen, pm_shelf=shelf, pm_fridge=fridge).items():
    if not ONLY or n in ONLY: reset(); f()
