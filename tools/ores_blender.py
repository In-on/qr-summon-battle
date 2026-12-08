# -----------------------------------------------------------------------------
# 宝探しの鉱石20種を Blender で3Dモデルにして、Cycles で高画質に描く。
#   blender -b --factory-startup --python tools/ores_blender.py -- 出力フォルダ [鉱石キー ...]
# 出力：<出力フォルダ>/<キー>.png（512px・背景透明）。
# このあと tools/ores_pack.py が光（グロー）ときらめきを足して ores.js に入れる。
# 見た目の手本は、もとの鉱石アイコン（オーナーが送ってくれた画像）。
# -----------------------------------------------------------------------------
import bpy
import bmesh
import math
import random
import sys
import os
from mathutils import Vector, Matrix, noise

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'ore_renders')
ONLY = argv[1:]
SIZE = 512
SAMPLES = int(os.environ.get("ORE_SAMPLES", "160"))


# ------------------------------------------------------------------ 基本
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 16
    sc.cycles.transmission_bounces = 14
    sc.cycles.glossy_bounces = 8
    sc.cycles.transparent_max_bounces = 12
    try:
        sc.cycles.caustics_refractive = True
        sc.cycles.caustics_reflective = True
        sc.cycles.blur_glossy = 0.5
    except Exception:
        pass
    r = sc.render
    r.resolution_x = r.resolution_y = SIZE
    r.resolution_percentage = 100
    r.film_transparent = True
    try:
        sc.cycles.film_transparent_glass = False
    except Exception:
        pass
    sc.view_settings.view_transform = 'AgX'
    try:
        sc.view_settings.look = 'AgX - Punchy'
    except Exception:
        try:
            sc.view_settings.look = 'AgX - Medium High Contrast'
        except Exception:
            pass
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGBA'
    return sc


def link(ob):
    bpy.context.scene.collection.objects.link(ob)
    return ob


def from_bm(name, bm, smooth=False):
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = smooth
    ob = bpy.data.objects.new(name, me)
    return link(ob)


def hull(name, pts, smooth=False):
    bm = bmesh.new()
    for p in pts:
        bm.verts.new(p)
    bmesh.ops.convex_hull(bm, input=bm.verts[:])
    # 使われなかった内側の点を消す
    loose = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=loose, context='VERTS')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return from_bm(name, bm, smooth)


def ellipsoid_pts(n, sx, sy, sz, rnd, jitter=0.18, flat_bottom=None):
    pts = []
    for i in range(n):
        # 球面上にほぼ均等に
        z = 1 - 2 * (i + 0.5) / n
        r = math.sqrt(max(0, 1 - z * z))
        a = i * 2.399963 + rnd.random() * 0.4
        k = 1 + (rnd.random() - 0.5) * 2 * jitter
        p = Vector((math.cos(a) * r * sx * k, math.sin(a) * r * sy * k, z * sz * k))
        if flat_bottom is not None and p.z < flat_bottom:
            p.z = flat_bottom + (p.z - flat_bottom) * 0.15
        pts.append(p)
    return pts


def rock(name, seed, n=34, size=(1, 0.8, 0.7), jitter=0.2, flat_bottom=None):
    rnd = random.Random(seed)
    return hull(name, ellipsoid_pts(n, *size, rnd, jitter, flat_bottom))


def pebble(name, size=(1, 0.78, 0.6), seed=0, lumpy=0.06, sub=4):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1)
    ob = bpy.context.active_object
    ob.name = name
    rnd = random.Random(seed)
    off = Vector((rnd.random() * 10, rnd.random() * 10, rnd.random() * 10))
    for v in ob.data.vertices:
        c = v.co.copy()
        d = 1 + lumpy * noise.noise(c * 1.3 + off)
        v.co = Vector((c.x * size[0], c.y * size[1], c.z * size[2] * (0.85 if c.z < 0 else 1))) * d
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob


def crystal(name, base, direction, length, radius, sides=6, tip=0.32, taper=0.92, seed=0, twist=0.0):
    """六角柱の結晶（先がとがる）。base から direction の向きに length 伸びる。"""
    rnd = random.Random(seed)
    bm = bmesh.new()
    rings = []
    for (h, rr) in ((0.0, radius * 0.9), (length * (1 - tip), radius * taper)):
        ring = []
        for i in range(sides):
            a = i / sides * math.tau + twist
            j = 1 + (rnd.random() - 0.5) * 0.18
            ring.append(bm.verts.new((math.cos(a) * rr * j, math.sin(a) * rr * j, h)))
        rings.append(ring)
    top = bm.verts.new((radius * 0.08 * (rnd.random() - .5), radius * 0.08 * (rnd.random() - .5), length))
    bot = bm.verts.new((0, 0, -radius * 0.2))
    for i in range(sides):
        j = (i + 1) % sides
        bm.faces.new((rings[0][i], rings[0][j], rings[1][j], rings[1][i]))
        bm.faces.new((rings[1][i], rings[1][j], top))
        bm.faces.new((rings[0][j], rings[0][i], bot))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    ob = from_bm(name, bm)
    d = Vector(direction).normalized()
    ob.matrix_world = Matrix.Translation(base) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    return ob


def join(obs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.join()
    ob = bpy.context.active_object
    ob.name = name
    return ob


def bevel(ob, w=0.012, seg=2):
    m = ob.modifiers.new('bev', 'BEVEL')
    m.width = w
    m.segments = seg
    m.limit_method = 'ANGLE'
    m.angle_limit = math.radians(20)
    m.harden_normals = False
    return m


def subsurf(ob, lv=2):
    m = ob.modifiers.new('sub', 'SUBSURF')
    m.levels = lv
    m.render_levels = lv
    return m


def metaball_nugget(name, blobs, res=0.04):
    mb = bpy.data.metaballs.new(name)
    mb.resolution = res
    mb.render_resolution = res
    mb.threshold = 0.6
    for (p, r) in blobs:
        e = mb.elements.new()
        e.co = p
        e.radius = r
    ob = link(bpy.data.objects.new(name, mb))
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.convert(target='MESH')
    ob = bpy.context.active_object
    ob.name = name
    return ob


# ------------------------------------------------------------------ 質感（ノード）
class NT:
    """ノードを書きやすくする小さな道具"""

    def __init__(self, name):
        self.m = bpy.data.materials.new(name)
        self.m.use_nodes = True
        self.t = self.m.node_tree
        self.t.nodes.clear()
        self.out = self.n('ShaderNodeOutputMaterial')
        self.x = 0

    def n(self, kind, **kw):
        nd = self.t.nodes.new(kind)
        for k, v in kw.items():
            if k in nd.inputs:
                nd.inputs[k].default_value = v
            else:
                setattr(nd, k, v)
        return nd

    def l(self, a, b):
        self.t.links.new(a, b)

    def bsdf(self, **kw):
        b = self.n('ShaderNodeBsdfPrincipled')
        for k, v in kw.items():
            key = {'base': 'Base Color', 'metal': 'Metallic', 'rough': 'Roughness', 'ior': 'IOR',
                   'trans': 'Transmission Weight', 'coat': 'Coat Weight', 'coat_rough': 'Coat Roughness',
                   'emit': 'Emission Color', 'emit_s': 'Emission Strength', 'sss': 'Subsurface Weight',
                   'sss_r': 'Subsurface Radius', 'sss_s': 'Subsurface Scale', 'film': 'Thin Film Thickness',
                   'film_ior': 'Thin Film IOR', 'spec': 'Specular IOR Level', 'aniso': 'Anisotropic',
                   'spec_tint': 'Specular Tint'}.get(k, k)
            if key in b.inputs:
                b.inputs[key].default_value = v
        return b

    def ramp(self, src, stops, interp='LINEAR'):
        r = self.n('ShaderNodeValToRGB')
        cr = r.color_ramp
        cr.interpolation = interp
        while len(cr.elements) > 1:
            cr.elements.remove(cr.elements[-1])
        for i, (pos, col) in enumerate(stops):
            e = cr.elements[0] if i == 0 else cr.elements.new(pos)
            e.position = pos
            e.color = col if len(col) == 4 else (*col, 1)
        self.l(src, r.inputs['Fac'])
        return r

    def coord(self, kind='Object'):
        tc = self.n('ShaderNodeTexCoord')
        return tc.outputs[kind]

    def noise(self, scale=4, detail=6, rough=0.55, dist=0.0, vec=None, w=None):
        nz = self.n('ShaderNodeTexNoise', Scale=scale, Detail=detail, Roughness=rough, Distortion=dist)
        if vec is not None:
            self.l(vec, nz.inputs['Vector'])
        return nz

    def voronoi(self, scale=5, feature='F1', vec=None, rnd=1.0):
        v = self.n('ShaderNodeTexVoronoi', Scale=scale, Randomness=rnd)
        v.feature = feature
        if vec is not None:
            self.l(vec, v.inputs['Vector'])
        return v

    def math(self, op, a, b=None, c=None, clamp=False):
        m = self.n('ShaderNodeMath')
        m.operation = op
        m.use_clamp = clamp
        for i, x in enumerate((a, b, c)):
            if x is None:
                continue
            if isinstance(x, (int, float)):
                m.inputs[i].default_value = x
            else:
                self.l(x, m.inputs[i])
        return m.outputs[0]

    def mix(self, fac, a, b, blend='MIX'):
        m = self.n('ShaderNodeMix')
        m.data_type = 'RGBA'
        m.blend_type = blend
        if isinstance(fac, (int, float)):
            m.inputs['Factor'].default_value = fac
        else:
            self.l(fac, m.inputs['Factor'])
        for sock, x in ((m.inputs[6], a), (m.inputs[7], b)):
            if isinstance(x, tuple):
                sock.default_value = x if len(x) == 4 else (*x, 1)
            else:
                self.l(x, sock)
        return m.outputs[2]

    def mixsh(self, fac, a, b):
        m = self.n('ShaderNodeMixShader')
        if isinstance(fac, (int, float)):
            m.inputs[0].default_value = fac
        else:
            self.l(fac, m.inputs[0])
        self.l(a, m.inputs[1])
        self.l(b, m.inputs[2])
        return m.outputs[0]

    def bump(self, h, strength=0.3, dist=0.02):
        b = self.n('ShaderNodeBump', Strength=strength, Distance=dist)
        self.l(h, b.inputs['Height'])
        return b.outputs['Normal']

    def done(self, shader):
        self.l(shader, self.out.inputs['Surface'])
        return self.m


def C(h):
    """'#rrggbb' → リニアの色"""
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1.0,)


def setmat(ob, m):
    ob.data.materials.clear()
    ob.data.materials.append(m)
    return ob


def per_face_tint(ob, layer='fv', seed=0, amount=0.25):
    """面ごとに少し明るさを変える（カット面がきらきらして見える）"""
    me = ob.data
    rnd = random.Random(seed)
    ca = me.color_attributes.new(layer, 'FLOAT_COLOR', 'CORNER')
    for p in me.polygons:
        v = 1 - amount / 2 + rnd.random() * amount
        for li in p.loop_indices:
            ca.data[li].color = (v, v, v, 1)
    return layer


def face_colors(ob, layer, fn):
    me = ob.data
    ca = me.color_attributes.new(layer, 'FLOAT_COLOR', 'CORNER')
    for p in me.polygons:
        c = fn(p)
        for li in p.loop_indices:
            ca.data[li].color = c
    return layer


def attr(nt, name='fv'):
    a = nt.n('ShaderNodeAttribute')
    a.attribute_name = name
    return a


# ------------------------------------------------------------------ 光とカメラ
def stage(objs, elev=24, azim=-38, fill=1.0, key=1.0, rim=1.0, world=(0.05, 0.045, 0.09), world_s=1.0,
          zoom=1.0, rim_col=(0.75, 0.8, 1.0), key_col=(1.0, 0.95, 0.9), center_off=(0, 0, 0)):
    sc = bpy.context.scene
    bpy.context.view_layer.update()
    pts = []
    for o in objs:
        dg = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
        me = dg.to_mesh()
        pts += [o.matrix_world @ v.co for v in me.vertices]
        dg.to_mesh_clear()
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    ctr = (mn + mx) / 2 + Vector(center_off)
    rad = max((p - ctr).length for p in pts)

    cd = bpy.data.cameras.new('cam')
    cd.lens = 70
    cam = link(bpy.data.objects.new('cam', cd))
    e, a = math.radians(elev), math.radians(azim)
    dirv = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    half = math.atan(18 / 70)
    dist = rad / math.sin(half) * 1.04 / zoom
    cam.location = ctr + dirv * dist
    cam.rotation_euler = (ctr - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    from bpy_extras.object_utils import world_to_camera_view
    for _ in range(3):
        bpy.context.view_layer.update()
        q = [world_to_camera_view(sc, cam, p) for p in pts]
        x0, x1 = min(v.x for v in q), max(v.x for v in q)
        y0, y1 = min(v.y for v in q), max(v.y for v in q)
        ext = max(x1 - x0, y1 - y0)
        cd.shift_x += ((x0 + x1) / 2 - 0.5) * (1.0 if _ else 1.0)
        cd.shift_y += ((y0 + y1) / 2 - 0.5)
        dist *= ext / (0.86 * zoom)
        cam.location = ctr + dirv * dist

    def area(name, off, power, size, col):
        L = bpy.data.lights.new(name, 'AREA')
        L.energy = power
        L.size = size
        L.color = col
        o = link(bpy.data.objects.new(name, L))
        o.location = ctr + Vector(off) * dist
        o.rotation_euler = (ctr - o.location).to_track_quat('-Z', 'Y').to_euler()
        return o

    k = dist * dist
    # 左上からの主光（手本の光り方）、右下からの弱い補助光、後ろからの輪郭光、真上のハイライト
    area('key', (-0.75, -0.55, 0.9), 26 * k * key, dist * 0.45, key_col)
    area('fill', (0.9, -0.7, -0.1), 6 * k * fill, dist * 0.8, (0.8, 0.85, 1.0))
    area('rim', (0.4, 1.0, 0.55), 22 * k * rim, dist * 0.5, rim_col)
    area('top', (0.1, -0.1, 1.0), 8 * k * key, dist * 0.25, (1, 1, 1))

    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = next(n for n in nt.nodes if n.type == 'BACKGROUND')
    # 上が明るく下が暗い空（反射に濃淡が出るように）
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    rp = nt.nodes.new('ShaderNodeValToRGB')
    rp.color_ramp.elements[0].position = 0.35
    rp.color_ramp.elements[0].color = (world[0] * 0.3, world[1] * 0.3, world[2] * 0.3, 1)
    rp.color_ramp.elements[1].position = 0.75
    rp.color_ramp.elements[1].color = (world[0] * 3, world[1] * 3, world[2] * 3, 1)
    nt.links.new(sep.outputs['Z'], rp.inputs['Fac'])
    nt.links.new(rp.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = world_s
    return ctr, rad


def sparkle_pts(ob, n, seed, emit=30.0, size=0.012, col=(1, 1, 1, 1)):
    """表面の中に小さな光の粒（星屑・金のつぶ）"""
    rnd = random.Random(seed)
    m = NT('spk')
    e = m.n('ShaderNodeEmission')
    e.inputs['Color'].default_value = col
    e.inputs['Strength'].default_value = emit
    m.done(e.outputs[0])
    me = ob.data
    polys = list(me.polygons)
    made = []
    for i in range(n):
        p = rnd.choice(polys)
        co = ob.matrix_world @ (p.center - p.normal * size * 0.6)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=size * (0.6 + rnd.random()), location=co)
        o = bpy.context.active_object
        setmat(o, m.m)
        made.append(o)
    return made


def vivid(exp=-0.35):
    """色をあざやかに出す（AgX は明るい原色を白っぽくするので、虹色の石だけ Standard で描く）"""
    sc = bpy.context.scene
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    sc.view_settings.exposure = exp


def render(key):
    sc = bpy.context.scene
    sc.render.filepath = os.path.join(OUT, key + '.png')
    bpy.ops.render.render(write_still=True)
    print('[OK]', key)


# ------------------------------------------------------------------ 鉱石
def ore_copper():
    ob = rock('copper', 11, n=30, size=(1, 0.82, 0.72), jitter=0.25)
    ob.rotation_euler = (0.25, -0.2, 0.5)
    bevel(ob, 0.015, 2)
    lay = per_face_tint(ob, seed=3, amount=0.55)
    nt = NT('copper')
    fv = attr(nt, lay)
    nz = nt.noise(6, 4, 0.5, vec=nt.coord())
    base = nt.mix(nz.outputs['Fac'], C('#4a1c0a'), C('#8a4420'))
    col = nt.mix(1.0, base, fv.outputs['Color'], 'MULTIPLY')
    col = nt.mix(0.5, base, col)
    b = nt.bsdf(base=C('#5a2810'), metal=0.75, rough=0.22, coat=0.6, coat_rough=0.08)
    nt.l(base, b.inputs['Base Color'])
    setmat(ob, nt.done(b.outputs[0]))
    sp = sparkle_pts(ob, 5, 4, emit=20, size=0.012, col=(1, .85, .6, 1))
    stage([ob], key=1.1, rim=0.9, rim_col=(1, .7, .5))
    render('copper')


def ore_amber():
    ob = pebble('amber', (1, 0.78, 0.66), seed=2, lumpy=0.05)
    ob.rotation_euler = (0.15, 0.1, 0.35)
    nt = NT('amber')
    nz = nt.noise(2.5, 5, 0.6, vec=nt.coord())
    col = nt.ramp(nz.outputs['Fac'], [(0.3, C('#e07010')), (0.55, C('#f8a028')), (0.8, C('#ffc850'))])
    b = nt.bsdf(base=C('#f09020'), rough=0.06, ior=1.54, trans=0.35, sss=0.6, sss_s=0.4, coat=1.0, coat_rough=0.02)
    nt.l(col.outputs['Color'], b.inputs['Base Color'])
    if 'Subsurface Radius' in b.inputs:
        b.inputs['Subsurface Radius'].default_value = (1.0, 0.45, 0.12)
    # 中からほんのり光る
    nt.l(col.outputs['Color'], b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = 0.12
    setmat(ob, nt.done(b.outputs[0]))
    sparkle_pts(ob, 9, 7, emit=14, size=0.014, col=(1, .9, .5, 1))
    stage([ob], key=1.0, rim=1.2, rim_col=(1, .8, .5), world=(0.08, 0.05, 0.03))
    render('amber')


def ore_agate():
    ob = pebble('agate', (1, 0.74, 0.5), seed=5, lumpy=0.07)
    ob.rotation_euler = (0.35, -0.1, 0.45)
    nt = NT('agate')
    co = nt.coord()
    # 年輪のような縞：中心からの距離をノイズでゆがめる
    nz = nt.noise(1.8, 4, 0.5, vec=co)
    off = nt.n('ShaderNodeVectorMath')
    off.operation = 'SCALE'
    nt.l(nz.outputs['Color'], off.inputs[0])
    off.inputs['Scale'].default_value = 0.16
    add = nt.n('ShaderNodeVectorMath')
    add.operation = 'ADD'
    sh0 = nt.n('ShaderNodeVectorMath')
    sh0.operation = 'ADD'
    nt.l(co, sh0.inputs[0])
    sh0.inputs[1].default_value = (0.15, 0.25, -0.45)
    nt.l(sh0.outputs[0], add.inputs[0])
    nt.l(off.outputs[0], add.inputs[1])
    sc_ = nt.n('ShaderNodeVectorMath')
    sc_.operation = 'MULTIPLY'
    nt.l(add.outputs[0], sc_.inputs[0])
    sc_.inputs[1].default_value = (0.9, 1.25, 1.0)
    ln = nt.n('ShaderNodeVectorMath')
    ln.operation = 'LENGTH'
    nt.l(sc_.outputs[0], ln.inputs[0])
    band = nt.math('MULTIPLY', ln.outputs['Value'], 38.0)
    s = nt.math('SINE', band)
    s2 = nt.math('SINE', nt.math('MULTIPLY', band, 2.7))
    f = nt.math('MULTIPLY_ADD', s, 0.5, 0.5)
    f2 = nt.math('ADD', nt.math('MULTIPLY', f, 0.75), nt.math('MULTIPLY', nt.math('MULTIPLY_ADD', s2, 0.5, 0.5), 0.25))
    col = nt.ramp(f2, [(0.0, C('#6a140a')), (0.3, C('#b0341a')), (0.45, C('#f4e8d8')), (0.55, C('#f4e8d8')),
                       (0.7, C('#c84a28')), (0.85, C('#7a1a0c')), (1.0, C('#e8c8b0'))])
    b = nt.bsdf(rough=0.12, coat=1.0, coat_rough=0.03, sss=0.15, sss_s=0.05)
    nt.l(col.outputs['Color'], b.inputs['Base Color'])
    setmat(ob, nt.done(b.outputs[0]))
    sparkle_pts(ob, 4, 2, emit=14, size=0.012)
    stage([ob], key=1.0, rim=1.0, rim_col=(1, .85, .8))
    render('agate')


def crystal_cluster(name, seed, n, spread, length=(0.5, 1.0), radius=(0.08, 0.16), center_up=1.0, base_z=0.0,
                    sides=6, tip=0.3, tilt=0.6):
    rnd = random.Random(seed)
    obs = []
    for i in range(n):
        a = rnd.random() * math.tau
        r = rnd.random() ** 0.7 * spread
        t = tilt * (r / max(spread, 1e-3)) + rnd.random() * 0.15
        d = Vector((math.cos(a) * math.sin(t), math.sin(a) * math.sin(t), math.cos(t)))
        base = Vector((math.cos(a) * r, math.sin(a) * r, base_z))
        L = rnd.uniform(*length) * (1 - 0.35 * r / max(spread, 1e-3)) * center_up
        obs.append(crystal(f'{name}{i}', base, d, L, rnd.uniform(*radius), sides, tip, seed=seed + i,
                           twist=rnd.random()))
    return obs


def glassy(name, col, deep, rough=0.04, trans=0.85, emit=0.0, ior=1.55, film=0.0, tint_layer=None):
    nt = NT(name)
    lw = nt.n('ShaderNodeLayerWeight', Blend=0.35)
    c = nt.mix(lw.outputs['Facing'], col, deep)
    if tint_layer:
        fv = attr(nt, tint_layer)
        c = nt.mix(1.0, c, fv.outputs['Color'], 'MULTIPLY')
    b = nt.bsdf(rough=rough, trans=trans, ior=ior, film=film)
    nt.l(c, b.inputs['Base Color'])
    if emit:
        nt.l(c, b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = emit
    return nt.done(b.outputs[0])


def ore_emer():
    # 深い緑の結晶がびっしり集まった塊（下は黒い母岩）
    base = rock('emer_base', 31, n=26, size=(0.75, 0.62, 0.35), jitter=0.2)
    base.location.z = -0.12
    setmat(base, rock_mat('emer_rock', '#1a2420', '#3a4a44', rough=0.6))
    rnd = random.Random(5)
    chunks = []
    for i in range(60):
        a = rnd.random() * math.tau
        e = rnd.uniform(-0.35, 1.2)
        p = Vector((math.cos(a) * math.cos(e) * 0.72, math.sin(a) * math.cos(e) * 0.6, 0.05 + math.sin(e) * 0.45))
        s = rnd.uniform(0.2, 0.34)
        c = rock(f'em{i}', 100 + i, n=14, size=(s, s * 0.85, s * 0.8), jitter=0.3)
        c.location = p
        c.rotation_euler = (rnd.random() * 3, rnd.random() * 3, rnd.random() * 3)
        chunks.append(c)
    cl = join(chunks, 'emer')
    lay = per_face_tint(cl, seed=8, amount=0.7)
    m = glassy('emer', C('#2ad070'), C('#02381a'), rough=0.06, trans=0.6, emit=0.1, ior=1.6, tint_layer=lay)
    setmat(cl, m)
    stage([base, cl], key=1.1, rim=1.1, rim_col=(0.6, 1, 0.8), world=(0.03, 0.07, 0.05))
    render('emer')


def rock_mat(name, a, b, rough=0.55, scale=5, bump=0.4, metal=0.0):
    nt = NT(name)
    co = nt.coord()
    nz = nt.noise(scale, 8, 0.6, vec=co)
    col = nt.ramp(nz.outputs['Fac'], [(0.3, C(a)), (0.7, C(b))])
    bsd = nt.bsdf(rough=rough, metal=metal)
    nt.l(col.outputs['Color'], bsd.inputs['Base Color'])
    nz2 = nt.noise(scale * 4, 6, 0.7, vec=co)
    nt.l(nt.bump(nz2.outputs['Fac'], bump, 0.02), bsd.inputs['Normal'])
    return nt.done(bsd.outputs[0])


def ore_lapis():
    ob = rock('lapis', 41, n=30, size=(1, 0.8, 0.72), jitter=0.22)
    ob.rotation_euler = (0.2, 0.15, -0.4)
    bevel(ob, 0.01, 1)
    lay = per_face_tint(ob, seed=9, amount=0.5)
    nt = NT('lapis')
    co = nt.coord()
    nz = nt.noise(4, 8, 0.65, vec=co)
    blue = nt.ramp(nz.outputs['Fac'], [(0.3, C('#0a1a6a')), (0.55, C('#1c3cc0')), (0.75, C('#3a62e8'))])
    fv = attr(nt, lay)
    blue_c = nt.mix(1.0, blue.outputs['Color'], fv.outputs['Color'], 'MULTIPLY')
    blue_c = nt.mix(0.5, blue.outputs['Color'], blue_c)
    # 白い筋（方解石）
    wn = nt.noise(7, 6, 0.6, dist=2.0, vec=co)
    white = nt.ramp(wn.outputs['Fac'], [(0.62, (0, 0, 0, 1)), (0.68, (1, 1, 1, 1))])
    # 金のつぶ（黄鉄鉱）
    vo = nt.voronoi(28, vec=co)
    gold = nt.ramp(vo.outputs['Distance'], [(0.0, (1, 1, 1, 1)), (0.09, (0, 0, 0, 1))])
    gmask = nt.math('MULTIPLY', gold.outputs['Color'], nt.ramp(nt.noise(9, 2, 0.5, vec=co).outputs['Fac'],
                                                               [(0.55, (0, 0, 0, 1)), (0.6, (1, 1, 1, 1))]).outputs['Color'])
    c1 = nt.mix(white.outputs['Color'], blue_c, C('#c8d0e8'))
    b1 = nt.bsdf(rough=0.25, coat=0.5, coat_rough=0.1)
    nt.l(c1, b1.inputs['Base Color'])
    b2 = nt.bsdf(base=C('#ffcc50'), metal=1, rough=0.2)
    sh = nt.mixsh(gmask, b1.outputs[0], b2.outputs[0])
    setmat(ob, nt.done(sh))
    stage([ob], key=1.1, rim=1.1, rim_col=(0.6, 0.7, 1))
    render('lapis')


def gold_mat(name='gold', dark=False):
    nt = NT(name)
    co = nt.coord()
    nz = nt.noise(14, 8, 0.7, vec=co)
    v = nt.voronoi(10, vec=co)
    col = nt.ramp(nz.outputs['Fac'], [(0.35, C('#c88a00')), (0.55, C('#ffbe18')), (0.72, C('#ffe060'))])
    b = nt.bsdf(metal=1.0, rough=0.18)
    nt.l(col.outputs['Color'], b.inputs['Base Color'])
    rr = nt.math('MULTIPLY_ADD', nz.outputs['Fac'], 0.22, 0.04)
    nt.l(rr, b.inputs['Roughness'])
    h = nt.math('ADD', nt.math('MULTIPLY', v.outputs['Distance'], 0.6), nz.outputs['Fac'])
    nt.l(nt.bump(h, 0.3, 0.02), b.inputs['Normal'])
    return nt.done(b.outputs[0])


def ore_gold():
    # 砂金：くしゃっとした金のつぶが、ぎゅっと集まった塊
    rnd = random.Random(7)
    parts = []
    for i in range(16):
        a = rnd.random() * math.tau
        r = rnd.random() ** 0.7 * 0.62
        sz = rnd.uniform(0.24, 0.36) * (1.15 - r * 0.4)
        o = rock(f'g{i}', 300 + i, n=26, size=(sz, sz * 0.85, sz * 0.75), jitter=0.25)
        o.location = (math.cos(a) * r, math.sin(a) * r * 0.8, rnd.uniform(-0.05, 0.25) * (1 - r))
        o.rotation_euler = (rnd.random() * 3, rnd.random() * 3, rnd.random() * 3)
        parts.append(o)
    ob = join(parts, 'gold')
    subsurf(ob, 2)
    dm = ob.modifiers.new('disp', 'DISPLACE')
    tex = bpy.data.textures.new('gtex', 'VORONOI')
    tex.noise_scale = 0.09
    dm.texture = tex
    dm.strength = 0.03
    for p in ob.data.polygons:
        p.use_smooth = True
    setmat(ob, gold_mat())
    stage([ob], key=1.2, rim=1.2, rim_col=(1, .95, .8), world=(0.16, 0.15, 0.13), world_s=2.0, elev=30)
    render('gold')


def ore_goldore():
    ob = rock('goldore', 61, n=40, size=(1, 0.85, 0.72), jitter=0.28)
    ob.rotation_euler = (0.1, -0.1, 0.6)
    sub = ob.modifiers.new('sub', 'SUBSURF')
    sub.levels = sub.render_levels = 1
    dm = ob.modifiers.new('disp', 'DISPLACE')
    tex = bpy.data.textures.new('gotex', 'VORONOI')
    tex.noise_scale = 0.22
    dm.texture = tex
    dm.strength = 0.12
    nt = NT('goldore')
    co = nt.coord()
    nz = nt.noise(3.2, 6, 0.6, vec=co)
    mask = nt.ramp(nz.outputs['Fac'], [(0.36, (0, 0, 0, 1)), (0.42, (1, 1, 1, 1))])
    g = nt.n('ShaderNodeBsdfPrincipled')
    g.inputs['Metallic'].default_value = 1
    g.inputs['Roughness'].default_value = 0.25
    gc = nt.ramp(nt.noise(16, 6, 0.6, vec=co).outputs['Fac'], [(0.35, C('#a8680c')), (0.65, C('#ffd060'))])
    nt.l(gc.outputs['Color'], g.inputs['Base Color'])
    rk = nt.bsdf(rough=0.45)
    rc = nt.ramp(nt.noise(8, 6, 0.6, vec=co).outputs['Fac'], [(0.3, C('#141210')), (0.7, C('#3a342a'))])
    nt.l(rc.outputs['Color'], rk.inputs['Base Color'])
    vb = nt.voronoi(14, vec=co)
    nb = nt.bump(vb.outputs['Distance'], 0.5, 0.03)
    nt.l(nb, g.inputs['Normal'])
    nt.l(nb, rk.inputs['Normal'])
    sh = nt.mixsh(mask.outputs['Color'], rk.outputs[0], g.outputs[0])
    setmat(ob, nt.done(sh))
    for p in ob.data.polygons:
        p.use_smooth = False
    stage([ob], key=1.2, rim=1.0, rim_col=(1, .85, .5), world=(0.07, 0.05, 0.02))
    render('goldore')


def ore_quartz():
    obs = crystal_cluster('qz', 3, 11, 0.45, length=(0.75, 1.35), radius=(0.09, 0.17), tilt=0.75, tip=0.28)
    base = rock('qz_base', 5, n=18, size=(0.3, 0.28, 0.1), jitter=0.2)
    setmat(base, glassy('qzb', C('#d8dcf0'), C('#8088b0'), rough=0.3, trans=0.5))
    cl = join(obs, 'quartz')
    lay = per_face_tint(cl, seed=2, amount=0.5)
    setmat(cl, glassy('qz', C('#f4f4ff'), C('#9aa0d8'), rough=0.02, trans=0.92, ior=1.54, tint_layer=lay, emit=0.03))
    cl.rotation_euler = (0.12, 0, 0)
    bpy.data.objects.remove(base, do_unlink=True)
    stage([cl], key=1.0, rim=1.3, rim_col=(0.8, 0.8, 1), world=(0.07, 0.07, 0.12), world_s=1.4, elev=18)
    render('quartz')


def ore_pearl():
    # 月のしずく：丸みのある、すきとおった水色の石（虹色のゆらめき）
    ob = rock('pearl', 77, n=60, size=(1, 0.8, 0.7), jitter=0.12)
    ob.rotation_euler = (0.3, -0.2, 0.3)
    bevel(ob, 0.05, 3)
    nt = NT('pearl')
    co = nt.coord()
    nz = nt.noise(2.2, 4, 0.5, dist=1.5, vec=co)
    col = nt.ramp(nz.outputs['Fac'], [(0.2, C('#6aa8ff')), (0.38, C('#c0e4ff')), (0.5, C('#ffc8ec')),
                                       (0.62, C('#fff0b0')), (0.75, C('#a0ffe0')), (0.88, C('#90b8ff'))])
    b = nt.bsdf(rough=0.08, trans=0.15, ior=1.45, sss=0.2, sss_s=0.3, coat=0.6, coat_rough=0.04)
    nt.l(col.outputs['Color'], b.inputs['Base Color'])
    nt.l(col.outputs['Color'], b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = 0.3
    setmat(ob, nt.done(b.outputs[0]))
    stage([ob], key=0.85, rim=1.4, rim_col=(0.7, 0.85, 1), world=(0.06, 0.08, 0.16), world_s=1.0)
    vivid(-1.3)
    render('pearl')


def ore_rain():
    # 虹鉱石：上は七色にかがやく結晶面、下は金まじりの岩
    ob = rock('rain', 91, n=48, size=(1, 0.82, 0.8), jitter=0.25)
    ob.rotation_euler = (0.15, 0.2, -0.5)
    bevel(ob, 0.012, 1)
    pal = [C('#ff5aa8'), C('#ffd040'), C('#50f0a0'), C('#40b0ff'), C('#a060ff'), C('#ff8040'), C('#70e8ff')]
    rr = random.Random(9)
    lay = face_colors(ob, 'fc', lambda p: pal[rr.randrange(len(pal))])
    nt = NT('rain')
    co = nt.coord()
    gen = nt.coord('Generated')
    nz = nt.noise(2.2, 2, 0.4, dist=0.8, vec=co)
    rb = nt.ramp(nz.outputs['Fac'], [(0.2, C('#ff6ab0')), (0.35, C('#ffd24a')), (0.5, C('#6affb0')),
                                      (0.65, C('#4ab8ff')), (0.8, C('#b070ff')), (0.92, C('#ff7ad0'))])
    fv = attr(nt, lay)
    rbc = nt.mix(0.25, fv.outputs['Color'], rb.outputs['Color'])
    rb = type('o', (), {'outputs': {'Color': rbc}})
    op = nt.bsdf(rough=0.1, trans=0.0, ior=1.5, coat=0.5, coat_rough=0.05)
    nt.l(rbc, op.inputs['Base Color'])
    nt.l(rb.outputs['Color'], op.inputs['Emission Color'])
    op.inputs['Emission Strength'].default_value = 0.25
    # 下のほうは金と黒い岩
    sep = nt.n('ShaderNodeSeparateXYZ')
    nt.l(gen, sep.inputs[0])
    nz2 = nt.noise(5, 4, 0.6, vec=co)
    hz = nt.math('ADD', sep.outputs['Z'], nt.math('MULTIPLY', nz2.outputs['Fac'], 0.35))
    lower = nt.ramp(hz, [(0.42, (1, 1, 1, 1)), (0.5, (0, 0, 0, 1))])
    gd = nt.bsdf(metal=1, rough=0.3)
    gcol = nt.ramp(nt.noise(12, 6, 0.6, vec=co).outputs['Fac'], [(0.45, C('#2a2218')), (0.55, C('#e0a838'))])
    nt.l(gcol.outputs['Color'], gd.inputs['Base Color'])
    sh = nt.mixsh(lower.outputs['Color'], op.outputs[0], gd.outputs[0])
    setmat(ob, nt.done(sh))
    stage([ob], key=1.0, rim=1.3, rim_col=(1, 0.8, 1), world=(0.1, 0.07, 0.12), world_s=1.3)
    vivid()
    render('rain')


def dark_facet(name, col, rough=0.12, metal=0.5, layer=None, coat=1.0):
    nt = NT(name)
    b = nt.bsdf(base=col, rough=rough, metal=metal, coat=coat, coat_rough=0.04)
    if layer:
        fv = attr(nt, layer)
        c = nt.mix(1.0, col, fv.outputs['Color'], 'MULTIPLY')
        nt.l(c, b.inputs['Base Color'])
    return nt.done(b.outputs[0])


def ore_iron():
    ob = rock('iron', 13, n=28, size=(1, 0.75, 0.66), jitter=0.24)
    ob.rotation_euler = (0.2, 0.1, 0.3)
    bevel(ob, 0.01, 1)
    lay = per_face_tint(ob, seed=5, amount=0.6)
    setmat(ob, dark_facet('iron', C('#3a4462'), rough=0.16, metal=0.7, layer=lay))
    sparkle_pts(ob, 12, 3, emit=25, size=0.011, col=(.85, .9, 1, 1))
    stage([ob], key=1.2, rim=1.4, rim_col=(0.6, 0.7, 1))
    render('iron')


def ore_lava():
    ob = rock('lava', 17, n=34, size=(1, 0.85, 0.72), jitter=0.22)
    ob.rotation_euler = (0.2, -0.1, 0.2)
    bevel(ob, 0.012, 1)
    nt = NT('lava')
    co = nt.coord()
    nz = nt.noise(3, 3, 0.5, vec=co)
    vv = nt.n('ShaderNodeVectorMath')
    vv.operation = 'ADD'
    nt.l(co, vv.inputs[0])
    nt.l(nz.outputs['Color'], vv.inputs[1])
    vo = nt.voronoi(2.6, 'DISTANCE_TO_EDGE', vec=vv.outputs[0])
    crack = nt.ramp(vo.outputs['Distance'], [(0.0, (1, 1, 1, 1)), (0.05, (0, 0, 0, 1))])
    vo2 = nt.voronoi(6, 'DISTANCE_TO_EDGE', vec=vv.outputs[0])
    crack2 = nt.ramp(vo2.outputs['Distance'], [(0.0, (0.6, 0.6, 0.6, 1)), (0.02, (0, 0, 0, 1))])
    cm = nt.math('MAXIMUM', crack.outputs['Color'], crack2.outputs['Color'])
    rk = nt.bsdf(base=C('#141010'), rough=0.3, coat=0.6, coat_rough=0.1)
    em = nt.n('ShaderNodeEmission')
    em.inputs['Color'].default_value = C('#ff7a18')
    em.inputs['Strength'].default_value = 10
    sh = nt.mixsh(cm, rk.outputs[0], em.outputs[0])
    setmat(ob, nt.done(sh))
    stage([ob], key=1.0, rim=0.9, rim_col=(1, .6, .4))
    render('lava')


def ore_obsid():
    ob = rock('obsid', 23, n=14, size=(1, 0.8, 0.85), jitter=0.3)
    ob.rotation_euler = (0.1, 0.1, 0.4)
    bevel(ob, 0.008, 1)
    lay = per_face_tint(ob, seed=6, amount=0.5)
    setmat(ob, dark_facet('obsid', C('#0e0c1c'), rough=0.03, metal=0.1, layer=lay))
    sparkle_pts(ob, 3, 9, emit=30, size=0.012)
    stage([ob], key=1.3, rim=1.6, rim_col=(0.7, 0.6, 1), world=(0.07, 0.06, 0.14), world_s=1.4)
    render('obsid')


def ore_sulfur():
    base = rock('sf_base', 29, n=24, size=(0.95, 0.68, 0.22), jitter=0.15)
    bevel(base, 0.01, 1)
    lay0 = per_face_tint(base, seed=1, amount=0.3)
    setmat(base, dark_facet('sfb', C('#3a3646'), rough=0.5, metal=0.0, layer=lay0, coat=0.0))
    rnd = random.Random(4)
    obs = []
    # 手本のように、平たい岩の上に黄色い柱がにょきにょき（真ん中が一番高い）
    for i, (x, y, L, r, tx) in enumerate([(0.0, 0.05, 0.95, 0.12, 0.0), (0.22, 0.0, 0.7, 0.11, -0.25), (-0.24, 0.02, 0.62, 0.1, 0.3),
                                         (0.48, 0.08, 0.5, 0.1, -0.55), (-0.5, 0.06, 0.42, 0.09, 0.65), (0.1, -0.18, 0.36, 0.08, -0.15),
                                         (-0.12, 0.2, 0.4, 0.08, 0.1), (0.66, -0.05, 0.28, 0.07, -0.9), (-0.7, -0.02, 0.26, 0.07, 0.95)]):
        d = Vector((-math.sin(tx), 0.08 * (rnd.random() - 0.5), math.cos(tx)))
        obs.append(crystal(f'sf{i}', Vector((x * 0.9, y, 0.1)), d, L * 1.6, r * 1.1, 6, 0.22, seed=i))
    cl = join(obs, 'sulfur')
    lay = per_face_tint(cl, seed=3, amount=0.45)
    setmat(cl, glassy('sf', C('#ffd800'), C('#c08a00'), rough=0.22, trans=0.0, emit=0.55, ior=1.6, tint_layer=lay))
    stage([base, cl], key=0.9, rim=1.0, rim_col=(1, 1, 0.7), elev=20)
    render('sulfur')


def ore_stard():
    ob = rock('stard', 37, n=60, size=(1, 0.75, 0.62), jitter=0.1)
    ob.rotation_euler = (0.2, 0, 0.2)
    bevel(ob, 0.03, 2)
    nt = NT('stard')
    co = nt.coord()
    nz = nt.noise(3, 6, 0.6, vec=co)
    base = nt.ramp(nz.outputs['Fac'], [(0.3, C('#0a0c2a')), (0.7, C('#1c2058'))])
    b = nt.bsdf(rough=0.1, coat=1, coat_rough=0.03)
    nt.l(base.outputs['Color'], b.inputs['Base Color'])
    vo = nt.voronoi(60, vec=co)
    dots = nt.ramp(vo.outputs['Distance'], [(0.0, (1, 1, 1, 1)), (0.1, (0, 0, 0, 1))])
    vo2 = nt.voronoi(18, vec=co)
    dots2 = nt.ramp(vo2.outputs['Distance'], [(0.0, (1, 1, 1, 1)), (0.05, (0, 0, 0, 1))])
    dm = nt.math('MAXIMUM', dots.outputs['Color'], dots2.outputs['Color'])
    keep = nt.ramp(nt.noise(20, 2, 0.5, vec=co).outputs['Fac'], [(0.45, (0, 0, 0, 1)), (0.5, (1, 1, 1, 1))])
    dm = nt.math('MULTIPLY', dm, keep.outputs['Color'])
    em = nt.n('ShaderNodeEmission')
    em.inputs['Color'].default_value = C('#dce4ff')
    em.inputs['Strength'].default_value = 9
    sh = nt.mixsh(dm, b.outputs[0], em.outputs[0])
    setmat(ob, nt.done(sh))
    stage([ob], key=1.1, rim=1.4, rim_col=(0.6, 0.6, 1))
    render('stard')


def ore_silv():
    # 月銀鉱：銀色の小さな結晶がたくさん集まった塊
    rnd = random.Random(12)
    parts = []
    core = rock('sv0', 51, n=30, size=(0.85, 0.7, 0.55), jitter=0.2)
    parts.append(core)
    for i in range(18):
        a = rnd.random() * math.tau
        e = rnd.uniform(-0.2, 1.0)
        p = Vector((math.cos(a) * math.cos(e) * 0.7, math.sin(a) * math.cos(e) * 0.58, math.sin(e) * 0.45))
        s = rnd.uniform(0.18, 0.32)
        c = rock(f'sv{i + 1}', 200 + i, n=8, size=(s, s, s), jitter=0.3)
        c.location = p
        c.rotation_euler = (rnd.random() * 3, rnd.random() * 3, rnd.random() * 3)
        parts.append(c)
    ob = join(parts, 'silv')
    ob.rotation_euler = (0.1, 0, 0.3)
    lay = per_face_tint(ob, seed=7, amount=0.7)
    nt = NT('silv')
    fv = attr(nt, lay)
    c = nt.mix(1.0, C('#f0f4ff'), fv.outputs['Color'], 'MULTIPLY')
    nz = nt.noise(6, 4, 0.5, vec=nt.coord())
    dk = nt.ramp(nz.outputs['Fac'], [(0.62, (1, 1, 1, 1)), (0.7, (0.35, 0.38, 0.5, 1))])
    c = nt.mix(1.0, c, dk.outputs['Color'], 'MULTIPLY')
    b = nt.bsdf(metal=1, rough=0.16)
    nt.l(c, b.inputs['Base Color'])
    setmat(ob, nt.done(b.outputs[0]))
    stage([ob], key=1.5, rim=1.5, rim_col=(0.75, 0.85, 1), world=(0.2, 0.22, 0.3), world_s=2.0)
    render('silv')


def ore_celes():
    ob = rock('celes', 57, n=40, size=(1, 0.8, 0.68), jitter=0.22)
    ob.rotation_euler = (0.2, 0.1, -0.3)
    sub = ob.modifiers.new('sub', 'SUBSURF')
    sub.levels = sub.render_levels = 1
    dm = ob.modifiers.new('disp', 'DISPLACE')
    tex = bpy.data.textures.new('ctex', 'CLOUDS')
    tex.noise_scale = 0.3
    dm.texture = tex
    dm.strength = 0.08
    for p in ob.data.polygons:
        p.use_smooth = False
    nt = NT('celes')
    co = nt.coord()
    nz = nt.noise(4, 8, 0.65, dist=0.6, vec=co)
    blue = nt.ramp(nz.outputs['Fac'], [(0.3, C('#0a3a7a')), (0.48, C('#1890d0')), (0.62, C('#38c8f0')),
                                        (0.75, C('#7ae0f0'))])
    b1 = nt.bsdf(rough=0.22, coat=0.8, coat_rough=0.08)
    nt.l(blue.outputs['Color'], b1.inputs['Base Color'])
    # 金色のすじ・まだら
    gn = nt.noise(6, 5, 0.6, dist=2.5, vec=co)
    gm = nt.ramp(gn.outputs['Fac'], [(0.6, (0, 0, 0, 1)), (0.64, (1, 1, 1, 1))])
    b2 = nt.bsdf(base=C('#d8a848'), metal=1, rough=0.3)
    h = nt.noise(16, 6, 0.6, vec=co)
    nb = nt.bump(h.outputs['Fac'], 0.35, 0.02)
    nt.l(nb, b1.inputs['Normal'])
    nt.l(nb, b2.inputs['Normal'])
    sh = nt.mixsh(gm.outputs['Color'], b1.outputs[0], b2.outputs[0])
    setmat(ob, nt.done(sh))
    stage([ob], key=1.1, rim=1.2, rim_col=(0.6, 0.9, 1))
    render('celes')


def ore_star():
    # 星のかけら：青くすきとおった結晶の塊（右下に黒い岩）
    ob = rock('star', 71, n=46, size=(1, 0.85, 0.85), jitter=0.2)
    ob.rotation_euler = (0.2, -0.15, 0.4)
    bevel(ob, 0.01, 1)
    rr = random.Random(5)
    bl = [C('#1040d0'), C('#2a6cf0'), C('#5aa0ff'), C('#0a28a0'), C('#3a80ff'), C('#80c0ff')]
    lay = face_colors(ob, 'fv', lambda p: bl[rr.randrange(len(bl))])
    face_colors(ob, 'dk', lambda p: (1, 1, 1, 1) if (p.center.x * 0.79 - p.center.y * 0.62 - p.center.z * 0.8) > 0.32 else (0, 0, 0, 1))
    nt = NT('star')
    lw = nt.n('ShaderNodeLayerWeight', Blend=0.4)
    c = nt.mix(lw.outputs['Facing'], C('#a0d0ff'), C('#0820a0'))
    fv = attr(nt, lay)
    c = nt.mix(0.85, c, fv.outputs['Color'])
    gl = nt.bsdf(rough=0.03, trans=0.15, ior=1.6)
    nt.l(c, gl.inputs['Base Color'])
    nt.l(c, gl.inputs['Emission Color'])
    gl.inputs['Emission Strength'].default_value = 0.2
    dark = type('o', (), {'outputs': {'Color': attr(nt, 'dk').outputs['Fac']}})
    rk = nt.bsdf(base=C('#101018'), rough=0.4)
    sh = nt.mixsh(dark.outputs['Color'], gl.outputs[0], rk.outputs[0])
    setmat(ob, nt.done(sh))
    stage([ob], key=0.9, rim=1.3, rim_col=(0.6, 0.75, 1), world=(0.03, 0.04, 0.1), world_s=1.0)
    render('star')


def gem_cluster(key, col, deep, glow_col, seed, rim_col, world):
    obs = []
    spec = [(0, 0, 1.25, 0.2, 0.0, 0.0), (-0.32, 0.02, 0.85, 0.16, -0.55, 0.0), (0.33, 0.0, 0.9, 0.16, 0.55, 0.1),
            (-0.55, 0.05, 0.55, 0.12, -0.95, 0.2), (0.58, 0.05, 0.55, 0.12, 0.95, -0.1), (-0.15, -0.2, 0.6, 0.13, -0.3, 0.5),
            (0.18, -0.22, 0.62, 0.13, 0.3, 0.5), (0.05, 0.25, 0.7, 0.14, 0.1, -0.5)]
    for i, (x, y, L, r, tx, ty) in enumerate(spec):
        d = Vector((math.sin(tx), -math.sin(ty), math.cos(tx) * math.cos(ty)))
        obs.append(crystal(f'{key}{i}', Vector((x * 0.4, y * 0.4, 0)), d, L, r, 6, 0.3, taper=0.95, seed=seed + i,
                           twist=i * 0.4))
    cl = join(obs, key)
    lay = per_face_tint(cl, seed=seed, amount=0.55)
    setmat(cl, glassy(key, col, deep, rough=0.03, trans=0.75, emit=0.25, ior=1.6, tint_layer=lay))
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.2, location=(0, 0, 0.12))
    core = bpy.context.active_object
    cm = NT('core')
    e = cm.n('ShaderNodeEmission')
    e.inputs['Color'].default_value = glow_col
    e.inputs['Strength'].default_value = 12
    setmat(core, cm.done(e.outputs[0]))
    stage([cl], key=1.0, rim=1.4, rim_col=rim_col, world=world, world_s=1.3, elev=14)
    render(key)


def ore_crys():
    gem_cluster('crys', C('#c88aff'), C('#3a0a8a'), C('#e0b0ff'), 30, (0.8, 0.6, 1), (0.08, 0.04, 0.14))


def ore_ruby():
    gem_cluster('ruby', C('#ff2a3a'), C('#5a0008'), C('#ffb060'), 60, (1, 0.6, 0.5), (0.14, 0.04, 0.04))


ORES = dict(copper=ore_copper, amber=ore_amber, agate=ore_agate, emer=ore_emer, lapis=ore_lapis,
            gold=ore_gold, goldore=ore_goldore, quartz=ore_quartz, pearl=ore_pearl, rain=ore_rain,
            iron=ore_iron, lava=ore_lava, obsid=ore_obsid, sulfur=ore_sulfur, stard=ore_stard,
            silv=ore_silv, celes=ore_celes, star=ore_star, crys=ore_crys, ruby=ore_ruby)

os.makedirs(OUT, exist_ok=True)
for k, f in ORES.items():
    if ONLY and k not in ONLY:
        continue
    reset()
    try:
        f()
    except Exception as ex:
        import traceback
        traceback.print_exc()
        print('[NG]', k, ex)
print('RESULT done')
