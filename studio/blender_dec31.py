"""Models for the Quadrantids and Venus Shorts (built Dec 31, 2026; scripts from Dec 28).
qd_study (1790s observatory: brass wall quadrant, desk), qd_arm (its sighting telescope), qd_desk22 (1922 desk), qd_stamp, qd_alarm + qd_hand_*, qd_camp (field kit), qd_warm (hat, scarf, mug),
vn_plane, vn_drone + vn_prop, vn_ball (mirror ball), vn_scope (backyard refractor), vn_rocks (Venus basalt slabs).
Run: python blender_dec31.py assets [names]"""
from bl_kit import *
import bl_kit as B
R = random.Random(7)
def want(n): return not ONLY or n in ONLY
def ring_arc(n, m, r0, r1, a0, a1, y0, y1, seg=96, c=(0, 0)):
    """flat annular sector in the XZ plane, thick in Y"""
    v, f = [], []
    for i in range(seg + 1):
        a = a0 + (a1 - a0) * i / seg; ca, sa = math.cos(a), math.sin(a)
        for r in (r0, r1):
            for y in (y0, y1): v.append((c[0] + r * ca, y, c[1] + r * sa))
    for i in range(seg):
        k = i * 4; q = k + 4; f += [(k, k + 2, q + 2, q), (k + 1, q + 1, q + 3, k + 3), (k, q, q + 1, k + 1), (k + 2, k + 3, q + 3, q + 2)]
    f += [(0, 1, 3, 2), (seg * 4, seg * 4 + 2, seg * 4 + 3, seg * 4 + 1)]
    me = bpy.data.meshes.new(n); me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); return link(me, n, m, False, .002, 2)
def bar(n, m, p, q, w, y, th):
    p, q = Vector((p[0], y, p[1])), Vector((q[0], y, q[1])); d = q - p; return box(n, m, (d.length, th, w), (p + q) / 2, (0, -math.atan2(d.z, d.x), 0), .003)
def candle(x, y, z, h=.16, r=.018):
    brass, wax = mat('brass', (.72, .48, .17), .28, 1), mat('wax', (.92, .86, .7), .5)
    lathe('ch', brass, [(0, 0), (.065, 0), (.07, .008), (.06, .016), (.02, .022), (.012, .05), (.02, .07), (.012, .09), (.024, .115), (.024, .125), (0, .125)], 48, (x, y, z)); cyl('c', wax, r, h, (x, y, z + .12 + h / 2), bevel=.005)
    for i in range(5): a = R.random() * 6.28; l = .03 + R.random() * .06; tube('drip', wax, [(x + r * math.cos(a), y + r * math.sin(a), z + .12 + h), (x + (r + .003) * math.cos(a), y + (r + .003) * math.sin(a), z + .12 + h - l * .5), (x + (r + .002) * math.cos(a), y + (r + .002) * math.sin(a), z + .12 + h - l)], .004)
    cyl('wick', mat('wick', (.03, .02, .02), .9), .0015, .02, (x, y, z + .13 + h)); lathe('fl', mat('flame', (1, .62, .2), .5, 0, 9), [(0, 0), (.006, .006), (.0085, .016), (.006, .032), (.0025, .046), (0, .055)], 24, (x, y, z + .125 + h + .006))
def book(x, y, z, w, d, h, col, rz=0, n=None):
    m = mat('leather_%s' % col, {'red': (.22, .035, .025), 'green': (.03, .1, .055), 'brown': (.16, .075, .03), 'blue': (.03, .05, .13)}[col], .55); pg = mat('pages', (.78, .68, .48), .85); gd = mat('gilt', (.8, .56, .2), .3, 1); b4 = here()
    box('pg', pg, (w * .95, d * .95, h * .82), (.006, 0, h / 2), bevel=.001); box('c0', m, (w, d, h * .08), (0, 0, h * .04), bevel=.002); box('c1', m, (w, d, h * .08), (0, 0, h * .96), bevel=.002); box('sp', m, (.012, d, h), (-w / 2, 0, h / 2), bevel=.004)
    for k in (-.3, -.1, .1, .3): box('rib', gd if abs(k) < .2 else m, (.016, .008, h * 1.0), (-w / 2, k * d, h / 2), bevel=.002)
    group(Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z'), b4)

if want('qd_study'):
    reset(); brass, brass2, stone, mort, oak, dark, plast = mat('brass', (.72, .48, .17), .28, 1), mat('brass_dark', (.42, .27, .1), .42, 1), mat('stone', (.42, .39, .34), .9), mat('mortar', (.2, .185, .16), 1), mat('oak', (.2, .1, .045), .55), mat('oak_dark', (.09, .045, .022), .5), mat('plaster', (.33, .29, .23), .95)
    # room: floor boards, plaster wall, a stone pier the quadrant hangs on, beams, tall window
    for i in range(26): box('fl', oak if i % 3 else dark, (.236, 6.4, .05), (-3 + i * .24, 0, -.025 + R.random() * .003), bevel=.004)
    box('wall', plast, (2.1, .2, 3.8), (-2.55, 1.6, 1.9)); box('wall', plast, (1.6, .2, 3.8), (3.1, 1.6, 1.9)); box('wl', plast, (.2, 6, 3.8), (-3.2, -1.2, 1.9)); box('wr', plast, (.2, 6, 3.8), (3.3, -1.2, 1.9))
    box('pierback', mort, (3.7, .3, 3.8), (.35, 1.62, 1.9))
    z = 0.0; row = 0
    while z < 3.7:
        x = -1.5 - (row % 2) * .22; hh = .3
        while x < 2.2:
            w = .44 + R.random() * .16; x1 = max(x, -1.5); x2 = min(x + w, 2.2)
            if x2 - x1 > .06: displace(box('st', stone, (x2 - x1 - .012, .09, hh - .012), ((x1 + x2) / 2, 1.44 + R.random() * .012, z + hh / 2), bevel=.012, seg=3), .012, .1, 1 + row, 2)
            x += w
        z += hh; row += 1
    for x in (-2.2, 0, 2.2): box('beam', dark, (.2, 6, .22), (x, -1.2, 3.68), bevel=.015)
    # the wall quadrant: quarter circle, pivot at upper left, limb graduated 0-90
    C = (-.62, 2.86); RR = 2.0; y = 1.33; a0, a1 = -pi / 2, 0
    ring_arc('limb', brass, RR - .15, RR, a0, a1, y - .035, y, 160, C); ring_arc('limb2', brass2, RR - .24, RR - .19, a0, a1, y - .03, y, 160, C); ring_arc('in', brass, .92, .98, a0, a1, y - .03, y, 96, C)
    bar('r0', brass, C, (C[0] + RR, C[1]), .1, y - .015, .04); bar('r1', brass, C, (C[0], C[1] - RR), .1, y - .015, .04)
    for k in (15, 30, 45, 60, 75): a = -k * pi / 180; bar('rib', brass2, (C[0] + .1 * math.cos(a), C[1] + .1 * math.sin(a)), (C[0] + (RR - .2) * math.cos(a), C[1] + (RR - .2) * math.sin(a)), .035, y - .012, .024)
    for k in (0, 1, 2):
        for s in (0, 1): a = -(15 + 30 * k + 15 * s) * pi / 180; b = -(15 + 30 * k + 15 * (1 - s)) * pi / 180; bar('x', brass2, (C[0] + .98 * math.cos(a), C[1] + .98 * math.sin(a)), (C[0] + 1.78 * math.cos(b), C[1] + 1.78 * math.sin(b)), .018, y - .01, .016)
    ink = mat('ink', (.02, .015, .01), .6)
    for i in range(181):
        a = -i / 2 * pi / 180; l = .07 if i % 20 == 0 else .045 if i % 10 == 0 else .022; r = RR - .012; p = (C[0] + r * math.cos(a), C[1] + r * math.sin(a)); q = (C[0] + (r - l) * math.cos(a), C[1] + (r - l) * math.sin(a)); bar('tk', ink, p, q, .0035 if i % 10 else .006, y - .0365, .002)
        if i % 20 == 0: rr = RR - .11; text('n', ink, str(i // 2), .052, (C[0] + rr * math.cos(a), y - .037, C[1] + rr * math.sin(a)), (pi / 2, 0, 0), .001)
    cyl('piv', brass, .07, .1, (C[0], y - .05, C[1]), (pi / 2, 0, 0), bevel=.012, seg=48); 
    for a in (0, -pi / 4, -pi / 2): p = (C[0] + (RR - .07) * math.cos(a), C[1] + (RR - .07) * math.sin(a)); cyl('bolt', brass2, .028, .05, (p[0], y - .03, p[1]), (pi / 2, 0, 0), bevel=.006, seg=6)
    tube('plumb', mat('cord', (.5, .42, .3), .9), [(C[0] - .08, y - .1, C[1] + .02), (C[0] - .08, y - .1, 1.2), (C[0] - .08, y - .1, .72)], .003); lathe('bob', brass, [(0, 0), (.022, .04), (.03, .07), (.02, .1), (.006, .115), (0, .12)], 40, (C[0] - .08, y - .1, .6))
    # desk with chart, books, candle, quill, globe
    box('top', oak, (1.75, .8, .05), (.55, -.15, .78), bevel=.012); box('ap', dark, (1.6, .66, .12), (.55, -.15, .7), bevel=.01)
    for sx in (-.2, 1.3):
        for sy in (-.44, .14): lathe('leg', dark, [(0, 0), (.03, 0), (.035, .04), (.022, .08), (.03, .2), (.036, .35), (.024, .5), (.04, .56), (.04, .66), (0, .66)], 40, (sx, sy, 0))
    pap = mat('chart', (1, 1, 1), .85); uvquad('chart', pap, .66, .62, (.42, -.2, .8075), (0, 0, .06), 12); mapp = mat('paper', (.78, .68, .48), .85); box('u', mapp, (.7, .5, .002), (.55, -.16, .806), (0, 0, -.12), .0005)
    candle(1.12, .02, .805, .15); candle(-.12, .08, .805, .1); book(1.12, -.32, .805, .2, .28, .055, 'red', .2); book(1.13, -.31, .862, .18, .25, .045, 'green', -.15); book(1.11, -.32, .909, .16, .22, .035, 'brown', .4)
    lathe('ink', mat('inkglass', (.03, .04, .07), .12), [(0, 0), (.032, 0), (.036, .012), (.03, .035), (.014, .042), (.016, .055), (.012, .055), (.01, .03), (0, .03)], 48, (.84, .02, .805))
    tube('q', mat('feather', (.88, .85, .78), .8), [(.84, .02, .83), (.86, .05, .93), (.93, .1, 1.05)], .0025)
    v, f = [], []; N = 24
    for i in range(N + 1): t = i / N; w = .024 * math.sin(pi * min(1, t * 1.05)) ** .6 * (1 - t * .3) + .001; c = Vector((.853 + .09 * t ** 1.4, .035 + .075 * t, .885 + .2 * t)); v += [c + Vector((-w, .3 * w, .2 * w)), c + Vector((0, 0, 0)), c + Vector((w, -.3 * w, -.2 * w))]
    for i in range(N): k = i * 3; f += [(k, k + 1, k + 4, k + 3), (k + 1, k + 2, k + 5, k + 4)]
    me = bpy.data.meshes.new('vane'); me.from_pydata(v, [], f); o = link(me, 'vane', M['feather']); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .0012
    # dividers on the chart
    for s in (-1, 1): tube('dv', brass, [(.56, -.3, .812), (.56 + s * .035, -.38, .811)], .003)
    out('qd_study')
    # telescope arm (origin at pivot, along +X), swings along the limb
    reset(); brass, bd, bk = mat('brass', (.72, .48, .17), .28, 1), mat('brass_dark', (.42, .27, .1), .42, 1), mat('lens', (.04, .06, .1), .05, .3); ry = (0, pi / 2, 0)
    cyl('t', brass, .034, 1.96, (1.0, -.13, 0), ry, seg=64, bevel=.003)
    for x in (.05, .5, 1.0, 1.5, 1.9): cyl('b', bd, .041, .035, (x, -.13, 0), ry, seg=64, bevel=.006)
    cyl('eye', brass, .024, .1, (2.03, -.13, 0), ry, .018, 48); cyl('cup', bk, .024, .03, (2.09, -.13, 0), ry, .03, 48); cyl('hood', brass, .043, .1, (-.02, -.13, 0), ry, seg=64); cyl('ln', bk, .036, .006, (-.071, -.13, 0), ry, seg=48)
    box('vern', brass, (.2, .02, .17), (1.9, -.045, 0), bevel=.005); cyl('hub', brass, .075, .05, (0, -.1, 0), (pi / 2, 0, 0), seg=48, bevel=.01); cyl('k', bd, .022, .05, (1.86, -.08, .06), (pi / 2, 0, 0), seg=24); box('br', bd, (.05, .08, .05), (1.9, -.09, 0))
    out('qd_arm')

if want('qd_desk22'):
    reset(); wal, wd, br, grn, pap, blk = mat('walnut', (.17, .075, .032), .38), mat('walnut_dark', (.08, .035, .018), .45), mat('brass', (.72, .48, .17), .25, 1), mat('lamp_green', (.02, .2, .09), .12), mat('paper', (.8, .74, .6), .85), mat('black', (.015, .015, .018), .25)
    for i in range(9): box('top', wal, (2.4, .148, .05), (0, -.6 + i * .15, -.026), bevel=.003)
    box('blot', mat('blotter', (.05, .1, .075), .95), (.78, .56, .006), (0, -.12, .003), bevel=.002)
    for s in (-1, 1): box('bl', mat('leather', (.1, .035, .02), .5), (.06, .57, .012), (s * .37, -.12, .006), bevel=.003)
    uvquad('page', mat('page', (1, 1, 1), .85), .42, .54, (0, -.12, .0105), (0, 0, .03), 14); box('u1', pap, (.42, .54, .0015), (.012, -.115, .0078), (0, 0, -.04), .0003); box('u2', pap, (.42, .54, .0015), (-.006, -.125, .009), (0, 0, .09), .0003)
    # banker's lamp
    lathe('base', br, [(0, 0), (.1, 0), (.105, .012), (.09, .025), (.03, .035), (.014, .06), (.014, .3), (.02, .31), (0, .32)], 72, (.46, .26, 0)); tube('neck', br, [(.46, .26, .3), (.46, .26, .37), (.44, .22, .4)], .007)
    v, f = [], []; n = 32; L = .34
    for i in range(n + 1): a = pi * (i / n) ; r = .085; v += [(-L / 2, r * math.cos(a) * 1.1, r * math.sin(a)), (L / 2, r * math.cos(a) * 1.1, r * math.sin(a))]
    for i in range(n): k = i * 2; f.append((k, k + 1, k + 3, k + 2))
    me = bpy.data.meshes.new('sh'); me.from_pydata(v, [], f); o = link(me, 'sh', grn, loc=(.42, .2, .34)); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .005
    for s in (-1, 1): cyl('cap', grn, .088, .006, (.42 + s * .17, .2, .34 + .02), (0, pi / 2, 0), seg=48); 
    cyl('bulb', mat('bulb', (1, .8, .5), .4, 0, 5), .022, .16, (.42, .2, .365), (0, pi / 2, 0), bevel=.01); tube('ch', br, [(.36, .17, .34), (.36, .17, .28), (.36, .17, .23)], .0015); cyl('bd', br, .006, .012, (.36, .17, .225))
    # fountain pen, inkwell, stamp pad, books, brass paperweight globe
    cyl('pen', blk, .0085, .11, (.285, -.2, .018), (pi / 2, 0, .35), .0075, 40, .004); cyl('pen2', blk, .0075, .035, (.31, -.127, .018), (pi / 2, 0, .35 + pi), .005, 40); cyl('bnd', br, .0092, .008, (.297, -.165, .018), (pi / 2, 0, .35), seg=40); box('nib', br, (.006, .022, .0015), (.318, -.1, .016), (0, 0, -.35), .0005); tube('clip', br, [(.262, -.25, .027), (.275, -.22, .029), (.288, -.19, .0275)], .0013)
    box('pad', mat('tin', (.25, .03, .025), .35, .6), (.16, .11, .02), (-.5, -.2, .01), (0, 0, .2), .004); box('pad2', mat('inkpad', (.12, .01, .012), .95), (.14, .09, .004), (-.5, -.2, .021), (0, 0, .2), .001)
    lathe('iw', mat('inkglass', (.03, .04, .07), .08), [(0, 0), (.04, 0), (.042, .03), (.03, .045), (.018, .05), (.02, .06), (0, .06)], 8, (-.3, .28, 0)); cyl('iwc', br, .021, .014, (-.3, .28, .066))
    book(-.55, .28, 0, .2, .27, .05, 'blue', .1); book(-.55, .28, .051, .19, .25, .04, 'red', -.12); book(-.54, .275, .092, .17, .24, .045, 'green', .25)
    out('qd_desk22')
    reset(); w, b, rb = mat('stampwood', (.35, .12, .04), .25), mat('brass', (.72, .48, .17), .25, 1), mat('rubber', (.2, .02, .02), .8)
    lathe('h', w, [(0, .032), (.02, .032), (.017, .045), (.011, .065), (.013, .09), (.022, .108), (.026, .125), (.02, .143), (.008, .15), (0, .15)], 64); cyl('f', b, .021, .006, (0, 0, .032)); box('bs', w, (.15, .055, .024), (0, 0, .018), bevel=.004); box('r', rb, (.145, .05, .006), (0, 0, .003), bevel=.001); out('qd_stamp')

if want('qd_alarm'):
    reset(); teal, chrome, face, ink, oak, wall = mat('enamel', (.02, .16, .17), .18, .1), mat('chrome', (.8, .8, .82), .12, 1), mat('face', (.88, .84, .74), .6), mat('ink', (.02, .02, .025), .5), mat('oak', (.3, .16, .075), .5), mat('wall', (.05, .06, .1), .95)
    z = .11
    lathe('bd', teal, [(0, -.032), (.07, -.032), (.079, -.026), (.081, 0), (.081, .024), (.077, .032), (.0735, .032), (.0735, .022), (0, .022)], 128, (0, 0, z), (pi / 2, 0, 0)); lathe('rm', chrome, [(.0725, .031), (.077, .0345), (.0815, .031), (.079, .026), (.0725, .026)], 128, (0, 0, z), (pi / 2, 0, 0)); cyl('fc', face, .0735, .003, (0, -.0235, z), (pi / 2, 0, 0), seg=128, bevel=.0005)
    for i in range(60): a = i * pi / 30; l = .007 if i % 5 == 0 else .003; box('tk', ink, (.0018 if i % 5 == 0 else .0007, .0006, l), (.066 * math.sin(a), -.0252, z + .066 * math.cos(a)), (0, a, 0), .0001)
    for i in range(1, 13): a = i * pi / 6; text('n', ink, str(i), .0155, (.053 * math.sin(a), -.0251, z + .053 * math.cos(a)), (pi / 2, 0, 0), .0004)
    for s in (-1, 1):
        lathe('bell', chrome, [(0, .03), (.012, .029), (.024, .023), (.032, .012), (.035, 0), (.033, 0), (.03, .011), (.02, .021), (0, .027)], 72, (s * .043, 0, z + .088), (0, s * .5, 0)); tube('st', chrome, [(s * .03, 0, z + .07), (s * .038, 0, z + .085), (s * .046, 0, z + .1)], .003); tube('leg', chrome, [(s * .04, 0, z - .065), (s * .052, 0, z - .09), (s * .06, 0, z - .108)], .0045); lathe('ft', chrome, [(0, -.006), (.007, -.004), (.007, .003), (0, .006)], 32, (s * .06, 0, z - .104))
    tube('hd', chrome, [(-.045, 0, z + .118), (-.03, 0, z + .15), (.03, 0, z + .15), (.045, 0, z + .118)], .003); tube('hm', chrome, [(0, 0, z + .08), (0, 0, z + .104)], .002); cyl('hh', chrome, .006, .02, (0, 0, z + .108), (0, pi / 2, 0))
    # nightstand, lamp-lit book, glasses-free: mug and window frame
    for i in range(5): box('top', oak, (.9, .118, .035), (0, -.24 + i * .12, -.018), bevel=.004)
    box('edge', mat('oak_dark', (.13, .065, .03), .5), (.86, .56, .12), (0, 0, -.1), bevel=.006); cyl('kn', chrome, .012, .02, (0, -.29, -.1), (pi / 2, 0, 0)); box('wallb', wall, (3.2, .06, 1.0), (0, .95, .05)); 
    fr = mat('frame', (.55, .53, .5), .6)
    for x in (-1.0, 0, 1.0): box('fr', fr, (.06, .08, 1.9), (x, .92, 1.45), bevel=.008)
    for zz in (.56, 1.45, 2.36): box('fr', fr, (2.06, .08, .06), (0, .92, zz), bevel=.008)
    box('sill', fr, (2.3, .22, .05), (0, .86, .52), bevel=.012); 
    for s in (-1, 1): box('ws', wall, (1.4, .06, 2.4), (s * 1.75, .95, 1.4))
    cur = mat('curtain', (.14, .15, .26), .95)
    for s in (-1, 1):
        v, f = [], []; n = 90
        for j in range(2):
            for i in range(n + 1): x = i / n * .5; v.append((s * (.75 + x), .78 + .03 * math.sin(i * .62) + .012 * math.sin(i * 1.7), 2.5 - j * 2.6))
        f = [(i, i + 1, i + n + 2, i + n + 1) for i in range(n)]; me = bpy.data.meshes.new('cu'); me.from_pydata(v, [], f); o = link(me, 'cu', cur); m_ = o.modifiers.new('s', 'SOLIDIFY'); m_.thickness = .006
    mg = mat('mug', (.6, .2, .1), .3); lathe('mug', mg, [(0, 0), (.036, 0), (.04, .006), (.041, .09), (.038, .092), (.036, .088), (.035, .012), (0, .01)], 72, (.22, .04, 0)); tube('mh', mg, [(.258, .04, .075), (.29, .04, .075), (.29, .04, .025), (.257, .04, .02)], .006); book(-.26, .06, 0, .15, .21, .035, 'blue', .3); book(-.255, .05, .036, .14, .2, .03, 'red', .05)
    out('qd_alarm')
    for n, l, w in (('h', .034, .0042), ('m', .054, .003), ('s', .06, .0011)):
        reset(); k = mat('hand' if n != 's' else 'hand_red', (.02, .02, .025) if n != 's' else (.7, .05, .04), .35); box('h', k, (w, .0008, l), (0, 0, l / 2 - .006), bevel=.0003); cyl('c', k, .004, .0012, (0, 0, 0), (pi / 2, 0, 0)); out('qd_hand_' + n)

if want('qd_camp'):
    reset(); al, cv, cv2, bk = mat('alu', (.55, .56, .6), .3, 1), mat('canvas', (.12, .2, .32), .95), mat('canvas2', (.45, .16, .08), .95), mat('plastic', (.03, .03, .035), .5)
    # reclining field chair facing +Y (away from the camera)
    for s in (-1, 1):
        x = s * .3; tube('l1', al, [(x, -.62, 1.12), (x, -.2, .44), (x, .42, .46)], .013, 24); tube('l2', al, [(x, -.42, 0), (x, .0, .4), (x, .3, .62)], .012, 12); tube('l3', al, [(x, .42, 0), (x, .1, .3), (x, -.32, .62)], .012, 12); box('arm', bk, (.055, .44, .022), (x, .02, .65), (.05, 0, 0), .01)
        for yy in (-.42, .42): cyl('ft', bk, .02, .03, (x, yy, .012))
    v, f = [], []; n = 40; m_ = 12
    prof = [(-.64, 1.14), (-.42, .8), (-.24, .5), (-.12, .405), (.1, .41), (.3, .44), (.42, .455)]
    def P(t): k = t * (len(prof) - 1); i = min(int(k), len(prof) - 2); q = k - i; return prof[i][0] * (1 - q) + prof[i + 1][0] * q, prof[i][1] * (1 - q) + prof[i + 1][1] * q
    for i in range(n + 1):
        for j in range(m_ + 1): t = i / n; y, z = P(t); u = j / m_ * 2 - 1; sag = .035 * (1 - u * u); v.append((u * .295, y, z - sag))
    for i in range(n):
        for j in range(m_): a = i * (m_ + 1) + j; f.append((a, a + 1, a + m_ + 2, a + m_ + 1))
    me = bpy.data.meshes.new('seat'); me.from_pydata(v, [], f); o = link(me, 'seat', cv); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .008; s2 = o.modifiers.new('ss', 'SUBSURF'); s2.levels = s2.render_levels = 1
    blob('pil', cv2, [((-.17, -.6, 1.08), (.17, -.6, 1.08), .055, .055)], .02, 10)
    # folded wool blanket over the seat, camp stool, thermos, mug, lantern
    for k in range(4): displace(box('bk', cv2 if k % 2 else mat('wool', (.62, .55, .42), .98), (.42, .36, .022), (0, .12, .45 + k * .023), (0, 0, .04 * (k - 1.5)), .009, 3), .008, .1, 3 + k, 2)
    wd = mat('campwood', (.26, .14, .06), .6)
    for i in range(6): box('st', wd, (.46, .062, .018), (.72, -.16 + i * .066, .4), bevel=.004)
    for s in (-1, 1): tube('sl', al, [(.72 + s * .19, -.16, .39), (.72 - s * .19, -.1, .0)], .009); tube('sl', al, [(.72 + s * .19, .17, .39), (.72 - s * .19, .11, .0)], .009)
    st = mat('steel_green', (.04, .13, .08), .3, .5); lathe('th', st, [(0, 0), (.044, 0), (.046, .01), (.046, .2), (.036, .225), (.036, .23), (0, .23)], 64, (.6, .06, .41)); cyl('tc', al, .038, .055, (.6, .06, .665), bevel=.006, seg=64)
    red = mat('lantern_red', (.45, .03, .02), .3, .3); lathe('lb', red, [(0, 0), (.06, 0), (.065, .02), (.05, .05), (.035, .06), (0, .06)], 48, (1.05, -.3, 0)); cyl('lg', mat('lglass', (1, .16, .08), .1, 0, 1.6), .042, .11, (1.05, -.3, .115)); lathe('lt', red, [(.05, 0), (.052, .01), (.03, .04), (.012, .055), (0, .055)], 48, (1.05, -.3, .17)); tube('lh', al, [(.99, -.3, .16), (.99, -.3, .28), (1.11, -.3, .28), (1.11, -.3, .16)], .003)
    out('qd_camp')

if want('qd_warm'):
    reset(); wl, wl2, wd, sn = mat('knit_red', (.5, .045, .035), .98), mat('knit_cream', (.72, .64, .5), .98), mat('benchwood', (.085, .048, .025), .75), mat('snow', (.86, .9, .97), .6)
    for i in range(4): displace(box('pl', wd, (3.4, .17, .05), (0, -.27 + i * .18, -.026), bevel=.008, seg=3), .004, .2, 2 + i, 1)
    for x in (-1.1, 1.1): box('p', wd, (.1, .66, .06), (x, 0, -.082), bevel=.01); box('p', wd, (.1, .08, .95), (x, -.24, -.55), bevel=.01); box('p', wd, (.1, .08, .95), (x, .24, -.55), bevel=.01)
    r2 = random.Random(3)
    for (x0, x1, y, z) in ((-1.6, -.72, .3, .0), (.78, 1.6, .28, .0), (-.7, .75, .37, -.012)): blob('sn', sn, [((x0 + i * (x1 - x0) / 9, y + r2.uniform(-.02, .02), z + .004), (x0 + (i + 1) * (x1 - x0) / 9, y, z + .004), .035 + r2.random() * .022, .035 + r2.random() * .022) for i in range(9)], .02, 6)
    # knit beanie: ribbed lathe surface
    def knit(name, m, prof, nr, dep, loc, rot=(0, 0, 0), seg=360, rows=1):
        v, f = [], []; K = len(prof)
        for k, (r, z) in enumerate(prof):
            for i in range(seg): a = 2 * pi * i / seg; s = abs(math.sin(a * nr / 2)); rr = r + (dep * (s - .5) + dep * .35 * math.sin(k * 1.9 + a * nr)) * min(1, r / .03); v.append((rr * math.cos(a), rr * math.sin(a), z))
        for k in range(K - 1):
            for i in range(seg): j = (i + 1) % seg; f.append((k * seg + i, k * seg + j, (k + 1) * seg + j, (k + 1) * seg + i))
        me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); return link(me, name, m, loc=loc, rot=rot)
    pr = [(.135 * math.cos(t * pi / 2) ** .62 if t < 1 else .001, .07 + .15 * math.sin(t * pi / 2)) for t in [i / 40 for i in range(41)]]
    knit('hat', wl, [(.128, .07)] + pr, 44, .006, (-.24, 0, 0), (0, .06, .3)); knit('cuff', wl2, [(.13, .0), (.143, .003), (.15, .02), (.15, .06), (.143, .082), (.132, .085)] , 44, .008, (-.24, 0, .003), (0, .06, .3))
    pm = blob('pom', wl2, [((-.225, 0, .255), (-.225, 0, .256), .05, .05)], .008, 2); displace(pm, .03, .012, 5, 1)
    # scarf: folded in four, knitted ribs, stripes and a fringe
    red2 = mat('knit_navy', (.04, .07, .2), .98)
    for L_ in range(4):
        v, f = [], []; nx, ny = 200, 60; w_, d_ = .33 - .008 * L_, .15; z0 = .004 + L_ * .031; ox, oy, an = .16 + R.uniform(-.006, .006), .1 + R.uniform(-.006, .006), .16 + R.uniform(-.03, .03)
        for side in (1, -1):
            for i in range(nx + 1):
                for j in range(ny + 1):
                    x, y = (i / nx - .5) * 2, (j / ny - .5) * 2; ed = (1 - abs(x) ** 10) ** .5 * (1 - abs(y) ** 6) ** .5; rib = .0022 * abs(math.sin(j / ny * 13 * pi)) + .0009 * math.sin(i * .9 + (j % 2) * 1.5); h = .0155 * ed * (1 if side > 0 else 1) + rib * ed + .003 * math.sin(x * 3 + L_) * ed; X_, Y_ = x * w_ / 2, y * d_ / 2; v.append((ox + X_ * math.cos(an) - Y_ * math.sin(an), oy + X_ * math.sin(an) + Y_ * math.cos(an), z0 + .0155 + side * h))
        n0 = (nx + 1) * (ny + 1)
        for q in (0, n0):
            for i in range(nx):
                for j in range(ny): k = q + i * (ny + 1) + j; f.append((k, k + ny + 1, k + ny + 2, k + 1) if q == 0 else (k, k + 1, k + ny + 2, k + ny + 1))
        me = bpy.data.meshes.new('sc'); me.from_pydata(v, [], f); o = link(me, 'sc', wl2); o.data.materials.append(red2); 
        st = [p.index for p in me.polygons if abs(((p.index % (nx * ny)) // ny) / nx - .2) < .035 or abs(((p.index % (nx * ny)) // ny) / nx - .32) < .02]
        bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); kp = set(st); b2 = bm.copy(); b2.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in kp], context='FACES'); bmesh.ops.delete(b2, geom=[q for q in b2.faces if q.index not in kp], context='FACES'); m2 = bpy.data.meshes.new('st'); b2.to_mesh(m2); bm.to_mesh(me); me.materials.clear(); me.materials.append(wl2); link(m2, 'st', red2)
    for i in range(20): a_ = .16; yy = (i / 19 - .5) * .14; sx = .16 + .165 * math.cos(a_) - yy * math.sin(a_); sy = .1 + .165 * math.sin(a_) + yy * math.cos(a_); tube('fr', wl2, [(sx - .01, sy, .11), (sx + .02, sy + R.uniform(-.003, .003), .1), (sx + .032, sy + R.uniform(-.006, .006), .06), (sx + .034, sy + R.uniform(-.008, .008), .03)], .0028)
    # mug of cocoa
    en, enr = mat('enamel_mug', (.04, .1, .22), .22), mat('mugrim', (.8, .8, .82), .2, 1); X = .47; Y = -.12; lathe('mug', en, [(0, 0), (.046, 0), (.05, .006), (.051, .1), (.0475, .101), (.0465, .096), (.0455, .012), (0, .01)], 96, (X, Y, 0)); lathe('rim', enr, [(.0505, .098), (.052, .101), (.049, .104), (.0465, .101)], 96, (X, Y, 0)); cyl('coc', mat('cocoa', (.12, .045, .02), .25), .046, .004, (X, Y, .084), seg=64); tube('hd', en, [(X + .049, Y, .082), (X + .09, Y, .082), (X + .09, Y, .028), (X + .049, Y, .022)], .0065)
    for (dx, dy) in ((.012, .01), (-.016, .004), (.002, -.018)): box('mm', mat('marsh', (.92, .88, .82), .8), (.02, .02, .014), (X + dx, Y + dy, .089), (.1, .15, dx * 40), .005, 4)
    out('qd_warm')

if want('vn_plane'):
    reset(); wh, gr, bl, eng, win = mat('paint', (.82, .84, .87), .25, .1), mat('wing', (.5, .52, .55), .35, .4), mat('tail', (.03, .12, .42), .25, .1), mat('fan', (.05, .05, .055), .4, .8), mat('cabin', (1, .78, .45), .4, 0, 3)
    ln = [(-19, .05), (-18.6, .55), (-18, .95), (-17, 1.4), (-15.5, 1.8), (-13.5, 1.98), (8, 1.98), (12, 1.7), (16, 1.0), (19, .35), (19.4, .1)]
    lathe('fus', wh, [(r, x) for x, r in ln], 96, rot=(0, pi / 2, 0))
    def wing(n, m, root, tip, cr, ct, th):
        v = []; prof = [(0, 0), (.02, .35), (.12, .8), (.3, 1), (.6, .7), (1, .02), (.6, -.3), (.3, -.45), (.12, -.4), (.02, -.2)]
        for (p, c) in ((root, cr), (tip, ct)):
            for (u, w) in prof: v.append((p[0] + u * c, p[1], p[2] + w * c * th * .5) if abs(tip[2] - root[2]) < abs(tip[1] - root[1]) else (p[0] + u * c, p[1] + w * c * th * .5, p[2]))
        k = len(prof); f = [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)] + [tuple(range(k)), tuple(range(2 * k - 1, k - 1, -1))]; me = bpy.data.meshes.new(n); me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); return link(me, n, m, True, .03, 2)
    for s in (-1, 1):
        wing('w', gr, (-5, s * 1.4, -1.0), (4.2, s * 17, .6), 7.2, 1.7, .13); wing('wl', bl, (4.5, s * 17, .6), (5.8, s * 17.4, 2.7), 1.6, .7, .1); wing('hs', gr, (13.6, s * .7, .5), (17, s * 6.4, .9), 3.6, 1.3, .1)
        lathe('nac', wh, [(.75, -2), (.98, -1.9), (1.08, -1.4), (1.05, .4), (.75, 1.6), (.55, 1.65), (.55, 1.0), (.9, -1.2), (.8, -1.9)], 64, (-3.4, s * 5.4, -1.75), (0, pi / 2, 0)); cyl('fan', eng, .92, .1, (-4.7, s * 5.4, -1.75), (0, pi / 2, 0), seg=48); box('pyl', gr, (2.6, .18, .8), (-2.4, s * 5.4, -.85), bevel=.05); lathe('sp', wh, [(0, 0), (.12, .1), (.28, .5)], 32, (-5.2, s * 5.4, -1.75), (0, pi / 2, 0))
        for i in range(44): x = -13 + i * .52; box('w', win, (.2, .05, .3), (x, s * 1.955, .42), (s * -.21, 0, 0), .04)
        box('ck', mat('glass', (.03, .04, .06), .05), (.7, .5, .35), (-17.1, s * .85, .78), (s * -.6, -.45, s * .5), .06)
    wing('vs', bl, (12.6, 0, 1.3), (17.2, 0, 7.4), 5.4, 2.0, .1); out('vn_plane')

if want('vn_drone'):
    reset(); g, d, bk, ln = mat('drone_grey', (.36, .37, .4), .42, .2), mat('drone_dark', (.05, .05, .06), .5, .2), mat('blk', (.015, .015, .018), .35), mat('lens', (.02, .03, .06), .05, .4)
    o = box('b', g, (.1, .2, .055), (0, 0, 0), bevel=.022, seg=5); box('top', d, (.07, .13, .012), (0, .01, .031), bevel=.005, seg=3); box('bat', d, (.075, .06, .045), (0, .085, .002), bevel=.01, seg=3); box('vis', bk, (.08, .012, .03), (0, -.098, .004), bevel=.006)
    for sx in (-1, 1):
        cyl('ey', ln, .009, .012, (sx * .026, -.104, .006), (pi / 2, 0, 0))
        for sy in (-1, 1):
            tube('arm', g, [(sx * .04, sy * .07, .005), (sx * .09, sy * .1, .012), (sx * .17, sy * .15, .01)], .0085); lathe('mo', d, [(0, -.018), (.014, -.018), (.017, -.01), (.017, .012), (.012, .02), (0, .021)], 48, (sx * .17, sy * .15, .016)); tube('lg', g, [(sx * .165, sy * .148, 0), (sx * .172, sy * .152, -.045)], .0045); box('led', mat('led_g' if sy > 0 else 'led_r', (.1, 1, .25) if sy > 0 else (1, .08, .05), .4, 0, 8), (.008, .012, .004), (sx * .17, sy * .152, -.006), bevel=.001)
    lathe('gim', d, [(0, -.02), (.014, -.018), (.02, 0), (.014, .018), (0, .02)], 48, (0, -.095, -.035), (0, pi / 2, 0)); cyl('cam', bk, .014, .02, (0, -.115, -.036), (pi / 2, 0, 0), seg=48); cyl('cl', ln, .0095, .004, (0, -.126, -.036), (pi / 2, 0, 0), seg=48); out('vn_drone')

if want('vn_ball'):
    reset(); mir, core, ch = mat('mirror', (.92, .93, .95), .035, 1), mat('core', (.05, .05, .055), .6), mat('chain', (.6, .6, .63), .25, 1); lathe('c', core, [(math.sin(i * pi / 48) * .982, -math.cos(i * pi / 48) * .982) for i in range(49)], 96)
    v, f = [], []; rows = 44
    for k in range(rows):
        th = (k + .5) * pi / rows; n = max(6, int(round(2 * pi * math.sin(th) / (pi / rows)))); w = 2 * pi * math.sin(th) / n * .46; h = pi / rows * .46
        for i in range(n):
            a = 2 * pi * i / n; nn = Vector((math.sin(th) * math.cos(a), math.sin(th) * math.sin(a), math.cos(th))); jt = Vector((R.gauss(0, .012), R.gauss(0, .012), R.gauss(0, .012))); m_ = (nn + jt).normalized(); e = Vector((-math.sin(a), math.cos(a), 0)); e = (e - m_ * e.dot(m_)).normalized(); u = m_.cross(e); c = nn * 1.0; b = len(v)
            for (p, q, r) in ((-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0), (-1, -1, -.03), (1, -1, -.03), (1, 1, -.03), (-1, 1, -.03)): v.append(c + e * w * p + u * h * q + m_ * r)
            f += [(b, b + 1, b + 2, b + 3), (b, b + 4, b + 5, b + 1), (b + 1, b + 5, b + 6, b + 2), (b + 2, b + 6, b + 7, b + 3), (b + 3, b + 7, b + 4, b)]
    me = bpy.data.meshes.new('m'); me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); link(me, 'm', mir, False)
    cyl('cap', ch, .16, .08, (0, 0, 1.01), bevel=.015, seg=64); 
    for i in range(16): bpy.ops.mesh.primitive_torus_add(major_radius=.045, minor_radius=.011, major_segments=32, minor_segments=10, location=(0, 0, 1.1 + i * .072), rotation=(pi / 2, 0, (i % 2) * pi / 2)); o = bpy.context.object; o.data.materials.append(ch); [setattr(p, 'use_smooth', True) for p in o.data.polygons]
    out('vn_ball')

if want('vn_scope'):
    reset(); wt, bk, al, wd = mat('tube_white', (.8, .82, .84), .22, .1), mat('blk', (.02, .02, .023), .4), mat('alu', (.6, .61, .64), .28, 1), mat('legwood', (.3, .15, .06), .45)
    # tube along +Y (front), tilted up later in blender by 25 deg; pivot at z=1.42
    b4 = here(); ry = (pi / 2, 0, 0); cyl('t', wt, .05, .86, (0, .1, 0), ry, seg=96, bevel=.003); cyl('dew', bk, .062, .2, (0, .6, 0), ry, seg=96, bevel=.005); cyl('gl', mat('lens', (.03, .06, .09), .03, .5), .052, .01, (0, .69, 0), ry, seg=72); cyl('cell', bk, .054, .06, (0, -.35, 0), ry, seg=96)
    cyl('foc', al, .032, .12, (0, -.43, 0), ry, seg=64); cyl('fk', bk, .016, .11, (0, -.42, -.034), (0, pi / 2, 0), seg=32); box('dg', bk, (.05, .05, .05), (0, -.51, .005), bevel=.008); cyl('ep', bk, .018, .08, (0, -.515, .06), (0, 0, 0), .021, 48); cyl('epr', al, .0215, .012, (0, -.515, .045), seg=48)
    cyl('fd', bk, .016, .22, (.03, -.2, .085), ry, seg=48); cyl('fdo', bk, .02, .05, (.03, -.09, .085), ry, seg=48); 
    for y in (-.12, -.27): box('fb', al, (.02, .015, .045), (.02, y, .06), bevel=.003)
    for y in (-.12, .2): cyl('rg', al, .058, .03, (0, y, 0), ry, seg=96, bevel=.005)
    box('dv', al, (.04, .4, .02), (0, .04, -.066), bevel=.004); group(Matrix.Translation((0, 0, 1.42)) @ Matrix.Rotation(.45, 4, 'X'), b4)
    box('mt', bk, (.07, .09, .12), (0, 0, 1.3), bevel=.015, seg=4); cyl('hub', bk, .075, .07, (0, 0, 1.2), bevel=.012, seg=64); cyl('kn', al, .02, .05, (.06, 0, 1.3), (0, pi / 2, 0), seg=24); tube('slow', al, [(0, -.05, 1.28), (.02, -.2, 1.22), (.03, -.32, 1.16)], .006); cyl('slk', bk, .014, .05, (.032, -.34, 1.152), (1.2, 0, 0), seg=24)
    for i in range(3):
        a = i * 2 * pi / 3 + pi / 2; d = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-d.y, d.x, 0)); p0 = d * .06 + Vector((0, 0, 1.18)); p1 = d * .52
        for k in (-1, 1): c = (p0 + p1) / 2 + s * .022 * k; q = (p1 - p0).to_track_quat('Z', 'Y').to_euler(); box('lg', wd, (.018, .026, (p1 - p0).length * .98), c, q, .004)
        q = (p1 - p0).to_track_quat('Z', 'Y').to_euler(); box('lk', al, (.07, .035, .05), p0.lerp(p1, .55), q, .006); cyl('ft', bk, .02, .04, p1 + Vector((0, 0, .02)), seg=24); tube('sp', al, [d * .27 + Vector((0, 0, .62)), Vector((0, 0, .6))], .006)
    cyl('tray', bk, .13, .012, (0, 0, .62), seg=6); out('vn_scope')

if want('vn_rocks'):
    reset(); rk = mat('basalt', (.22, .13, .075), .9); r = random.Random(11)
    for i in range(16):
        n = r.randint(6, 9); s = r.uniform(.7, 1.9); pts = [(math.cos(2 * pi * k / n + r.uniform(-.2, .2)) * s * r.uniform(.75, 1.1), math.sin(2 * pi * k / n + r.uniform(-.2, .2)) * s * r.uniform(.6, 1.0)) for k in range(n)]; h = r.uniform(.1, .26)
        bm = bmesh.new(); vs = [bm.verts.new((x, y, 0)) for x, y in pts]; fc = bm.faces.new(vs); e = bmesh.ops.extrude_face_region(bm, geom=[fc]); bmesh.ops.translate(bm, vec=(0, 0, h), verts=[q for q in e['geom'] if isinstance(q, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bmesh.ops.triangulate(bm, faces=[q for q in bm.faces if len(q.verts) > 4]); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=2, use_grid_fill=True); me = bpy.data.meshes.new('r'); bm.to_mesh(me); o = link(me, 'slab%d' % i, rk, False, .02, 2); displace(o, .09, .35, 20 + i, 1); displace(o, .035, .07, 50 + i, 1)
    # export separately so three.js can scatter them
    dg = bpy.context.evaluated_depsgraph_get()
    for i, o in enumerate([o for o in bpy.context.scene.objects]): o.location = (0, 0, 0)
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/vn_rocks.glb', export_format='GLB', export_yup=True, export_apply=True); print('vn_rocks')
