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
        f = a.astype(np.float32); m = cv2.resize(M[min(i, len(M) - 1)], (w, h), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255; m = o.step(m, .35, .8)[..., None]; q = (f + 2) / (old + 2); g = f - old
        dark = np.clip(cv2.GaussianBlur(q, (0, 0), 1.), .15, 1); b = new * dark + np.clip(g, 0, None) * (q > 1); r = f * m + b * (1 - m); out.stdin.write(np.clip(r + .5, 0, 255).astype(np.uint8).tobytes()); n += 1
    out.stdin.close(); out.wait(); s = cv2.resize(last, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32); print(e, n, "pictures; last one and the photograph differ by", round(float(np.abs(r - s).mean()), 2), flush=True)
if __name__ == "__main__":
    for a in sys.argv[1:]: e, d = a.split("=", 1); one(e, d)
