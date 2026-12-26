"""The light of the working muscle for every picture of a film, exactly from the 3D figure: for each picture the moment of the 3D way whose outline fits best (never backwards), then the same light as maps.py makes for the photograph.
way3d.lights(id, outlines [n x H x W, 0..1], at=[picture numbers]) -> (maps {picture: (muscle, around it, where her arms are, with a margin)} as H x W, how well the outlines fit 0..1)"""
import os, sys, json; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import numpy as np, cv2, maps
from stage import Stage
from scipy.spatial import cKDTree
class Glow:
    def __init__(g, eid):
        from heatparts import parts
        g.s = s = Stage(eid); p = parts()[0]; h = s.way.her; n = h.off[3]; v = np.zeros(n, np.float32); a = s.way.G["hot"].astype(np.float32); v[:len(a)] = np.clip(a, 0, 1)
        keep = maps.LIT.get(eid) or [k for k in p if k != "head" and (p[k] > .8).any() and np.percentile(v[p[k] > .8], 98) >= .35]
        if keep == ["front"]: J = json.loads(str(s.way.G["joints"]))[1]; keep = ["thigh." + ("L" if J["kneeL"][2] > J["kneeR"][2] else "R")]
        on = np.clip(sum(p[k] for k in keep), 0, 1); u = v * on; ok = (on > .8) & (u > .02); u = np.clip(u / max(np.percentile(u[ok], 98) if ok.any() else 1., .05), 0, 1); body = np.arange(n) < h.off[1]
        src = np.flatnonzero((u > .6) & body); src = src[:: max(1, len(src) // 5000)]; lit = np.flatnonzero((on > .3) & body); P = s.way.at(s.N - 1); d, _ = cKDTree(P[src]).query(P[lit], distance_upper_bound=maps.REACH * 2.2); z = np.zeros(n, np.float32); z[lit] = .72 * np.exp(-(np.minimum(d, 9.) / maps.REACH) ** 2) * on[lit]
        g.u, g.h = np.maximum(u, z), h; g.arm = np.clip(sum(p[k] for k in p if k.split('.')[0] in ('arm', 'hand')), 0, 1).astype(np.float32); g.dark = 1 - on; g.dark[h.off[2]:] = 1.; g.top = g.k = None
    def raw(g, i):
        s, h = g.s, g.h; P = s.way.at(i); face = np.clip(h.normal(P) @ s.way.R[2], 0, 1); m0 = max(s.w, s.h); q = s.way.see(P); p = s.put(q); s.figure(i)
        r = s.gl.draw(np.column_stack([p[:, 0] / m0, p[:, 1] / m0, q[:, 2]]).astype(np.float32), np.column_stack([g.u * (.35 + .65 * face), g.dark]).astype(np.float32), samples=4)[: s.h, : s.w]
        b = s.gl.draw(np.column_stack([p[:, 0] / m0, p[:, 1] / m0, q[:, 2]]).astype(np.float32), np.column_stack([g.arm, g.arm]).astype(np.float32), samples=4)[: s.h, : s.w, 0]; b = cv2.resize(np.clip(b, 0, 1), (104, 156), interpolation=cv2.INTER_AREA); g.near_arm = cv2.GaussianBlur(cv2.dilate(b, np.ones((7, 7))), (0, 0), 1.2)
        r = cv2.resize(r, (s.w // 2, s.h // 2), interpolation=cv2.INTER_AREA); m = np.clip(r[..., 0], 0, 1); m = cv2.GaussianBlur(m, (0, 0), 4.5) * .75 + cv2.GaussianBlur(m, (0, 0), 1.5) * .25
        k = np.clip(r[..., 1], 0, 1); k = cv2.GaussianBlur(cv2.dilate(k, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))), (0, 0), 1.5); return cv2.GaussianBlur(m, (0, 0), 3.5), np.clip(1 - k * 1.05, 0, 1)
    def at(g, i, her):
        m, free = g.raw(i); h, w = her.shape; arm = cv2.resize(g.near_arm, (w, h), interpolation=cv2.INTER_LINEAR)
        if g.top is None: g.top = max(g.raw(g.s.N - 1)[0].max(), .1)
        m = np.clip(np.clip(m / g.top, 0, 1) * 1.5, 0, 1) ** .85; m, free = (cv2.resize(x, (w, h), interpolation=cv2.INTER_AREA) for x in (m, free)); f = w / 832; r = max(3, round(maps.SPILL * f)); e = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2); wide = cv2.GaussianBlur(cv2.dilate(m, e), (0, 0), r / 2.2) * free
        near = cv2.GaussianBlur(cv2.dilate(her, np.ones((3, 3), np.uint8)), (0, 0), 1); return m * near * free, np.clip(wide, 0, 1) * near, arm
def fit(s, M):
    """which moment of the 3D way each outline shows"""
    w, h = 104, 156; I = sorted({*range(0, s.N, 2), s.N - 1}); T = np.array([cv2.resize((s.figure(i) < 1e8).astype(np.float32), (w, h), interpolation=cv2.INTER_AREA) for i in I]).reshape(len(I), -1); Q = np.array([cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA) for m in M]).reshape(len(M), -1)
    S = np.array([[np.minimum(q, t).sum() / np.maximum(np.maximum(q, t).sum(), 1) for t in T] for q in Q]); n, k = S.shape; C = np.full((n, k), -1e9); B = np.zeros((n, k), int); C[0] = S[0]
    for i in range(1, n):
        best = np.maximum.accumulate(C[i - 1]); arg = np.zeros(k, int); a = 0
        for j in range(k):
            if C[i - 1][j] > C[i - 1][a]: a = j
            arg[j] = a
        C[i] = S[i] + best; B[i] = arg
    j = k - 1; way = [j]                                                         # the last picture is the photograph
    for i in range(n - 1, 0, -1): j = B[i][j]; way.append(j)
    way = way[::-1]; return np.array(I)[way], S[np.arange(n), way]
def lights(eid, M, at):
    g = Glow(eid); way, q = fit(g.s, [M[i] for i in at]); f = np.convolve(np.pad(way.astype(float), 1, mode="edge"), [.25, .5, .25], "valid"); f[-1] = g.s.N - 1; r = {i: g.at(int(round(j)), M[i]) for i, j in zip(at, f)}; g.s.gl = None; return r, q
