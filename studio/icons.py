"""App icon and start pictures: python icons.py ICON_RENDER.png APP_DIR"""
import sys, os
from PIL import Image
src, app = sys.argv[1], sys.argv[2]; pub = os.path.join(app, "public")
im = Image.open(src).convert("RGBA"); im = im.crop(im.getbbox())
def icon(size, fill, name):
    big = Image.new("RGBA", (1024, 1024), (0, 0, 0, 255)); k = fill * 1024 / max(im.size)
    f = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    big.alpha_composite(f, ((1024 - f.width) // 2, (1024 - f.height) // 2))
    big.convert("RGB").resize((size, size), Image.LANCZOS).save(os.path.join(pub, name), optimize=True)
icon(512, .74, "icon-512.png"); icon(192, .74, "icon-192.png"); icon(180, .76, "apple-touch-icon.png"); icon(64, .92, "favicon.png")
# iPhone start pictures: plain black, so the app opens without a white flash. width, height, density in portrait
sizes = [(375, 667, 2), (414, 896, 2), (375, 812, 3), (390, 844, 3), (393, 852, 3), (402, 874, 3), (414, 896, 3), (420, 912, 3), (428, 926, 3), (430, 932, 3), (440, 956, 3)]
os.makedirs(os.path.join(pub, "start"), exist_ok=True); tags = []
for w, h, d in sizes:
    n = f"start/{w*d}x{h*d}.png"; Image.new("P", (w * d, h * d), 0).save(os.path.join(pub, n), optimize=True)
    tags.append(f'    <link rel="apple-touch-startup-image" href="%BASE_URL%{n}" media="(device-width: {w}px) and (device-height: {h}px) and (-webkit-device-pixel-ratio: {d}) and (orientation: portrait)" />')
p = os.path.join(app, "index.html"); t = open(p, encoding="utf-8").read(); a, b = "    <!-- start -->\n", "    <!-- /start -->\n"
if a in t: t = t[:t.index(a)] + a + "\n".join(tags) + "\n" + t[t.index(b):]
else: t = t.replace("    <title>", '    <link rel="icon" type="image/png" href="%BASE_URL%favicon.png" />\n    <link rel="apple-touch-icon" href="%BASE_URL%apple-touch-icon.png" />\n' + a + "\n".join(tags) + "\n" + b + "    <title>")
open(p, "w", encoding="utf-8", newline="\n").write(t); print("ok", len(tags))