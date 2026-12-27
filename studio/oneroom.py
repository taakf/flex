"""One room for every photograph.  python oneroom.py OUTDIR id ...      (needs room1/room.json from fit.py)
room(w, h, line): the empty room, the same formula as in the app (stage/light.ts).  bake(id): her, cut out, with her own shadow and her own mirror image on the floor, in that room."""
import cv2, json, os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); SP = os.path.dirname(HERE); B = "G:/Flex 3D/studio/best"; FLOOR = .735; W, H = 1248, 1872
J = json.load(open(HERE + "/room.json")); WS, WC = np.float32(J["wall"][0]).reshape(-1, 4), np.float32(J["wall"][1])
SOFT = .0085
def wall(u, a): S = [np.ones_like(u)] + [np.exp(-((u - cx) / sx) ** 2 - ((a - cy) / sy) ** 2) for cx, cy, sx, sy in WS]; return sum(s[..., None] * c for s, c in zip(S, WC))
def floor(u, d):
    f = J["floor"]; l = f["light"]; x, s = f["lamp"]; m, z = f["mirror"]; g = np.exp(-((u - x) / s) ** 2); return (l[0] + l[1] * (1 - np.exp(-d / f["depth"])) + l[2] * g)[..., None] * np.float32(f["tone"]) + wall(u, d * 1.15) * (m * np.exp(-d / z))[..., None]
def step(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def room(w, h, line, zoom=1.):
    v, u = np.mgrid[0:h, 0:w].astype(np.float32); u = .5 + ((u + .5) / w - .5) * zoom; v = FLOOR + ((v + .5) / h - FLOOR) * zoom; a = line - v; t = step(-a, -SOFT, SOFT)[..., None]; return wall(u, np.maximum(a, 0)) * (1 - t) + floor(u, np.maximum(-a, 0)) * t
K = {e: v for e, v in json.load(open(HERE + "/all.json")).items()}
# what stays of a photograph's own room, because she uses it: a wall at her side, the lower half of a bed. Corners in a picture 500 x 750; and where the floor meets the wall behind her then
WALL = 48.
SIDE = {"reachback": ([(250, -300), (800, -300), (800, 737), (250, 480)], .640), "standsplit": ([(269, -300), (800, -300), (800, 854), (272, 447)], .596), "wallwalk": ([(354, -300), (800, -300), (800, 1235), (354, 455)], .604),
        "cheststandwall": ([(437, -300), (800, -300), (800, 1673), (425, 388)], .515), "forearmstand": ([(-300, -300), (137, -300), (150, 469), (-300, 836)], .624), "forearmscorpion": ([(-300, -300), (193, -300), (195, 470), (-300, 1041)], .625),
        "ploughbed": ([(293, 440), (355, 495), (560, 482), (560, 582), (363, 583), (300, 522)], None)}
# a thing of thin bars that no outline catches: its own floor stays between them, as bright as the room
FRAME = {"machine": [(15, 440), (200, 380), (300, 380), (480, 470), (440, 600), (180, 610), (80, 560)]}
# she sits on the floor, and the photograph has forgotten the dark right under her: middle, size, strength
SITS = {"knot": (.566, .738, .17, .022, .72)}
def patch(P, soft, z=1.):
    k = 4; P = (np.float32(P) - [250, FLOOR * 750]) * z + [250, FLOOR * 750]; M = np.zeros((H * 1, W * 1), np.uint8); q = np.zeros((750 * k, 500 * k), np.uint8); cv2.fillPoly(q, [np.int32(np.float32(P) * k)], 255); M = cv2.resize(q, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255; return cv2.GaussianBlur(M, (0, 0), soft)
def line_of(e):
    if e in SIDE and SIDE[e][1]: return SIDE[e][1]
    c = K[e]["contact"] or .66; own = (K[e]["line"][0] + K[e]["line"][2]) / 2
    return .58 if c >= .60 else .50 if c >= .54 else .43 if c >= .50 else .35 if c >= .38 else -.2
def own_line(e, I, m):
    """where the wall of the photograph meets its floor: left and right, None where it cannot be seen"""
    g = cv2.resize(I, (312, 468), interpolation=cv2.INTER_AREA) @ np.float32([.114, .587, .299]); M = cv2.dilate((cv2.resize(m, (312, 468), interpolation=cv2.INTER_AREA) > .04).astype(np.uint8), np.ones((15, 15), np.uint8)) > 0; O = []
    for x0, x1 in ((0, 60), (252, 312)):
        ok = (~M[:, x0:x1]).astype(np.float32); n = ok.sum(1); p = (g[:, x0:x1] * ok).sum(1) / np.maximum(n, 1); p[n < 12] = np.nan; q = np.full(468, np.nan)
        for y in range(100, 330):
            a, b = p[y - 6:y], p[y + 1:y + 7]
            if np.isfinite(a).all() and np.isfinite(b).all(): q[y] = np.log((a.mean() + 3) / (b.mean() + 3))
        O.append(float(np.nanargmax(q)) / 468 if np.isfinite(q).any() and np.nanmax(q) > .12 else None)
    return O
def fill(c, ok, sig=(3, 6, 12, 24, 48, 96, 192), wide=2.2):
    """the picture where it is ok, carried on into the rest: near first; wider sideways than up and down, so that lines stay lines"""
    small = .25; s = (int(c.shape[1] * small), int(c.shape[0] * small)); k = cv2.resize(ok.astype(np.float32), s, interpolation=cv2.INTER_AREA); d = cv2.resize(c * ok[..., None], s, interpolation=cv2.INTER_AREA); f = np.zeros_like(d); left = np.ones(k.shape, np.float32)
    for x in sig:
        x = x * small; a = cv2.GaussianBlur(k, (0, 0), sigmaX=x * wide, sigmaY=x); t = np.clip(a * 5, 0, 1) * left; f += cv2.GaussianBlur(d, (0, 0), sigmaX=x * wide, sigmaY=x) / np.maximum(a, 1e-5)[..., None] * t[..., None]; left -= t
    f += (d.sum((0, 1)) / max(k.sum(), 1)) * left[..., None]; return cv2.resize(f, (c.shape[1], c.shape[0]), interpolation=cv2.INTER_CUBIC)
def melt(add, dist, body):
    """her mirror image as a polished floor shows it: sharp where she touches it, softer the further away, and without the grain, the straight ends and the faint stains of the photograph"""
    out = (body == 0).astype(np.float32); add = np.clip(add - 1.6, 0, None) * (add / (add + 2.5)); S = []
    for s in (3.5, 9., 20.): n = cv2.GaussianBlur(out, (0, 0), sigmaX=s * 1.25, sigmaY=s) + 1e-3; a = add * (out if add.ndim == 2 else out[..., None]); q = cv2.GaussianBlur(a, (0, 0), sigmaX=s * 1.25, sigmaY=s); S.append(q / (n if add.ndim == 2 else n[..., None]))
    a, b = step(dist, 6, 34), step(dist, 34, 130)
    if add.ndim == 3: a, b = a[..., None], b[..., None]
    return (S[0] * (1 - a) + S[1] * a) * (1 - b) + S[2] * b
def bake(e, zoom=1., line=None, I=None, m=None):
    if I is None: I = cv2.imread(f"{B}/large/{e}.png")
    if m is None:
        sys.path[:0] = [SP + "/studio7"]; from maps import thing; m = thing(e, cv2.imread(f"{B}/matte/{e}.png", 0))
    I = I.astype(np.float32); m = m.astype(np.float32) / 255; line = line_of(e) if line is None else line; l, r = own_line(e, I, m); l, r = (l or r), (r or l)
    el = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n)); body = (m > .02).astype(np.uint8); near = cv2.dilate(body, el(9)) > 0
    P = fill(I, ~near, (3, 6, 12, 24, 48, 96, 192), 1.4)                                            # the wall and floor right beside her
    dist = cv2.distanceTransform(1 - body, cv2.DIST_L2, 5); below = np.maximum.accumulate(body, 0) > 0; reach = cv2.GaussianBlur(np.where(below, 230, 120).astype(np.float32), (0, 0), 60)
    N0 = np.where(near[..., None], P, I); y, x = np.mgrid[0:H, 0:W].astype(np.float32); own = ((l or -.2) + ((r or -.2) - (l or -.2)) * np.clip((x / W - .1) / .8, 0, 1)) * H
    # the floor as it would be without her: the one room with this photograph's own line and its own brightness, read where she is far away
    O = room(W, H, own / H) + 1.; g = fill(np.log((np.clip(I, 0, None) + 1.) / O), (dist > reach) & (np.abs(y - own) > 40), (24, 48, 96, 192, 384), 2.6); far = O * np.exp(np.clip(g, -1.2, 1.2)) - 1.
    here = (FLOOR + (line - FLOOR) / zoom) * H; on = step(y - own, 4, 30) * step(y - here, 2, 26) * (1 - step(dist, reach * .45, reach)); b = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
    dark = np.clip(b(N0, 2.) + 1.5, .5, None) / (b(far, 2.) + 1.5); shade = np.clip(dark.min(2), .25, 1); add = np.clip(b(N0, 2.5) - b(far, 2.5) - .8, 0, 60)
    # a mirror image hangs on her: a lone spot of light away from her is a leftover
    n, lab, st, _ = cv2.connectedComponentsWithStats((add.max(2) > 2.5).astype(np.uint8) if add.ndim == 3 else (add > 2.5).astype(np.uint8)); lone = np.zeros(m.shape, np.float32)
    for k in range(1, n):
        q = lab == k
        if st[k, 4] < 9000 and dist[q].min() > 14: lone[q] = 1
    lone = 1 - np.clip(cv2.GaussianBlur(cv2.dilate(lone, el(25)), (0, 0), 6) * 1.2, 0, 1); add = melt(add * (lone[..., None] if add.ndim == 3 else lone), dist, body)
    if e in SITS: cx, cy, rx, ry, k = SITS[e]; shade = shade * (1 - k * np.exp(-((x / W - cx) / rx) ** 2 - ((y / H - cy) / ry) ** 2))
    side = patch(SIDE[e][0], 2.2 if e in ("wallwalk", "forearmstand") else 1.) if e in SIDE else None; frame = patch(FRAME[e], 26) if e in FRAME else None; J2 = I.copy()
    if side is not None: line = FLOOR - (FLOOR - line) * zoom
    a = m[..., None]; edge = (a > .02) & (a < .985); F = np.where(edge, np.clip((I - (1 - a) * P) / np.maximum(a, .06), 0, 255), I); F = np.where(a > .3, F, np.minimum(F, b(I, 3) + 40))
    R = room(W, H, line, zoom); N = R * (1 - (1 - shade) * on)[..., None] + add * on[..., None]
    # the wall she uses is of the same room: as dark as the one behind her, or it is the first thing one sees
    if side is not None: q = side * (1 - m) > .9; l = np.percentile(J2.mean(2)[q], 85) if q.any() else WALL; N = N * (1 - side[..., None]) + J2 * min(1., WALL / l) * side[..., None]
    if frame is not None: frame = frame * step(y - here, 4, 40); N = N * (1 - frame[..., None]) + J2 * np.clip(R.mean(2) / np.maximum(b(far, 9).mean(2), 1), .5, 1.1)[..., None] * frame[..., None]
    return np.clip(F * a + N * (1 - a), 0, 255), R, m
def zoom_of(e, B=None):
    """how much smaller a tall one is drawn: her highest point stays clear of the line that says how far the session is"""
    top = K[e]["top"]; return round(min(1., (FLOOR - .222) / (FLOOR - top)), 3)
if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for e in sys.argv[2:]:
        z = zoom_of(e); o, R, m = bake(e, z); cv2.imwrite(f"{out}/{e}.png", (o + .5).astype(np.uint8)); l = line_of(e); l = FLOOR - (FLOOR - l) * z if e in SIDE and SIDE[e][1] else l; json.dump({"line": round(l, 3), **({"zoom": z} if z < 1 else {}), **({"whole": 1} if e in SIDE or e in FRAME else {})}, open(f"{out}/{e}.json", "w")); print(e, round(l, 3), z, flush=True)
