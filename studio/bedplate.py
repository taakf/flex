"""python bedplate.py TASKS.json OUT seed,seed line,line ...   : one straight bed from the side, empty, for each height of the camera (line = where its far edge lies in the picture). She is laid onto it by bedbake.py"""
import sys, os, json, cv2, numpy as np
TEXT = "Photograph of the long side of a wide bed in a dark, quiet bedroom at night, close up, camera straight in front of it: the wide flat top of a firm mattress with a smooth fitted sheet of natural warm sand coloured linen, pulled tight and flat, very fine linen texture, only two or three faint shallow folds, the front edge of the mattress runs straight across the whole picture. Nothing lies on the bed, no pillow, no blanket, no headboard. Behind it a plain smooth dark warm grey wall. One very large soft light from the front left falls gently on the flat top, below its front edge everything lies in deep shadow. Calm, premium, muted warm colours, low key, sharp, 50 mm lens."
W, H, NEAR = 832, 1248, .80
def plate(line, out):
    y = (np.arange(H) + .5) / H; v = np.where(y < line, 0., np.where(y < NEAR, .10 + .72 * (y - line) / (NEAR - line), .82 + .02 * (y - NEAR))); d = np.repeat(v[:, None], W, 1); n = f"{out}/d/l{round(line * 100)}"; cv2.imwrite(n + ".png", np.clip(d * 255 + np.random.default_rng(3).random(d.shape), 0, 255).astype(np.uint8))
    im = np.zeros((H, W, 3), np.float32); im[:] = (30, 36, 44); im[y >= line] = (92, 116, 142); im[y >= NEAR] = (30, 38, 48); cv2.imwrite(n + "_i.png", cv2.GaussianBlur(im, (0, 0), 6).astype(np.uint8)); return n
if __name__ == "__main__":
    tasks, out, seeds, lines = sys.argv[1:5]; T = []
    for l in map(float, lines.split(",")):
        n = plate(l, out)
        for sd in seeds.split(","): T.append(dict(text=TEXT, shape=n + ".png", init=n + "_i.png", denoise=.95, hold=.9, until=.9, seed=int(sd), out=f"{out}/l{round(l * 100)}_{sd}.png"))
    json.dump(T, open(tasks, "w", encoding="utf-8"), indent=1); print(len(T))
