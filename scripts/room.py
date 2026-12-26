"""Puts the photographs into the app:  python scripts/room.py BOXES.json HEATDIR PHOTODIR [PHOTODIR ...]        later folders win
public/room/ID.webp large, ID-c.webp for a card, ID-s.webp small and square, ID-m.webp the soft map of the muscle; src/room/photos.json says where she is in each.
BOXES.json: {id: [left, top, right, bottom]} as shares; HEATDIR: ID_heat.png, white where the muscle is, ID_her.png, white where she is; SPOTS.json beside the boxes: places one can point at."""
import glob, hashlib, json, os, sys
import cv2, numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = ROOT + '/public/room'
W, H = 832, 1248

def cut(im, box, ratio, share, size):
    """a piece around her, as wide as `share` of it is hers; low down there is a little more room for the words on a card"""
    w, h = im.size; x0, y0, x1, y1 = box[0] * w, (box[1] - .02) * h, box[2] * w, box[3] * h
    cw = min(max((x1 - x0) / share, (y1 - y0) / (.84 if ratio == 1 else .66) * ratio), w); ch = cw / ratio
    if ch > h: ch = h; cw = ch * ratio
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2 + (.02 if ratio == 1 else .11) * ch; x = min(max(cx - cw / 2, 0), w - cw); y = min(max(cy - ch / 2, 0), h - ch)
    return im.crop((round(x), round(y), round(x + cw), round(y + ch))).resize((size, round(size / ratio)), Image.LANCZOS)

def main(boxes, heat, *dirs):
    B = json.load(open(boxes)); spots = os.path.join(os.path.dirname(boxes), 'spots.json'); P = json.load(open(spots)) if os.path.exists(spots) else {}
    src = {os.path.basename(p)[:-4]: p for d in dirs for p in sorted(glob.glob(d + '/*.png'))}; os.makedirs(OUT, exist_ok=True); os.makedirs(ROOT + '/src/room', exist_ok=True); all_, none = {}, []
    for e, p in sorted(src.items()):
        b = B.get(e.removesuffix('_bed'))
        if not b: none.append(e); continue
        im = Image.open(p).convert('RGB'); m = f'{heat}/{e}_heat.png'; has = os.path.exists(m)
        v = hashlib.sha1(b"3" + open(p, 'rb').read() + b''.join(open(x, 'rb').read() for x in (m, f'{heat}/{e}_her.png') if os.path.exists(x)) + json.dumps(b).encode()).hexdigest()[:8]
        all_[e] = dict(v=v, box=[round(x, 3) for x in b], **({'heat': True} if has else {}), **({'spots': P[e]} if e in P else {})); mark = f'{OUT}/{e}.webp'
        old = OLD.get(e, {}).get('v')
        if old == v and os.path.exists(mark): continue
        im.resize((W, H), Image.LANCZOS).save(mark, quality=84, method=6)
        cut(im, b, .88, .94, 480).save(f'{OUT}/{e}-c.webp', quality=80, method=6); cut(im, b, 1, .9, 200).save(f'{OUT}/{e}-s.webp', quality=80, method=6)
        if has:
            a = cv2.GaussianBlur(cv2.imread(m, 0), (0, 0), 7).astype(np.float32); a = 255 * (np.clip(a * 1.6, 0, 255) / 255) ** .8; q = f'{heat}/{e}_her.png'
            # the light stays on her
            if os.path.exists(q): a *= cv2.GaussianBlur(cv2.erode(cv2.resize(cv2.imread(q, 0), a.shape[::-1], interpolation=cv2.INTER_AREA), np.ones((3, 3), np.uint8)), (0, 0), 1.4).astype(np.float32) / 255
            a = cv2.resize(a, (312, 468), interpolation=cv2.INTER_AREA).astype(np.uint8)
            Image.fromarray(np.dstack([np.full_like(a, 255)] * 3 + [a]), 'RGBA').save(f'{OUT}/{e}-m.webp', quality=70, alpha_quality=80, method=6)
    for f in glob.glob(OUT + '/*.webp'):
        e = os.path.basename(f)[:-5].split('-')[0]
        if e not in all_: os.remove(f)
    json.dump(all_, open(ROOT + '/src/room/photos.json', 'w', newline='\n'), separators=(',', ':')); size = sum(os.path.getsize(f) for f in glob.glob(OUT + '/*.webp'))
    print(len(all_), 'photographs,', sum('heat' in x for x in all_.values()), 'with a map,', round(size / 1e6, 1), 'MB', '| without a box: ' + ' '.join(none) if none else '')

if __name__ == '__main__':
    j = ROOT + '/src/room/photos.json'; OLD = json.load(open(j)) if os.path.exists(j) else {}
    main(*sys.argv[1:])
