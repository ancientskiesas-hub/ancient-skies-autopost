"""Planet X2 Short props (Dec 16, 2026).
  px2_ice.glb : six frozen-nitrogen / water-ice boulders (ice0..ice5) — subdivided, noise-displaced, faceted
                blocks with sharp fracture faces, for instancing on the frozen-world surface shot.
Run: cd studio && python3 blender_px2.py assets
"""
import bpy, bmesh, math, random
from mathutils import Vector, noise
from blender_assets import mat, reset, export, OUT


def boulder(name, seed, m, stretch):
    random.seed(seed)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1.0)
    off = Vector((seed * 3.1, seed * 1.7, seed * 2.3))
    cuts = [(Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-0.3, 1))).normalized(), random.uniform(0.45, 0.8)) for _ in range(7)]
    for v in bm.verts:
        p = v.co.copy()
        d = 1 + 0.22 * noise.noise(p * 1.3 + off) + 0.08 * noise.noise(p * 4.1 + off) + 0.025 * noise.noise(p * 11 + off)
        p *= d
        for n, k in cuts:                       # planar fracture faces
            h = p.dot(n)
            if h > k:
                p -= n * (h - k) * 0.92
        v.co = Vector((p.x * stretch[0], p.y * stretch[1], p.z * stretch[2]))
    for v in bm.verts:
        if v.co.z < -0.25:
            v.co.z = -0.25 + (v.co.z + 0.25) * 0.15  # flattish base sits on the ground
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = False
    o = bpy.data.objects.new(name, me); o.data.materials.append(m)
    bpy.context.collection.objects.link(o)
    return o


def ice():
    reset()
    a = mat("px2_ice_a", (0.8, 0.85, 0.9), 0.32, trans=0.0)
    b = mat("px2_ice_b", (0.72, 0.8, 0.9), 0.22)
    c = mat("px2_ice_tholin", (0.6, 0.5, 0.42), 0.6)
    ms = [a, b, a, c, b, a]
    for i in range(6):
        st = (random.uniform(0.8, 1.4), random.uniform(0.8, 1.3), random.uniform(0.55, 0.95))
        o = boulder(f"ice{i}", i + 3, ms[i], st)
        o.location = (i * 4.0, 0, 0)
    export(f"{OUT}/px2_ice.glb")


if __name__ == "__main__":
    ice()
