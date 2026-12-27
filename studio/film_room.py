"""A finished film in the one room: her as she is, her shadow and her mirror image carried over.  python film_room.py ID=FOLDER ... -> FOLDER/in3.mkv and mark.npz stays"""
import sys, os, subprocess, json, numpy as np, cv2; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import oneroom as o
def frames(p):
    c = cv2.VideoCapture(p)
    while True:
        ok, a = c.read()
        if not ok: break
        yield a
def calm(f, m, k):
    """no white edge: where the outermost skin is whitish and brighter than the skin right beside it, it takes the colour of that skin (a bright thread is left from cutting her out).
    Only for the films in EDGES: pale nails would lose their colour, too"""
    G = lambda x, s: cv2.GaussianBlur(x, (0, 0), s); E = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * round(r * k) + 1,) * 2)
    L = f.mean(2) + 1; pale = f.min(2) / (f.max(2) + 1); skin = G(((pale < .64) & (pale > .2) & (L > 45) & (m > .6)).astype(np.float32), .8)
    n = G(skin, 7 * k); C = np.dstack([G(f[..., i] * skin, 7 * k) for i in range(3)]) / (n[..., None] + 1e-4); Lc = C.mean(2) + 1; pc = C.min(2) / (C.max(2) + 1)
    # leg warmers are pale, too, but a large field of it
    field = G((pale > .66).astype(np.float32) * (L > 70), 5 * k); w = o.step(pale - pc, .07, .17) * o.step(L / Lc, .75, .95) * o.step(n, .05, .18) * (1 - o.step(field, .5, .72)) * (m > .2)
    w = G(cv2.dilate(w.astype(np.float32), E(1)), .9 * k)[..., None]; return f * (1 - w) + C * (np.minimum(L, Lc * 1.12) / Lc)[..., None] * w
EDGES = {"middlemid"}
# the film grew brighter or darker on its way: her light is kept as it is in the photograph, picture by picture
# dark thin lines the film model draws on her skin, like scratches: where they are (picture, share of width, share of height) and how far around it one looks
LINES = {"middlelow": ([(0, .291, .5565), (30, .289, .5605), (60, .287, .5695), (90, .279, .5825), (115, .271, .5970), (135, .268, .5985), (152, .271, .5960)], .024),
         "legtoshoulder": ([(0, .690, .545), (30, .717, .523), (36, .723, .517), (42, .735, .510), (50, .745, .503), (65, .762, .485), (75, .775, .471, .028), (85, .780, .461, .023), (95, .780, .456, .020), (105, .782, .444, .017), (120, .785, .432, .016), (152, .784, .437, .016)], .032)}
def lines(a, where, i):
    path, r = where; h, w = a.shape[:2]; n = [q[0] for q in path]; x, y = np.interp(i, n, [q[1] for q in path]) * w, np.interp(i, n, [q[2] for q in path]) * h; r = np.interp(i, n, [(*q, r)[3] for q in path]) * w
    x0, x1, y0, y1 = int(x - 1.6 * r), int(x + 1.6 * r), int(y - 1.6 * r), int(y + 1.6 * r); c = a[y0:y1, x0:x1].astype(np.float32); k = max(5, round(w / 720 * 11) | 1); el = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    # without them: every thin dark thing closed, then smoothed; the shape of the leg itself is wider and stays
    full = cv2.GaussianBlur(cv2.morphologyEx(cv2.GaussianBlur(c, (0, 0), .8 * w / 720), cv2.MORPH_CLOSE, el), (0, 0), 1.6 * w / 720); d = full.mean(2) - cv2.GaussianBlur(c, (0, 0), .6 * w / 720).mean(2)
    Y, X = np.mgrid[0:c.shape[0], 0:c.shape[1]]; near = np.clip((1.25 - np.hypot(X + x0 - x, Y + y0 - y) / r) / .35, 0, 1); q = np.clip((d - 5) / 9, 0, 1); q = cv2.GaussianBlur(cv2.dilate(q.astype(np.float32), np.ones((3, 3), np.uint8)), (0, 0), 1.2 * w / 720) * near
    out = a.copy(); out[y0:y1, x0:x1] = np.clip(c + (full - c) * np.clip(q * 1.25, 0, 1)[..., None], 0, 255).astype(np.uint8); return out
# a pale scrap right at her edge, in front of the wall: where it is (picture, share of width, share of height), how far around it, and the last picture that has it
GONE = {"bridgelong": ([(0, .2510, .5214), (15, .2545, .5220), (30, .2700, .5240), (45, .2870, .5267), (55, .3015, .5313), (65, .3200, .5386), (75, .3405, .5465)], .030, 84),
        "legtoshoulder": ([(0, .677, .434), (30, .681, .431), (36, .687, .426), (42, .694, .421, .020), (50, .703, .4125, .011), (65, .714, .400, .011), (75, .7255, .3885, .011), (85, .738, .378, .011)], .024, 86, .52)}
def gone(f, m, old, where, i):
    path, r, last, blue = (*where, .70)[:4]
    if i > last: return f, m
    h, w = f.shape[:2]; n = [q[0] for q in path]; x, y = np.interp(i, n, [q[1] for q in path]) * w, np.interp(i, n, [q[2] for q in path]) * h; r = np.interp(i, n, [(*q, r)[3] for q in path]) * w; k = w / 720
    x0, x1, y0, y1 = int(x - 1.5 * r), int(x + 1.5 * r), int(y - 1.5 * r), int(y + 1.5 * r); c = f[y0:y1, x0:x1]; o_ = old[y0:y1, x0:x1]; Y, X = np.mgrid[0:c.shape[0], 0:c.shape[1]]
    # skin is much redder than blue; cloth is not. Beside her edge everything up to the wall goes with it
    b = ((c[..., 0] > blue * c[..., 2]) & (c[..., 2] > 1.12 * o_[..., 2] + 4) & (np.hypot(X + x0 - x, Y + y0 - y) < r)).astype(np.uint8); b = cv2.morphologyEx(b, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (max(3, round(5 * k) | 1),) * 2))
    s = cv2.GaussianBlur(cv2.dilate(b, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (max(3, round(5 * k) | 1),) * 2)).astype(np.float32), (0, 0), .8 * k); f, m = f.copy(), m.copy()
    f[y0:y1, x0:x1] = c * (1 - s[..., None]) + o_ * s[..., None]; m[y0:y1, x0:x1] *= 1 - s; return f, m
# something of her that is seen only as specks at the end (fingertips under a leg): the area, and between which pictures it goes
HIDE = {"splitlow": ([(.575, .6838), (.590, .6844), (.610, .6856), (.622, .6863), (.640, .6885), (.655, .6905), (.655, .720), (.575, .720)], 122, 136)}
def hide(f, m, old, where, i):
    poly, i0, i1 = where; g = float(np.clip((i - i0) / (i1 - i0), 0, 1))
    if not g: return f, m
    h, w = f.shape[:2]; a = np.zeros((h * 4, w * 4), np.uint8); cv2.fillPoly(a, [np.int32([(x * w * 4, y * h * 4) for x, y in poly])], 255); a = cv2.GaussianBlur(cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255, (0, 0), .7) * g
    return f * (1 - a[..., None]) + old * a[..., None], m * (1 - a)
# a strand from the far side that stays under her chin after she has sat up: the tip of her nose (picture, share of width, share of height); it goes within the first two pictures named
WISP = {"splitlow": ([(60, .6687, .4755), (68, .6547, .4686), (76, .6430, .4616), (84, .6286, .4532), (92, .6160, .4502), (102, .6020, .4482), (112, .5920, .4455), (122, .5826, .4457), (132, .5792, .4443), (152, .5780, .4449)], 72, 84)}
def wisp(f, m, old, where, i):
    path, i0, i1 = where; gone_ = float(np.clip((i - i0) / (i1 - i0), 0, 1))
    if not gone_: return f, m
    h, w = f.shape[:2]; k = w / 720; n = [q[0] for q in path]; x, y = np.interp(i, n, [q[1] for q in path]) * w, np.interp(i, n, [q[2] for q in path]) * h
    x0, x1, y0, y1 = int(x - .110 * w), int(x + .030 * w), int(y - .050 * h), int(y + .050 * h); c = f[y0:y1, x0:x1]; o_ = old[y0:y1, x0:x1]; E = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * round(r * k) + 1,) * 2)
    # her face: all skin in one piece, with lips and shadows inside it
    s = (c[..., 2] > 112).astype(np.uint8); s = cv2.morphologyEx(s, cv2.MORPH_OPEN, E(1.5)); u, L, st, _ = cv2.connectedComponentsWithStats(s); s = (L == 1 + int(np.argmax(st[1:, 4]))).astype(np.uint8); s = cv2.morphologyEx(s, cv2.MORPH_CLOSE, E(4)); C, _ = cv2.findContours(s, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); s = cv2.drawContours(np.zeros_like(s), C, -1, 1, -1)
    Y, X = np.mgrid[0:c.shape[0], 0:c.shape[1]]; X = (X + x0 - x) / w; Y = (Y + y0 - y) / h; near = np.clip((X + .042) / .006, 0, 1) * np.clip((Y + .004) / .004, 0, 1) * np.clip((.042 - Y) / .004, 0, 1)
    q = cv2.GaussianBlur(1 - cv2.dilate(s, E(1)).astype(np.float32), (0, 0), .7 * k) * near * gone_; f, m = f.copy(), m.copy(); f[y0:y1, x0:x1] = c * (1 - q[..., None]) + o_ * q[..., None]; m[y0:y1, x0:x1] *= 1 - q; return f, m
# little pale flecks the film model leaves on dark cloth or beside her: a box (shares of the picture) in which every small bright thing that does not touch the edge of the box is painted over
FLECKS = {"lizardunder": (.61, .455, .77, .535)}
def flecks(a, box):
    h, w = a.shape[:2]; x0, y0, x1, y1 = [int(v * s) for v, s in zip(box, (w, h, w, h))]; c = a[y0:y1, x0:x1].copy(); g = cv2.cvtColor(c, cv2.COLOR_BGR2GRAY).astype(np.float32); hot = ((g - cv2.medianBlur(c, 31).max(2).astype(np.float32)) > 26) | (g > 120)
    n, lab, st, _ = cv2.connectedComponentsWithStats(hot.astype(np.uint8), connectivity=8); m = np.zeros(g.shape, np.uint8)
    for i in range(1, n):
        x, y, ww, hh, area = st[i]
        if x > 0 and y > 0 and x + ww < c.shape[1] and y + hh < c.shape[0] and area < w * h * 3e-4: m[lab == i] = 255
    if m.any(): a = a.copy(); a[y0:y1, x0:x1] = cv2.inpaint(c, cv2.dilate(m, np.ones((7, 7), np.uint8)), 5, cv2.INPAINT_TELEA)
    return a
# a folded towel that lies still from the first picture to the last: a rough outline (shares of the picture); everything pale in it is kept like herself
THINGS = {"oversplitback": [(.060, .662), (.120, .643), (.215, .640), (.275, .660), (.268, .684), (.160, .694), (.066, .682)]}
SEEN = {"oversplitback": [(0.0728, 0.6746), (0.0867, 0.6635), (0.1228, 0.6539), (0.1589, 0.6456), (0.2158, 0.6539), (0.2506, 0.6649), (0.2582, 0.6718), (0.2561, 0.6773), (0.1867, 0.6939), (0.1394, 0.6856), (0.0783, 0.6819)]}
def thing(e, f):
    h, w = f.shape[:2]; a = np.zeros((h, w), np.uint8); cv2.fillPoly(a, [np.int32([(x * w, y * h) for x, y in THINGS[e]])], 255); L = cv2.GaussianBlur(f.mean(2), (0, 0), 1.); k = max(3, round(w / 720 * 9) | 1)
    b = ((L > np.median(L[(a > 0)]) * .42) & (a > 0)).astype(np.uint8); b = cv2.morphologyEx(b, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))); n, lab, st, _ = cv2.connectedComponentsWithStats(b); b = (lab == 1 + np.argmax(st[1:, 4])).astype(np.float32); return cv2.GaussianBlur(b, (0, 0), 1.1 * w / 720)
EVEN = {"pancake", "cradlelying", "tortoiseclasp", "foottoface", "lyingpike", "middlehalf", "roundsit", "lyingcurl"}
def skin_of(f, m): y = cv2.cvtColor(f.astype(np.uint8), cv2.COLOR_BGR2YCrCb); return (m > .8) & (y[..., 1] > 138) & (y[..., 0] > 50)
def even(d, M):
    """for every picture the factors (blue, green, red) that bring her skin back to the last one"""
    S = []
    for i, a in enumerate(frames(d + "/in2.mkv")):
        b = cv2.resize(a, (360, round(360 * a.shape[0] / a.shape[1])), interpolation=cv2.INTER_AREA); m = cv2.resize(M[min(i, len(M) - 1)], b.shape[1::-1], interpolation=cv2.INTER_AREA).astype(np.float32) / 255; S.append(np.log(b[skin_of(b, m)].astype(np.float64).mean(0)))
    S = np.array(S); g = S[-1] - S; n = 6; P = np.concatenate([2 * g[:1] - g[n:0:-1], g, -g[-2:-n - 2:-1]]); w = np.exp(-.5 * (np.arange(-n, n + 1) / 3) ** 2); w /= w.sum(); g = np.stack([np.convolve(P[:, c], w, "valid") for c in range(3)], 1); g[-1] = 0; print("light evened, first picture by", np.exp(g[0]).round(2).tolist(), flush=True); return np.exp(g).astype(np.float32)
# a bed or sofa edge that stands still: its corners as shares of the photograph (the same as THING in studio7/maps.py)
BEDS = {"bridgeup": [(0, .4286), (.300, .4284), (.584, .4278), (.594, .4305), (.6105, .4510), (.6250, .4700), (.6283, .4800), (.6288, .5000), (.6262, .7150), (.6250, .7300), (.6215, .7368), (.6000, .7370), (0, .7362)],
        "chestedge": [(0, .573), (.118, .5468), (.5825, .5535), (.5845, .720), (.527, .7955), (0, .782)]}
# and of these its upper side, where she throws a shadow
UPON = {"bridgeup": [(0, .4286), (.584, .4278), (.608, .4600), (0, .4590)], "chestedge": [(0, .573), (.118, .5468), (.5825, .5535), (.525, .586), (0, .579)]}
def bed(e, w, h, of=None): a = np.zeros((h * 4, w * 4), np.uint8); cv2.fillPoly(a, [np.int32([(x * w * 4, y * h * 4) for x, y in (of or BEDS)[e]])], 255); return cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
def empty(e, new, m, w, h):
    """the photograph without her: the empty bed (studio/plates, the same bed photographed with nobody on it, in the light of the photograph) and behind the rest of her the room.
    Returns that, and the photograph with only herself taken out: with her shadow on the bed as it is there"""
    p = cv2.resize(cv2.imread(f"G:/Flex 3D/studio/oneroom/{e}.png"), (w, h), interpolation=cv2.INTER_AREA).astype(np.float32); q = cv2.resize(cv2.imread(f"G:/Flex 3D/studio/plates/{e}.png"), (w, h), interpolation=cv2.INTER_AREA).astype(np.float32); k = w / 720; b = bed(e, w, h)
    E = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * round(r * k) + 1,) * 2); G = lambda x, s: cv2.GaussianBlur(x, (0, 0), s * k)
    ok = ((cv2.dilate((m > .06).astype(np.uint8), E(14)) == 0) & (cv2.erode(b, E(3)) > .95)).astype(np.float32); f, n = np.zeros_like(p), np.zeros((h, w), np.float32)
    for s in (12, 30, 80, 200): u = G(ok, s); r = np.dstack([G(p[..., c] * ok, s) / (G(q[..., c] * ok, s) + 1e-3) for c in range(3)]); t = np.clip(u * 6, 0, 1) * (1 - n); f += r * t[..., None]; n += t
    q = q * np.clip(f / np.maximum(n, 1e-3)[..., None], .6, 1.6); clean = new * (1 - b[..., None]) + q * b[..., None]
    a = G(cv2.dilate((m > .5).astype(np.uint8), E(.6)).astype(np.float32), .6)[..., None]; s = G((m > .5).astype(np.float32), 1.8); return clean, p * (1 - a) + clean * (1 - .60 * o.step(s, .15, .70) * b)[..., None] * a
def melt(glow, dist, k):
    """her mirror image in a film, as in the photographs (melt in oneroom.py): sharp at her, softer the further away, no grain and no stains"""
    out = (dist > 0).astype(np.float32); glow = np.clip(glow - 1.6, 0, None) * (glow / (glow + 2.5)) * out[..., None]; h, w = out.shape; S = []
    for s, z in ((2., 1), (5.2, 2), (11.5, 4)):                                       # wide ones on a smaller picture: the same, and quick
        a, n = (glow, out) if z == 1 else (cv2.resize(x, (w // z, h // z), interpolation=cv2.INTER_AREA) for x in (glow, out)); q = cv2.GaussianBlur(a, (0, 0), sigmaX=s * 1.25 * k / z, sigmaY=s * k / z) / (cv2.GaussianBlur(n, (0, 0), sigmaX=s * 1.25 * k / z, sigmaY=s * k / z) + 1e-3)[..., None]; S.append(q if z == 1 else cv2.resize(q, (w, h), interpolation=cv2.INTER_CUBIC))
    a, b = o.step(dist, 3.5, 20)[..., None], o.step(dist, 20, 75)[..., None]; return np.clip((S[0] * (1 - a) + S[1] * a) * (1 - b) + S[2] * b, 0, None)
def even_shadow(q, dist, ground, k):
    """her shadow in a film: sharp at her, and further away one soft shadow without single dark spots"""
    a = np.clip(cv2.GaussianBlur(q, (0, 0), 1.), .15, 1); h, w = dist.shape; out = (dist > 0).astype(np.float32); s = cv2.resize(np.clip(q, .15, 1) * out[..., None], (w // 4, h // 4), interpolation=cv2.INTER_AREA); n = cv2.resize(out, (w // 4, h // 4), interpolation=cv2.INTER_AREA)
    s = cv2.GaussianBlur(s, (0, 0), 3.2 * k) / (cv2.GaussianBlur(n, (0, 0), 3.2 * k) + 1e-3)[..., None]; s = cv2.resize(s, (w, h), interpolation=cv2.INTER_CUBIC); s = np.minimum(s, 1); b = (o.step(dist, 4, 18) * ground)[..., None]; return a * (1 - b) + s * b
# a pale leg warmer close above the floor leaves a white patch there that the photograph does not have: how much of her mirror image stays
DRY = {"roundsit": .12, "lyingcurl": .3}
def one(e, d):
    M = np.load(d + "/mark.npz")["m"]; old = None; out = None; z = o.zoom_of(e); l = o.line_of(e); n = 0; last = cv2.imread(f"G:/Flex 3D/studio/oneroom/{e}.png"); fair = even(d, M) if e in EVEN else None
    for i, a in enumerate(frames(d + "/in2.mkv")):
        h, w = a.shape[:2]
        if e in FLECKS: a = flecks(a, FLECKS[e])
        if e in LINES: a = lines(a, LINES[e], i)
        if old is None:
            old = cv2.imread(f"{d}/room_{w}.png").astype(np.float32); new = cv2.resize(o.room(1248, 1872, l, z), (w, h), interpolation=cv2.INTER_AREA).astype(np.float32); out = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}", "-r", "32", "-i", "-", "-c:v", "ffv1", "-level", "3", "-g", "1", "-pix_fmt", "bgr0", d + "/in3.mkv"], stdin=subprocess.PIPE)
            # on the wall nothing is carried over but the last thread of her; on the floor her shadow and her mirror image, as far as they reach
            ground = o.step(np.mgrid[0:h, 0:w][0].astype(np.float32) - (o.FLOOR + (l - o.FLOOR) / z) * h, 0, 14); k = w / 720
        f = a.astype(np.float32); m = cv2.resize(M[min(i, len(M) - 1)], (w, h), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255
        if e in GONE: f, m = gone(f, m, old, GONE[e], i)
        if e in WISP: f, m = wisp(f, m, old, WISP[e], i)
        if e in HIDE: f, m = hide(f, m, old, HIDE[e], i)
        if e in THINGS:
            # the towel keeps the light it has in the photograph, too, or it would jump when she begins to move
            if n == 0: still_ = thing(e, f); there = cv2.resize(last, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32); hers = cv2.dilate((cv2.resize(M[0], (w, h)) > 40).astype(np.uint8), np.ones((9, 9), np.uint8))
            free = still_ * (1 - np.clip(m * 1.4, 0, 1)); look = (still_ > .95) & (hers == 0) & (cv2.dilate((m > .1).astype(np.uint8), np.ones((9, 9), np.uint8)) == 0)
            if look.sum() > 200: fit = there[look].mean(0) / f[look].mean(0)
            if n == len(M) - 1: fit = np.ones(3)
            # what the photograph shows of the towel is the photograph's own towel in every picture (SEEN); only what her leg hides there comes from the film
            if n == 0: a_ = np.zeros((h * 4, w * 4), np.uint8); cv2.fillPoly(a_, [np.int32([(x * w * 4, y * h * 4) for x, y in SEEN[e]])], 255); own = cv2.GaussianBlur(cv2.resize(a_, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255, (0, 0), 1.3 * k)[..., None]
            f = f * (1 + free[..., None] * (fit - 1)); f = f * (1 - own) + there * own; m = np.maximum(m, np.maximum(still_, own[..., 0]))
        dist = cv2.distanceTransform((m < .35).astype(np.uint8), cv2.DIST_L2, 5) / k; keep = np.maximum(1 - o.step(dist, 3, 13), ground * (1 - o.step(dist, 120, 210)))[..., None]; shine = np.maximum(1 - o.step(dist, 2, 8), ground * (1 - o.step(dist, 30, 120)))[..., None]; s_ = calm(f, m, k) if e in EDGES else f
        if fair is not None: c = fair[i]; sk = cv2.GaussianBlur(skin_of(a, m).astype(np.float32), (0, 0), 2.2 * k)[..., None]; s_ = s_ * (c.mean() * (1 - sk) + c * sk)
        m = o.step(m, .35, .8)[..., None]; q = (f + 2) / (old + 2); g = f - old
        if e in BEDS:
            now = cv2.resize(M[min(i, len(M) - 1)], (w, h), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255
            if n == 0: end = cv2.resize(M[-1], (w, h), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255; clean, still = empty(e, new, end, w, h); upon = bed(e, w, h, UPON)
            # where she lies as in the photograph its own shadow stays; where she still moves a soft one goes along with her
            c = 1 - np.clip(cv2.GaussianBlur(np.abs(now - end), (0, 0), 8 * k) * 9 - .25, 0, 1)[..., None]; low = cv2.GaussianBlur(np.roll((now > .5).astype(np.float32), round(3 * k), 0), (0, 0), 4 * k); shade_ = (1 - .36 * o.step(low, .05, .95) * upon) * (1 - .50 * o.step(cv2.GaussianBlur((now > .5).astype(np.float32), (0, 0), 1.8 * k), .15, .70) * upon)
            r = s_ * m + (still * c + clean * shade_[..., None] * (1 - c)) * (1 - m); out.stdin.write(np.clip(r + .5, 0, 255).astype(np.uint8).tobytes()); n += 1; continue
        far = o.step(cv2.GaussianBlur(np.abs(g).max(2), (0, 0), 1.6), 3., 8.)[..., None]; dark = 1 + (even_shadow(q, dist, ground, k) - 1) * np.maximum(far * keep, o.step(dist, 4, 14)[..., None] * ground[..., None] * keep); glow = np.clip(g, 0, None) * (q > 1) * far * shine; u = ground[..., None]; glow = glow * (1 - u) + melt(glow, dist, k) * u * DRY.get(e, 1.); b = new * dark + glow; r = s_ * m + b * (1 - m); out.stdin.write(np.clip(r + .5, 0, 255).astype(np.uint8).tobytes()); n += 1
    out.stdin.close(); out.wait(); s = cv2.resize(last, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32); print(e, n, "pictures; last one and the photograph differ by", round(float(np.abs(r - s).mean()), 2), flush=True)
if __name__ == "__main__":
    for a in sys.argv[1:]: e, d = a.split("=", 1); one(e, d)
