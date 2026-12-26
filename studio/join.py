"""Joins the finished parts of an exercise to the one film the app plays: in, hold, and out (= in, backwards). Every part was made from the same photograph, so all borders fit.
python join.py ID IN.mkv HOLD.mkv|- FILMDIR FILMS.json [CRF]      writes FILMDIR/ID.mp4 and its entry in FILMS.json; - = no hold: the photograph stands there instead"""
import sys, os, json, hashlib, subprocess, numpy as np, cv2
FPS = 32; EVERY = 24; SMALL = 4          # a key picture every so many: she can turn round in the middle of a movement, and the decoder has to begin at one of these
def read(p):
    c = cv2.VideoCapture(p); L = []
    while True:
        ok, a = c.read()
        if not ok: break
        L.append(a)
    c.release(); assert L, p; return L
def lights(eid, a):
    """beside her outline the muscle and what lies around it, followed through the film (glow.py): so the light goes along with her"""
    d = os.path.dirname(os.path.abspath(a)).replace(os.sep, "/"); f = d + "/glow.npz"; old = [os.path.getmtime(d + "/" + x) for x in ("in3.mkv", "mark.npz") if os.path.exists(d + "/" + x)]
    if len(old) < 2 or not os.path.exists(f"G:/Flex 3D/studio/s3/{eid}_maps.png"): return []
    if not os.path.exists(f) or os.path.getmtime(f) < max(old): sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]; import glow; glow.main(os.path.dirname(d), os.path.basename(d), eid)
    g = np.load(f); return [g["m"], g["w"]]
def with_bed(M, eid):
    """the bed she lies on belongs to her outline, too: it keeps its colour in every room, and the half circle goes behind it"""
    sys.path[:0] = [os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + "/room1"]; import film_room as R
    if eid not in R.BEDS: return M
    v, t = M.shape[2], M.shape[1]; b = R.bed(eid, v * 4, t * 4); p = cv2.imread(f"G:/Flex 3D/studio/s3/{eid}_maps.png", 0)[:, :624]; p = cv2.dilate(cv2.resize(p, (v * 4, t * 4)), np.ones((3, 3), np.uint8)); b = cv2.resize(b * p, (v, t), interpolation=cv2.INTER_AREA); return np.maximum(M, np.clip(b, 0, 255).astype(np.uint8))
def marked(L, a, eid):
    """below every picture a strip with her outline in it, small (mark.py): the light and the half circle of the app follow it while she moves"""
    f = os.path.join(os.path.dirname(os.path.abspath(a)), "mark.npz")
    if not os.path.exists(f): print("no mark.npz: a film without her outline"); return L
    M = np.load(f)["m"]; h, w = L[0].shape[:2]; M = with_bed(M, eid); assert len(M) >= 2 and M.shape[1:] == (h // SMALL, w // SMALL), M.shape; out = []; G = lights(eid, a); v = w // SMALL
    for i, x in enumerate(L):
        s = np.zeros((h // SMALL, w, 3), np.uint8); s[:, :v] = M[min(i, len(M) - 1)][..., None]
        for j, g in enumerate(G): s[:, v * (j + 1): v * (j + 2)] = g[min(i, len(g) - 1)][..., None]
        out.append(np.concatenate([x, s], 0))
    return out
def sways(H):
    """how far anything moves in the hold, as a share of the height"""
    g = [cv2.cvtColor(cv2.resize(a, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY) for a in H[:: max(1, len(H) // 8)]]; m = 0
    for b in g[1:]: f = cv2.calcOpticalFlowFarneback(g[0], b, None, .5, 4, 21, 3, 7, 1.5, 0); d = np.hypot(f[..., 0], f[..., 1]); e = cv2.absdiff(g[0], b) > 12; m = max(m, float(np.percentile(d[e], 95)) if e.sum() > 60 else 0)
    return round(m / g[0].shape[0], 4)
def main(eid, a, b, folder, listing, crf="21"):
    I, H = read(a), [] if b == "-" else read(b); n, k = len(I), len(H); h, w = I[0].shape[:2]; J = marked(I + H, a, eid); I, H = J[:n], J[n:]; O = I[::-1]; L = I + H + O; tall = L[0].shape[0]; os.makedirs(folder, exist_ok=True); out = f"{folder}/{eid}.mp4"
    keys = sorted({x for s, e in ((0, n), (n, n + k), (n + k, 2 * n + k)) for x in range(s, e, EVERY)})
    p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{tall}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "slower", "-crf", str(crf), "-profile:v", "high", "-pix_fmt", "yuv420p", "-bf", "0", "-refs", "2",
        "-x264-params", f"keyint={len(L) + 1}:min-keyint=1:scenecut=0:aq-mode=3:deblock=-1,-1", "-force_key_frames", ",".join(f"{x / FPS:.5f}" for x in keys), "-vf", "scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_inp+full_chroma_int+lanczos", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", "-tag:v", "avc1", out], stdin=subprocess.PIPE)
    for x in L: p.stdin.write(x.tobytes())
    p.stdin.close(); assert p.wait() == 0
    J = json.load(open(listing, encoding="utf-8")) if os.path.exists(listing) else {}
    J[eid] = dict(v=hashlib.sha1(open(out, "rb").read()).hexdigest()[:8], fps=FPS, size=[w, h], **{"in": n}, hold=k, out=n, **({"glow": 1} if lights(eid, a) else {}))
    with open(listing, "w", encoding="utf-8", newline="\n") as f: f.write("{" + ",\n".join(json.dumps(e) + ":" + json.dumps(J[e], separators=(",", ":")) for e in sorted(J)).join(("\n", "\n}\n") if J else ("", "}\n")))
    q = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "packet=flags", "-of", "csv=p=0", out], capture_output=True, text=True).stdout.split(); got = [i for i, x in enumerate(q) if x.startswith("K")]
    print(eid, (w, h), "in", n, "hold", k, "out", n, "|", round(len(L) / FPS, 1), "s,", round(os.path.getsize(out) / 1e6, 2), "MB | keys right:", got == keys, len(q) == len(L), )
if __name__ == "__main__": main(*sys.argv[1:7])
