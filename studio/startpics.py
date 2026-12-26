"""python startpics.py SHOTDIR OUTDIR: the pictures iOS shows while the app opens: the empty room with the lamp still low.
SHOTDIR/WxH.png are screenshots of the empty room (any density). The grain of the shots is averaged away, and a regular 4 x 4 pattern hides the steps between the dark tones without making the files large."""
import glob, os, sys
import numpy as np, cv2
from PIL import Image

LOW, GROUND = 1., np.array([11, 9, 8], np.float32)
BAYER = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], np.float32) + .5) / 16 - .5
SIZES = {'375x667': (750, 1334), '414x896@2': (828, 1792), '375x812': (1125, 2436), '390x844': (1170, 2532), '393x852': (1179, 2556), '402x874': (1206, 2622),
         '414x896': (1242, 2688), '420x912': (1260, 2736), '428x926': (1284, 2778), '430x932': (1290, 2796), '440x956': (1320, 2868)}

shots, out = sys.argv[1:3]
os.makedirs(out, exist_ok=True)
total = 0
for name, (w, h) in SIZES.items():
    a = np.asarray(Image.open(f"{shots}/{name.split('@')[0]}.png").convert('RGB')).astype(np.float32)
    s = cv2.resize(a, (w // 12, h // 12), interpolation=cv2.INTER_AREA)
    s = cv2.GaussianBlur(s, (0, 0), 1.1)
    b = cv2.resize(s, (w, h), interpolation=cv2.INTER_CUBIC)
    b = GROUND + np.maximum(b - GROUND, 0) * LOW
    b = np.clip(np.floor(b + np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w, None] + .5), 0, 255).astype(np.uint8)
    f = f"{out}/{w}x{h}.png"
    Image.fromarray(b).save(f, optimize=True)
    total += os.path.getsize(f)
    print(f"{w}x{h}", os.path.getsize(f) // 1024, "KB", "brightest", int(b.max()))
print("all", total // 1024, "KB")
