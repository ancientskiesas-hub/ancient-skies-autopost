"""Dec 29, 2026: "Voyager 1 Went Silent" Short. vs_phone (rotary phone off the hook on a side table), vs_archive (records room, open binder), vs_arcade (generic cabinet), vs_clock (wall clock; hands separate: vs_hand_h/m/s).
Run: python3 blender_voysilent.py assets [names]"""
from bl_kit import *
random.seed(5)
def wood(): return mat('walnut', (.2, .095, .045), .38), mat('walnut_dark', (.1, .045, .022), .42)
def room(wall, floor, W_=7, D=2.2, H_=3.6, plank=True):
    box('wl', wall, (W_, .06, H_), (0, D, H_ / 2)); box('sk', mat('trim', (.72, .69, .62), .5), (W_, .04, .16), (0, D - .05, .08), bevel=.01)
    if plank:
        for i in range(int(W_ / .2)):
            for j in range(4): box('fb', floor, (.194, 1.95, .03), (-W_ / 2 + .1 + i * .2, -3.4 + j * 1.97 + (i % 3) * .5, -.015), bevel=.004)
    else: box('fl', floor, (W_, 9, .03), (0, -2, -.015))
def phone():
    wd, wd2 = wood(); red = mat('phone_red', (.42, .02, .018), .16, 0); chrome = mat('chrome', (.8, .81, .83), .08, 1.); blk = mat('black_rubber', (.015, .015, .017), .5); cream = mat('cream', (.8, .74, .6), .5); ink = mat('ink', (.03, .03, .035), .7); brass = mat('brass', (.75, .52, .2), .25, 1.)
    room(mat('wall_teal', (.07, .16, .17), .85), mat('floor', (.26, .14, .07), .35))
    # side table, top at z=0.75
    box('top', wd, (1.7, .75, .045), (0, .4, .7275), bevel=.012, seg=3); box('ap', wd2, (1.5, .6, .12), (0, .4, .645), bevel=.006); box('dr', wd, (.7, .012, .09), (0, .095, .645), bevel=.004); cyl('kn', brass, .014, .03, (0, .078, .645), (pi / 2, 0, 0), seg=32)
    for x in (-.74, .74):
        for y in (.1, .7): lathe('leg', wd2, [(0, 0), (.014, 0), (.018, .02), (.028, .5), (.03, .6), (0, .6)], 32, (x, y, 0))
    # phone body: wedge from stacked rounded slabs
    Z = .75; prof = [(.235, .215, 0), (.24, .22, .012), (.232, .208, .03), (.214, .18, .06), (.19, .145, .09), (.165, .112, .115), (.15, .095, .128)]
    v, f = [], []; N = 72
    for w, d, z in prof:
        for i in range(N): a = 2 * pi * i / N; c, s = math.cos(a), math.sin(a); k = 5; r = (abs(c) ** k + abs(s) ** k) ** (-1 / k); v.append((c * r * w / 2 * 1.05, s * r * d / 2 + (.02 if z > .03 else 0) * z / .128 + .02 * z / .128, z))
    for k in range(len(prof) - 1):
        for i in range(N): j = (i + 1) % N; f.append((k * N + i, k * N + j, (k + 1) * N + j, (k + 1) * N + i))
    f.append(tuple(range((len(prof) - 1) * N, len(prof) * N))); me = bpy.data.meshes.new('body'); me.from_pydata(v, [], f); before = here(); link(me, 'body', red, bevel=.006, seg=3)
    T = Matrix.Translation((0, -.072, .064)) @ Matrix.Rotation(.87, 4, 'X'); b4 = here()   # dial face
    cyl('d0', chrome, .064, .008, (0, 0, .004), seg=96); cyl('d1', cream, .06, .006, (0, 0, .008), seg=96); cyl('d2', chrome, .052, .003, (0, 0, .0165), seg=96)
    for i in range(10): a = 1.1 + i * .52; cyl('h', blk, .0088, .0045, (math.cos(a) * .0395, math.sin(a) * .0395, .0166), seg=40); text('n', cream, str((i + 1) % 10), .009, (math.cos(a) * .0395, math.sin(a) * .0395, .0191), ext=.0002)
    cyl('d3', cream, .02, .004, (0, 0, .018), seg=64); box('stop', chrome, (.006, .022, .004), (.046, -.03, .0195), (0, 0, .9), .001)
    group(T, b4)
    for s in (-1, 1): box('cr', chrome, (.018, .05, .03), (s * .052, .035, .142), bevel=.006); cyl('pl', chrome, .007, .02, (s * .052, .02, .138), seg=24); cyl('pl', chrome, .007, .02, (s * .052, .052, .138), seg=24)
    group(Matrix.Translation((-.16, .42, Z)) @ Matrix.Rotation(.18, 4, 'Z') @ Matrix.Scale(1.45, 4), before)
    # handset lying on the table, off the hook
    b5 = here(); tube('hs', red, [(-.1, 0, .03), (-.085, 0, .044), (-.04, 0, .052), (.04, 0, .052), (.085, 0, .044), (.1, 0, .03)], .0135, 16)
    for s in (-1, 1): lathe('cup', red, [(0, .034), (.02, .032), (.029, .022), (.032, .008), (.031, 0), (.028, -.002), (0, -.002)], 64, (s * .1, 0, .004)); cyl('gr', blk, .024, .002, (s * .1, 0, .0015), seg=48)
    group(Matrix.Translation((.36, .3, Z + .004)) @ Matrix.Rotation(.5, 4, 'Z') @ Matrix.Scale(1.45, 4), b5)
    pts = []; A, B_ = Vector((.255, .235, Z + .03)), Vector((-.33, .5, Z + .04)); M_ = Vector((.1, .16, Z + .022)); n = 900   # coiled cord
    for i in range(n): t = i / (n - 1); p = A.lerp(M_, t).lerp(M_.lerp(B_, t), t); a = t * 2 * pi * 46; r = .0105 * min(1, t * 18, (1 - t) * 18); pts.append((p.x + math.cos(a) * r * .5, p.y + math.cos(a) * r, max(Z + .005, p.z - .008 * math.sin(pi * t)) + math.sin(a) * r))
    tube('cord', red, pts, .0033, 2)
    # lamp, notepad, pencil, frame, mug
    lathe('lb', brass, [(0, 0), (.075, 0), (.075, .012), (.05, .024), (.018, .05), (.012, .1), (.026, .15), (.03, .19), (.012, .25), (.008, .34), (0, .34)], 64, (.62, .55, Z)); lathe('ls', mat('lampshade', (1., .76, .45), .7, 0, 2.2), [(.15, 0), (.095, .2), (.092, .2), (.146, 0)], 72, (.62, .55, Z + .3))
    box('np', cream, (.13, .18, .012), (-.6, .28, Z + .006), (0, 0, .25), .002); [box('li', ink, (.09, .0012, .0004), (-.6 - .012 + i * .006, .33 - i * .02, Z + .0125), (0, 0, .25), .0001) for i in range(5)]; cyl('pc', mat('pencil', (.85, .55, .06), .4), .0038, .16, (-.5, .24, Z + .0165), (pi / 2, 0, 1.0), seg=6)
    box('fr', wd2, (.85, .03, .62), (-.15, 2.14, 1.62), bevel=.012); box('fm', cream, (.76, .01, .53), (-.15, 2.122, 1.62)); box('fa', mat('art_navy', (.02, .04, .1), .6), (.56, .008, .36), (-.15, 2.115, 1.62)); lathe('pl', mat('art_gold', (.85, .55, .2), .5), [(.075 * math.sin(pi * i / 20), .075 * math.cos(pi * i / 20) * .1) for i in range(21)], 48, (-.15, 2.11, 1.62), (pi / 2, 0, 0))
    out('vs_phone')
def archive():
    met = mat('shelf_metal', (.17, .2, .19), .45, .5); bx = mat('box_kraft', (.36, .25, .14), .85); bx2 = mat('box_grey', (.27, .29, .3), .85); pap = mat('paper', (.8, .77, .68), .85); lab = mat('label', (.85, .83, .76), .7); ink = mat('ink', (.03, .03, .035), .7); wd, wd2 = wood(); blk = mat('black_rubber', (.02, .02, .022), .6); st = mat('steel', (.72, .73, .75), .2, 1.); red = mat('binder', (.36, .05, .04), .5); grn = mat('lamp_green', (.01, .16, .07), .15, .1); brass = mat('brass', (.75, .52, .2), .25, 1.)
    room(mat('wall_grey', (.16, .165, .17), .9), mat('conc', (.2, .195, .185), .6), W_=9, D=3.2, H_=4, plank=False)
    yrs = [1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984]
    for bay in range(-2, 3):
        X = bay * 1.55
        for s in (-1, 1):
            for y in (2.25, 2.9): box('up', met, (.05, .05, 3.2), (X + s * .75, y, 1.6), bevel=.006)
        for lv in range(5):
            z = .12 + lv * .68; box('sh', met, (1.52, .72, .03), (X, 2.57, z), bevel=.006)
            if lv == 4 and bay % 2: continue
            for k in range(4):
                if random.random() < .1: continue
                w = .32; h = .4 + random.random() * .06; c = (X - .555 + k * .37, 2.52 + random.random() * .05, z + .018 + h / 2); m = bx if random.random() < .65 else bx2; rz = random.uniform(-.05, .05); box('bx', m, (w, .55, h), c, (0, 0, rz), .008); box('ld', m, (w + .016, .566, .08), (c[0], c[1], c[2] + h / 2 - .036), (0, 0, rz), .006); box('lb', lab, (.17, .004, .1), (c[0], c[1] - .279, c[2] - .03), (0, 0, rz), .001); text('t', ink, str(yrs[(k + lv * 3 + bay + 2) % 8]), .06, (c[0], c[1] - .283, c[2] - .03), (pi / 2, 0, rz)); cyl('hh', blk, .03, .004, (c[0], c[1] - .285, c[2] + .085), (pi / 2, 0, 0), seg=32)
    # desk with an open 1981 binder
    box('dt', wd, (2.3, 1.0, .05), (0, .2, .775), bevel=.012, seg=3); box('da', wd2, (2.1, .85, .14), (0, .2, .68), bevel=.006)
    for x in (-1.05, 1.05):
        for y in (-.2, .6): box('dl', wd2, (.07, .07, .75), (x, y, .375), bevel=.008)
    Z = .802; b = here(); box('bc', red, (.66, .34, .006), (0, 0, .003), bevel=.002); 
    for s in (-1, 1):
        for i in range(16): box('pg', pap, (.29, .315, .0011), (s * (.158 + random.uniform(-.002, .002)), random.uniform(-.002, .002), .007 + i * .0013), (0, 0, random.uniform(-.008, .008)), .0002)
        for r in range(17): L = random.uniform(.12, .23); box('ln', ink, (L, .0032, .0003), (s * .158 - .115 + L / 2, .118 - r * .0145, .0288), bevel=.0001)
    text('ty', ink, '1981', .034, (-.158, .137, .0288)); box('hl', mat('highlight', (1., .82, .1), .7), (.21, .0125, .0003), (.15, .0315, .0286), bevel=.0001)
    for y in (-.09, 0, .09): bpy.ops.mesh.primitive_torus_add(major_radius=.02, minor_radius=.0022, major_segments=40, minor_segments=10, location=(0, y, .025), rotation=(pi / 2, 0, 0)); o = bpy.context.object; o.data.materials.append(st); [setattr(p, 'use_smooth', True) for p in o.data.polygons]
    group(Matrix.Translation((0, .08, Z)) @ Matrix.Rotation(-.08, 4, 'Z') @ Matrix.Scale(1.5, 4), b)
    for (x, y, r, m, w) in ((-.82, .32, .2, bx, .42), (.84, .02, -.25, bx2, .4)): box('b2', m, (w, .32, .3), (x, y, Z + .15), (0, 0, r), .008); box('b2l', m, (w + .02, .34, .07), (x, y, Z + .28), (0, 0, r), .006); b2 = here(); box('l', lab, (.2, .004, .1), (0, -.162, .13), bevel=.001); text('t', ink, '1981' if x < 0 else '1980', .065, (0, -.166, .13), (pi / 2, 0, 0)); group(Matrix.Translation((x, y, Z)) @ Matrix.Rotation(r, 4, 'Z'), b2)
    cyl('lb', brass, .09, .02, (.5, .52, Z + .01), seg=72, bevel=.005); cyl('lp', brass, .01, .36, (.5, .52, Z + .19)); b3 = here(); lathe('sh', grn, [(.0, .1), (.05, .098), (.085, .07), (.1, .02), (.1, 0), (.096, 0), (.096, .018), (.08, .066), (.05, .09), (0, .094)], 72); group(Matrix.Translation((.5, .46, Z + .36)) @ Matrix.Rotation(.2, 4, 'X') @ Matrix.Diagonal((2.0, 1.0, 1.0, 1)), b3); cyl('tb', mat('bulb', (1., .86, .6), .5, 0, 6), .016, .26, (.5, .45, Z + .39), (0, pi / 2, 0))
    out('vs_archive')
def arcade():
    blk = mat('cab_black', (.018, .018, .024), .35); pur = mat('cab_purple', (.16, .03, .34), .35); tm = mat('tmold', (.05, .6, .75), .4, 0, .5); scr = mat('screen', (.02, .02, .03), .2); mar = mat('marquee', (.1, .1, .1), .4, 0, .2); dk = mat('dark_metal', (.05, .052, .06), .4, .6); st = mat('steel', (.72, .73, .75), .2, 1.); red = mat('btn_red', (.8, .03, .03), .25, 0, .3); yel = mat('btn_yel', (.95, .65, .04), .25, 0, .3); blu = mat('btn_blue', (.03, .2, .85), .25, 0, .3); amb = mat('coin_amber', (1., .4, .05), .4, 0, 1.6); carp = mat('carpet', (.035, .03, .08), .97)
    room(mat('wall_dark', (.05, .035, .1), .8), carp, W_=8, D=1.1, H_=3.4, plank=False)
    for i in range(130): cols = [mat('cf1', (.5, .05, .35), .97), mat('cf2', (.03, .4, .5), .97), mat('cf3', (.6, .4, .05), .97)]; x, y = random.uniform(-3.5, 3.5), random.uniform(-3.4, .9); box('c', cols[i % 3], (random.uniform(.05, .16), .02, .003), (x, y, .001), (0, 0, random.random() * 3), .001)
    side = [(-.42, 0), (.42, 0), (.42, 1.82), (-.26, 1.82), (-.34, 1.6), (-.12, 1.5), (-.02, 1.05), (-.36, .95), (-.42, .86), (-.3, .78), (-.3, .12), (-.42, .08)]
    def cab(X, a, side_m):
        b = here()
        for s in (-1, 1):
            v = [(s * .34 + d, y, z) for d in (-.011, .011) for y, z in side]; n = len(side); f = [tuple(reversed(range(n))), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]; me = bpy.data.meshes.new('s'); me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); link(me, 's', side_m, False)
            for i in range(n): p, q = Vector((s * .34, *side[i])), Vector((s * .34, *side[(i + 1) % n])); o = tube('tm', tm, [p, p.lerp(q, .5), q], .0085, 2)
        box('bk', blk, (.66, .02, 1.8), (0, .4, .91)); box('fr', blk, (.66, .02, .68), (0, -.29, .45)); box('tp', blk, (.66, .66, .02), (0, .08, 1.81)); box('kick', blk, (.66, .1, .1), (0, -.35, .07))
        box('cd', dk, (.36, .016, .34), (0, -.305, .43), bevel=.008); [(box('cs', amb, (.05, .01, .07), (s * .08, -.316, .5), bevel=.004), box('cr', st, (.07, .008, .1), (s * .08, -.313, .5), bevel=.004), box('cb', dk, (.08, .012, .05), (s * .08, -.314, .35), bevel=.004)) for s in (-1, 1)]
        T = Matrix.Translation((0, -.19, 1.0)) @ Matrix.Rotation(.286, 4, 'X'); c = here(); box('cp', side_m, (.66, .35, .02), (0, 0, 0), bevel=.004); cyl('jb', dk, .035, .008, (-.17, 0, .013), seg=48); cyl('js', st, .006, .08, (-.17, 0, .05)); lathe('jt', red, [(.02 * math.sin(pi * i / 20), .02 * math.cos(pi * i / 20)) for i in range(21)], 40, (-.17, 0, .1))
        for k, (bx_, by, m) in enumerate(((.06, -.02, red), (.14, .01, yel), (.22, .02, blu), (-.02, .11, yel), (.06, .11, red))): cyl('b0', dk, .021, .008, (bx_, by, .013), seg=40); cyl('b1', m, .015, .014, (bx_, by, .019), seg=40, bevel=.004)
        group(T, c); 
        c = here(); uvquad('scr', scr, .52, .42, (0, 0, .004), n=12); [box('bz', blk, d, p, bevel=.006) for d, p in (((.66, .05, .03), (0, .235, .01)), ((.66, .05, .03), (0, -.235, .01)), ((.07, .5, .03), (.295, 0, .01)), ((.07, .5, .03), (-.295, 0, .01)))]
        group(Matrix.Translation((0, -.065, 1.275)) @ Matrix.Rotation(pi / 2 - .22, 4, 'X'), c)
        c = here(); uvquad('mq', mar, .64, .2); group(Matrix.Translation((0, -.305, 1.71)) @ Matrix.Rotation(pi / 2 + .35, 4, 'X'), c); box('mb', blk, (.66, .3, .02), (0, -.18, 1.6)); box('gr', dk, (.5, .006, .05), (0, -.24, 1.555), (.4, 0, 0))
        group(Matrix.Translation((X, .55, 0)) @ Matrix.Rotation(a, 4, 'Z'), b)
    cab(0, 0, pur); cab(-.98, .1, blk); cab(.98, -.1, blk)
    out('vs_arcade')
def clock():
    wd, wd2 = wood(); face = mat('face', (.82, .8, .73), .55); ink = mat('ink', (.02, .02, .025), .5); brass = mat('brass', (.75, .52, .2), .22, 1.); room(mat('wall_blue', (.05, .085, .15), .85), mat('floor', (.26, .14, .07), .35), D=.1)
    b = here(); lathe('rim', brass, [(.5, 0), (.56, .02), (.575, .06), (.56, .1), (.52, .11), (.5, .09), (.5, 0)], 160); cyl('f', face, .505, .03, (0, 0, .02), seg=160)
    for i in range(60): a = i * pi / 30; L = .055 if i % 5 == 0 else .022; r = .47 - L / 2; box('tk', ink, (.013 if i % 5 == 0 else .005, L, .003), (math.sin(a) * r, math.cos(a) * r, .037), (0, 0, -a), .0008)
    for i in range(1, 13): a = i * pi / 6; text('n', ink, str(i), .088, (math.sin(a) * .355, math.cos(a) * .355, .037), ext=.0015)
    group(Matrix.Translation((0, .06, 1.7)) @ Matrix.Rotation(pi / 2, 4, 'X'), b); out('vs_clock')
def hand(n, L, w, m_):
    def f():
        m = mat(*m_); v = [(-w * .6, -L * .16), (w * .6, -L * .16), (w, 0), (w * .75, L * .7), (0, L), (-w * .75, L * .7), (-w, 0)]; k = len(v); V3 = [(x, y, z) for z in (0, .006) for x, y in v]; me = bpy.data.meshes.new(n); me.from_pydata(V3, [], [tuple(reversed(range(k))), tuple(range(k, 2 * k))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)]); link(me, n, m, False, .0015); cyl('hub', m, w * 2.0, .01, (0, 0, .004), seg=48); out(n)
    return f
for n, f in dict(vs_phone=phone, vs_archive=archive, vs_arcade=arcade, vs_clock=clock, vs_hand_h=hand('vs_hand_h', .26, .014, ('ink', (.02, .02, .025), .4)), vs_hand_m=hand('vs_hand_m', .4, .01, ('ink', (.02, .02, .025), .4)), vs_hand_s=hand('vs_hand_s', .43, .004, ('hand_red', (.75, .03, .02), .35))).items():
    if not ONLY or n in ONLY: reset(); f()
