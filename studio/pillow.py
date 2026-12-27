"""python pillow.py LINEN.png PILLOW.png OUT.webp : below the linen of the bed lies its one pillow, on the left the cloth, on the right its outline"""
import sys, cv2, numpy as np
from PIL import Image
L = cv2.imread(sys.argv[1])[:640]; a = cv2.imread(sys.argv[2]); H, W = a.shape[:2]; l = cv2.GaussianBlur(a, (0, 0), 1.2).mean(2)
g = np.where(l > 52, cv2.GC_PR_FGD, cv2.GC_PR_BGD).astype(np.uint8); g[cv2.erode((l > 66).astype(np.uint8), np.ones((9, 9))) > 0] = cv2.GC_FGD; g[l < 38] = cv2.GC_BGD
cv2.grabCut(a, g, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK); m = ((g == 1) | (g == 3)).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(m); m = (lab == 1 + st[1:, 4].argmax()).astype(np.uint8)
c, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); m = cv2.drawContours(np.zeros_like(m), c, -1, 1, -1); m = cv2.GaussianBlur(cv2.erode(m, np.ones((3, 3))).astype(np.float32), (0, 0), 1.3)
# beyond its edge the cloth goes on, so that no dark seam is left around it
f = a.astype(np.float32); k = (m > .97).astype(np.float32); o = f * k[..., None]; w = k.copy()
for s in (2, 4, 8, 16, 32): b, v = cv2.GaussianBlur(f * k[..., None], (0, 0), s), cv2.GaussianBlur(k, (0, 0), s); t = (w == 0) & (v > .02); o[t] = (b / np.maximum(v, 1e-4)[..., None])[t]; w[t] = 1
# only a part of the light of the photograph stays: the app gives it its own
g = cv2.GaussianBlur(o.mean(2), (0, 0), 70); o = np.clip(o * (128 / np.maximum(g, 1))[..., None] ** .55 * .92, 0, 255)
y, x = np.where(m > .02); p = 10; box = max(x.min() - p, 0), max(y.min() - p, 0), min(x.max() + p, W), min(y.max() + p, H); q = lambda z: cv2.resize(z[box[1]:box[3], box[0]:box[2]], (512, 320), interpolation=cv2.INTER_AREA)
out = np.concatenate([L.astype(np.float32), np.concatenate([q(o), np.repeat(q(m)[..., None] * 255, 3, 2)], 1)], 0); out = np.clip(out + .5, 0, 255).astype(np.uint8)
Image.fromarray(out[..., ::-1]).save(sys.argv[3], quality=86, method=6); cv2.imwrite(sys.argv[3][:-5] + "_all.png", out); print(out.shape, "pillow", (box[2] - box[0]) / (box[3] - box[1]), "mean", q(o)[60:260, 80:430].mean((0, 1)).round())
