"""The light that travels with her: where the muscle of the photograph lies in every picture of the film.
The 3D figure knows it for every moment of the way (way3d.py). Only where her outline does not fit the figure, every point of her is followed back from the last picture, which is the photograph (optical flow), and its two maps go along.
python glow.py ROOT ID ... [--look OUT.jpg]      ROOT/ID/in3.mkv + mark.npz + studio/s3/ID_maps.png -> ROOT/ID/glow.npz (m, w: pictures x 272 x 180); join.py puts them into the strip below the film"""
import sys, os, time, numpy as np, cv2; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
W, H, EVERY = 360, 544, 6; w4, h4 = 180, 272
def read(p):
    c = cv2.VideoCapture(p); L = []
    while True:
        ok, a = c.read()
        if not ok: break
        L.append(a)
    return L
def spread(f, m, s):
    """the movement of her, smooth, and carried on a little way past her edge"""
    k = cv2.GaussianBlur(m, (0, 0), s) + 1e-4; return np.dstack([cv2.GaussianBlur(f[..., i] * m, (0, 0), s) / k for i in (0, 1)])
_S = None
def parts(a):
    """what lies in front there: hair, arms (0..1)"""
    global _S; import torch
    if _S is None:
        from transformers import SegformerForSemanticSegmentation
        torch.set_num_threads(int(os.environ.get("THREADS", "6"))); _S = SegformerForSemanticSegmentation.from_pretrained(r"G:\Flex 3D\models\seg_clothes").eval(); from seen import card; _S = _S.to(card())
    b = cv2.resize(np.clip(a.astype(np.float32) * 1.6, 0, 255), (416, 640), interpolation=cv2.INTER_AREA)[..., ::-1] / 255
    x = torch.tensor(((b - [.485, .456, .406]) / [.229, .224, .225]).astype(np.float32)).permute(2, 0, 1)[None]
    with torch.no_grad(): q = _S(x.to(_S.device)).logits.softmax(1)[0].cpu().numpy()
    return np.stack([cv2.resize(z, (W, H), interpolation=cv2.INTER_CUBIC) for z in (q[2], q[14] + q[15])])
def ramp(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def whole(o):
    """what broke off on the way and lies somewhere else on her goes out"""
    n, l, s, _ = cv2.connectedComponentsWithStats((o[0] > .12).astype(np.uint8), connectivity=8)
    if n < 3: return o
    u = np.bincount(l.ravel(), o[0].ravel(), n); u[0] = 0; k = u >= u.max() * .16; k[0] = True
    if k.all(): return o
    bad = cv2.GaussianBlur(cv2.dilate((~k[l]).astype(np.float32), np.ones((9, 9))), (0, 0), 2.5); return [z * (1 - np.clip(bad, 0, 1)) for z in o]
def main(root, e, pic=None):
    t0 = time.time(); d = f"{root}/{e}/"; L = read(d + "in3.mkv"); n = len(L); M = np.load(d + "mark.npz")["m"].astype(np.float32) / 255; P = cv2.imread(f"G:/Flex 3D/studio/s3/{pic or e}_maps.png", 0).astype(np.float32) / 255
    mus, wide = (cv2.resize(P[:468, a:a + 312], (W, H), interpolation=cv2.INTER_AREA) for a in (624, 936))
    G = []
    for i, a in enumerate(L):
        g = cv2.cvtColor(cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY); G.append(cv2.createCLAHE(3., (6, 6)).apply(g))          # her shape shows in the shadows, too
    HER = [cv2.resize(M[min(i, len(M) - 1)], (W, H), interpolation=cv2.INTER_LINEAR) for i in range(n)]
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); dis.setFinestScale(1); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); D = np.zeros((H, W, 2), np.float32); key = n - 1; KD = D; out = [None] * n
    # the light is on her leg, not on the hair or the arm that passes in front of it. Where an arm is lit in the photograph (or a thigh is taken for one), arms stay as they are
    at = sorted({*range(0, n, EVERY), n - 1}); Q = np.stack([parts(L[i]) for i in at]); Q = ramp(Q, .3, .65); arm = float((mus * Q[-1, 1]).sum() / max(mus.sum(), 1)) > .2
    def free(i):
        k = int(np.searchsorted(at, i)); a, b = at[max(k - 1, 0)], at[k]; f = 1 if a == b else (i - a) / (b - a); q = Q[max(k - 1, 0)] * (1 - f) + Q[k] * f; return 1 - q[0], q[1]
    exact = None
    try:
        import way3d; r, q = way3d.lights(e, HER, at); fits = float(q.mean())
        if q.min() > .62 and fits > .76: exact = r
    except Exception as x: fits = str(x)[:90]
    if exact:
        for i in range(n):
            k = int(np.searchsorted(at, i)); a, b = at[max(k - 1, 0)], at[k]; f = 1 if a == b else (i - a) / (b - a); z = np.clip((i - (n - 1 - 16)) / 16, 0, 1); F, q_ = free(i); F = F * (1 - q_ * np.maximum(exact[a][2], exact[b][2]) * (1 - z))
            o = [((exact[a][j] * (1 - f) + exact[b][j] * f) * (1 - z) + p * z) * F * HER[i] for j, p in ((0, mus), (1, wide))]; out[i] = [cv2.resize(x, (w4, h4), interpolation=cv2.INTER_AREA) for x in o]
    for i in range(n - 1, -1, -1) if not exact else ():
        if i < key:
            f = dis.calc(G[i], G[key], None); f = spread(f, HER[i], 3.); x, y = xx + f[..., 0], yy + f[..., 1]; D = f + cv2.remap(KD, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        if i % EVERY == 0 or i == n - 1: key, KD = i, spread(D, HER[i], 2.) if i < n - 1 else D
        x, y = xx + D[..., 0], yy + D[..., 1]; F, q_ = free(i); F = F * (1 if arm else 1 - q_); o = [cv2.remap(z, x, y, cv2.INTER_LINEAR, borderValue=0) * HER[i] * F for z in (mus, wide)]; o = whole(o); out[i] = [cv2.resize(z, (w4, h4), interpolation=cv2.INTER_AREA) for z in o]
    A = np.array(out, np.float32); A[1:-1] = (A[:-2] + 2 * A[1:-1] + A[2:]) / 4; A = np.clip(A * 255 + .5, 0, 255).astype(np.uint8); np.savez_compressed(d + "glow.npz", m=A[:, 0], w=A[:, 1])
    s = A[:, 0].astype(np.float32).sum((1, 2)); print(e, n, "pictures", round(time.time() - t0), "s | light at the start", round(float(s[0] / s[-1]), 2), "of the end", "| arms left alone" if arm else "", "| from the 3D figure, fits" if exact else "| followed, fits", fits if isinstance(fits, str) else round(fits, 2), flush=True); return L, A
def look(L, A, e):
    row = []
    for q in (0, .2, .4, .6, .8, 1):
        i = round(q * (len(L) - 1)); a = cv2.resize(L[i], (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) * 1.25; m, w = (cv2.resize(A[i, k].astype(np.float32) / 255, (W, H)) for k in (0, 1)); g = np.clip(np.maximum(m, .8 * w), 0, 1)[..., None]
        row.append(np.clip(a + g * np.array([30, 105, 190], np.float32), 0, 255).astype(np.uint8)[int(H * .27):int(H * .82)])
    return np.concatenate(row, 1)
if __name__ == "__main__":
    a = sys.argv[1:]; pic = a.pop(a.index("--look") + 1) if "--look" in a else None; a = [x for x in a if x != "--look"]; R = [look(*main(a[0], e), e) for e in a[1:]]
    if pic: cv2.imwrite(pic, np.concatenate(R, 0), [1, 92])
