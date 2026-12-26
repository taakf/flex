"""the icon of Flex: python icon.py OUTDIR   (the half circle of a hold, and the sun of a session behind the floor)"""
import sys; import numpy as np; from PIL import Image
S, K = 1024, 2; N = S * K; Y, X = np.mgrid[0:N, 0:N].astype(np.float32) / N
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
PIECES, R, W, CY, GAP, CORNER = 9, .356, .104, .690, .0185, .021
d = np.hypot((X - .20) / .66, (Y - .28) / .56); wall = np.array([19, 14, 11]) + np.exp(-d * d * 1.5)[..., None] * np.array([82, 50, 30])
floor = np.array([13, 10, 9]) + (np.exp(-((X - .5) / .30) ** 2 - np.maximum(Y - CY, 0) * 9))[..., None] * np.array([64, 32, 15])
h = sm(CY - .005, CY + .005, Y)[..., None]; c = wall * (1 - h) + floor * h
q = np.hypot(X - .5, Y - CY); up = (1 - sm(CY - .007, CY + .007, Y))[..., None]
sun = (np.exp(-(q / .33) ** 2 * 1.15) * .60)[..., None] * np.array([255, 134, 62]) + (np.exp(-(q / .19) ** 2 * 1.2) * .52)[..., None] * np.array([255, 206, 146])
c = 255 - (255 - c) * (1 - np.clip(sun * up, 0, 255) / 255)
def ring(cy, flip=1):
    """how much of a pixel lies in a piece, and its colour"""
    q = np.hypot(X - .5, Y - cy); a = np.arctan2((cy - Y) * flip, X - .5); t = 1 - a / np.pi; m, col = np.zeros((N, N), np.float32), np.zeros((N, N, 3), np.float32)
    for i in range(PIECES):
        half = (np.pi * R / PIECES - GAP) / 2; along = np.abs(t - (i + .5) / PIECES) * np.pi * R; dx, dy = np.maximum(along - half + CORNER, 0), np.maximum(np.abs(q - R) - W / 2 + CORNER, 0)
        p = np.clip(.5 - (np.hypot(dx, dy) - CORNER) * N / 1.2, 0, 1); k = i / (PIECES - 1); m = np.maximum(m, p); col += p[..., None] * (np.array([255, 160, 98]) * (1 - k) + np.array([255, 220, 182]) * k)
    return m[..., None], col, q
m, col, q = ring(CY); c = 255 - (255 - c) * (1 - (np.exp(-np.maximum(np.abs(q - R) - W / 2, 0) / .036) * .26)[..., None] * up * np.array([255, 160, 98]) / 255)
c = c * (1 - m) + col
m2, col2, _ = ring(CY + .004, -1); f = (h[..., 0] * np.exp(-np.maximum(Y - CY, 0) * 16) * .20)[..., None]; c = c * (1 - m2 * f) + col2 * f                    # the floor mirrors its feet
i = Image.fromarray(np.clip(c + np.random.default_rng(2).normal(0, .7, (N, N, 1)), 0, 255).astype(np.uint8)).resize((S, S), Image.LANCZOS)
for name, s in (("icon-512", 512), ("icon-192", 192), ("apple-touch-icon", 180), ("favicon", 64)): i.resize((s, s), Image.LANCZOS).save(f"{sys.argv[1]}/{name}.png", optimize=True)
