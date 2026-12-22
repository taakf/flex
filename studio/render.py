"""Render exercises.  blender -b body.blend --python render.py -- poses.py --ids a,b --mode sheet|final --out DIR [--size 640] [--samples 32] [--frames 30]
sheet: one PNG per exercise with start + end from the main camera and end from a second angle (for checking).
final: frames f000.png ... (transparent) from start to end, eased, for the app."""
import bpy, sys, os, math, runpy, json
import numpy as np
from mathutils import Vector, Matrix, Quaternion
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import flexlib
from flexlib import Figure, mix

argv = sys.argv[sys.argv.index("--") + 1:]
opt = {"mode": "sheet", "size": "640", "samples": "32", "frames": "30", "ids": "", "out": ".", "engine": "CYCLES"}
posefile = argv[0]
for i in range(1, len(argv) - 1, 2):
    opt[argv[i][2:]] = argv[i + 1]
SIZE, SAMPLES, FRAMES = int(opt["size"]), int(opt["samples"]), int(opt["frames"])
os.makedirs(opt["out"], exist_ok=True)

SKIN, CLOTH, HAIR, EMBER, MATC = (0.52, 0.43, 0.355), (0.028, 0.023, 0.022), (0.030, 0.021, 0.017), (0.78, 0.150, 0.010), (0.022, 0.0175, 0.0155)

scene = bpy.context.scene
body, rig = bpy.data.objects["Body"], bpy.data.objects["Rig"]


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def setup_body():
    me = body.data
    if me.shape_keys:                                   # freeze the body shape
        body.active_shape_key_index = 0
        mix_co = np.zeros(len(me.vertices) * 3)
        dg = bpy.context.evaluated_depsgraph_get()
        for m in body.modifiers: m.show_viewport = False
        dg.update(); ev = body.evaluated_get(dg); em = ev.to_mesh(); em.vertices.foreach_get("co", mix_co); ev.to_mesh_clear()
        body.shape_key_clear(); me.vertices.foreach_set("co", mix_co); me.update()
        for m in body.modifiers: m.show_viewport = True
    # keep only the body and the eyeballs, drop the helper geometry for good
    keep = {body.vertex_groups[n].index for n in ("body", "helper-l-eye", "helper-r-eye") if n in body.vertex_groups}
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me); dl = bm.verts.layers.deform.verify()
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not any(k in v[dl] for k in keep)], context="VERTS")
    bm.to_mesh(me); bm.free()
    for m in list(body.modifiers):
        if m.type == "MASK": body.modifiers.remove(m)
    arm = next(m for m in body.modifiers if m.type == "ARMATURE"); arm.use_deform_preserve_volume = os.environ.get("FLEX_DQ", "0") == "1"
    cs = body.modifiers.new("Smooth", "CORRECTIVE_SMOOTH"); cs.factor = float(os.environ.get("FLEX_CSF", ".6")); cs.iterations = int(os.environ.get("FLEX_CSI", "14")); cs.smooth_type = "LENGTH_WEIGHTED"; cs.use_only_smooth = False
    sub = body.modifiers.new("Sub", "SUBSURF"); sub.levels = 0; sub.render_levels = 2
    for p in me.polygons: p.use_smooth = True


def rest_arrays(fig):
    me = body.data; n = len(me.vertices)
    co = np.zeros(n * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    no = np.zeros(n * 3); me.vertices.foreach_get("normal", no); no = no.reshape(-1, 3)
    W = {}
    for g in body.vertex_groups: W[g.index] = np.zeros(n)
    for v in me.vertices:
        for g in v.groups: W[g.group][v.index] = g.weight
    return co, no, {g.name: W[g.index] for g in body.vertex_groups}


def regions(fig):
    co, no, W = rest_arrays(fig); x, y, z = co.T; back = no[:, 1]; front = -back
    g = lambda *ns: np.clip(sum(W.get(n, 0) for n in ns), 0, 1)
    out = {}
    trunk = g("root", "pelvis.L", "pelvis.R", "spine05", "spine04", "spine03", "spine02", "spine01", "breast.L", "breast.R")
    for s in "LR":
        sg = 1 if s == "L" else -1; X = x * sg
        side = smooth(X, -.004, .02)
        hip, knee, ank = (np.array(fig.h(f"{b}.{s}")) for b in ("upperleg01", "lowerleg01", "foot"))
        d = knee - hip; L = np.linalg.norm(d); d = d / L; t = ((co - hip) @ d) / L; med = -no[:, 0] * sg
        thigh = g(f"upperleg01.{s}", f"upperleg02.{s}", f"pelvis.{s}")
        lower = g(f"lowerleg01.{s}", f"lowerleg02.{s}")
        out["ham" + s] = thigh * smooth(t, .10, .26) * (1 - smooth(t, .86, 1.0)) * smooth(back, .05, .55)
        out["quad" + s] = thigh * smooth(t, .12, .3) * (1 - smooth(t, .80, .93)) * smooth(front, .05, .55)
        c = hip + np.array([-.01 * sg, -.09, -.01]); r = (co - c) / np.array([.075, .10, .15])
        out["hipflex" + s] = side * (1 - smooth(np.linalg.norm(r, axis=1), .45, 1.12)) * smooth(front, -.1, .4)
        out["add" + s] = side * np.clip(thigh + g("root") * .5, 0, 1) * smooth(t, -.02, .1) * (1 - smooth(t, .62, .9)) * smooth(med, .15, .7)
        c = hip + np.array([-.012 * sg, .095, .015]); r = (co - c) / np.array([.10, .10, .125])
        out["glute" + s] = side * (1 - smooth(np.linalg.norm(r, axis=1), .55, 1.12)) * smooth(back + .35 * no[:, 0] * sg, -.05, .4)
        d2 = ank - knee; L2 = np.linalg.norm(d2); d2 = d2 / L2; t2 = ((co - knee) @ d2) / L2
        out["calf" + s] = lower * smooth(t2, .02, .14) * (1 - smooth(t2, .58, .8)) * smooth(back, .0, .5)
        out["shin" + s] = lower * smooth(t2, .1, .3) * (1 - smooth(t2, .8, 1.0)) * smooth(front, .1, .6)
        foot = g(f"foot.{s}", *[f"toe{i}-{j}.{s}" for i in range(1, 6) for j in range(1, 4)])
        out["instep" + s] = np.clip(foot + lower * smooth(t2, .84, .96), 0, 1) * smooth(np.maximum(front, no[:, 2]), .25, .7)
        out["sole" + s] = foot * smooth(-no[:, 2], .3, .8)
        out["toes" + s] = g(*[f"toe{i}-{j}.{s}" for i in range(1, 6) for j in range(1, 4)])
        out["side" + s] = trunk * side * smooth(no[:, 0] * sg, .35, .8) * smooth(z, .99, 1.06) * (1 - smooth(z, 1.27, 1.37))
        out["lat" + s] = np.clip(trunk + g(f"shoulder01.{s}") * .8, 0, 1) * side * smooth(back + no[:, 0] * sg * .9, .35, .85) * smooth(z, 1.12, 1.22) * (1 - smooth(z, 1.38, 1.45)) * smooth(X, .05, .10)
        out["pec" + s] = np.clip(trunk + g(f"shoulder01.{s}", f"clavicle.{s}"), 0, 1) * side * smooth(front, .1, .55) * smooth(z, 1.25, 1.31) * (1 - smooth(z, 1.42, 1.47)) * smooth(X, .02, .06)
        sh = np.array(fig.h(f"upperarm01.{s}")); r = np.linalg.norm((co - sh) / np.array([.085, .085, .095]), axis=1)
        out["delt" + s] = side * (1 - smooth(r, .55, 1.15))
        arm = g(f"upperarm01.{s}", f"upperarm02.{s}")
        out["tri" + s] = arm * smooth(back, .0, .5)
        out["forearm" + s] = g(f"lowerarm01.{s}", f"lowerarm02.{s}")
        out["wrist" + s] = np.clip(g(f"lowerarm02.{s}") * .8 + g(f"wrist.{s}"), 0, 1)
        out["neckside" + s] = g("neck01", "neck02", "neck03", "spine01", "head") * smooth(no[:, 0] * sg, .3, .8) * smooth(z, 1.47, 1.52) * (1 - smooth(z, 1.60, 1.65))
    mid = 1 - smooth(np.abs(x), .07, .13)
    out["lowback"] = trunk * smooth(back, .2, .7) * mid * smooth(z, .97, 1.03) * (1 - smooth(z, 1.16, 1.24))
    out["upback"] = trunk * smooth(back, .2, .7) * (1 - smooth(np.abs(x), .10, .17)) * smooth(z, 1.17, 1.25) * (1 - smooth(z, 1.44, 1.52))
    out["abs"] = trunk * smooth(front, .2, .7) * (1 - smooth(np.abs(x), .07, .12)) * smooth(z, .97, 1.03) * (1 - smooth(z, 1.24, 1.3))
    nk = g("neck01", "neck02", "neck03", "spine01", "head")
    out["neckback"] = nk * smooth(back, .1, .6) * smooth(z, 1.46, 1.52) * (1 - smooth(z, 1.61, 1.66)) * (1 - smooth(np.abs(x), .06, .1))
    out["neckfront"] = nk * smooth(front, .1, .6) * smooth(z, 1.45, 1.49) * (1 - smooth(z, 1.555, 1.585)) * (1 - smooth(np.abs(x), .055, .085))
    return out


def attr(name, arr, kind="FLOAT"):
    me = body.data
    a = me.attributes.get(name) or me.attributes.new(name, kind, "POINT")
    a.data.foreach_set("value" if kind == "FLOAT" else "vector", np.asarray(arr, dtype=np.float32).ravel())


def materials(fig):
    co, no, W = rest_arrays(fig)
    attr("rest", co, "FLOAT_VECTOR")
    sc = W.get("scalp", np.zeros(len(co))).copy()          # soften the hairline over the mesh edges
    ed = np.zeros(len(body.data.edges) * 2, dtype=np.int64); body.data.edges.foreach_get("vertices", ed); ed = ed.reshape(-1, 2)
    for _ in range(9):
        acc = sc.copy(); cnt = np.ones(len(co)); np.add.at(acc, ed[:, 0], sc[ed[:, 1]]); np.add.at(acc, ed[:, 1], sc[ed[:, 0]]); np.add.at(cnt, ed.ravel(), 1); sc = acc / cnt
    attr("hairmask", sc)
    attr("hot", np.zeros(len(co)))
    m = bpy.data.materials.new("Figure"); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links
    bsdf = N["Principled BSDF"]
    def at(n):
        a = N.new("ShaderNodeAttribute"); a.attribute_name = n; return a
    def math_(op, a, b=None, clamp=False):
        q = N.new("ShaderNodeMath"); q.operation = op; q.use_clamp = clamp
        for i, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): q.inputs[i].default_value = v
            else: L.new(v, q.inputs[i])
        return q.outputs[0]
    def mixc(f, a, b):
        q = N.new("ShaderNodeMix"); q.data_type = "RGBA"
        L.new(f, q.inputs["Factor"]) if not isinstance(f, (int, float)) else setattr(q.inputs["Factor"], "default_value", f)
        for k, v in (("A", a), ("B", b)):
            s = [i for i in q.inputs if i.name == k and i.type == "RGBA"][0]
            if isinstance(v, tuple): s.default_value = (*v, 1)
            else: L.new(v, s)
        return [o for o in q.outputs if o.type == "RGBA"][0]
    sep = N.new("ShaderNodeSeparateXYZ"); L.new(at("rest").outputs["Vector"], sep.inputs[0])
    rz, rx = sep.outputs["Z"], math_("ABSOLUTE", sep.outputs["X"])
    # shorts: from the waist to a slightly slanted hem on the thigh, crisp at any resolution
    hem = math_("ADD", 0.742, math_("MULTIPLY", rx, 0.10))
    def step(v, edge, w=.0022):                          # soft 2 mm edge
        return math_("MULTIPLY_ADD", 0, 0) if False else _step(v, edge, w)
    def _step(v, edge, w):
        q = N.new("ShaderNodeMapRange"); q.interpolation_type = "SMOOTHSTEP"
        L.new(v, q.inputs["Value"])
        q.inputs["To Min"].default_value = 0; q.inputs["To Max"].default_value = 1
        if isinstance(edge, (int, float)):
            q.inputs["From Min"].default_value = edge - w; q.inputs["From Max"].default_value = edge + w
        else:
            L.new(math_("SUBTRACT", edge, w), q.inputs["From Min"]); L.new(math_("ADD", edge, w), q.inputs["From Max"])
        return q.outputs["Result"]
    inner = math_("SUBTRACT", 1, _step(rx, .29, .002))    # arms hang outside this
    cloth = math_("MULTIPLY", math_("MULTIPLY", _step(rz, hem, .002), math_("SUBTRACT", 1, _step(rz, 1.035, .002))), inner)
    hair = _step(at("hairmask").outputs["Fac"], .55, .33)
    hot = at("hot").outputs["Fac"]
    heat = N.new("ShaderNodeValue"); heat.name = "HEAT"; heat.outputs[0].default_value = 0
    lp = N.new("ShaderNodeLightPath"); spill = N.new("ShaderNodeValue"); spill.name = "SPILL"; spill.outputs[0].default_value = 1      # 0: the glow colours only the muscle itself, not the arm next to it
    glow = math_("MULTIPLY", math_("MULTIPLY", hot, heat.outputs[0], True), math_("MAXIMUM", lp.outputs["Is Camera Ray"], spill.outputs[0]))
    base = mixc(math_("MULTIPLY", hair, .94), SKIN, HAIR)
    base = mixc(cloth, base, CLOTH)
    onskin = math_("SUBTRACT", 1, math_("MULTIPLY", cloth, .62))   # the glow shows through the shorts, dimmer
    base = mixc(math_("MULTIPLY", math_("MULTIPLY", glow, onskin), .93), base, EMBER)
    L.new(base, bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = .58
    for k, v in (("Subsurface Weight", .12), ("Subsurface Scale", .02), ("Specular IOR Level", .32), ("Sheen Weight", .12), ("Sheen Roughness", .45)):
        if k in bsdf.inputs: bsdf.inputs[k].default_value = v
    bsdf.inputs["Emission Color"].default_value = (1.0, .27, .03, 1)
    L.new(math_("MULTIPLY", math_("MULTIPLY", glow, onskin), .42), bsdf.inputs["Emission Strength"])
    body.data.materials.clear(); body.data.materials.append(m)
    for p in body.data.polygons: p.material_index = 0
    mm = bpy.data.materials.new("Mat"); mm.use_nodes = True; b = mm.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*MATC, 1); b.inputs["Roughness"].default_value = .82
    pm = bpy.data.materials.new("Prop"); pm.use_nodes = True; b = pm.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (.115, .088, .074, 1); b.inputs["Roughness"].default_value = .8
    return heat


def close_eyes():
    pb = rig.pose.bones
    for s in "LR":
        for n, a in (("orbicularis03." + s, 24), ("orbicularis04." + s, -7)):
            if n in pb:
                pb[n].rotation_mode = "XYZ"


def slab(name, cx, cy, sx, sy, z0, z1, r, mat):
    import bmesh
    me = bpy.data.meshes.new(name); ob = bpy.data.objects.new(name, me); scene.collection.objects.link(ob)
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((cx + v.co.x * sx, cy + v.co.y * sy, (z0 + z1) / 2 + v.co.z * (z1 - z0)))
    bm.to_mesh(me); bm.free()
    bv = ob.modifiers.new("b", "BEVEL"); bv.width = r; bv.segments = 8; bv.limit_method = "ANGLE"
    for p in me.polygons: p.use_smooth = True
    me.materials.append(bpy.data.materials[mat]); return ob


def floor(cx, cy, rx, ry):
    """a round pool of light that fades to nothing, so the picture has no edges"""
    me = bpy.data.meshes.new("prop_floor"); ob = bpy.data.objects.new("prop_floor", me); scene.collection.objects.link(ob)
    me.from_pydata([(cx - 4, cy - 4, 0), (cx + 4, cy - 4, 0), (cx + 4, cy + 4, 0), (cx - 4, cy + 4, 0)], [], [(0, 1, 2, 3)])
    m = bpy.data.materials.get("Pool")
    if not m:
        m = bpy.data.materials.new("Pool"); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links
        b = N["Principled BSDF"]; b.inputs["Base Color"].default_value = (*[v * 2.1 for v in MATC], 1); b.inputs["Roughness"].default_value = .85; b.inputs["Specular IOR Level"].default_value = .15
        g = N.new("ShaderNodeNewGeometry"); mp = N.new("ShaderNodeMapping"); mp.name = "MAP"; mp.vector_type = "TEXTURE"
        ln = N.new("ShaderNodeVectorMath"); ln.operation = "LENGTH"; rg = N.new("ShaderNodeMapRange"); rg.interpolation_type = "SMOOTHERSTEP"
        rg.inputs["From Min"].default_value = .52; rg.inputs["From Max"].default_value = 1.0; rg.inputs["To Min"].default_value = 1; rg.inputs["To Max"].default_value = 0
        L.new(g.outputs["Position"], mp.inputs["Vector"]); L.new(mp.outputs[0], ln.inputs[0]); L.new(ln.outputs["Value"], rg.inputs["Value"])
        tc = N.new("ShaderNodeTexCoord"); sx = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Window"], sx.inputs[0]); al = rg.outputs["Result"]
        for axis_, a0, a1 in (("Y", 0.0, .05), ("Y", 1.0, .95), ("X", 0.0, .05), ("X", 1.0, .95)):      # fade out before the edge of the picture, so it never looks cut
            q = N.new("ShaderNodeMapRange"); q.interpolation_type = "SMOOTHSTEP"; q.inputs["From Min"].default_value = a0; q.inputs["From Max"].default_value = a1; L.new(sx.outputs[axis_], q.inputs["Value"])
            mu = N.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; L.new(al, mu.inputs[0]); L.new(q.outputs["Result"], mu.inputs[1]); al = mu.outputs[0]
        L.new(al, b.inputs["Alpha"])
    mp = m.node_tree.nodes["MAP"]; mp.inputs["Location"].default_value = (cx, cy, 0); mp.inputs["Scale"].default_value = (rx, ry, 1)
    me.materials.append(m)


def area(name, loc, target, power, size, color):
    d = bpy.data.lights.new(name, "AREA"); d.energy = power; d.size = size; d.color = color
    o = bpy.data.objects.new(name, d); scene.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return o


def direction(az, el):
    a, e = math.radians(az), math.radians(el)
    return Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))


def camera(points, az, el, margin=1.09, lens=75, ground=None, wide=False):
    cam = bpy.data.objects.get("Cam")
    if not cam:
        cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam")); scene.collection.objects.link(cam); scene.camera = cam
    cam.data.lens = lens; cam.data.sensor_width = 36
    d = direction(az, el); q = (-d).to_track_quat("-Z", "Y"); Rm = q.to_matrix(); rt, up = Rm.col[0], Rm.col[1]
    P = np.array(points); r, u, f = np.array(rt), np.array(up), np.array(d)
    tan = 18 / lens; c = P.mean(0); dist = 5.0
    for _ in range(12):                                   # centre and distance so that everything just fits a square
        pos = c + f * dist; rel = P - pos; depth = -(rel @ f); X, Y = (rel @ r) / depth, (rel @ u) / depth
        c = c + r * (X.max() + X.min()) / 2 * dist + u * (Y.max() + Y.min()) / 2 * dist
        dist *= max(X.max() - X.min(), Y.max() - Y.min()) / 2 * margin / tan
    cam.location = Vector(c + f * dist); cam.rotation_euler = q.to_euler(); cam.data.clip_end = 100; cam.data.shift_y = -.032      # a little more room under the figure
    pool = bpy.data.materials.get("Pool")                  # the mat is a circle that ends at the sides of the picture; towards the viewer it ends before the lower edge
    if pool:
        half = dist * tan; R = half * (1.24 if wide else 1.03); se, ce = max(math.sin(math.radians(el)), .05), math.cos(math.radians(el)); a = math.radians(az)
        h = np.array([math.sin(a), -math.cos(a)]); tc = c[:2] @ h; T = np.array([p[:2] for p in ground]) @ h if ground else np.array([tc])      # h: along the floor towards the viewer
        tm, r = (T.min() + T.max()) / 2, max((T.max() - T.min()) / 2 + .16, .92 * R)      # under everything that touches the floor
        lo, hi = (tc + (k * half - c[2] * ce) / se for k in (-.985 + .064, .985 + .064))      # upper and lower edge of the picture, measured on the floor
        t1, t0 = min(tm + r, hi), max(tm - r, lo); mid, r2 = (t0 + t1) / 2 - tc, max((t1 - t0) / 2, .2)
        mp = pool.node_tree.nodes["MAP"]; mp.inputs["Location"].default_value = (c[0] + math.sin(a) * mid, c[1] - math.cos(a) * mid, 0)
        mp.inputs["Rotation"].default_value = (0, 0, a); mp.inputs["Scale"].default_value = (R, r2, 1)
    return Vector(c), dist


def soften(path, w=.13):
    """close-ups: the picture fades out before its edges, so no limb ends in a straight cut"""
    im = bpy.data.images.load(path, check_existing=False); n, m = im.size; px = np.empty(n * m * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(m, n, 4)
    def f(k):
        e = np.minimum(np.arange(k), np.arange(k)[::-1]) / k; e = np.clip(e / w, 0, 1); return e * e * (3 - 2 * e)
    px[..., 3] *= np.minimum.outer(f(m), f(n)); im.pixels.foreach_set(px.ravel()); im.filepath_raw = path; im.file_format = "PNG"; im.save(); bpy.data.images.remove(im)


def lights(c, az, k=1.0, cool=False):
    for n in ("Key", "Rim", "Fill", "Top"):
        o = bpy.data.objects.get(n)
        if o: bpy.data.objects.remove(o, do_unlink=True)
    c = Vector(c)
    area("Key", c + direction(az - 48, 46) * 2.9, c, 118 * k, 1.5, (1.0, .80, .62))
    area("Rim", c + direction(az + 152, 38) * 2.9, c, 150 * k, 1.0, (.94, .81, .69) if cool else (1.0, .69, .47))      # cool: a far arm in warm light looks like a working muscle
    area("Fill", c + direction(az + 62, 14) * 3.4, c, 26 * k, 2.6, (.78, .80, 1.0))
    area("Top", c + Vector((0, 0, 3.0)), c, 34 * k, 2.4, (1.0, .86, .74))


def engine():
    r = scene.render
    r.engine = "CYCLES"; prefs = bpy.context.preferences.addons["cycles"].preferences
    try:
        prefs.compute_device_type = "OPTIX"; prefs.get_devices()
        for d in prefs.devices: d.use = d.type != "CPU"
        scene.cycles.device = "GPU"
    except Exception as e: print("GPU off:", e)
    c = scene.cycles; c.samples = SAMPLES; c.use_denoising = True; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
    c.max_bounces = 4; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.transmission_bounces = 0; c.transparent_max_bounces = 4
    try: c.denoiser = "OPTIX"
    except Exception: pass
    r.film_transparent = True; r.resolution_percentage = 100; r.use_persistent_data = True
    r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"; r.image_settings.compression = 30
    vt = os.environ.get("FLEX_VT", "Khronos PBR Neutral"); scene.view_settings.view_transform = vt
    if vt == "AgX": scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = float(os.environ.get("FLEX_EV", "-.18"))
    w = scene.world or bpy.data.worlds.new("W"); scene.world = w; w.use_nodes = True
    bg = w.node_tree.nodes.get("Background"); bg.inputs[0].default_value = (.055, .045, .040, 1); bg.inputs[1].default_value = .55


def heat_for(ex, masks):
    n = len(body.data.vertices); h = np.zeros(n)
    for k, w in ex.get("muscles", {}).items():
        for key in ([k] if k in masks else [k + "L", k + "R"]):
            if key not in masks: raise SystemExit(f"unknown muscle {k}; known: {sorted(masks)}")
            h = np.maximum(h, masks[key] * w)
    attr("hot", h); body.data.update()
    bpy.data.materials["Figure"].node_tree.nodes["SPILL"].outputs[0].default_value = 0 if ex.get("nospill") else 1
    bpy.data.materials["Figure"].node_tree.nodes["Principled BSDF"].inputs["Subsurface Weight"].default_value = 0 if ex.get("nospill") else .12      # light through a thin hand is red, too


def prop_kind(name):
    """Wall: melts into the dark before the edge of the picture. Light: a pillow that would get lost in the shadow of the body."""
    m = bpy.data.materials.get(name)
    if m: return name
    m = bpy.data.materials["Prop"].copy(); m.name = name; nt = m.node_tree; N, L = nt.nodes, nt.links
    b = next(n for n in N if n.type == "BSDF_PRINCIPLED")
    if name == "PropLight":
        for l in [l for l in L if l.to_socket == b.inputs["Base Color"]]: L.remove(l)
        b.inputs["Base Color"].default_value = (.27, .195, .145, 1); return name
    tc = N.new("ShaderNodeTexCoord"); sx = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Window"], sx.inputs[0]); al = None
    for axis_, a0, a1 in (("X", .0, .20), ("X", 1.0, .80), ("Y", 1.0, .80), ("Y", .0, .08)):
        q = N.new("ShaderNodeMapRange"); q.interpolation_type = "SMOOTHERSTEP"; q.inputs["From Min"].default_value = a0; q.inputs["From Max"].default_value = a1; L.new(sx.outputs[axis_], q.inputs["Value"])
        if al is None: al = q.outputs["Result"]; continue
        mu = N.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; L.new(al, mu.inputs[0]); L.new(q.outputs["Result"], mu.inputs[1]); al = mu.outputs[0]
    L.new(al, b.inputs["Alpha"]); return name


def props_for(ex, pts):
    for o in [o for o in bpy.data.objects if o.name.startswith("prop_")]: bpy.data.objects.remove(o, do_unlink=True)
    P = np.array(pts); low = P[P[:, 2] < .45] if (P[:, 2] < .45).any() else P
    if ex.get("floor", True):
        x0, x1, y0, y1 = low[:, 0].min(), low[:, 0].max(), low[:, 1].min(), low[:, 1].max()
        floor((x0 + x1) / 2, (y0 + y1) / 2, max((x1 - x0) / 2, .34) + .34, max((y1 - y0) / 2, .34) + .34)
    for i, p in enumerate(ex.get("props", [])):            # boxes: (cx, cy, sx, sy, z0, z1[, corner radius])
        slab(f"prop_{i}", *p[:6], p[6] if len(p) > 6 else .03, prop_kind("PropWall") if p[5] > 1 and ex.get("melt") else prop_kind("PropLight") if p[5] < .25 else "Prop")


def fixed(poses, fig):
    """One end rests on the floor, the other has a fixed height: give both a number, otherwise the body jumps halfway."""
    z = lambda p: (p.get("pelvis", {}).get("at") or (0, 0, None))[2]
    if len({z(p) is None for p in poses if p}) < 2: return poses
    out = []
    for p in poses:
        if p and z(p) is None: h = fig.set(p); a = p.get("pelvis", {}).get("at") or (0, 0); p = dict(p, pelvis=dict(p.get("pelvis", {}), at=(a[0], a[1], h)))
        out.append(p)
    return out


def movement(fig, at, N=121, reach=10):
    """The whole way as joint rotations. An elbow or knee that comes close to straight can change its side from one moment to the next:
    such a flip is spread over a stretch of the way. Returns show(s) with s = 0..1 measured in distance travelled, and that distance in metres."""
    Q, loc = [], []
    for i in range(N): fig.set(at(i / (N - 1))); Q.append(dict(fig.Q)); loc.append(fig.loc.copy())
    flips = []
    for b in Q[0]:
        q = [x[b].copy() for x in Q]
        for i in range(1, N):
            if q[i].dot(q[i - 1]) < 0: q[i].negate()
        a = np.array([math.degrees(q[i].rotation_difference(q[i + 1]).angle) for i in range(N - 1)]); a = np.minimum(a, 360 - a)
        usual = np.array([np.median(a[max(0, i - 12):i + 13]) for i in range(N - 1)])
        bad = [i for i in range(N - 1) if a[i] > max(3.2 * usual[i], 2.2)]
        groups = []
        for i in bad:
            if groups and i - groups[-1][1] <= 2 * reach: groups[-1][1] = i
            else: groups.append([i, i])
        for lo, hi in groups:
            i0, i1 = max(0, lo - reach), min(N - 1, hi + 1 + reach); q0, q1 = q[i0].copy(), q[i1].copy()
            if q0.dot(q1) < 0: q1.negate()
            for i in range(i0 + 1, i1): q[i] = q0.slerp(q1, (i - i0) / (i1 - i0))
            flips.append((b, lo, hi, round(float(a[lo:hi + 1].max()))))
        if groups:                                         # soft corners where the new stretch begins and ends
            for _ in range(3):
                p = [x.copy() for x in q]
                for i in range(1, N - 1):
                    l, r = p[i - 1].copy(), p[i + 1].copy()
                    if l.dot(p[i]) < 0: l.negate()
                    if r.dot(p[i]) < 0: r.negate()
                    q[i] = Quaternion([(l[k] + 2 * p[i][k] + r[k]) / 4 for k in range(4)]).normalized()
        for i in range(N): Q[i][b] = q[i]
    if flips: print("FLIPS", len(flips), "e.g.", sorted(flips, key=lambda f: -f[3])[:4], flush=True)
    d, last = [0.0], None
    for i in range(N):
        fig.show(Q[i], loc[i]); v = np.array([tuple(x) for x in fig.verts()[::9]])
        if last is not None: d.append(d[-1] + float(np.linalg.norm(v - last, axis=1).max()))
        last = v
    d = np.array(d)

    def show(s):
        w = s * d[-1]; i = int(min(max(np.searchsorted(d, w, side="right") - 1, 0), N - 2)); f = (w - d[i]) / max(d[i + 1] - d[i], 1e-9); f = min(max(float(f), 0), 1)
        def turn(a, b):
            if a.dot(b) < 0: b = -b
            return a.slerp(b, f)
        fig.show({b: turn(Q[i][b], Q[i + 1][b]) for b in Q[i]}, loc[i].lerp(loc[i + 1], f))
    return show, float(d[-1])


def ease(t): return t * t * t * (t * (6 * t - 15) + 10)


def main():
    setup_body(); fig = Figure(body, rig); masks = regions(fig); heat = materials(fig); engine()
    lib = runpy.run_path(posefile); EX = lib["EX"]
    ids = [i for i in opt["ids"].split(",") if i] or list(EX)
    report = {}
    for eid in ids:
        ex = EX[eid]; A, mid, B = fixed([ex["start"], ex.get("via"), ex["end"]], fig)
        heat_for(ex, masks); pts = []
        if ex.get("lock"):                                # keep the pelvis height continuous between poses that rest on the floor
            pass
        zA = fig.set(A); vA = fig.verts(); jA = joints(fig); rA = fig.resolved(A); cA = contacts(fig)
        zB = fig.set(B); vB = fig.verts(); jB = joints(fig); rB = fig.resolved(B); cB = contacts(fig)
        def pair(P, Q):                                   # blend only what is described in the same way at both ends
            fig.set(P); rP = fig.resolved(P); fig.set(Q); rQ = fig.resolved(Q)
            for k, key in (("L", "ankle"), ("R", "ankle"), ("AL", "wrist"), ("AR", "wrist")):
                a, b = (P.get(k) or {}).get(key), (Q.get(k) or {}).get(key)
                na, nb = ("angles" if not x else x[0] if isinstance(x[0], str) else "place" for x in (a, b))      # a limb given by angles in one pose and by a place in the other: place in both
                if na != nb and "angles" in (na, nb): raise SystemExit(f"{eid} {k}: give this limb as angles in both poses or as a place in both")
                if na != nb: P, Q = dict(P, **{k: rP[k]}), dict(Q, **{k: rQ[k]})
            return P, Q
        if mid is None: A, B = pair(A, B)
        else: (A, midA), (midB, B) = pair(A, mid), pair(mid, B)
        pts = [tuple(v) for v in vA[::7]] + [tuple(v) for v in vB[::7]]
        extra = [(p[0] + sx * p[2] / 2, p[1] + sy * p[3] / 2, z) for p in ex.get("props", []) for sx in (-1, 1) for sy in (-1, 1) for z in (p[4], p[5])]
        at = lambda t: (mix(A, midA, t * 2) if t < .5 else mix(midB, B, t * 2 - 1)) if mid is not None else mix(A, B, t)
        near = ex.get("near")                             # ("ankleL", .5): a close-up, only what is this near to the joint; the rest runs out into the dark
        def part(n):
            if not near: return [tuple(v) for v in fig.verts()[::n]]
            J = Vector(joints(fig)[near[0]]); return [tuple(v) for v in fig.verts()[::n] if (v - J).length < near[1]]
        if near: fig.set(A); pts = part(3); fig.set(B); pts += part(3)
        way_pts = []                                      # arms and legs must stay in the picture on the way, too
        for t in (.12, .25, .38, .5, .62, .75, .88): fig.set(at(t)); way_pts += part(11)
        fit = pts + way_pts + ([e for e in extra] if ex.get("fit_props") and not near else [])
        ground = [p for p in pts if p[2] < .16] + [e for e in extra if e[2] < .16 and not near]
        scene.render.resolution_x = scene.render.resolution_y = SIZE
        props_for(ex, pts); az, el = ex.get("cam", (35, 14))
        report[eid] = {"zA": round(zA, 3), "zB": round(zB, 3), "start": jA, "contactsA": cA, "end": jB, "contacts": cB}
        d = os.path.join(opt["out"], eid)
        if opt["mode"] == "sheet":
            shots = [("a", A, az, el, .25), ("b", B, az, el, 1.0)]
            a2, e2 = ex.get("cam2", (az + 75, 22)); shots += [] if ex.get("only") == "ab" else [("c", B, a2, e2, 1.0)]
            for tag, P, a, e, h in shots:
                fig.set(P); heat.outputs[0].default_value = h
                if ex.get("zoom"):
                    j, rad = ex["zoom"]; J = Vector(joints(fig)[j]); near = [tuple(v) for v in fig.verts() if (v - J).length < rad]; c, _ = camera(near, a, e)
                else: c, _ = camera(fit, a, e, ground=ground, wide=ex.get("wide"))
                lights(c, a, cool=ex.get("nospill"))
                scene.render.filepath = f"{d}_{tag}.png"; bpy.ops.render.render(write_still=True)
                if near: soften(scene.render.filepath)
        else:
            os.makedirs(d, exist_ok=True); c, dist = camera(fit, az, el, 1.085, ground=ground, wide=ex.get("wide")); lights(c, az, cool=ex.get("nospill"))
            for old in os.listdir(d): os.remove(os.path.join(d, old))
            show, way = movement(fig, at)                      # how far the fastest point travels
            n = int(min(max(math.ceil(way * SIZE / (2 * dist * 18 / 75) / 4.4 / 6), 3), 14) * 6)     # 18 to 84 frames, about 4 pixels apart: further apart, the blend shows two bodies
            for i in range(n):                                 # the same distance from frame to frame; the app adds the soft start and end
                t = i / (n - 1)
                show(t); heat.outputs[0].default_value = .12 + .50 * max(0, (t - .25) / .75)
                scene.render.filepath = os.path.join(d, f"f{i:03d}.png"); bpy.ops.render.render(write_still=True)
                if near: soften(scene.render.filepath)
            scene.render.resolution_x = scene.render.resolution_y = int(opt.get("still", 1080)); fig.set(B)   # two sharp end pictures: warm and hot muscle
            for tag, h in (("hot", 1.0), ("warm", .42)):
                heat.outputs[0].default_value = h; scene.render.filepath = os.path.join(d, f"{tag}.png"); bpy.ops.render.render(write_still=True)
                if near: soften(scene.render.filepath)
            scene.render.resolution_x = scene.render.resolution_y = SIZE
        print("DONE", eid, flush=True)
    with open(os.path.join(opt["out"], "report.json"), "w") as f: json.dump(report, f, indent=1)


def joints(fig):
    M = fig.M; r = lambda v: tuple(round(x, 2) for x in v)
    out = {}
    for k, b in (("pelvis", "root"), ("chest", "spine01"), ("head", "head")): out[k] = r(M[b].translation)
    for s in "LR":
        for k, b in (("hip", "upperleg01"), ("knee", "lowerleg01"), ("ankle", "foot"), ("shoulder", "upperarm01"), ("elbow", "lowerarm01"), ("wrist", "wrist")):
            out[k + s] = r(M[f"{b}.{s}"].translation)
    return out


def contacts(fig):
    """lowest point of each body part, to see what touches the floor (z = 0)"""
    co = fig.verts(); res = {}
    for p, c in zip(fig.parts(), co): res[p] = min(res.get(p, 9), c.z)
    return {k: round(v, 3) for k, v in sorted(res.items()) if v < .06}

main()
