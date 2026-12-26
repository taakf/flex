"""App icon and launch pictures: python icons.py APP_DIR
The icon is the arc of a session, two thirds full."""
import sys, os, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
app = sys.argv[1]; pub = os.path.join(app, "public"); S, K = 1024, 3; ROOM = (11, 9, 8)
def mix(a, b, t): return tuple(int(round(x + (y - x) * t)) for x, y in zip(a, b))
def ground():
    y, x = np.mgrid[0:S, 0:S] / S; d = np.clip(np.hypot(x - .38, y - .2) / .95, 0, 1); d = (d * d * (3 - 2 * d))[..., None]
    return np.clip(np.array((60, 39, 26)) * (1 - d) + np.array(ROOM) * d + np.random.default_rng(1).normal(0, .6, (S, S, 1)), 0, 255).astype(np.uint8)
def arc(many=13, lit=9, r0=258, r1=414, w=45, cy=688):
    i = Image.new("RGBA", (S * K, S * K), (0, 0, 0, 0)); p = ImageDraw.Draw(i)
    for k in range(many):
        a = math.pi * (1 - k / (many - 1)); c = mix((255, 118, 44), (255, 216, 182), k / (lit - 1)) + (255,) if k < lit else (255, 244, 232, 50); P = [((S / 2 + math.cos(a) * r) * K, (cy - math.sin(a) * r) * K) for r in (r0, r1)]
        p.line([*P[0], *P[1]], fill=c, width=w * K); [p.ellipse([x - w * K / 2, y - w * K / 2, x + w * K / 2, y + w * K / 2], fill=c) for x, y in P]
    return i.resize((S, S), Image.LANCZOS)
a = arc(); g = np.asarray(a.filter(ImageFilter.GaussianBlur(62))).astype(np.float32); b = ground().astype(np.float32); big = Image.fromarray(np.clip(255 - (255 - b) * (1 - g[..., :3] / 255 * g[..., 3:] / 255 * .55), 0, 255).astype(np.uint8)); big.paste(a, (0, 0), a)
for size, name in ((512, "icon-512.png"), (192, "icon-192.png"), (180, "apple-touch-icon.png")): big.resize((size, size), Image.LANCZOS).save(os.path.join(pub, name), optimize=True)
big.crop((56, 160, 968, 1072 - 160 + 160)).resize((64, 64), Image.LANCZOS).save(os.path.join(pub, "favicon.png"), optimize=True)
# iPhone launch pictures: the dark of the room, so that the app opens without a flash. width, height, density upright
sizes = [(375, 667, 2), (414, 896, 2), (375, 812, 3), (390, 844, 3), (393, 852, 3), (402, 874, 3), (414, 896, 3), (420, 912, 3), (428, 926, 3), (430, 932, 3), (440, 956, 3)]
os.makedirs(os.path.join(pub, "start"), exist_ok=True); tags = []
for w, h, d in sizes:
    n = f"start/{w*d}x{h*d}.png"; i = Image.new("P", (w * d, h * d), 0); i.putpalette(list(ROOM)); i.save(os.path.join(pub, n), optimize=True)
    tags.append(f'    <link rel="apple-touch-startup-image" href="%BASE_URL%{n}" media="(device-width: {w}px) and (device-height: {h}px) and (-webkit-device-pixel-ratio: {d}) and (orientation: portrait)" />')
p = os.path.join(app, "index.html"); t = open(p, encoding="utf-8").read(); a, b = "    <!-- start -->\n", "    <!-- /start -->\n"
t = t[:t.index(a)] + a + "\n".join(tags) + "\n" + t[t.index(b):]
open(p, "w", encoding="utf-8", newline="\n").write(t); print("ok", len(tags))
