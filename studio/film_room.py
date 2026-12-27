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
EVEN = {"cradlelying"}
def skin_of(f, m): y = cv2.cvtColor(f.astype(np.uint8), cv2.COLOR_BGR2YCrCb); return (m > .8) & (y[..., 1] > 138) & (y[..., 0] > 50)
def even(d, M):
    """for every picture the factors (blue, green, red) that bring her skin back to the last one"""
    S = []
    for i, a in enumerate(frames(d + "/in2.mkv")):
        b = cv2.resize(a, (360, round(360 * a.shape[0] / a.shape[1])), interpolation=cv2.INTER_AREA); m = cv2.resize(M[min(i, len(M) - 1)], b.shape[1::-1], interpolation=cv2.INTER_AREA).astype(np.float32) / 255; S.append(np.log(b[skin_of(b, m)].astype(np.float64).mean(0)))
    S = np.array(S); g = S[-1] - S; n = 6; P = np.concatenate([2 * g[:1] - g[n:0:-1], g, -g[-2:-n - 2:-1]]); w = np.exp(-.5 * (np.arange(-n, n + 1) / 3) ** 2); w /= w.sum(); g = np.stack([np.convolve(P[:, c], w, "valid") for c in range(3)], 1); g[-1] = 0; print("light evened, first picture by", np.exp(g[0]).round(2).tolist(), flush=True); return np.exp(g).astype(np.float32)
# a bed or sofa edge that stands still: its corners as shares of the photograph (the same as THING in studio7/maps.py)
BEDS = {"chestedge": [(0, .548), (.10, .545), (.53, .545), (.59, .572), (.59, .74), (.527, .80), (0, .787)]}
def bed(e, w, h): a = np.zeros((h, w), np.float32); cv2.fillPoly(a, [np.int32([(x * w, y * h) for x, y in BEDS[e]])], 1., cv2.LINE_AA); return a
def empty(e, new, m, w, h):
    """the photograph without her: the bed goes on where she lies on it, and behind the rest of her is the room"""
    p = cv2.resize(cv2.imread(f"G:/Flex 3D/studio/oneroom/{e}.png"), (w, h), interpolation=cv2.INTER_AREA); k = w / 720; g = cv2.dilate((m > .12).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * round(9 * k) + 1,) * 2)); b = bed(e, w, h)
    ys, xs = np.nonzero(b > .5); y0, y1, x0, x1 = max(ys.min() - 4, 0), ys.max() + 5, max(xs.min() - 4, 0), xs.max() + 5; q = p.copy(); q[y0:y1, x0:x1] = cv2.inpaint(p[y0:y1, x0:x1], ((g > 0) | (cv2.erode(b, np.ones((3, 3))) < .5)).astype(np.uint8)[y0:y1, x0:x1], 6 * k, cv2.INPAINT_TELEA); q = q.astype(np.float32); q = np.where(((g > 0) & (b > .5))[..., None], cv2.GaussianBlur(q, (0, 0), 1.5 * k), p.astype(np.float32))
    a = cv2.GaussianBlur((g * (b <= .5)).astype(np.float32), (0, 0), 3 * k) * (1 - cv2.GaussianBlur(b, (0, 0), .7)); a = np.clip(a * 1.15, 0, 1)[..., None]; return q * (1 - a) + new * a
def melt(glow, dist, k):
    """her mirror image in a film, as in the photographs (melt in oneroom.py): sharp at her, softer the further away, no grain and no stains"""
    out = (dist > 0).astype(np.float32); glow = np.clip(glow - 1.6, 0, None) * (glow / (glow + 2.5)) * out[..., None]; h, w = out.shape; S = []
    for s, z in ((2., 1), (5.2, 2), (11.5, 4)):                                       # wide ones on a smaller picture: the same, and quick
        a, n = (glow, out) if z == 1 else (cv2.resize(x, (w // z, h // z), interpolation=cv2.INTER_AREA) for x in (glow, out)); q = cv2.GaussianBlur(a, (0, 0), sigmaX=s * 1.25 * k / z, sigmaY=s * k / z) / (cv2.GaussianBlur(n, (0, 0), sigmaX=s * 1.25 * k / z, sigmaY=s * k / z) + 1e-3)[..., None]; S.append(q if z == 1 else cv2.resize(q, (w, h), interpolation=cv2.INTER_CUBIC))
    a, b = o.step(dist, 3.5, 20)[..., None], o.step(dist, 20, 75)[..., None]; return np.clip((S[0] * (1 - a) + S[1] * a) * (1 - b) + S[2] * b, 0, None)
def one(e, d):
    M = np.load(d + "/mark.npz")["m"]; old = None; out = None; z = o.zoom_of(e); l = o.line_of(e); n = 0; last = cv2.imread(f"G:/Flex 3D/studio/oneroom/{e}.png"); fair = even(d, M) if e in EVEN else None
    for i, a in enumerate(frames(d + "/in2.mkv")):
        h, w = a.shape[:2]
        if old is None:
            old = cv2.imread(f"{d}/room_{w}.png").astype(np.float32); new = cv2.resize(o.room(1248, 1872, l, z), (w, h), interpolation=cv2.INTER_AREA).astype(np.float32); out = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}", "-r", "32", "-i", "-", "-c:v", "ffv1", "-level", "3", "-g", "1", "-pix_fmt", "bgr0", d + "/in3.mkv"], stdin=subprocess.PIPE)
            # on the wall nothing is carried over but the last thread of her; on the floor her shadow and her mirror image, as far as they reach
            ground = o.step(np.mgrid[0:h, 0:w][0].astype(np.float32) - (o.FLOOR + (l - o.FLOOR) / z) * h, 0, 14); k = w / 720
        f = a.astype(np.float32); m = cv2.resize(M[min(i, len(M) - 1)], (w, h), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255; dist = cv2.distanceTransform((m < .35).astype(np.uint8), cv2.DIST_L2, 5) / k; keep = np.maximum(1 - o.step(dist, 3, 13), ground * (1 - o.step(dist, 120, 210)))[..., None]; shine = np.maximum(1 - o.step(dist, 2, 8), ground * (1 - o.step(dist, 30, 120)))[..., None]; s_ = calm(f, m, k) if e in EDGES else f
        if fair is not None: c = fair[i]; sk = cv2.GaussianBlur(skin_of(a, m).astype(np.float32), (0, 0), 2.2 * k)[..., None]; s_ = s_ * (c.mean() * (1 - sk) + c * sk)
        m = o.step(m, .35, .8)[..., None]; q = (f + 2) / (old + 2); g = f - old
        if e in BEDS:
            if n == 0: still = empty(e, new, cv2.resize(M[-1], (w, h), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255, w, h)
            r = s_ * m + still * (1 - m); out.stdin.write(np.clip(r + .5, 0, 255).astype(np.uint8).tobytes()); n += 1; continue
        far = o.step(cv2.GaussianBlur(np.abs(g).max(2), (0, 0), 1.6), 3., 8.)[..., None]; dark = 1 + (np.clip(cv2.GaussianBlur(q, (0, 0), 1.), .15, 1) - 1) * far * keep; glow = np.clip(g, 0, None) * (q > 1) * far * shine; u = ground[..., None]; glow = glow * (1 - u) + melt(glow, dist, k) * u; b = new * dark + glow; r = s_ * m + b * (1 - m); out.stdin.write(np.clip(r + .5, 0, 255).astype(np.uint8).tobytes()); n += 1
    out.stdin.close(); out.wait(); s = cv2.resize(last, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32); print(e, n, "pictures; last one and the photograph differ by", round(float(np.abs(r - s).mean()), 2), flush=True)
if __name__ == "__main__":
    for a in sys.argv[1:]: e, d = a.split("=", 1); one(e, d)
