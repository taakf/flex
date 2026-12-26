"""Packs the film of an exercise into the files the player in src/film plays.

  python scripts/film.py ID --film ALL.mp4 --masks FOLDER --parts 160,128,129
  python scripts/film.py ID --in FOLDER --hold FOLDER --out FOLDER --mask-in FOLDER --mask-hold FOLDER --mask-out FOLDER

  --film     in, hold and out one after the other in one film; or a FOLDER with its pictures, in the order of their names
  --parts    how many pictures each part has. The hold ends as it begins, its first picture follows the last one of "in"
  --masks    one picture for each picture of the film, white where she is
  --heats    the same for the working muscle, white where it is orange (leave it out, and nothing lights up)
  --fps 32   --crf 22 (smaller number = better and larger)   --jobs 8 (pictures worked on at once)

The camera stands still, she is on one light mat in a dark plain room. Width and height are multiples of 16: 1024 x 736 is right for a phone.

What comes out, in public/film:
  ID.mp4         H.264, no sound, high profile, each picture built only on the one before (-refs 1): iPhones with iOS 26.2 refuse
                 the film otherwise. Every picture holds three layers, one below the other:
                   she alone, her colours running on beyond her edge (no room shines through her hair)
                   her mask, in full size
                   a strip, a quarter of the size: the light on the mat (her shadow), and the working muscle
  ID-mat.webp    the empty mat, grey: the player gives it the colour of the room
  ID-start, -still, -lit, -small.webp   she before she begins; in the position; the same with the muscle lit; small, for lists
and in src/film/films.json how long the parts are, where she is in the picture, and which moments of the way out look like which of the way in.
"""
import argparse, glob, hashlib, json, os, subprocess
from collections import deque
from concurrent.futures import ThreadPoolExecutor
import cv2, numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEY = 16            # one full picture every half second: from there the app can begin anywhere
LIGHT = 0.75        # light of 1 is written as this, so that there is room above it
ORANGE = np.array([38, 112, 255], np.float32)

class Lazy(list):
    """a folder of pictures: one at a time in the memory"""
    def __getitem__(s, i): return cv2.imread(super().__getitem__(i))
    def __iter__(s): return (cv2.imread(f) for f in super().__iter__())

def read(src):
    if os.path.isdir(src): return Lazy(sorted(glob.glob(src + '/*.png') + glob.glob(src + '/*.jpg')))
    c, out = cv2.VideoCapture(src), []
    while True:
        ok, i = c.read()
        if not ok: return out
        out.append(i)
lum = lambda i: i.astype(np.float32) @ np.array([.0722, .7152, .2126], np.float32)
blur = lambda i, s: cv2.GaussianBlur(i, (0, 0), s)

def spread(img, w, steps=(2, 5, 12, 30, 80)):
    """the colours where w is 1 run on into where it is 0, nearest first. Far away a small picture is good enough, and fast"""
    out, have, (h, x), c = img * w[..., None], w.copy(), w.shape, img.shape[2]
    for s in steps:
        d = 1 if s < 4 else 4 if s < 20 else 8; at = (max(x // d, 8), max(h // d, 8)); small = (lambda i: cv2.resize(i, at, interpolation=cv2.INTER_AREA)) if d > 1 else (lambda i: i); large = (lambda i: cv2.resize(i, (x, h), interpolation=cv2.INTER_LINEAR)) if d > 1 else (lambda i: i)
        n = blur(small(have), s / d); f = large(blur(small(out), s / d).reshape(*n.shape, c) / np.maximum(n, 1e-4)[..., None]).reshape(h, x, c); k = np.clip(large(n) * 6, 0, 1) * (1 - have); out = out + f * k[..., None]; have = have + k
    return out / np.maximum(have, 1e-3)[..., None]

def plate(F, A):
    """the room without her, from all the moments in which she is somewhere else"""
    k = np.linspace(0, len(F) - 1, min(len(F), 32)).astype(int); V = np.stack([F[i] for i in k]).astype(np.float32); far = np.stack([cv2.dilate(A[i], np.ones((9, 9))) < 10 for i in k])
    V[~far] = np.nan
    with np.errstate(all='ignore'):
        import warnings; warnings.simplefilter('ignore'); P = np.concatenate([np.nanmedian(V[:, y:y + 64], 0) for y in range(0, V.shape[1], 64)])
    hole = np.isnan(P[..., 0]); seen = (~hole).astype(np.float32)
    return np.where(hole[..., None], spread(np.nan_to_num(P), seen), P), hole

def line(p, tries=400, tol=1.2):
    """the straight line most of the points lie on: (normal, distance)"""
    rng, best = np.random.default_rng(1), (0, None)
    for _ in range(tries):
        a, b = p[rng.choice(len(p), 2, replace=False)].astype(float); d = b - a; n = np.array([-d[1], d[0]]) / max(np.hypot(*d), 1e-6); on = np.abs((p - a) @ n) < tol
        if on.sum() > best[0]: best = (on.sum(), on)
    q = p[best[1]].astype(float); c = q.mean(0); n = np.linalg.svd(q - c)[2][1]; return n, float(c @ n)

def mat_of(P, hole):
    """the mat is the large light four-cornered thing in the lower half. Its edges are straight, also where she always covers them"""
    L = blur(lum(P), 1.2); h, w = L.shape; low = L[h // 3:]; t, _ = cv2.threshold(np.clip(low[~hole[h // 3:]], 0, 255).astype(np.uint8), 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    m = ((L > t) & ~cv2.dilate(hole.astype(np.uint8), np.ones((5, 5))).astype(bool)).astype(np.uint8); m[: h // 4] = 0; m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5))); n, lab, st, _ = cv2.connectedComponentsWithStats(m); m = np.isin(lab, 1 + np.flatnonzero(st[1:, 4] > .02 * st[1:, 4].max()))
    x = np.flatnonzero(m.any(0)); top = np.array([[c, np.flatnonzero(m[:, c])[0]] for c in x]); bot = np.array([[c, np.flatnonzero(m[:, c])[-1]] for c in x]); y = np.flatnonzero(m.any(1)); left = np.array([[np.flatnonzero(m[r])[0], r] for r in y]); right = np.array([[np.flatnonzero(m[r])[-1], r] for r in y])
    E = [line(top), line(bot), line(left), line(right)]; meet = lambda a, b: np.linalg.solve(np.array([a[0], b[0]]), np.array([a[1], b[1]])); quad = np.array([meet(E[0], E[2]), meet(E[0], E[3]), meet(E[1], E[3]), meet(E[1], E[2])])
    up = np.zeros((h * 4, w * 4), np.uint8); cv2.fillPoly(up, [np.round((quad + .5) * 4).astype(np.int32)], 255); r = max(3, w // 40) | 1; up = cv2.morphologyEx(up, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r * 2 + 1, r * 2 + 1)))
    return cv2.resize(up, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255

def even(L, mat, hole):
    """the light on the empty mat: smooth, from the places that were seen; what is always dark beside her feet is her shadow, not the mat"""
    h, w = L.shape; Y, X = np.mgrid[0:h, 0:w]; X, Y = X / w - .5, Y / h - .5; T = np.stack([np.ones_like(X), X, Y, X * X, X * Y, Y * Y], -1); k = (mat > .98) & ~hole
    for _ in range(4): c = np.linalg.lstsq(T[k], L[k], rcond=None)[0]; fit = T @ c; k = (mat > .98) & ~hole & (np.abs(L / np.maximum(fit, 1) - 1) < .10)
    rim = cv2.erode((mat > .5).astype(np.uint8), np.ones((3, 3)), iterations=max(4, w // 100)) == 0; q = blur(L, .8) / np.maximum(fit, 1); ok = (rim & ~hole & (q > .8)) | (np.abs(q - 1) < .06); ok = blur((ok & ~hole).astype(np.float32), 1.5)
    return fit * (1 + (q - 1) * ok)

def main():
    a = argparse.ArgumentParser(); a.add_argument('id'); a.add_argument('--fps', type=int, default=32); a.add_argument('--crf', default='22'); a.add_argument('--film'); a.add_argument('--parts'); a.add_argument('--masks'); a.add_argument('--heats'); a.add_argument('--jobs', type=int, default=8)
    for p in ('in', 'hold', 'out'): a.add_argument('--' + p, dest='p_' + p); a.add_argument('--mask-' + p, dest='m_' + p); a.add_argument('--heat-' + p, dest='h_' + p)
    o = a.parse_args(); names = ('in', 'hold', 'out')
    if o.film: F, A, parts = read(o.film), read(o.masks), [int(x) for x in o.parts.split(',')]; H = read(o.heats) if o.heats else None
    else:
        S = [read(getattr(o, 'p_' + p)) for p in names]; flat = lambda L: Lazy([f for l in L for f in list.__iter__(l)]); F = flat(S); A = flat([read(getattr(o, 'm_' + p)) for p in names]); parts = [len(s) for s in S]; H = flat([read(getattr(o, 'h_' + p)) for p in names]) if o.h_in else None
    assert len(F) == len(A) == sum(parts), (len(F), len(A), parts)
    h, w = F[0].shape[:2]; assert not w % 16 and not h % 16, 'width and height have to be multiples of 16'
    A = [np.clip((cv2.resize(x[..., 1], (w, h)) / 255. - .03) / .94 * 255 + .5, 0, 255).astype(np.uint8) for x in A]
    P, hole = plate(F, A); mat = mat_of(P, hole); clean = even(lum(P), mat, hole); LP = np.maximum(blur(lum(P), 2), 2); LP = LP * (1 - mat) + np.maximum(clean, 2) * mat; PL = LP; near = blur(cv2.dilate(mat, np.ones((9, 9))), 4)
    sw, sh = w // 4, h // 4; strip = (sh + 15) // 16 * 16; W, HH = w, 2 * h + strip; tmp = os.path.join(ROOT, 'public', 'film'); os.makedirs(tmp, exist_ok=True); mp4 = f'{tmp}/{o.id}.mp4'
    keys = sorted({0, parts[0], parts[0] + parts[1]}); enc = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{HH}', '-r', str(o.fps), '-i', '-', '-an', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', o.crf, '-profile:v', 'high', '-refs', '1', '-bf', '0', '-g', str(KEY), '-keyint_min', '1', '-sc_threshold', '0', '-force_key_frames', ','.join('%.5f' % (max(k - .4, 0) / o.fps) for k in keys), '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', mp4], stdin=subprocess.PIPE)
    small, still = [], []
    def one(i):
        f, m = F[i], A[i]; f = f.astype(np.float32); m = m.astype(np.float32) / 255; far = (cv2.dilate(m, np.ones((5, 5))) < .03).astype(np.float32); r = lum(f) / LP
        ref = (far > 0) & (mat > .98); r /= max(np.percentile(r[ref], 70), .2) if ref.sum() > 500 else 1.          # the light of a whole film may drift: beside her shadow the mat is always the same
        r = spread(np.clip(r, 0, 1.25)[..., None], far, (1.5, 4, 10, 25, 60))[..., 0]; r = blur(r, 1.5); r = 1 + (r - 1) * near; back = P * (r * PL / np.maximum(blur(lum(P), 2), 2))[..., None]
        core = np.clip((m - .55) / .35, 0, 1); own = (f - (1 - m[..., None]) * back) / np.maximum(m[..., None], .4); own = np.clip(np.where(m[..., None] > .97, f, own), 0, 255); she = spread(own, core); she = np.where(m[..., None] > .9, own, own * core[..., None] + she * (1 - core[..., None]))
        page = np.zeros((HH, W, 3), np.float32); page[:h] = she; page[h:2 * h] = m[..., None] * 255; page[2 * h:2 * h + sh, :sw] = cv2.resize(r, (sw, sh), interpolation=cv2.INTER_AREA)[..., None] * LIGHT * 255
        if H is not None: page[2 * h:2 * h + sh, sw:2 * sw] = cv2.resize(lum(H[i]), (sw, sh), interpolation=cv2.INTER_AREA)[..., None]
        return np.clip(page + .5, 0, 255).astype(np.uint8).tobytes(), np.concatenate([cv2.resize(m, (48, 48 * h // w)).ravel(), cv2.resize(she * m[..., None], (24, 24 * h // w)).ravel() / 255 * .5]), (she.copy(), m.copy(), r.copy(), None if H is None else cv2.resize(lum(H[i]), (w, h)) / 255) if i in (0, parts[0]) else None
    # several at once, but never more in the memory than are being worked on
    cv2.setNumThreads(1)
    with ThreadPoolExecutor(o.jobs) as pool:
        line_ = deque()
        for i in range(len(F) + o.jobs):
            if i < len(F): line_.append(pool.submit(one, i))
            if len(line_) > o.jobs or (i >= len(F) and line_):
                page, few, end = line_.popleft().result(); enc.stdin.write(page); small.append(few); still.append(end) if end else None
        while line_: page, few, end = line_.popleft().result(); enc.stdin.write(page); small.append(few); still.append(end) if end else None
    enc.stdin.close(); assert enc.wait() == 0
    # ── the mat, grey and as light as it is there ──
    g = np.where(mat > .02, clean, np.median(clean[mat > .98])); g = np.clip(g / np.percentile(g[mat > .98], 60) * .82, 0, 1) * 255; cv2.imwrite(f'{tmp}/{o.id}-mat.webp', np.dstack([g, g, g, mat * 255]).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86])
    # ── she in the position: her shadow is black that lets the mat through ──
    def layer(she, m, r, heat):
        dark = np.clip(1 - r, 0, 1); al = m + dark * (1 - m); col = she * m[..., None] / np.maximum(al, 1e-3)[..., None]; lit = col
        if heat is not None: k = (heat * m)[..., None] * .8; lit = col * (1 - k) + np.minimum(ORANGE * (.45 + col / 255 * .9), 255) * k
        return col, lit, al
    def out(c, al, n, x=1.): cv2.imwrite(f'{tmp}/{o.id}{n}.webp', cv2.resize(np.dstack([c, al * 255]).clip(0, 255).astype(np.uint8), None, fx=x, fy=x, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 88])
    b_, _, ab = layer(*still[0]); col, lit, al = layer(*still[1]); m = still[1][1]; out(b_, ab, '-start'); out(col, al, '-still'); out(lit, al, '-small', min(1., 380 / w))
    if H is not None: out(lit, al, '-lit')
    # ── which moment of the way out looks like which one of the way in, every second picture ──
    X = np.array(small); a_, b_ = parts[0], parts[0] + parts[1]; I, HO, U = X[:a_], X[a_:b_], X[b_:]; D = ((U[:, None] - I[None]) ** 2).sum(-1)
    def fair(d): return [int(x) for x in d[::2]]
    far_ = np.sqrt(((HO - HO[:1]) ** 2).mean(1)).max()
    def lie(z): y, x = np.where(z); return [round(float(v), 4) for v in (x.min() / w, y.min() / h, (x.max() - x.min() + 1) / w, (y.max() - y.min() + 1) / h)]
    v = hashlib.md5(open(mp4, 'rb').read()).hexdigest()[:8]
    meta = dict(id=o.id, v=v, fps=o.fps, size=[w, h], strip=[sw, sh], in_=a_, hold=parts[1], out=parts[2], glow=H is not None, sways=round(float(far_), 4), toIn=fair(D.argmin(1)), toOut=fair(D.argmin(0)), body=lie(m > .3), go=lie(np.max(A, 0) > 76))
    meta['in'] = meta.pop('in_')
    j = os.path.join(ROOT, 'src', 'film', 'films.json'); all_ = json.load(open(j)) if os.path.exists(j) else {}; all_[o.id] = meta; json.dump(all_, open(j, 'w'), separators=(',', ':'), sort_keys=True)
    print(o.id, f'{w}x{h}', parts, 'pictures,', round(sum(os.path.getsize(f) for f in glob.glob(f'{tmp}/{o.id}[-.]*')) / 1e6, 2), 'MB in all, she moves', meta['sways'], 'in the hold')
if __name__ == '__main__': main()
