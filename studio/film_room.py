"""A finished film in the one room: her as she is, her shadow and her mirror image carried over.  python film_room.py ID=FOLDER ... -> FOLDER/in3.mkv and mark.npz stays"""
import sys, os, subprocess, json, numpy as np, cv2; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import oneroom as o
def frames(p):
    c = cv2.VideoCapture(p)
    while True:
        ok, a = c.read()
        if not ok: break
        yield a
def one(e, d):
    M = np.load(d + "/mark.npz")["m"]; old = None; out = None; z = o.zoom_of(e); l = o.line_of(e); n = 0; last = cv2.imread(f"G:/Flex 3D/studio/oneroom/{e}.png")
    for i, a in enumerate(frames(d + "/in2.mkv")):
        h, w = a.shape[:2]
        if old is None:
            old = cv2.imread(f"{d}/room_{w}.png").astype(np.float32); new = cv2.resize(o.room(1248, 1872, l, z), (w, h), interpolation=cv2.INTER_AREA).astype(np.float32); out = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}", "-r", "32", "-i", "-", "-c:v", "ffv1", "-level", "3", "-g", "1", "-pix_fmt", "bgr0", d + "/in3.mkv"], stdin=subprocess.PIPE)
            # on the wall nothing is carried over but the last thread of her; on the floor her shadow and her mirror image, as far as they reach
            ground = o.step(np.mgrid[0:h, 0:w][0].astype(np.float32) - (o.FLOOR + (l - o.FLOOR) / z) * h, 0, 14); k = w / 720
        f = a.astype(np.float32); m = cv2.resize(M[min(i, len(M) - 1)], (w, h), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255; dist = cv2.distanceTransform((m < .35).astype(np.uint8), cv2.DIST_L2, 5) / k; keep = np.maximum(1 - o.step(dist, 3, 13), ground * (1 - o.step(dist, 120, 210)))[..., None]; shine = np.maximum(1 - o.step(dist, 2, 8), ground * (1 - o.step(dist, 30, 120)))[..., None]; m = o.step(m, .35, .8)[..., None]; q = (f + 2) / (old + 2); g = f - old
        far = o.step(cv2.GaussianBlur(np.abs(g).max(2), (0, 0), 1.6), 3., 8.)[..., None]; dark = 1 + (np.clip(cv2.GaussianBlur(q, (0, 0), 1.), .15, 1) - 1) * far * keep; glow = np.clip(g, 0, None) * (q > 1) * far * shine; soft = cv2.GaussianBlur(glow, (0, 0), 3.5 * k); u = (ground * o.step(dist, 4, 16))[..., None]; glow = glow * (1 - u) + soft * u; b = new * dark + glow; r = f * m + b * (1 - m); out.stdin.write(np.clip(r + .5, 0, 255).astype(np.uint8).tobytes()); n += 1
    out.stdin.close(); out.wait(); s = cv2.resize(last, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32); print(e, n, "pictures; last one and the photograph differ by", round(float(np.abs(r - s).mean()), 2), flush=True)
if __name__ == "__main__":
    for a in sys.argv[1:]: e, d = a.split("=", 1); one(e, d)
