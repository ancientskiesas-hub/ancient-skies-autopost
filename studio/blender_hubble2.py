"""Hubble rescue Short: aft bulkhead with docking ring, tow truck, service craft, empty wallet + moth, 50-50 coin, hangar.
Run: python3 blender_hubble2.py assets [names]"""
from bl_kit import *
from bl_kit import M
def ring_parts(m1, m2, m3, y=0):
    """Soft Capture Mechanism style docking ring, axis +Z, base at z=0"""
    lathe('r1', m1, [(.42, 0), (.66, 0), (.66, .05), (.60, .06), (.60, .16), (.64, .17), (.64, .21), (.50, .21), (.50, .17), (.46, .16), (.46, .05), (.42, .05)], 96)
    lathe('r2', m2, [(.53, .21), (.56, .235), (.59, .21)], 96)
    for k in range(24): a = 2 * pi * k / 24; cyl('bt', m3, .014, .018, (.63 * math.cos(a), .63 * math.sin(a), .058), seg=6)
    for k in range(3):
        a = 2 * pi * k / 3 + .3; b = here(); box('pt', m1, (.02, .22, .24), (0, 0, .12), (0, -.35, 0), .02); box('pt2', m2, (.022, .08, .1), (.01, 0, .1), (0, -.35, 0), .01); group(Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((.50, 0, .2)), b)
    for k in range(12): a = 2 * pi * k / 12; box('gs', m3, (.05, .02, .12), (.625 * math.cos(a), .625 * math.sin(a), .11), (0, 0, a), .004)
def aft():
    """detailed aft bulkhead: sits on Hubble's rear, face toward +Z (scene +Z after a -90 deg turn), radius 2.1, ring separate"""
    reset(); alu = mat('h2_alu', (.62, .64, .67), .35, .85); foil = mat('h2_foil', (.78, .79, .81), .24, .95); gold = mat('h2_gold', (.95, .66, .26), .3, .95); dark = mat('h2_dark', (.035, .035, .04), .6); white = mat('h2_white', (.82, .82, .8), .5); r = random.Random(3)
    lathe('bk', foil, [(2.1, -.12), (2.12, -.05), (2.1, .0), (2.0, .02), (0, .02)], 128); lathe('rim', gold, [(2.05, .02), (2.1, .05), (2.05, .07), (1.98, .03)], 128)
    for k in range(16):
        a = 2 * pi * k / 16; box('rb', alu, (1.05, .05, .07), (1.42 * math.cos(a), 1.42 * math.sin(a), .05), (0, 0, a), .01)
        for q in (1.0, 1.35, 1.7): cyl('bo', dark, .02, .02, (q * math.cos(a), q * math.sin(a), .092), seg=6)
    lathe('ir', alu, [(.86, .02), (.86, .1), (.92, .1), (.92, .02)], 96); lathe('ir2', gold, [(.95, .02), (.97, .05), (.99, .02)], 96)
    for k in range(8):
        a = 2 * pi * (k + .5) / 8; x, y = 1.45 * math.cos(a), 1.45 * math.sin(a); s = .2 + .06 * (k % 3); lathe('v1', white if k % 2 else foil, [(0, .02), (s, .02), (s, .12), (s * .85, .15), (s * .5, .16), (0, .16)], 48, (x, y, 0)); lathe('v2', gold, [(s * 1.02, .05), (s * 1.09, .07), (s * 1.02, .09)], 48, (x, y, 0))
        for q in range(8): t = 2 * pi * q / 8; cyl('vb', dark, .012, .02, (x + s * .9 * math.cos(t), y + s * .9 * math.sin(t), .14), seg=6)
    for k in range(5): a = r.random() * 6.28; tube('hr', gold, [(1.9 * math.cos(a), 1.9 * math.sin(a), .03), (1.9 * math.cos(a), 1.9 * math.sin(a), .16), (1.9 * math.cos(a + .28), 1.9 * math.sin(a + .28), .16), (1.9 * math.cos(a + .28), 1.9 * math.sin(a + .28), .03)], .022)
    out('h2_aft')
def ring():
    reset(); ring_parts(mat('h2_ringm', (.80, .81, .84), .28, .9), mat('h2_seal', (.9, .45, .08), .5), mat('h2_dark', (.035, .035, .04), .6)); out('h2_ring')
def tug():
    """robotic service craft: nose with docking ring at +Z end (z = 0 is the docking plane), body toward -Z"""
    reset(); wh = mat('h2t_white', (.80, .81, .82), .42); blk = mat('h2t_black', (.025, .025, .03), .5); alu = mat('h2t_alu', (.62, .64, .67), .32, .9); gold = mat('h2t_gold', (.95, .64, .22), .28, .95); cell = mat('h2t_cell', (.02, .045, .16), .14, .5); noz = mat('h2t_noz', (.2, .19, .19), .4, .85); blue = mat('h2t_blue', (.05, .22, .75), .4); lens = mat('h2t_lens', (.02, .03, .08), .04, .3); r = random.Random(7)
    b = here(); ring_parts(alu, mat('h2t_seal', (.9, .45, .08), .5), blk); group(Matrix.Translation((0, 0, -.22)), b)
    lathe('nose', wh, [(.62, -.24), (.70, -.27), (1.05, -.75), (1.32, -1.15), (1.36, -1.22)], 96); lathe('band', blk, [(1.36, -1.22), (1.38, -1.24), (1.38, -1.40), (1.36, -1.42)], 96); lathe('body', gold, [(1.34, -1.42), (1.34, -3.6)], 48)
    n = 12
    for k in range(n):
        a = 2 * pi * (k + .5) / n
        for z in (-1.98, -3.05): box('pn', wh if k % 3 else alu, (.05, .62, .98), (1.36 * math.cos(a), 1.36 * math.sin(a), z), (0, 0, a), .015)
    lathe('band2', blk, [(1.38, -3.6), (1.4, -3.62), (1.4, -3.76), (1.36, -3.8), (.5, -3.95), (0, -3.95)], 96); box('st', blue, (.06, .3, .9), (1.4, 0, -2.0), bevel=.01)
    for x, y in ((.55, .55), (-.55, .55), (.55, -.55), (-.55, -.55)): lathe('nz', noz, [(.1, -3.9), (.09, -4.0), (.16, -4.18), (.25, -4.42), (.3, -4.62), (.285, -4.62), (.23, -4.42), (.14, -4.18), (.07, -4.0)], 48, (x, y, 0))
    for k in range(4):
        a = pi / 4 + k * pi / 2; Q = Matrix.Rotation(a, 4, 'Z'); b = here(); box('rc', alu, (.16, .3, .3), (1.43, 0, -1.32), bevel=.03)
        for d, rt in (((0, .2, 0), (-pi / 2, 0, 0)), ((0, -.2, 0), (pi / 2, 0, 0)), ((0, 0, .2), (0, 0, 0)), ((0, 0, -.2), (pi, 0, 0))): lathe('rn', noz, [(.02, 0), (.03, .03), (.06, .1), (.055, .1), (.02, .02)], 24, (1.47 + d[0], d[1], -1.32 + d[2]), rt)
        group(Q, b)
    for s in (-1, 1):
        tube('ar', alu, [(s * 1.3, 0, -3.1), (s * 2.2, 0, -3.1)], .06)
        for i in range(3):
            cx = s * (3.0 + i * 1.72); box('pf', alu, (1.64, .05, 2.1), (cx, 0, -3.1), bevel=.01); 
            for a in range(6):
                for c in range(8): box('ce', cell, (.25, .012, .24), (cx - .67 + a * .268, .03, -4.0 + c * .258), bevel=.003); box('ce2', cell, (.25, .012, .24), (cx - .67 + a * .268, -.03, -4.0 + c * .258), bevel=.003)
    for x, y in ((.85, .2), (-.8, .35), (.1, -.88)): cyl('cm', blk, .08, .16, (x, y, -.42)); cyl('cl', lens, .06, .02, (x, y, -.335))
    lathe('dish', wh, [(.02, 0), (.2, .03), (.38, .1), (.5, .2), (.505, .19), (.38, .08), (.2, .01), (.02, -.02)], 56, (0, 1.75, -2.6), (-pi / 2, 0, 0)); tube('ds', alu, [(0, 1.3, -2.6), (0, 1.75, -2.6)], .04); out('h2_tug')
def truck():
    """old-school tow truck, 1 unit = 1 m, faces +X, wheels on z = 0"""
    reset(); red = mat('h2k_red', (.62, .035, .03), .25, .15); wh = mat('h2k_white', (.82, .82, .8), .35); blk = mat('h2k_black', (.02, .02, .022), .6); ch = mat('h2k_chrome', (.8, .81, .83), .12, 1.); tyre = mat('h2k_tyre', (.025, .025, .027), .92); gl = mat('h2k_glass', (.03, .05, .08), .05, .4); amb = mat('h2k_amber', (1., .5, .05), .3, 0, 5); hl = mat('h2k_head', (1., .95, .82), .2, 0, 4); tl = mat('h2k_tail', (.9, .04, .03), .3, 0, 1.6); yel = mat('h2k_yellow', (.95, .62, .05), .4); steel = mat('h2k_steel', (.4, .42, .45), .4, .85)
    def prism(m, prof, w, bv=.05):
        n = len(prof); v = [(x, -w / 2, z) for x, z in prof] + [(x, w / 2, z) for x, z in prof]; f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]; me = bpy.data.meshes.new('p'); me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); return link(me, 'p', m, True, bv, 4)
    box('ch', blk, (5.9, .9, .22), (-.2, 0, .62), bevel=.02)
    prism(red, [(1.05, .62), (2.75, .62), (2.82, .8), (2.8, 1.28), (2.6, 1.42), (1.55, 1.52), (1.2, 2.18), (1.05, 2.26), (-.15, 2.28), (-.25, 2.2), (-.25, .62)], 1.95, .07)   # cab + hood
    prism(wh, [(1.06, .95), (2.83, .95), (2.83, 1.03), (-.27, 1.03), (-.27, .95)], 1.965, .004)
    prism(gl, [(1.52, 1.52), (1.19, 2.12), (1.12, 2.12), (1.42, 1.52)], 1.62, .01); 
    for s in (-1, 1):
        prism(gl, [(1.34, 1.52), (1.07, 2.07), (.1, 2.1), (.02, 1.52)], .02, .008).location = (0, s * .975, 0); box('dh', ch, (.16, .03, .03), (.2, s * .99, 1.36), bevel=.008); box('ds', blk, (.012, .012, 1.1), (-.02, s * .977, 1.25), bevel=.002); box('ds2', blk, (.012, .012, .9), (1.3, s * .977, 1.12), bevel=.002)
        tube('mr', ch, [(1.25, s * .97, 1.55), (1.32, s * 1.16, 1.62)], .014); box('mm', ch, (.05, .17, .24), (1.33, s * 1.2, 1.72), bevel=.02); cyl('hl', hl, .12, .03, (2.82, s * .68, 1.12), (0, pi / 2, 0), seg=40); lathe('hr', ch, [(.12, 0), (.16, .0), (.155, .035), (.125, .04)], 40, (2.81, s * .68, 1.12), (0, pi / 2, 0)); box('ti', amb, (.03, .16, .07), (2.82, s * .68, .92), bevel=.01)
        # wheels + arches
        for x, dual in ((1.95, 0), (-1.85, 1)):
            for q in ((0,) if not dual else (0, -.3)):
                y = s * (.86 + q * 1.0 if not dual else .92 + q * .95); lathe('ty', tyre, [(.27, -.13), (.42, -.14), (.465, -.11), (.475, -.05), (.475, .05), (.465, .11), (.42, .14), (.27, .13)], 56, (x, y, .475), (pi / 2, 0, 0)); 
                for k in range(36): t = 2 * pi * k / 36; box('td', tyre, (.03, .25, .025), (x + .478 * math.cos(t), y, .475 + .478 * math.sin(t)), (0, -t, 0), .003)
            y = s * (.99 if not dual else 1.04); lathe('rm', ch, [(0, .02), (.07, .03), (.09, .0), (.2, -.03), (.26, .03), (.275, .02)], 48, (x, y, .475), (-s * pi / 2, 0, 0))
            for k in range(8): t = 2 * pi * k / 8; cyl('lg', steel, .016, .04, (x + .13 * math.cos(t), y + s * .01, .475 + .13 * math.sin(t)), (pi / 2, 0, 0), seg=6)
            a = [(x + .56 * math.cos(t), .475 + .56 * math.sin(t)) for t in [pi * k / 14 for k in range(15)]]; a2 = [(x + .62 * math.cos(t), .475 + .62 * math.sin(t)) for t in [pi * k / 14 for k in range(14, -1, -1)]]; prism(red, a + a2, .3, .01).location = (0, s * .93, 0)
    for k in range(7): box('gr', ch, (.03, 1.0, .03), (2.83, 0, .84 + k * .065), bevel=.008)
    box('gf', blk, (.02, 1.06, .46), (2.805, 0, 1.03), bevel=.01); box('bp', ch, (.16, 2.05, .2), (2.92, 0, .6), bevel=.05, seg=4)
    box('bar', ch, (.16, 1.3, .05), (.45, 0, 2.31), bevel=.01)
    for y in (-.45, -.15, .15, .45): lathe('bc', amb, [(0, .16), (.06, .15), (.085, .1), (.09, 0)], 28, (.45, y, 2.33))
    # bed, boom, winch, cable + hook
    prism(red, [(-.32, .78), (-3.15, .78), (-3.15, 1.12), (-.32, 1.3)], 1.95, .04); prism(yel, [(-.35, 1.31), (-3.14, 1.13), (-3.14, 1.17), (-.35, 1.35)], 1.97, .004); box('dk', steel, (2.7, 1.8, .03), (-1.75, 0, 1.24), (0, -.065, 0), .005)
    for s in (-1, 1): tube('bm', yel, [(-.75, s * .62, 1.3), (-2.0, s * .35, 2.05), (-3.35, s * .1, 2.85)], .055); tube('bm2', yel, [(-2.3, s * .6, 1.2), (-2.35, s * .4, 1.8), (-2.4, s * .27, 2.3)], .045); box('tlt', tl, (.03, .2, .1), (-3.16, s * .8, .95), bevel=.01)
    for t in (.3, .5, .7): x, z = -.75 - 2.6 * t, 1.3 + 1.55 * t; w = .62 * (1 - t) + .1 * t; tube('cr', yel, [(x, -w, z), (x, w, z)], .03)
    cyl('pul', ch, .13, .1, (-3.37, 0, 2.86), (pi / 2, 0, 0), seg=40); cyl('win', steel, .17, .7, (-.95, 0, 1.5), (pi / 2, 0, 0), seg=40); 
    for k in range(9): lathe('cb', blk, [(.17, -.016), (.19, 0), (.17, .016)], 32, (-.95, -.28 + k * .07, 1.5), (pi / 2, 0, 0))
    tube('cbl', blk, [(-.95, 0, 1.68), (-3.35, 0, 2.99)], .014); tube('cbl2', blk, [(-3.5, 0, 2.86), (-3.62, 0, 2.5), (-3.66, 0, 2.05)], .014)
    box('hkb', yel, (.1, .08, .16), (-3.66, 0, 1.98), bevel=.02); tube('hk', ch, [(-3.66, 0, 1.92), (-3.66, 0, 1.78), (-3.72, 0, 1.68), (-3.84, 0, 1.68), (-3.89, 0, 1.79), (-3.86, 0, 1.86)], .03)
    for s in (-1, 1): text('tx', wh, 'ORBIT TOWING', .21, (.52, s * .984, 1.2), (pi / 2, 0, 0 if s < 0 else pi), .002)
    tube('ex', ch, [(-.4, .8, 1.0), (-.4, .82, 1.8), (-.4, .82, 2.6), (-.52, .82, 2.75)], .05); out('h2_truck')
def wallet():
    """empty wallet standing open, plus a moth (exported apart)"""
    reset(); lea = mat('h2w_leather', (.17, .07, .03), .6); inn = mat('h2w_inner', (.33, .18, .09), .75); st = mat('h2w_stitch', (.75, .6, .38), .8); card = mat('h2w_edge', (.08, .035, .018), .7)
    for s in (-1, 1):
        b = here(); box('p', lea, (.115, .006, .095), (.0585, 0, .0475), bevel=.0028, seg=4); box('i', inn, (.108, .003, .083), (.0585, .0045, .0425), bevel=.001)
        for k in range(3): box('sl', lea, (.098, .0026, .052 - k * .013), (.0585, .0065 + k * .0022, .028 - k * .0065), bevel=.001); box('se', card, (.098, .001, .0012), (.0585, .0079 + k * .0022, .0538 - k * .013), bevel=.0002)
        for k in range(26): box('s1', st, (.0026, .0008, .0006), (.006 + k * .0042, .0034 if False else -.0034, .091), bevel=0); box('s2', st, (.0026, .0008, .0006), (.006 + k * .0042, -.0034, .004), bevel=0)
        for k in range(20): box('s3', st, (.0006, .0008, .0026), (.112, -.0034, .008 + k * .0042), bevel=0)
        group(Matrix.Rotation(-.62 if s > 0 else pi + .62, 4, 'Z') @ Matrix.Diagonal((1, 1 if s > 0 else -1, 1, 1)), b)
    cyl('sp', lea, .0042, .095, (0, .0015, .0475), seg=24); out('h2_wallet')
    reset(); bd = mat('h2m_body', (.42, .34, .24), .95); w1 = mat('h2m_wing', (.62, .54, .42), .9); w2 = mat('h2m_spot', (.20, .14, .09), .9); lathe('mb', bd, [(math.sin(t * pi / 16) * .0021, -math.cos(t * pi / 16) * .0065) for t in range(17)], 24, (0, -.001, 0), (-pi / 2, 0, 0)); lathe('mh', bd, [(math.sin(t * pi / 12) * .0016, -math.cos(t * pi / 12) * .0018) for t in range(13)], 20, (0, .0068, .0006), (-pi / 2, 0, 0))
    for s in (-1, 1): tube('an', bd, [(s * .0006, .0085, .0012), (s * .003, .0125, .003), (s * .006, .0145, .0032)], .00022)
    out('h2_mothbody'); reset(); w1 = mat('h2m_wing', (.62, .54, .42), .9); w2 = mat('h2m_spot', (.20, .14, .09), .9)
    for m, sc, z in ((w1, 1, 0), (w2, .0, .0002)):
        if sc:
            up_ = [(0, .003), (.006, .0085), (.0135, .0105), (.0155, .0075), (.0115, .001), (.004, -.001)]; lo = [(0, .001), (.006, -.0005), (.0105, -.004), (.009, -.0095), (.0045, -.0105), (.001, -.004)]
            for P in (up_, lo): me = bpy.data.meshes.new('w'); me.from_pydata([(x, y, .0002 * i) for i, (x, y) in enumerate(P)], [], [tuple(range(len(P)))]); link(me, 'w', w1).modifiers.new('so', 'SOLIDIFY').thickness = .0002
    for x, y, r in ((.0095, .0065, .0014), (.0065, -.0058, .0011), (.013, .0085, .0007)): cyl('s', w2, r, .0011, (x, y, .0008), seg=20)
    out('h2_mothwing')
def coin():
    reset(); g = mat('h2c_gold', (.95, .62, .2), .22, 1.); g2 = mat('h2c_gold2', (.75, .43, .1), .34, 1.); lathe('c', g, [(0, -.05), (.86, -.05), (.88, -.075), (.98, -.075), (1., -.055), (1., .055), (.98, .075), (.88, .075), (.86, .05), (0, .05)], 160)
    for k in range(120): t = 2 * pi * k / 120; box('e', g2, (.018, .026, .1), (1.002 * math.cos(t), 1.002 * math.sin(t), 0), (0, 0, t), .004)
    for s in (1, -1):
        b = here(); text('t', g2, 'STAYS UP' if s > 0 else 'FALLS', .27 if s > 0 else .36, (0, .02 if s < 0 else .28, .052), (0, 0, 0), .018)
        for k in range(48): t = 2 * pi * k / 48; cyl('d', g2, .013, .02, (.8 * math.cos(t), .8 * math.sin(t), .055), seg=12)
        if s > 0:  # little Hubble relief
            box('h1', g2, (.5, .15, .05), (0, -.2, .06), bevel=.02); box('h2', g2, (.2, .2, .06), (-.15, -.2, .06), bevel=.02); box('h3', g2, (.5, .1, .03), (-.05, -.42, .055), bevel=.008); box('h4', g2, (.5, .1, .03), (-.05, .02, .055), bevel=.008)
        else: box('a1', g2, (.1, .3, .04), (0, -.33, .06), bevel=.01); me = bpy.data.meshes.new('ar'); me.from_pydata([(-.2, -.46, .04), (.2, -.46, .04), (0, -.68, .04), (-.2, -.46, .08), (.2, -.46, .08), (0, -.68, .08)], [], [(0, 2, 1), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)]); link(me, 'ar', g2, False); 
        group(Matrix.Rotation(0 if s > 0 else pi, 4, 'X'), b)
    out('h2_coin')
F = dict(aft=aft, ring=ring, tug=tug, truck=truck, wallet=wallet, coin=coin)
for k in (ONLY or F): F[k]()
