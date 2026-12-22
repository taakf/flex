"""Pose file for trying cameras:  $env:FLEX_CAMS = "frog=180,35|0,40;twist=0,30"  then  ./r.ps1 -Poses ./cams.py -Out ... ; entries are called frog__0, frog__1 ..."""
import os, runpy
H = os.path.dirname(os.path.abspath(__file__)); ALL = runpy.run_path(os.path.join(H, "poses_all.py"))["EX"]; EX = {}
for part in os.environ.get("FLEX_CAMS", "").split(";"):
    if "=" not in part: continue
    k, v = part.split("=")
    for n, c in enumerate(v.split("|")):
        a, e = map(float, c.split(",")); EX[f"{k}__{n}"] = dict(ALL[k], cam=(a, e), cam2=(a, e), only="ab")