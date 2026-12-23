"""Shared Blender helpers (from the Apollo 8 build): mat, box, lathe, cyl, tube, text, blob, out. Import with: from bl_kit import *
Originally: Apollo 8 models (Dec 23, 2026): csm, hassy (Hasselblad EL + 250 mm lens), mag (film magazine), cabin (window wall), plan (flight plan), crew (astronaut in flight coveralls).
Run: python3 blender_apollo8.py assets [names]"""
import bpy, bmesh, math, random, sys
from mathutils import Matrix, Vector, Euler
OUT = sys.argv[1]; ONLY = sys.argv[2:]
pi = math.pi
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True); M.clear()
M = {}
def mat(n, c, r=.6, m=0., e=0., a=1.):
    if n in M: return M[n]
    x = bpy.data.materials.new(n); x.use_nodes = True; b = x.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, a); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    if e: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = e
    if a < 1: b.inputs['Alpha'].default_value = a
    M[n] = x; return x
def link(me, name, m, smooth=True, bevel=0, seg=2, loc=(0, 0, 0), rot=(0, 0, 0), sub=0):
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(m); o.location = loc; o.rotation_euler = rot
    for p in me.polygons: p.use_smooth = smooth
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = .6; b.harden_normals = True
    if sub: s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    return o
def box(n, m, size, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.002, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts); me = bpy.data.meshes.new(n); bm.to_mesh(me); return link(me, n, m, True, min(bevel, min(size) * .45), seg, loc, rot)
def lathe(n, m, prof, seg=96, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True, bevel=0):
    v, f = [], []
    for r, z in prof:
        for i in range(seg): a = 2 * pi * i / seg; v.append((r * math.cos(a), r * math.sin(a), z))
    for k in range(len(prof) - 1):
        for i in range(seg): j = (i + 1) % seg; f.append((k * seg + i, k * seg + j, (k + 1) * seg + j, (k + 1) * seg + i))
    me = bpy.data.meshes.new(n); me.from_pydata(v, [], f); me.validate()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me)
    o = link(me, n, m, smooth, bevel, 2, loc, rot)
    if smooth and not bevel: e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = .5
    return o
def cyl(n, m, r, h, loc=(0, 0, 0), rot=(0, 0, 0), r2=None, seg=32, bevel=.001):
    r2 = r if r2 is None else r2; b = min(bevel, h * .4, r * .4)
    return lathe(n, m, [(0, -h / 2), (r - b, -h / 2), (r, -h / 2 + b), (r2, h / 2 - b), (r2 - b, h / 2), (0, h / 2)], seg, loc, rot)
def tube(n, m, pts, r, res=8):
    c = bpy.data.curves.new(n, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 3; c.resolution_u = res; s = c.splines.new('NURBS'); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    s.use_endpoint_u = True; s.order_u = min(4, len(pts)); o = bpy.data.objects.new(n, c); bpy.context.collection.objects.link(o); c.materials.append(m); return o
def text(n, m, s, size, loc, rot=(0, 0, 0), ext=.0002, align='CENTER'):
    c = bpy.data.curves.new(n, 'FONT'); c.body = s; c.size = size; c.extrude = ext; c.align_x = align; c.align_y = 'CENTER'; c.resolution_u = 2; o = bpy.data.objects.new(n, c); bpy.context.collection.objects.link(o); c.materials.append(m); o.location = loc; o.rotation_euler = rot; return o
def out(name):
    """bake modifiers, merge by material, export"""
    dg = bpy.context.evaluated_depsgraph_get(); by = {}
    for o in list(bpy.context.scene.objects):
        if o.type == 'EMPTY': continue
        ev = o.evaluated_get(dg); me = bpy.data.meshes.new_from_object(ev, depsgraph=dg); me.transform(o.matrix_world); by.setdefault(o.data.materials[0].name, []).append(me)
    for o in list(bpy.context.scene.objects): bpy.data.objects.remove(o)
    for k, l in by.items():
        obs = []
        for me in l:
            o = bpy.data.objects.new(k, me); bpy.context.collection.objects.link(o); obs.append(o)
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs: o.select_set(True)
        bpy.context.view_layer.objects.active = obs[0]
        if len(obs) > 1: bpy.ops.object.join()
        obs[0].name = k; obs[0].data.materials.clear(); obs[0].data.materials.append(M[k])
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.glb', export_format='GLB', export_yup=True)
    print(name, sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type == 'MESH'))


def blob(name, m, els, res=.012, smooth=6, loc=(0, 0, 0)):
    """organic shape from metaball capsules: els = [(p, q, r_start, r_end), ...]"""
    mb = bpy.data.metaballs.new(name); mb.resolution = mb.render_resolution = res; mb.threshold = .35; o = bpy.data.objects.new(name, mb); bpy.context.collection.objects.link(o)
    for (p, q, r, r2) in els:
        p, q = Vector(p), Vector(q); n = max(2, int((q - p).length / (min(r, r2) * .3)) + 1) if (q - p).length > 1e-5 else 1
        for i in range(n): t = i / max(1, n - 1); e = mb.elements.new(); e.co = p.lerp(q, t); e.radius = (r + (r2 - r) * t) * 1.32
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); ob = link(me, name, m, loc=loc)
    s = ob.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = smooth; return ob
def group(Q, before):
    for o in set(bpy.context.scene.objects) - before: o.matrix_basis = Q @ o.matrix_basis
def here(): return set(bpy.context.scene.objects)
def uvquad(name, m, w, h, loc=(0, 0, 0), rot=(0, 0, 0), n=1):
    """flat w x h panel in local XY with 0-1 UVs (for drawn textures)"""
    v = [((i / n - .5) * w, (j / n - .5) * h, 0) for j in range(n + 1) for i in range(n + 1)]; f = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); uv = me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        for li in p.loop_indices: q = me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv = (q.x / w + .5, q.y / h + .5)
    return link(me, name, m, loc=loc, rot=rot)
def displace(ob, k, sc, seed=1, sub=1):
    tx = bpy.data.textures.new('w%d' % seed, 'CLOUDS'); tx.noise_scale = sc; tx.noise_depth = 4
    if sub: sd = ob.modifiers.new('u', 'SUBSURF'); sd.levels = sd.render_levels = sub
    d = ob.modifiers.new('d', 'DISPLACE'); d.texture = tx; d.strength = k; d.mid_level = .5; return ob
