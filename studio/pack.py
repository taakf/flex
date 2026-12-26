"""The last step for a film: her from the sharpened film, a little softened with the unsharpened one; everything that stands still from the empty room; then twice the pictures (RIFE) and packed for the phone.
The empty room is the photograph, and where she is in it the wall and floor from the way in, before she got there, fitted at the edges.
python pack.py start NAME ID in|hold SHARPDIR CLEANDIR PHOTO.png OUT.mkv     (.mkv: without loss, for join.py; .mp4: to look at)
python pack.py wait NAME"""
import sys, os, glob, json, shutil, time, subprocess; sys.path[:0] = ["G:/Flex 3D/tools", os.path.dirname(os.path.abspath(__file__))]
import numpy as np, cv2
from paint import call, n, COM, JOBS
def spread(D, ok, h, w, small=4):
    """values that are known only where ok: carried on softly into the rest, fine near the edge and coarse far from it"""
    ws, hs = w // small, h // small; k = cv2.resize(ok.astype(np.float32), (ws, hs), interpolation=cv2.INTER_AREA); d = cv2.resize(D.astype(np.float32) * ok[..., None], (ws, hs), interpolation=cv2.INTER_AREA); T = np.zeros((hs, ws, D.shape[2]), np.float32); have = np.zeros((hs, ws, 1), np.float32)
    for s in (1.5, 3, 6, 12, 26, 60): x = cv2.GaussianBlur(d, (0, 0), s); y = cv2.GaussianBlur(k, (0, 0), s)[..., None]; q = np.clip(y * 4, 0, 1) * (1 - have); T += x / np.maximum(y, 1e-4) * q; have += q
    return cv2.resize(T / np.maximum(have, 1e-3), (w, h), interpolation=cv2.INTER_CUBIC)
def ramp(d, a, b): x = np.clip((b - d) / (b - a), 0, 1); return x * x * (3 - 2 * x)
class Far:
    """how far every pixel is away from her, in any picture of the film; inside her it counts below zero. deep=True: from what she covers in all of the moments"""
    def __init__(s, st, w, h): s.st, s.w, s.h, s.M = st, w, h, {}
    def __call__(s, ks, deep=False):
        for k in ks:
            if k not in s.M: m = cv2.resize((s.st.figure(k) < 1e8).astype(np.uint8) * 255, (s.w, s.h), interpolation=cv2.INTER_AREA); s.M[k] = cv2.distanceTransform((m < 128).astype(np.uint8), cv2.DIST_L2, 5) - cv2.distanceTransform((m >= 128).astype(np.uint8), cv2.DIST_L2, 5)
        return (np.maximum if deep else np.minimum).reduce([s.M[k] for k in ks])
class Hair:
    """where her hair can be in a moment of the film: around her head and hanging down from it. Everywhere else only she herself is taken from the film"""
    def __init__(s, st, w, h): s.st, s.w, s.h, s.M = st, w, h, {}
    def one(s, k):
        if k in s.M: return s.M[k]
        W = s.st.way; P = W.at(k); i = np.flatnonzero(W.her.T["scalp"][:W.her.off[1]] > .5); H = P[i]; c = H.mean(0); z = s.w / s.st.w; put = lambda x: s.st.put(W.see(np.asarray(x, np.float32))) * z; a = put(np.stack([c, c + W.R[0] * .1])); m1 = float(np.linalg.norm(a[1] - a[0])) * 10
        m = np.zeros((s.h, s.w), np.uint8); cv2.fillConvexPoly(m, cv2.convexHull(np.round(put(H)).astype(np.int32)), 255); el = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * max(int(r * m1), 1) + 1,) * 2); small = cv2.dilate(m, el(.13)); r = cv2.dilate(m, el(.21))
        for d in np.arange(.04, .6, .04): r = np.maximum(r, cv2.warpAffine(small, np.float32([[1, 0, 0], [0, 1, d * m1]]), (s.w, s.h)))
        s.M[k] = cv2.GaussianBlur(r, (0, 0), .025 * m1).astype(np.float32) / 255; return s.M[k]
    def __call__(s, ks): return np.maximum.reduce([s.one(k) for k in ks])
class Mirror:
    """where the floor changes with her: her mirror image, and the shadow right beside and below her. What else the film draws on the floor (dust, scraps, light) is not hers"""
    def __init__(s, st, w, h, far): s.st, s.w, s.h, s.far, s.q, s.M = st, w, h, far, w / 480, {}
    def one(s, k):
        if k in s.M: return s.M[k]
        st = s.st; n = max(st.w, st.h); st.figure(k); P = st.way.at(k).copy(); P[:, 2] *= -1; c = st.way.see(P); p = st.put(c); a = np.column_stack([p[:, 0] / n, p[:, 1] / n, c[:, 2]]).astype(np.float32); m = st.gl.draw(a, np.column_stack([a[:, 2], a[:, 2] * 0 + 1]).astype(np.float32), n=n)[:st.h, :st.w, 1] > .5
        el = lambda x, y: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(x * s.q) | 1, int(y * s.q) | 1)); m = cv2.dilate(cv2.resize(m.astype(np.uint8), (s.w, s.h), interpolation=cv2.INTER_NEAREST), el(26, 34))
        D = s.far([k]); her = cv2.dilate((D < 0).astype(np.uint8), np.ones((1, int(20 * s.q) | 1), np.uint8)); below = np.maximum.accumulate(her, 0); m = np.maximum(m, ((D < 24 * s.q) & (below > 0)).astype(np.uint8)); s.M[k] = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 5 * s.q); return s.M[k]
    def __call__(s, ks): return np.maximum.reduce([s.one(k) for k in [*ks, s.st.N - 1]])
def unlike(x, R):
    """how much a picture differs from the empty room the way hair does: darker or more colourful. A lighter patch of wall is no hair"""
    y = x - R; return np.maximum((-y).max(2), np.abs(y - y.mean(2, keepdims=True)).max(2) * 1.6)
def specks(F, q, ok):
    """dust and scraps on the floor and the wall: small bright or dark dots, taken out"""
    m = cv2.medianBlur(np.clip(F, 0, 255).astype(np.uint8), 2 * int(6 * q) + 1).astype(np.float32); x = ((np.abs(cv2.GaussianBlur(F, (0, 0), .7) - m).max(2) > 9) & ok).astype(np.uint8); n, L, S, _ = cv2.connectedComponentsWithStats(x, connectivity=8); k = np.zeros(n, bool); k[1:] = S[1:, cv2.CC_STAT_AREA] < 40 * q * q; a = cv2.GaussianBlur(cv2.dilate((k[L]).astype(np.uint8), np.ones((2 * int(2 * q) + 1,) * 2, np.uint8)).astype(np.float32), (0, 0), .8 * q)[..., None]; return F + (m - F) * np.clip(a * 1.6, 0, 1)
def seams(F, q, fl):
    """a thin line right across the floor, where two sheets of it meet: gone"""
    box = lambda x, y: cv2.getStructuringElement(cv2.MORPH_RECT, (int(x * q) | 1, int(y * q) | 1)); X = cv2.GaussianBlur(F, (0, 0), sigmaX=5 * q, sigmaY=.4)
    for s in (1, -1): Y = X * s; d = cv2.morphologyEx(cv2.morphologyEx(Y, cv2.MORPH_CLOSE, box(.1, 9)) - Y, cv2.MORPH_OPEN, box(46, .1)); d = cv2.dilate(cv2.GaussianBlur(d, (0, 0), sigmaX=4 * q, sigmaY=.5), box(.1, 1.6)); F = F + s * d * (fl * np.clip(d.max(2) - .5, 0, 1))[..., None]
    return F
def soft(x, ok, s):
    """softened, without anything of her in it"""
    k = ok.astype(np.float32); return cv2.GaussianBlur(x * k[..., None], (0, 0), s) / np.maximum(cv2.GaussianBlur(k, (0, 0), s), 1e-3)[..., None]
def linked(x, body):
    """of the pieces in x those that hang together with her"""
    n, L = cv2.connectedComponents(((x > 0) | body).astype(np.uint8), connectivity=8); k = np.zeros(n, bool); k[np.unique(L[body])] = True; k[0] = False; return (k[L] & (x > 0)).astype(np.uint8)
def locks(d, zone, D, q, lim):
    """her hair as a soft mask: where the picture differs from the empty wall near her head, closed between the strands, and only what hangs on her"""
    el = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(r * q) | 1,) * 2); x = ((d > lim) & (zone > .3) & (D > -1)).astype(np.uint8); x = linked(cv2.morphologyEx(x, cv2.MORPH_CLOSE, el(6)), D < 5 * q); return cv2.GaussianBlur(cv2.dilate(x, el(3)).astype(np.float32), (0, 0), 1.2 * q) * np.clip(zone * 2.2, 0, 1)
def strands(F, st, w, h, hair, end, q):
    far = (end > 9 * q) & (hair < .05); s = spread(F, far, h, w); d = np.abs(cv2.GaussianBlur(F - s, (0, 0), .8)).max(2); fine = np.abs(F - cv2.medianBlur(np.clip(F, 0, 255).astype(np.uint8), 2 * int(12 * q) + 1)).max(2); el = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(9 * q) | 1,) * 2)
    return np.maximum(cv2.GaussianBlur(cv2.dilate((locks(d, hair, end, q, 9) > .4).astype(np.uint8), el).astype(np.float32), (0, 0), 1.8 * q), cv2.GaussianBlur(cv2.dilate(((fine > 6) & (hair > .3) & (end > 4 * q)).astype(np.uint8), el).astype(np.float32), (0, 0), 1.6 * q))
def room(st, photo, clean_in, w, h, far, hair, floor):
    """the room without her, as float picture: the photograph, and where she is in it the wall and floor from the way in, before she got there. The film draws creases on the wall that the photograph does not have: smooth along the floor line, hardly across it"""
    from finish import outline
    q = w / 480; F = cv2.resize(cv2.imread(photo), (w, h), interpolation=cv2.INTER_AREA if w < 832 else cv2.INTER_CUBIC).astype(np.float32); L = sorted(glob.glob(clean_in + "/v_*.png")); I, V = [], []
    for i in range(0, len(L), 3): I.append(cv2.resize(cv2.imread(L[i]), (w, h), interpolation=cv2.INTER_CUBIC)); k = outline(st, "in", i, len(L)); V.append((far(k) > 9 * q) & (hair(k) < .05))
    I, V = np.stack(I).astype(np.float32), np.stack(V); seen = V.sum(0) >= 1; I[~V] = np.nan; import warnings
    with warnings.catch_warnings(): warnings.simplefilter("ignore"); B = np.nanmedian(I, 0)
    end = far([st.N - 1]); z = hair([st.N - 1]); F = seams(specks(F, q, (end > 3 * q) & (z < .3)), q, floor * ramp(-end, -4 * q, -1 * q)); clear = (end > 14 * q) & (z < .04); B = np.where(np.isfinite(B), B, 0).astype(np.float32); k = seen.astype(np.float32); T = spread(B, seen, h, w)
    for wide in (110, 34):      # along the floor line far, across it hardly: the line stays a line, also behind her
        x = lambda a: cv2.GaussianBlur(a, (0, 0), sigmaX=wide * q, sigmaY=5 * q); n = x(k); m = np.clip((n - .04) / .4, 0, 1)[..., None]; m = m * m * (3 - 2 * m); T = x(B * k[..., None]) / np.maximum(n, 1e-3)[..., None] * m + T * (1 - m)
    T = T.astype(np.float32); T = T - cv2.GaussianBlur(T, (0, 0), sigmaX=1, sigmaY=30 * q); T = cv2.GaussianBlur(T, (0, 0), sigmaX=24 * q, sigmaY=1); B = T + spread(F - T, clear, h, w)      # the bands along the floor line from the film, the tone from the photograph around her      # nothing of her hair in the tone of the wall
    hp = F - cv2.GaussianBlur(F, (0, 0), 2.2); wall = clear.copy(); wall[int(h * .5):] = False; g = np.random.default_rng(3).normal(0, 1, (h, w)).astype(np.float32); g = cv2.GaussianBlur(g, (0, 0), .8)[..., None]; B += g / g.std() * float(np.median(np.abs(hp[wall]))) * 1.2
    return F + (B - F) * np.maximum.reduce([ramp(end, 9 * q, 16 * q), strands(F, st, w, h, z, end, q), np.clip((z - .04) * 1.6, 0, 1)])[..., None]
def seven(x): r = x.reshape(-1, 3).astype(np.float32) / 255; return np.concatenate([r, r * r, np.ones((len(r), 1), np.float32)], 1)
def tones(film, photo, her):
    """the colours of the film -> those of the photograph, learned from the one picture that both have: her last one. Then nothing changes when the film ends and the photograph stands there"""
    a, b, k = (cv2.resize(x.astype(np.float32), None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA) for x in (film, photo, np.where(her > .5, 1, .25))); X, Y, k = seven(a), b.reshape(-1, 3) / 255, k.reshape(-1); w = k.copy()
    for i in range(7): Z = X * w[:, None]; M = np.linalg.solve(Z.T @ X + 1e-3 * np.eye(7), Z.T @ Y); w = k / (1 + (np.abs(X @ M - Y).max(1) / (.12 if i < 2 else .05)) ** 2)
    return M
def toned(x, M):
    """black stays black, without a tint"""
    x = np.clip(x, 0, 255).astype(np.float32); y = (seven(x) @ M).reshape(x.shape) * 255; g = y @ GREY; d = np.clip((x @ GREY - 14) / 34, 0, 1)[..., None]; own = x * (np.clip(g, 0, 255) / np.maximum(x @ GREY, 1))[..., None]; return np.clip(own + (y - own) * d, 0, 255).astype(np.float32)
GREY = np.array([.114, .587, .299], np.float32)
def fine(x, s): return x - cv2.GaussianBlur(x, (0, 0), s)
def start(name, eid, kind, sharp, clean, photo, out, mix=.75):
    from finish import outline; from stage import Stage
    S, C = sorted(glob.glob(sharp + "/v_*.png")), sorted(glob.glob(clean + "/v_*.png")); h, w = cv2.imread(S[0]).shape[:2]; st = Stage(eid); N = 81; q = w / 480; far = Far(st, w, h); hair = Hair(st, w, h); mirror = Mirror(st, w, h, far)
    floor = cv2.GaussianBlur(cv2.resize(st.room()[1].astype(np.float32), (w, h), interpolation=cv2.INTER_AREA), (0, 0), 5 * q)
    base = os.path.dirname(os.path.dirname(clean.rstrip("/"))); R = room(st, photo, base + "/in/c", w, h, far, hair, floor); cv2.imwrite(f"{base}/room_{w}.png", np.clip(R + .5, 0, 255).astype(np.uint8)); d = f"{COM}/input/flexpack_{name}"; shutil.rmtree(d, ignore_errors=True); os.makedirs(d); P = []
    # one measure for all her pictures: how the film's colours become the photograph's
    big = lambda p: cv2.resize(cv2.imread(p), (w, h), interpolation=cv2.INTER_CUBIC); ph = cv2.resize(cv2.imread(photo), (w, h), interpolation=cv2.INTER_AREA if w < 832 else cv2.INTER_CUBIC); M = tones(big(sorted(glob.glob(base + "/in/c/v_*.png"))[-1]), ph, ramp(far([st.N - 1]), -5 * q, -2 * q)); like = lambda x: toned(x, M); print('left between film and photograph, her:', np.abs(like(big(sorted(glob.glob(base + '/in/c/v_*.png'))[-1])) - ph)[far([st.N - 1]) < -5 * q].mean().round(1))
    from floorline import level; line = float(open(base + "/seam.txt").read()) if os.path.exists(base + "/seam.txt") else 0
    grain = R - cv2.GaussianBlur(R, (0, 0), 2.2 * q); only = [int(x) for x in os.environ.get("TRY", "").split(",") if x]
    from seen import hairs, bodies; which = only or range(len(S)); HM = dict(zip(which, hairs([C[i] for i in which], w, h))); BM = dict(zip(which, bodies(name, [C[i] for i in which], w, h)))
    if not only: np.savez_compressed(f"{base}/hair_{kind}.npz", m=np.stack([np.clip(cv2.resize(HM[i], (180, 272), interpolation=cv2.INTER_AREA) * 255, 0, 255).astype(np.uint8) for i in which]))      # for mark.py
    for i, p in enumerate(S):
        if only and i not in only: continue
        hm = HM[i]; me = np.maximum(hm, BM[i])      # her hair, and all of her, as the picture itself shows them
        ks = outline(st, kind, i, len(C)); D = far(ks); c = seams(like(big(C[i])), q, floor * ramp(-D, -4 * q, -1 * q))
        if line: c = level(c, line)
        # light and shadow from the soft film, only what is fine from the sharpened one, and nothing of it along her edge, where it draws lines
        x = like(cv2.imread(p)); x = np.clip(fine(x, 1.7 * q) - fine(c, 1.7 * q), -15, 15); a = c + x * mix * np.maximum(ramp(D, -4 * q, -1.2 * q), hm)[..., None]; core = ramp(far(ks, True), -6 * q, -2 * q); body = ramp(D, 1.2 * q, 4.6 * q); near = ramp(D, 4 * q, 24 * q) * hair(ks); below = mirror(ks); c0 = spread(R - c, (floor > .9) & (below < .02) & (D > 11 * q), h, w) * (floor * (1 - me))[..., None]; c = c + c0; a = a + c0
        # the wall of the film is a little lighter or darker than the room: taken out softly, so that nothing is seen around her
        z = hair(ks); wall = (D > 11 * q) & (z < .05); o = spread(R - c, wall, h, w) * (1 - floor)[..., None]; e = np.abs(c + o - R).max(2)
        # the film also draws a dark seam along her: once more, now up to her very edge, wherever it can only be wall
        o = spread(R - c, wall | ((D > .5 * q) & (e < np.where(z > .05, 8, 17))), h, w) * (1 - floor)[..., None]; e = np.abs(c + o - R).max(2); u = cv2.GaussianBlur(unlike(c + o, R), (0, 0), .8 * q); lock = locks(u, z, D, q, 8); e = cv2.GaussianBlur(e, (0, 0), 1.6 * q); own = np.maximum.reduce([core, me, ramp(-e, -24, -10)]);
        # a pale, soft patch beside her head is no hair: hair is dark, or it has strands
        if os.environ.get("HAZE"): y = cv2.GaussianBlur(c + o, (0, 0), 1.4 * q) @ GREY - cv2.GaussianBlur(R, (0, 0), 1.4 * q) @ GREY; t = cv2.GaussianBlur(np.abs(fine(c, 1.6 * q)).max(2), (0, 0), 2.6 * q); haze = ramp(-y, -1.4, -.2) * ramp(t, 3.4, 7) * ramp(-D, -2.6 * q, -1.1 * q); haze = np.clip(cv2.GaussianBlur(cv2.dilate(haze, np.ones((2 * int(3 * q) + 1,) * 2, np.uint8)), (0, 0), 1.2 * q) * 1.15, 0, 1); lock = lock * (1 - haze)
        else: haze = 0
        a = a + o * (1 - own)[..., None]
        warm = ramp(-(cv2.GaussianBlur(c, (0, 0), 1.2 * q) @ GREY - R @ GREY), -52, -30) * ramp(D, 12 * q, 18 * q); warm = cv2.GaussianBlur(linked((warm > .35).astype(np.uint8), D < 2 * q).astype(np.float32), (0, 0), .9 * q) * floor
        # her mirror image and her shadow are soft: the scratches the film draws into them are not there
        f = c + o * (1 - own)[..., None]; f = soft(cv2.medianBlur(np.clip(f, 0, 255).astype(np.uint8), 2 * int(3 * q) + 1).astype(np.float32), D > .8 * q, 3.2 * q); a = a + (f + grain - a) * (floor * ramp(-D, -4.5 * q, -1.2 * q) * (1 - np.maximum(warm, me)))[..., None]
        # she herself; at her edge and close to her what differs from the empty room (hair); on the floor her shadow and her mirror image; on the wall nothing else moves
        s = np.maximum.reduce([core, me, lock, warm, body * ramp(-e, -11, -4), near * ramp(-cv2.GaussianBlur(u, (0, 0), 1.4 * q), -24, -10) * (1 - haze), floor * below * ramp(-e, -24, -10)])[..., None]; P.append(np.clip(R + (a - R) * s + .5, 0, 255).astype(np.uint8))
    if only: g = lambda x: np.clip((x.astype(np.float32) / 255) ** .6 * 255, 0, 255).astype(np.uint8); cv2.imwrite(out, np.concatenate([np.concatenate(P, 1), np.concatenate([g(x) for x in P], 1)], 0), [1, 93]); return print("tried", only)
    if kind == "hold" and len(P) < N: P.append(P[0])
    if kind == "hold": P[-1] = P[0]
    for i, a in enumerate(P): cv2.imwrite(f"{d}/{i:03d}.png", a, [cv2.IMWRITE_PNG_COMPRESSION, 1])
    ids = []
    for z, a in enumerate(range(0, len(P) - 1, 26)):
        R = range(a, min(a + 26, len(P) - 1) + 1); g = {"im": n("FrameInterpolationModelLoader", model_name="rife_v4.25_heavy.safetensors")}; cur = []
        for i in R: g[f"c{i}"] = n("LoadImage", image=f"flexpack_{name}/{i:03d}.png"); cur.append([f"c{i}", 0])
        lv = 0
        while len(cur) > 1:
            nx = []
            for i in range(0, len(cur), 2):
                if i + 1 < len(cur): g[f"b{lv}_{i}"] = n("ImageBatch", image1=cur[i], image2=cur[i + 1]); nx.append([f"b{lv}_{i}", 0])
                else: nx.append(cur[i])
            cur = nx; lv += 1
        g["fi"] = n("FrameInterpolate", interp_model=["im", 0], images=cur[0], multiplier=2); g["save"] = n("SaveImage", images=["fi", 0], filename_prefix=f"flexpack/{name}/{z:02d}"); r = call("/prompt", {"prompt": g, "front": bool(os.environ.get("FRONT"))}); print(json.dumps(r["node_errors"])[:600]) if r.get("node_errors") else None; ids.append([r["prompt_id"], len(R)])
    json.dump(dict(ids=ids, out=out, kind=kind), open(f"{JOBS}/{name}.pack", "w")); print(name, len(P), "pictures", (w, h), "in", len(ids), "parts")
def wait(name):
    t0 = time.time(); most = float(os.environ.get("WAIT", 95)); j = json.load(open(f"{JOBS}/{name}.pack"))
    while time.time() - t0 < most:
        H = [call("/history/" + i).get(i) for i, _ in j["ids"]]
        if all(H):
            bad = [x for x in H if x["status"]["status_str"] != "success"]
            if bad: print("PROBLEM", str(bad[0]["status"]["messages"][-1])[:700]); return
            Q = []
            for z, (x, (_, c)) in enumerate(zip(H, j["ids"])): I = [os.path.join(COM, "output", y["subfolder"], y["filename"]) for y in x["outputs"]["save"]["images"]]; Q += I[:(c - 1) * 2 + (1 if z == len(H) - 1 and j["kind"] == "in" else 0)]
            a = cv2.imread(Q[0]); h, w = a.shape[:2]; os.makedirs(os.path.dirname(j["out"]), exist_ok=True)
            base = ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}", "-r", "32", "-i", "-"]; V = [subprocess.Popen(base + ["-c:v", "ffv1", "-level", "3", "-g", "1", "-pix_fmt", "bgr0", j["out"]], stdin=subprocess.PIPE)] if j["out"].endswith(".mkv") else [subprocess.Popen(base + ["-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-vf", "scale=out_color_matrix=bt709", j["out"]], stdin=subprocess.PIPE)]
            for p in Q: b = cv2.imread(p).tobytes(); [v.stdin.write(b) for v in V]
            [v.stdin.close() for v in V]; [v.wait() for v in V]; print(name, "ready:", len(Q), "pictures", round(len(Q) / 32, 1), "s", round(os.path.getsize(j["out"]) / 1e6, 2), "MB"); shutil.rmtree(os.path.join(COM, "output", "flexpack", name), ignore_errors=True); return
        time.sleep(1)
    print(name, "still working")
if __name__ == "__main__": start(*sys.argv[2:9]) if sys.argv[1] == "start" else wait(sys.argv[2])
