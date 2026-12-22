"""Pack final renders for the app: python pack.py FRAMES_DIR APP_PUBLIC_EX_DIR [ids]
Per exercise: <id>.webp, <id>-2.webp ... = 6-column sheets of at most 36 frames, <id>-hot.webp and <id>-warm.webp = sharp end pictures,
<id>-s.webp = small end picture. All but the small one stand on black: transparency would make them five times as large."""
import sys, os, json
from PIL import Image
import numpy as np


def close(im):
    """square cut around the body (bright or opaque-warm pixels), so small pictures are easy to read"""
    a = np.asarray(im).astype(int); lum = a[..., :3].max(-1); m = (a[..., 3] > 120) & (lum > 74)
    ys, xs = np.where(m.sum(1) > 3)[0], np.where(m.sum(0) > 3)[0]
    x0, x1, y0, y1 = xs[0], xs[-1], ys[0], ys[-1]; s = max(x1 - x0, y1 - y0) * 1.14; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    q = round(s); a0, b0 = round(cx - s / 2), round(cy - s / 2); t = np.asarray(im.crop((a0, b0, a0 + q, b0 + q))).astype(float)
    n = t.shape[0]; e = np.minimum(np.arange(n), np.arange(n)[::-1]) / n; f = np.clip(e / .055, 0, 1); f = f * f * (3 - 2 * f)
    u = np.abs(np.linspace(-1, 1, n)) ** 3; g = np.clip((1 - np.add.outer(u, u) ** (1 / 3)) / .3, 0, 1); g = g * g * (3 - 2 * g)      # the light on the floor ends in a round shape, never in a corner
    k = np.clip((t[..., :3].max(-1) - 58) / 26, 0, 1); t[..., 3] *= np.minimum.outer(f, f) * (k + (1 - k) * g)
    return Image.fromarray(t.round().astype('uint8'), 'RGBA')


def black(im):
    b = Image.new("RGB", im.size, (0, 0, 0)); b.paste(im, mask=im.getchannel("A")); return b


PART = 36
src, dst = sys.argv[1], sys.argv[2]; os.makedirs(dst, exist_ok=True)
ids = sys.argv[3].split(",") if len(sys.argv) > 3 else [d for d in os.listdir(src) if os.path.isdir(os.path.join(src, d))]
total = 0
for e in ids:
    d = os.path.join(src, e); fs = sorted(f for f in os.listdir(d) if f.startswith("f") and f.endswith(".png"))
    ims = [black(Image.open(os.path.join(d, f)).convert("RGBA")) for f in fs]; W = ims[0].width; cols = 6; out = []
    for old in os.listdir(dst):
        if old.startswith(e + "-") and old[len(e) + 1:-5].isdigit(): os.remove(os.path.join(dst, old))
    for p in range(0, len(ims), PART):
        part = ims[p:p + PART]; a = Image.new("RGB", (W * cols, W * ((len(part) + cols - 1) // cols)))
        for i, im in enumerate(part): a.paste(im, ((i % cols) * W, (i // cols) * W))
        out.append((f"{e}-{p // PART + 1}.webp" if p else f"{e}.webp", a, 80))
    hot = Image.open(os.path.join(d, "hot.png")).convert("RGBA"); warm = Image.open(os.path.join(d, "warm.png")).convert("RGBA")
    out += [(f"{e}-hot.webp", black(hot), 90), (f"{e}-warm.webp", black(warm), 90), (f"{e}-s.webp", close(hot).resize((300, 300), Image.LANCZOS), 78)]
    n = 0
    for name, im, q in out:
        p = os.path.join(dst, name); im.save(p, quality=q, method=6, alpha_quality=85); n += os.path.getsize(p)
    total += n; print(e, len(fs), "frames", W, "px", round(n / 1024), "KB")
print("total", round(total / 1048576, 1), "MB")
