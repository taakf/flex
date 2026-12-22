"""Every exercise in one place, with the final choice of camera. Used for the final pictures."""
import os, runpy
H = os.path.dirname(os.path.abspath(__file__))
EX = {}
for f in ("poses_a.py", "poses_split.py", "poses_hips.py", "poses_back.py", "poses_back2.py", "poses_fold.py", "poses_own.py", "poses_third.py", "poses_fourth.py", "poses_fifth.py", "poses_sixth.py", "poses_seventh.py"):
    p = os.path.join(H, f)
    if os.path.exists(p):
        for k, v in runpy.run_path(p)["EX"].items(): EX[k] = v
OVER = {}
o = os.path.join(H, "poses_over.py")
if os.path.exists(o): OVER = runpy.run_path(o)["OVER"]
for k, v in OVER.items():
    if k in EX: EX[k] = dict(EX[k], **v)