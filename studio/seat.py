"""Lets her sit: the shadow of the picture goes, a flat one takes its place, at the height where she touches the floor and darkest right there.
python seat.py ID [cx half [cx half ...]]     places she sits on, as shares of the width (none: where she reaches lowest); changes studio/oneroom/ID.png, the first one stays in studio/unseated"""
import sys, os, shutil, numpy as np, cv2; sys.path[:0] = [os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "room1")]; import oneroom as o
e = sys.argv[1]; P = [float(x) for x in sys.argv[2:]]; B = "G:/Flex 3D/studio/oneroom/"; K = "G:/Flex 3D/studio/unseated/"; os.makedirs(K, exist_ok=True)
if not os.path.exists(K + e + ".png"): shutil.copy(B + e + ".png", K + e + ".png")
a = cv2.imread(K + e + ".png").astype(np.float32); h, w = a.shape[:2]; m = cv2.resize(cv2.imread(f"G:/Flex 3D/studio/best/matte/{e}.png", 0), (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255; her = m > .5
R = o.room(w, h, o.line_of(e), o.zoom_of(e)).astype(np.float32); low = np.where(her.any(0), h - 1 - np.argmax(her[::-1], 0), 0); base = int(low.max())
if not P: c = np.flatnonzero(low > base - 14); P = [c.mean() / w, max(np.ptp(c) / 2 / w, .06)]
y, x = np.mgrid[0:h, 0:w].astype(np.float32); keep = np.clip(cv2.GaussianBlur(m, (0, 0), 2.) * 1.0, 0, 1)
ground = o.step(y, (o.line_of(e)) * h + 40, base - 60)                                  # from here on down the floor is drawn anew
light = 1.
for cx, r in zip(P[::2], P[1::2]):
    cx *= w; r *= w; yb = float(low[int(np.clip(cx, 0, w - 1))]) - 7
    for rx, ry, deep in ((r * 1.15, 11, .80), (r * 2.0, 30, .52), (r * 3.4, 74, .34)): light = light * (1 - deep * np.exp(-(((x - cx) / rx) ** 2 + ((y - yb) / ry) ** 2)))
# a trace of her on the polished floor, upside down, fading out
flip = np.zeros_like(a); up = 2 * base - np.arange(h); ok = (up >= 0) & (up < h); flip[ok] = (a * m[..., None])[up[ok]]; ma = np.zeros_like(m); ma[ok] = m[up[ok]]; f = cv2.GaussianBlur(flip, (0, 0), sigmaX=7, sigmaY=15); mir = f * (np.exp(-np.clip(y - base, 0, None) / 95.) * (y > base) * .13)[..., None]
new = R * light[..., None] + mir; g = np.random.default_rng(5).normal(0, .8, (h, w, 1)).astype(np.float32); new = new + g
z = (ground * (1 - m))[..., None]; r_ = a * (1 - z) + new * z; cv2.imwrite(B + e + ".png", np.clip(r_ + .5, 0, 255).astype(np.uint8)); print(e, "sits at", [round(v, 3) for v in P], "lowest point", round(base / h, 3))
