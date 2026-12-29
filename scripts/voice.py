"""Records the voice of Flex: every sentence the app can say, once.

python scripts/voice.py elevenlabs VOICE_ID [--speed 0.95] [--seed 7]       (key in ELEVENLABS_API_KEY)
python scripts/voice.py kokoro kokoro-v1.0.onnx voices-v1.0.bin af_heart     (free, on this computer)
   for both: [--only WORDS] [--again] [--list FILE.json  names of single recordings to make again]

1. asks the app for the list of its sentences (src/lib/clips.test.ts)
2. speaks what is not there yet, cuts the silence off and brings everything to the same loudness
3. writes public/voice/<sentence>.mp3 and src/lib/clips.json; recordings nobody needs any more are removed
Needs ffmpeg and numpy (kokoro also: pip install kokoro-onnx). A sentence without a recording is only read."""
import argparse, hashlib, json, os, re, shutil, subprocess, sys, time, urllib.error, urllib.request
import numpy as np

HOME = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT, LIST = os.path.join(HOME, "public", "voice"), os.path.join(HOME, "src", "lib", "clips.json")
LOUD, PEAK = -19.0, 0.89          # loudness while speaking (dB below full), highest peak


def sayings():
    """{name of the file: sentence}, from the app itself"""
    npx = shutil.which("npx") or "npx"
    r = subprocess.run([npx, "vitest", "run", "src/lib/clips.test.ts", "-t", "one file name", "--silent=false", "--disable-console-intercept"],
                       cwd=HOME, env={**os.environ, "VITE_SAYINGS": "1"}, capture_output=True, text=True, encoding="utf-8")
    m = re.search(r"SAYINGS(\{.*?\})SAYINGS", r.stdout, re.S)
    if not m: sys.exit("no list of sentences:\n" + (r.stdout + r.stderr)[-1500:])
    return json.loads(m.group(1))


def levels(x, rate, ms=10):
    n = max(1, int(rate * ms / 1000)); k = len(x) // n
    return n, np.sqrt((x[:k * n].reshape(k, n) ** 2).mean(1) + 1e-12)


def even(x, rate, ratio=2.5, most=9.0):
    """quiet and loud syllables closer together. On the floor, two metres from the phone, a listening test understood 47 of 80 sentences completely
    instead of 30, at the same loudness (29 Dec 2026). Breaths and pauses are not lifted."""
    w = int(.012 * rate); bell = np.hanning(2 * w + 1); e = np.sqrt(np.convolve(x.astype(float) ** 2, bell / bell.sum(), "same") + 1e-9); ref = np.percentile(e, 90)
    g = np.clip((e / ref) ** (1 / ratio - 1), .5, 10 ** (most / 20)); g[e < ref * 10 ** (-32 / 20)] = 1; return (x * np.convolve(g, bell / bell.sum(), "same")).astype(np.float32)


def tidy(x, rate):
    """no silence before and after, the same loudness for every sentence, no clipping"""
    x = np.asarray(x, np.float32).ravel(); x = x - x.mean(); n, l = levels(x, rate); on = np.flatnonzero(l > l.max() * 10 ** (-40 / 20))
    a, b = max(0, on[0] * n - int(.025 * rate)), min(len(x), (on[-1] + 1) * n + int(.13 * rate)); x = even(x[a:b], rate)
    _, l = levels(x, rate); speaking = l[l > l.max() * 10 ** (-30 / 20)]; x *= 10 ** (LOUD / 20) / np.sqrt((speaking ** 2).mean())
    knee = .62; over = np.abs(x) > knee; x[over] = np.sign(x[over]) * (knee + (PEAK - knee) * np.tanh((np.abs(x[over]) - knee) / (PEAK - knee)))
    i, o = int(.008 * rate), int(.05 * rate); x[:i] *= np.linspace(0, 1, i); x[-o:] *= np.linspace(1, 0, o) ** 1.5; return x


def save(x, rate, path):
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-", "-ac", "1", "-ar", "24000", "-c:a", "libmp3lame", "-b:a", "64k", "-map_metadata", "-1", path], input=x.astype("<f4").tobytes(), capture_output=True)
    if r.returncode: sys.exit(r.stderr.decode()[-800:])


def decode(b, rate=44100):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", "-", "-f", "f32le", "-ac", "1", "-ar", str(rate), "-"], input=b, capture_output=True)
    if r.returncode: sys.exit(r.stderr.decode()[-800:])
    return np.frombuffer(r.stdout, "<f4"), rate


def kokoro(a):
    import onnxruntime as ort
    from kokoro_onnx import Kokoro
    o = ort.SessionOptions(); o.intra_op_num_threads = a.threads; K = Kokoro.from_session(ort.InferenceSession(a.what[0], o, providers=["CPUExecutionProvider"]), a.what[1]); voice = a.what[2] if len(a.what) > 2 else "af_heart"
    return lambda x: K.create(x, voice=voice, speed=a.speed or .92, lang="en-us")


def elevenlabs(a):
    key = os.environ.get("ELEVENLABS_API_KEY") or sys.exit("put the key into ELEVENLABS_API_KEY"); url = f"https://api.elevenlabs.io/v1/text-to-speech/{a.what[0]}?output_format=mp3_44100_128"; elevenlabs.cost = 0
    def speak(x):
        q = urllib.request.Request(url, json.dumps({"text": x, "model_id": a.model, "seed": a.seed, "voice_settings": {"stability": a.stability, "similarity_boost": .8, "speed": a.speed or .95}}).encode(), {"xi-api-key": key, "Content-Type": "application/json"})
        for k in range(5):
            try:
                with urllib.request.urlopen(q, timeout=90) as r: elevenlabs.cost += int(r.headers.get("character-cost") or 0); return decode(r.read())
            except urllib.error.HTTPError as e:
                w = e.read().decode(errors="replace")[:300]
                if e.code in (409, 429, 500, 502, 503) and k < 4: time.sleep(3 * (k + 1)); continue
                sys.exit(f"{x!r}: {e.code} {w}")
    return speak


if __name__ == "__main__":
    p = argparse.ArgumentParser(); p.add_argument("who", choices=["elevenlabs", "kokoro"]); p.add_argument("what", nargs="+"); p.add_argument("--speed", type=float, default=0); p.add_argument("--model", default="eleven_v4"); p.add_argument("--stability", type=float, default=.5); p.add_argument("--seed", type=int, default=7)
    p.add_argument("--only", default=""); p.add_argument("--again", action="store_true"); p.add_argument("--list", default=""); p.add_argument("--threads", type=int, default=6); a = p.parse_args(); S = sayings(); os.makedirs(OUT, exist_ok=True); path = lambda c: os.path.join(OUT, c + ".mp3"); again = set(json.load(open(a.list, encoding="utf-8"))) if a.list else set()
    todo = [c for c in S if (a.again or c in again or not os.path.exists(path(c))) and a.only.lower() in S[c].lower() and (not again or c in again)]; print(len(S), "sentences,", len(todo), "to record", flush=True)
    if todo:
        say = {"elevenlabs": elevenlabs, "kokoro": kokoro}[a.who](a); t = time.time(); long = 0.
        for i, c in enumerate(todo):
            x = S[c].replace("’", "'").replace(" cm ", " centimetres "); y, rate = say(x if re.search(r"[.?!]$", x) else x + "."); y = tidy(y, rate); long += len(y) / rate; save(y, rate, path(c))
            if i % 50 == 49: print(i + 1, "after", round(time.time() - t), "s", flush=True)
        print(len(todo), "recorded,", round(long), "s of speech in", round(time.time() - t), "s", f"for {elevenlabs.cost} credits" if a.who == "elevenlabs" else "")
    gone = [f for f in os.listdir(OUT) if f.endswith(".mp3") and f[:-4] not in S]; [os.remove(os.path.join(OUT, f)) for f in gone]; have = sorted(c for c in S if os.path.exists(path(c))); h = hashlib.sha1()
    for c in have: h.update(open(path(c), "rb").read())
    with open(LIST, "w", encoding="utf-8", newline="\n") as f: f.write('{\n  "v": "%s",\n  "have": [\n%s\n  ]\n}\n' % (h.hexdigest()[:7], ",\n".join("    " + json.dumps(c) for c in have)) if have else '{ "v": "0", "have": [] }\n')
    print(len(have), "of", len(S), "are there,", round(sum(os.path.getsize(path(c)) for c in have) / 1048576, 1), "MB,", len(gone), "old ones removed")
