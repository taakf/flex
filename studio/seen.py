"""What of a picture is she? Her hair (also dark hair in front of a dark floor, which an ordinary cut-out loses) and all of her, found in the raw picture itself.
hairs(pictures, w, h)  -> soft masks 0..1, one per picture (SegFormer for clothes and hair, on the processor)
bodies(name, files, w, h) -> the same for all of her (BiRefNet, in the drawing program)"""
import os, sys, json, time, shutil; sys.path[:0] = ["G:/Flex 3D/tools"]
import numpy as np, cv2
_S = None
def card():
    """the graphics card while there is room on it (others work there, too), else the processor"""
    import torch
    try: return "cuda" if torch.cuda.is_available() and torch.cuda.mem_get_info()[0] > 2.2e9 and not os.environ.get("NOCARD") else "cpu"
    except Exception: return "cpu"
def _hair(a, size):
    global _S; import torch
    if _S is None:
        from transformers import SegformerForSemanticSegmentation
        torch.set_num_threads(int(os.environ.get("THREADS", "6"))); _S = SegformerForSemanticSegmentation.from_pretrained(r"G:\Flex 3D\models\seg_clothes").eval().to(card())
    h, w = a.shape[:2]; k = size / max(h, w); b = cv2.resize(np.clip(a.astype(np.float32) * 1.6, 0, 255), (round(w * k / 32) * 32, round(h * k / 32) * 32), interpolation=cv2.INTER_AREA)[..., ::-1] / 255
    x = torch.tensor(((b - [.485, .456, .406]) / [.229, .224, .225]).astype(np.float32)).permute(2, 0, 1)[None]
    with torch.no_grad(): return _S(x.to(_S.device)).logits.softmax(1)[0, 2].cpu().numpy()
def quiet(T):
    """no flicker from one picture to the next"""
    T = T.astype(np.float32); U = T.copy(); U[1:-1] = (T[:-2] + 2 * T[1:-1] + T[2:]) / 4; return U
def ramp(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def hairs(pictures, w, h, size=768):
    P = quiet(np.stack([_hair(a if isinstance(a, np.ndarray) else cv2.imread(a), size) for a in pictures])); O = []
    for p in P:
        m = ramp(cv2.resize(p, (w, h), interpolation=cv2.INTER_CUBIC), .30, .62)
        # one head of hair: what lies apart and is small is none
        n, L, S, _ = cv2.connectedComponentsWithStats((m > .5).astype(np.uint8), connectivity=8)
        if n > 2: big = S[1:, cv2.CC_STAT_AREA].max(); k = np.zeros(n, np.float32); k[0] = 1; k[1:] = S[1:, cv2.CC_STAT_AREA] > max(big * .06, 60 * (w / 480) ** 2); m = m * cv2.GaussianBlur(k[L], (0, 0), 1.2)
        O.append(m)
    return O
def bodies(name, files, w, h, part=39):
    from paint import call, n, COM
    d = f"{COM}/input/flexseen_{name}"; shutil.rmtree(d, ignore_errors=True); os.makedirs(d); ids = []; N = len(files)
    for i, p in enumerate(files): cv2.imwrite(f"{d}/{i:03d}.jpg", cv2.imread(p), [1, 96])
    for z in range(0, N, part):
        g = {"bg": n("LoadBackgroundRemovalModel", bg_removal_name="birefnet.safetensors")}
        for i in range(z, min(z + part, N)): g[f"f{i}"] = n("LoadImage", image=f"flexseen_{name}/{i:03d}.jpg"); g[f"m{i}"] = n("RemoveBackground", bg_removal_model=["bg", 0], image=[f"f{i}", 0]); g[f"i{i}"] = n("MaskToImage", mask=[f"m{i}", 0]); g[f"s{i}"] = n("ImageScale", image=[f"i{i}", 0], upscale_method="area" if w < 832 else "bicubic", width=w, height=h, crop="disabled"); g[f"t{i}"] = n("SaveImage", images=[f"s{i}", 0], filename_prefix=f"flexseen/{name}/{i:03d}")
        r = call("/prompt", {"prompt": g, "front": True}); assert not r.get("node_errors"), json.dumps(r["node_errors"])[:600]; ids.append([r["prompt_id"], z, min(z + part, N)])
    M = [None] * N; t0 = time.time()
    for pid, a, b in ids:
        while True:
            x = call("/history/" + pid).get(pid)
            if x: break
            assert time.time() - t0 < float(os.environ.get("WAIT", 5400)), "the drawing program does not answer"; time.sleep(1)
        assert x["status"]["status_str"] == "success", str(x["status"]["messages"][-1])[:600]
        for i in range(a, b): y = x["outputs"][f"t{i}"]["images"][0]; M[i] = cv2.imread(os.path.join(COM, "output", y["subfolder"], y["filename"]), 0)
    shutil.rmtree(f"{COM}/output/flexseen/{name}", ignore_errors=True); shutil.rmtree(d, ignore_errors=True); return [ramp(x / 255, .25, .8) for x in quiet(np.stack(M))]
