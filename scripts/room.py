"""Puts the photographs into the app:  python scripts/room.py BOXES.json PHOTODIR MAPDIR
PHOTODIR/ID.png (1248 x 1872) and ID.json from studio/oneroom.py: line, zoom, whole; MAPDIR/ID_maps.png and ID_maps.json: her outline, the muscle, how she breathes; without them the picture stands still
public/room/ID.webp large, ID-t.webp a piece around her for the lists, ID-m.webp the maps; src/room/photos.json says where she is in each.
BOXES.json: {id: [left, top, right, bottom]} as shares; spots.json beside it: places one can point at on the standing body; metre.json: how large she is in it."""
import glob, hashlib, json, os, sys
from concurrent.futures import ThreadPoolExecutor
import cv2, numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = ROOT + '/public/room'
W, H = 1248, 1872; TILE = (504, 378); KIND = b'8'

def tile(im, box):
    """a piece around her, 4 : 3. One who stands is taller than such a piece is wide: then the wall goes on to both sides"""
    x0, y0, x1, y1 = box[0] * W, box[1] * H, box[2] * W, box[3] * H; ratio = TILE[0] / TILE[1]
    cw = max((x1 - x0) / .92, (y1 - y0) / .84 * ratio, .62 * W); ch = cw / ratio; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2 + .015 * ch
    x = cx - cw / 2 if cw > W else min(max(cx - cw / 2, 0), W - cw); y = min(max(cy - ch / 2, 0), H - ch)
    # what lies beyond the picture: its edge, drawn out and soft
    pad = int(max(0, -x, x + cw - W)); F = np.asarray(im)
    if pad:
        pad = max(pad + 2, 64)
        side = lambda a: cv2.GaussianBlur(np.repeat(a.mean(1, keepdims=True), pad, 1).astype(np.float32), (0, 0), 6)
        F = np.concatenate([side(F[:, :10]), F.astype(np.float32), side(F[:, -10:])], 1)
        for e in (pad, pad + W): F[:, e - 30:e + 30] = cv2.GaussianBlur(F[:, e - 60:e + 60], (0, 0), 9)[:, 30:90] * .6 + F[:, e - 30:e + 30] * .4
        F = np.clip(F + .5, 0, 255).astype(np.uint8)
    a = Image.fromarray(F).crop((round(x + pad), round(y), round(x + pad + cw), round(y + ch))).resize(TILE, Image.LANCZOS)
    return a, [round(v, 4) for v in (x / W, y / H, cw / W, ch / H)]

def clean(im, her):
    """dust and scraps on the wall and the floor, well away from her: gone"""
    F = np.asarray(im).astype(np.float32); h = cv2.resize(her, (W, H), interpolation=cv2.INTER_LINEAR); far = cv2.distanceTransform((h < 40).astype(np.uint8), cv2.DIST_L2, 5) > 90
    s = cv2.resize(F, (W // 2, H // 2), interpolation=cv2.INTER_AREA); m = cv2.resize(cv2.medianBlur(np.clip(s, 0, 255).astype(np.uint8), 17).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
    x = ((np.abs(cv2.GaussianBlur(F, (0, 0), 1) - m).max(2) > 10) & far).astype(np.uint8); n, L, S, _ = cv2.connectedComponentsWithStats(x, connectivity=8)
    k = np.zeros(n, bool); k[1:] = S[1:, cv2.CC_STAT_AREA] < 300; a = np.clip(cv2.GaussianBlur(cv2.dilate(k[L].astype(np.uint8), np.ones((9, 9), np.uint8)).astype(np.float32), (0, 0), 2) * 1.6, 0, 1)[..., None]
    return Image.fromarray(np.clip(F + (m - F) * a + .5, 0, 255).astype(np.uint8)), int(k.sum())

def main(boxes, photos, maps):
    B = json.load(open(boxes)); spots = os.path.join(os.path.dirname(boxes), 'spots.json'); P = json.load(open(spots)) if os.path.exists(spots) else {}; METRE = os.path.join(os.path.dirname(boxes), 'metre.json'); METRE = json.load(open(METRE)) if os.path.exists(METRE) else {}
    src = {os.path.basename(p)[:-4]: p for p in sorted(glob.glob(photos + '/*.png'))}; os.makedirs(OUT, exist_ok=True); os.makedirs(ROOT + '/src/room', exist_ok=True)
    def one(e):
        p, b, m, j = src[e], B[e.removesuffix('_bed')], f'{maps}/{e}_maps.png', f'{maps}/{e}_maps.json'; has = os.path.exists(m) and os.path.exists(j); r = json.load(open(p[:-4] + '.json'))
        v = hashlib.sha1(KIND + open(p, 'rb').read() + (open(m, 'rb').read() if has else b'') + json.dumps([b, r]).encode()).hexdigest()[:8]; old = OLD.get(e, {}); mark = f'{OUT}/{e}.webp'
        if old.get('v') == v and all(os.path.exists(f'{OUT}/{e}{x}.webp') for x in ('', '-t', *(['-m'] if has else []))): return e, old, None
        im, dust = Image.open(p).convert('RGB').resize((W, H), Image.LANCZOS), 0
        if has: a = cv2.imread(m, 0); im, dust = clean(im, a[:, :624])
        im.save(mark, quality=95, method=6); t, rect = tile(im, b); t.save(f'{OUT}/{e}-t.webp', quality=82, method=6)
        if has: Image.fromarray(a).convert('RGB').save(f'{OUT}/{e}-m.webp', quality=78, method=6)
        return e, dict(v=v, box=[round(x, 3) for x in b], tile=rect, **r, **({'reach': json.load(open(j))['reach']} if has else {}), **({'m': METRE[e]} if e in METRE else {}), **({'spots': P[e]} if e in P else {})), dust
    # only what the program has: the photograph of an exercise that left it stays outside
    TEXT = open(ROOT + '/src/engine/exercises.ts', encoding='utf-8').read(); src = {e: p for e, p in src.items() if e == 'body' or f"'{e.split('_')[0]}'" in TEXT}
    ids = [e for e in src if e.removesuffix('_bed') in B]
    with ThreadPoolExecutor(6) as pool: done = list(pool.map(one, ids))
    all_ = {e: d for e, d, _ in done}
    for f in glob.glob(OUT + '/*.webp'):
        e, _, part = os.path.basename(f)[:-5].partition('-')
        if e not in all_ or part not in ('', 't', 'm'): os.remove(f)
    for e, d in all_.items(): d['warm'] = warm(src[e])
    json.dump(all_, open(ROOT + '/src/room/photos.json', 'w', newline='\n'), separators=(',', ':')); sizes = {x: sum(os.path.getsize(f) for f in glob.glob(f'{OUT}/*{x}.webp')) / 1e6 for x in ('', '-t', '-m')}
    print(len(all_), 'photographs,', sum('reach' in x for x in all_.values()), 'with maps |', sum(d is not None for *_, d in done), 'new |', round(sizes[''], 1), 'MB in all, tiles', round(sizes['-t'], 1), 'maps', round(sizes['-m'], 1), '|', sum(d or 0 for *_, d in done), 'specks out', '| without a box: ' + ' '.join(e for e in src if e not in ids) if len(ids) < len(src) else '')

def warm(p):
    """how warm the lamp of the photograph is on pale things (leg warmers, towels), at its left and at its right: red over blue. In a room of another colour the app takes off what is more than cream"""
    a = cv2.resize(cv2.imread(p), (416, 624), interpolation=cv2.INTER_AREA).astype(np.float32); hi, lo = a.max(2), a.min(2); pale = (hi > 90) & (lo / (hi + 1) > .62); x = np.mgrid[0:624, 0:416][1] / 416
    r = [float(a[m][:, 2].mean() / a[m][:, 0].mean()) if m.sum() > 150 else None for m in (pale & (x < .42), pale & (x > .58))]; one = r[0] or r[1] or 1.35; return [round(x or one, 2) for x in r]

if __name__ == '__main__':
    j = ROOT + '/src/room/photos.json'; OLD = json.load(open(j)) if os.path.exists(j) else {}
    main(*sys.argv[1:4])
