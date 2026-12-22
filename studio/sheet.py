"""Contact sheet: python sheet.py DIR OUT.png [cols] [cell] [ids]  -> rows of start / end / second angle on the app's background"""
import sys, os
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]; per = int(sys.argv[3]) if len(sys.argv) > 3 else 1; cell = int(sys.argv[4]) if len(sys.argv) > 4 else 300
ids = sys.argv[5].split(",") if len(sys.argv) > 5 else sorted({f[:-6] for f in os.listdir(d) if f.endswith("_a.png")})
rows = (len(ids) + per - 1) // per; W, H = per * cell * 3, rows * cell
im = Image.new("RGB", (W, H), (22, 18, 16)); dr = ImageDraw.Draw(im)
for i, e in enumerate(ids):
    for j, t in enumerate("abc"):
        p = os.path.join(d, f"{e}_{t}.png")
        if not os.path.exists(p): continue
        a = Image.open(p).convert("RGBA").resize((cell, cell), Image.LANCZOS)
        im.paste(a, ((i % per) * cell * 3 + j * cell, i // per * cell), a)
    dr.text(((i % per) * cell * 3 + 6, i // per * cell + 5), e, fill=(200, 190, 180))
im.save(out)
