"""Flex studio: poses the figure from plain body descriptions, lights it and renders it.

World: the figure's rest pose stands facing -Y. +X is the figure's LEFT, +Z is up, the floor (mat top) is z = 0.

A pose is a dict:
  pelvis: {tilt, roll, yaw, at}   tilt = degrees the trunk is tipped FORWARD from upright (0 standing/sitting tall, 90 face down, -90 lying
                                  on the back with the head toward +Y, 180 upside down). roll = toward the figure's left. yaw = turn to the left.
                                  at = (x, y, z) of the pelvis centre; z = None puts the lowest point of the body on the floor.
  spine:  (flex, side, twist)     degrees relative to the pelvis, spread over 5 joints. flex + rounds forward, - arches back.
          or {flex, side, twist, w: [5 weights from the lowest to the highest joint]}
  neck:   (flex, side, twist)     degrees relative to the chest, spread over 4 joints
  L / R:  leg  {thigh: dir, shin: dir, knee: dir, point: deg, toes: deg}   thigh = hip->knee, shin = knee->ankle, knee = where the kneecap faces
                                                                          (only needed when the leg is straight), world directions
          or   {ankle: (x,y,z), pole: dir, point, toes}                   ankle target solved with IK, pole = where the knee points
  AL / AR: arm {upper: dir, fore: dir, crease: dir, fingers: dir, palm: dir, curl: 0..1}
          or   {wrist: (x,y,z), pole: dir, fingers, palm, curl}           pole = where the elbow points
  gaze/eyes are fixed (eyes closed, calm).
point: 0 = ankle at 90 degrees, + points the foot, - pulls the toes up. toes: + curls the toes under, - bends them up.
"""
import bpy, math
from mathutils import Vector, Matrix, Quaternion

R = math.radians
SPINE = ["spine05", "spine04", "spine03", "spine02", "spine01"]
NECK = ["neck01", "neck02", "neck03", "head"]
LEFT, FRONT, UP = Vector((1, 0, 0)), Vector((0, -1, 0)), Vector((0, 0, 1))


def vec(v):
    v = Vector(v)
    return v.normalized() if v.length > 1e-9 else v


def frame(d, f):
    """Rotation matrix whose first axis is d and whose second axis is f made perpendicular to d."""
    d = vec(d)
    f = Vector(f) - d * Vector(f).dot(d)
    if f.length < 1e-6:
        f = d.orthogonal()
    f.normalize()
    return Matrix((d, f, d.cross(f))).transposed()


def delta(d0, f0, d1, f1):
    return (frame(d1, f1) @ frame(d0, f0).transposed()).to_quaternion()


def axis(a, deg):
    return Quaternion(Vector(a), R(deg))


JOINT = {"pelvis": "root", "chest": "spine01", "head": "head", "hip": "upperleg01", "knee": "lowerleg01", "shinmid": "lowerleg02", "ankle": "foot", "toe": "toe3-1",
         "shoulder": "upperarm01", "elbow": "lowerarm01", "wrist": "wrist"}


def named(M, t):
    """(x, y, z) stays; ("kneeR", (dx, dy, dz)) becomes that joint plus the offset"""
    if isinstance(t[0], str):
        k = t[0]; b = JOINT[k] if k in JOINT else JOINT[k[:-1]] + "." + k[-1]
        return M[b].translation + Vector(t[1] if len(t) > 1 else (0, 0, 0))
    return Vector(t)


class Figure:
    def __init__(self, body, rig):
        self.body, self.rig = body, rig
        b = rig.data.bones
        self.order = []
        def walk(x):
            self.order.append(x.name)
            for c in x.children:
                walk(c)
        for r in b:
            if r.parent is None:
                walk(r)
        self.rest = {n: b[n].matrix_local.copy() for n in self.order}
        self.par = {n: (b[n].parent.name if b[n].parent else None) for n in self.order}
        h = lambda n: b[n].head_local.copy()
        t = lambda n: b[n].tail_local.copy()
        self.h, self.t = h, t
        self.len = {}
        self.r = {}
        for s in "LR":
            self.r["thigh" + s] = vec(h(f"lowerleg01.{s}") - h(f"upperleg01.{s}"))
            self.r["shin" + s] = vec(h(f"foot.{s}") - h(f"lowerleg01.{s}"))
            self.len["thigh" + s] = (h(f"lowerleg01.{s}") - h(f"upperleg01.{s}")).length
            self.len["shin" + s] = (h(f"foot.{s}") - h(f"lowerleg01.{s}")).length
            self.r["upper" + s] = vec(h(f"lowerarm01.{s}") - h(f"upperarm01.{s}"))
            self.r["fore" + s] = vec(h(f"wrist.{s}") - h(f"lowerarm01.{s}"))
            self.len["upper" + s] = (h(f"lowerarm01.{s}") - h(f"upperarm01.{s}")).length
            self.len["fore" + s] = (h(f"wrist.{s}") - h(f"lowerarm01.{s}")).length
            u, f = self.r["upper" + s], self.r["fore" + s]
            self.r["crease" + s] = vec(f - u * f.dot(u))
            mid = vec(t(f"finger3-1.{s}") - h(f"wrist.{s}"))
            across = h(f"finger2-1.{s}") - h(f"finger5-1.{s}")          # little finger -> index finger
            n = mid.cross(across)                                        # back or palm, fixed per side below
            self.r["fingers" + s] = mid
            self.r["palm" + s] = vec(n if s == "L" else -n)
        self.pose_q, self.pose_loc = {}, Vector((0, 0, 0))

    # ---------- solving ----------
    def fk(self, Q, root_loc):
        """Absolute rotation (delta from rest, armature space) per bone -> joint heads in armature space."""
        M = {}
        for n in self.order:
            p = self.par[n]
            q = Q.get(n) or (Q["_" + p] if p else Quaternion())
            Q["_" + n] = q
            rot = q.to_matrix() @ self.rest[n].to_3x3()
            if p is None:
                loc = root_loc + Vector((0, 0, 0))
            else:
                loc = M[p].translation + Q["_" + p].to_matrix() @ (self.rest[n].translation - self.rest[p].translation)
            m = rot.to_4x4(); m.translation = loc
            M[n] = m
        return M

    def solve(self, P, z=None):
        """Pose dict -> absolute rotations and matrices. z overrides the pelvis height."""
        pv = P.get("pelvis", {})
        at = Vector(pv.get("at", (0, 0, None))[:2] + (0.0,)) if pv.get("at") else Vector((0, 0, 0))
        zz = z if z is not None else (pv.get("at", (0, 0, None))[2] if pv.get("at") else None)
        at.z = zz if zz is not None else 1.0
        qp = axis(UP, pv.get("yaw", 0)) @ axis(LEFT, pv.get("tilt", 0)) @ axis(FRONT, -pv.get("roll", 0))
        Q = {"root": qp}
        # spine and neck: bend about the figure's own axes, joint by joint
        def chain(names, spec, w0, q):
            if not isinstance(spec, dict):
                spec = dict(zip(("flex", "side", "twist"), spec))
            w = spec.get("w", w0); s = sum(w)
            for n, wi in zip(names, w):
                k = wi / s
                q = q @ axis(UP, spec.get("twist", 0) * k) @ axis(FRONT, -spec.get("side", 0) * k) @ axis(LEFT, spec.get("flex", 0) * k)
                Q[n] = q
            return q
        qc = chain(SPINE, P.get("spine", (0, 0, 0)), [1, 1, 1, 1, .8], qp)
        qhead = chain(NECK, P.get("neck", (0, 0, 0)), [.8, .9, 1, 1.1], qc)
        lid = P.get("lids", 1.0)                         # 1 = eyes closed
        for s in "LR":
            Q[f"orbicularis03.{s}"] = qhead @ axis(LEFT, 33 * lid)
            Q[f"orbicularis04.{s}"] = qhead @ axis(LEFT, -9 * lid)
        rootloc = at
        M = self.fk(dict(Q), rootloc)
        two = "RL" if isinstance((P.get("L") or {}).get("ankle", (0,))[0], str) else "LR"     # solve the leg the other one refers to first
        for s in two:
            sg = 1 if s == "L" else -1
            M = self.fk(dict(Q), rootloc)
            # ----- leg
            leg = P.get(s)
            if leg is None:
                leg = {"thigh": qp @ Vector((0.06 * sg, 0, -1)), "shin": qp @ Vector((0.06 * sg, 0, -1)), "knee": qp @ FRONT}
            hip = M[f"upperleg01.{s}"].translation
            L1, L2 = self.len["thigh" + s], self.len["shin" + s]
            if "ankle" in leg:
                T = named(M, leg["ankle"]); d = T - hip
                dist = max(min(d.length, (L1 + L2) * .9995), abs(L1 - L2) * 1.02 + .02)
                dn = vec(d); a = (L1 * L1 + dist * dist - L2 * L2) / (2 * dist); hh = math.sqrt(max(L1 * L1 - a * a, 0))
                pole = Vector(leg.get("pole", qp @ FRONT)); pole = vec(pole - dn * pole.dot(dn))
                knee = hip + dn * a + pole * hh
                td, sd = vec(knee - hip), vec(hip + dn * dist - knee)
                kf = pole
            else:
                td, sd = vec(leg["thigh"]), vec(leg.get("shin", leg["thigh"]))
                kf = Vector(leg.get("knee", qp @ FRONT))
            c = max(-1, min(1, td.dot(sd))); k = math.degrees(math.acos(c))
            if k > 8:                                   # bent knee: the hinge fixes the roll
                kf = vec(td * c - sd)
            else:
                kf = vec(kf - td * kf.dot(td));
            sf = vec(kf * c + td * math.sin(R(k)))
            qt = delta(self.r["thigh" + s], FRONT, td, kf)
            qs = delta(self.r["shin" + s], FRONT, sd, sf)
            rel = qp.inverted() @ qt                     # hip rotation relative to the pelvis
            sw = Vector((0, 0, -1)).rotation_difference(rel @ Vector((0, 0, -1)))
            Q[f"pelvis.{s}"] = qp @ Quaternion().slerp(sw, .10)
            Q[f"upperleg01.{s}"] = (qp @ sw @ (sw.inverted() @ rel).slerp(Quaternion(), .5))
            Q[f"upperleg02.{s}"] = qt
            Q[f"lowerleg01.{s}"] = qs
            Q[f"lowerleg02.{s}"] = qs
            left = qs @ LEFT
            qf = axis(left, leg.get("point", 0)) @ qs    # + points the foot down
            if leg.get("turn"):                          # foot turned out (+) or in (-)
                qf = axis(qs @ UP, leg["turn"] * sg) @ qf
            Q[f"foot.{s}"] = qf
            for i in range(1, 6):
                for j in range(1, 4):
                    n = f"toe{i}-{j}.{s}"
                    if n in self.rest:
                        tb = leg.get("toes", 0); Q[n] = axis(qf @ LEFT, tb * ((1, 1.1, 1.15) if tb < 0 else (.6, 1.25, 1.8))[j - 1]) @ qf
        M = self.fk(dict(Q), rootloc)
        for s in "LR":
            sg = 1 if s == "L" else -1
            arm = P.get("A" + s)
            if arm is None:
                arm = {"upper": qc @ Vector((.22 * sg, .02, -1)), "fore": qc @ Vector((.12 * sg, -.18, -1))}
            U1, U2 = self.len["upper" + s], self.len["fore" + s]
            r_u, r_c = self.r["upper" + s], self.r["crease" + s]
            def girdle(ud):
                """collarbone and shoulder blade follow the upper arm part of the way"""
                rest_dir = qc @ r_u
                sw = rest_dir.rotation_difference(vec(ud))
                ang = math.degrees(sw.angle)
                f1 = .12 + .16 * min(ang / 130, 1); f2 = .10 + .12 * min(ang / 130, 1)
                Q[f"clavicle.{s}"] = Quaternion().slerp(sw, f1 * .8) @ qc
                Q[f"shoulder01.{s}"] = Quaternion().slerp(sw, f1 + f2) @ qc
            if "wrist" in arm:
                T = named(M, arm["wrist"]); ud = T - M[f"upperarm01.{s}"].translation
                for _ in range(6):                      # shoulder moves with the arm: iterate
                    girdle(ud); M = self.fk(dict(Q), rootloc)
                    S = M[f"upperarm01.{s}"].translation; d = T - S
                    dist = max(min(d.length, (U1 + U2) * .9995), .06)
                    dn = vec(d); a = (U1 * U1 + dist * dist - U2 * U2) / (2 * dist); hh = math.sqrt(max(U1 * U1 - a * a, 0))
                    pole = Vector(arm.get("pole", qc @ Vector((0, 1, -.3)))); pole = vec(pole - dn * pole.dot(dn))
                    elbow = S + dn * a + pole * hh
                    ud, fd = vec(elbow - S), vec(S + dn * dist - elbow)
                crease = -pole
            else:
                ud, fd = vec(arm["upper"]), vec(arm.get("fore", arm["upper"]))
                girdle(ud)
                crease = Vector(arm.get("crease", qc @ FRONT))
            c = max(-1, min(1, ud.dot(fd))); e = math.degrees(math.acos(c))
            if e > 8:
                crease = vec(fd - ud * c)
            else:
                crease = vec(crease - ud * crease.dot(ud))
            c0 = r_u.dot(self.r["fore" + s]); e0 = math.acos(max(-1, min(1, c0)))
            fc0 = vec(r_c * c0 - r_u * math.sin(e0)); fc = vec(crease * c - ud * math.sin(R(e)))
            qu = delta(r_u, r_c, ud, crease)
            qf = delta(self.r["fore" + s], fc0, fd, fc)
            sh = Q[f"shoulder01.{s}"]
            relu = sh.inverted() @ qu
            swu = r_u.rotation_difference(relu @ r_u)
            Q[f"upperarm01.{s}"] = sh @ swu @ (swu.inverted() @ relu).slerp(Quaternion(), .5)
            Q[f"upperarm02.{s}"] = qu
            r_f, r_p = self.r["fingers" + s], self.r["palm" + s]
            if "fingers" in arm or "palm" in arm:
                fi = vec(arm.get("fingers", fd)); pa = Vector(arm.get("palm", qf @ r_p))
                qh = delta(r_f, r_p, fi, pa)
            else:
                qh = qf
            relh = qf.inverted() @ qh                    # share the forearm's twist
            tw = Quaternion((relh.w, *(self.r["fore" + s] * Vector((relh.x, relh.y, relh.z)).dot(self.r["fore" + s]))))
            tw = tw.normalized() if tw.magnitude > 1e-6 else Quaternion()
            Q[f"lowerarm01.{s}"] = qf @ Quaternion().slerp(tw, .35)
            Q[f"lowerarm02.{s}"] = qf @ Quaternion().slerp(tw, .8)
            Q[f"wrist.{s}"] = qh
            cu = arm.get("curl", .25)
            ax = (qh @ r_f).cross(qh @ r_p)
            for i in range(2, 6):
                for j in range(1, 4):
                    n = f"finger{i}-{j}.{s}"
                    if n in self.rest:
                        Q[n] = axis(ax, (cu - .2) * (55 if j == 1 else 75 if j == 2 else 50) * (1 if j == 1 else 1 + .9 * (j - 1))) @ qh
        M = self.fk(dict(Q), rootloc)
        return Q, M, rootloc

    def apply(self, Q, M):
        pb = self.rig.pose.bones
        for n in self.order:
            p = self.par[n]
            m = M[n]
            base = (M[p] @ self.rest[p].inverted() @ self.rest[n]) if p else self.rest[n]
            pb[n].matrix_basis = base.inverted() @ m
        bpy.context.view_layer.update()

    def verts(self):
        dg = bpy.context.evaluated_depsgraph_get()
        ev = self.body.evaluated_get(dg); me = ev.to_mesh()
        co = [ev.matrix_world @ v.co for v in me.vertices]
        ev.to_mesh_clear()
        return co

    def parts(self):
        """vertex -> body part name (seat, back, head, thighL, shinL, footL, upperarmL, forearmL, handL ...)"""
        if getattr(self, "_parts", None): return self._parts
        names = {g.index: g.name for g in self.body.vertex_groups}
        KEYS = (("foot", "foot"), ("toe", "foot"), ("lowerleg", "shin"), ("upperleg", "thigh"), ("wrist", "hand"), ("finger", "hand"), ("metacarpal", "hand"), ("lowerarm", "forearm"),
                ("upperarm", "upperarm"), ("pelvis", "seat"), ("spine", "back"), ("breast", "back"), ("shoulder", "back"), ("clavicle", "back"), ("neck", "head"), ("head", "head"))
        def part(n):
            if n == "root": return "seat"
            for k, v in KEYS:
                if k in n: return v + (n[-1] if n[-2:] in (".L", ".R") and v not in ("seat", "back", "head") else "")
        lab = {i: part(n) for i, n in names.items() if n in self.rest}
        self._parts = []
        for v in self.body.data.vertices:
            best, bw = None, 0
            for g in v.groups:
                p = lab.get(g.group)
                if p and g.weight > bw: best, bw = p, g.weight
            self._parts.append(best or "head")
        return self._parts

    def set(self, P, sink=.008):
        """Solve and apply. If the pelvis height is None the body drops until it rests on the floor: on the parts listed in pelvis["rest"]
        (e.g. ["seat"], ["thighL", "shinL"], ["back", "head"]), otherwise on everything that is not pinned by an absolute hand/foot target."""
        pv = P.get("pelvis", {})
        z = pv.get("at", (0, 0, None))[2] if pv.get("at") else None
        if z is None:
            lab = self.parts(); rest = pv.get("rest")
            if rest: use = [i for i, p in enumerate(lab) if p in rest]
            else:
                pinned = {s for k, s, key in (("L", "L", "ankle"), ("R", "R", "ankle")) if P.get(k) and key in P[k] and not isinstance(P[k][key][0], str) for s in ("thigh" + s, "shin" + s, "foot" + s)}
                pinned |= {q + s for s in "LR" for q in ("upperarm", "forearm", "hand")}
                use = [i for i, p in enumerate(lab) if p not in pinned]
            z = .6
            for _ in range(6):
                Q, M, _r = self.solve(P, z); self.apply(Q, M); co = self.verts()
                low = min(co[i].z for i in use); z = z - low - sink
                if abs(low + sink) < .0015: break
        Q, M, _r = self.solve(P, z); self.apply(Q, M)
        self.M, self.Q, self.loc = M, Q, _r
        return z

    def show(self, Q, loc):
        """Joint rotations straight away, without solving."""
        M = self.fk(dict(Q), loc); self.apply(Q, M); self.M = M
    def resolved(self, P):
        """After set(P): the same pose with every named target turned into a plain position."""
        out = dict(P)
        for k, key in (("L", "ankle"), ("R", "ankle"), ("AL", "wrist"), ("AR", "wrist")):
            d = P.get(k)
            if d and key in d and isinstance(d[key][0], str):
                out[k] = dict(d, **{key: tuple(named(self.M, d[key]))})
        return out


# ---------- blending two poses ----------
def _mixv(a, b, t):
    a, b = Vector(a), Vector(b)
    if a.length < 1e-6 or b.length < 1e-6:
        return a.lerp(b, t)
    q = a.rotation_difference(b)
    return (Quaternion().slerp(q, t) @ a.normalized()) * (a.length * (1 - t) + b.length * t)


def mix(A, B, t):
    """Blend two resolved poses (same keys in both). Positions move in straight lines, directions turn."""
    def m(a, b, key):
        if isinstance(a, dict):
            return {k: m(a.get(k, b.get(k)), b.get(k, a.get(k)), k) for k in set(a) | set(b)}
        if a is None or b is None:
            return a if t < .5 else b
        if isinstance(a, (int, float)):
            return a * (1 - t) + b * t
        if key in ("ankle", "wrist") and isinstance(a[0], str):
            return (a[0], tuple(x * (1 - t) + y * t for x, y in zip(a[1], b[1])))
        if key in ("at", "ankle", "wrist"):
            return tuple(x * (1 - t) + y * t if x is not None and y is not None else (x if t < .5 else y) for x, y in zip(a, b))
        if key in ("spine", "neck", "w"):
            return tuple(x * (1 - t) + y * t for x, y in zip(a, b))
        return tuple(_mixv(a, b, t))
    norm = lambda P: {k: (dict(zip(("flex", "side", "twist"), v)) if k in ("spine", "neck") and not isinstance(v, dict) else v) for k, v in P.items()}
    A, B = norm(A), norm(B)
    return m(A, B, None)
