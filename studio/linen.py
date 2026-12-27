"""python linen.py PLATE.png OUT.webp : the picture the app draws the bed from. Upper half: its flat top, from the far edge to the near one; lower half: the front that hangs into the dark"""
import sys, cv2, numpy as np
from PIL import Image
a = cv2.imread(sys.argv[1]).astype(np.float32)[:, 20:730]; top, edge, end = 546, 868, 1120; f = lambda y0, y1: cv2.resize(a[y0:y1], (1024, 320), interpolation=cv2.INTER_CUBIC); t = np.concatenate([f(top, edge), f(edge, end)], 0)
# the light of the photograph goes out of it: the app gives it its own. What stays are the cloth and its folds
g = cv2.GaussianBlur(cv2.copyMakeBorder(t[:320].mean(2), 200, 200, 300, 300, cv2.BORDER_REFLECT), (0, 0), 90)[200:520, 300:1324]; t[:320] *= (118 / np.maximum(g, 1))[..., None] ** .85; t = np.clip(t, 0, 255)
cv2.imwrite(sys.argv[2][:-5] + ".png", t.astype(np.uint8)); Image.fromarray(t[..., ::-1].astype(np.uint8)).save(sys.argv[2], quality=84, method=6); print(t[:320].mean((0, 1)).round(), t[320:].mean((0, 1)).round())
