import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
"""Fifth round (22 Dec): stretches that open both sides at once, for more range per minute."""
from kit import *
EX = {}

def mirror(d):
    """the same limb on the other side: x turns around, joint names change their letter"""
    m = lambda v: (-v[0], v[1], v[2])
    o = {}
    for k, v in d.items():
        if k in ("ankle", "wrist") and isinstance(v[0], str): o[k] = (v[0][:-1] + "R", m(v[1]))
        elif isinstance(v, tuple): o[k] = m(v)
        else: o[k] = v
    return o

# Happy baby: on the back, the knees go down beside the ribs, the hands hold the shins just below the feet
def baby(tilt, z, ankle, pole, hand, flex=0, neck=-15):
    L = dict(ankle=ankle, pole=pole, point=0); AL = dict(hand)
    return dict(pelvis=dict(tilt=tilt, at=(0, 0, z)), spine=(flex, 0, 0), neck=(neck, 0, 0), L=L, R=mirror(L), AL=AL, AR=mirror(AL))
def hold(dx, dy, dz, palm, fingers, pole=(.8, .5, -.3), curl=.6):
    return dict(wrist=("ankleL", (dx, dy, dz)), pole=pole, palm=palm, fingers=fingers, curl=curl)
A = baby(-93, .02, (.20, .15, .745), (.35, .3, .1), hold(-.010, .060, -.14, (-.35, -.9, .05), (.62, -.70, .35), curl=.95))
E = baby(-104, .035, (.31, .215, .625), (.75, .75, -.15), hold(-.010, .060, -.10, (-.35, -.9, .05), (.62, -.70, .35), curl=.95), flex=12)
EX["happybaby"] = ex(A, E, cam=(63, 30), cam2=(10, 38), muscles={"glute": 1, "add": .6})


# ---- After the two reviews (22 Dec): the upper back over a pillow, and the high split the way a stiff body does it ----
from poses_back2 import both, arms, bend

# Chest over a pillow: on the back, a rolled pillow under the shoulder blades, the hands carry the head, the feet stand
from poses_back import arch
ROLL = (0, .36, .62, .20, 0, .12, .058)
def over(spine, neck, wr, pole, palm, fingers, curl=.35, tilt=-88, z=.004):
    return dict(pelvis=dict(tilt=tilt, at=(0, 0, z)), spine=spine, neck=(neck, 0, 0), **both(lambda k: dict(ankle=(.12 * k, -.46, .0699), pole=(.03 * k, -.4, 1), point=32)),
                **arms(lambda k: dict(wrist=("head", (wr[0] * k, wr[1], wr[2])), pole=(pole[0] * k, pole[1], pole[2]), palm=(palm[0] * k, palm[1], palm[2]), fingers=(fingers[0] * k, fingers[1], fingers[2]), curl=curl)))
EX["chestpillow"] = ex(
  over(arch(22, 6, 2, 6, 6), 12, (.150, .075, -.030), (1, -.35, .50), (-.35, -.5, .8), (-1, .25, .1)),
  over(arch(26, 8, -16, -22, -14), 3, (.145, .060, -.085), (1, .35, .02), (-.30, -.20, .9), (-1, .30, .05)),
  cam=(78, 11), cam2=(30, 30), muscles={"upback": 1, "pec": .7, "abs": .4}, props=[ROLL], fit_props=True)

# High split: the left hand carries weight on the edge of a bed or bench, so the chest stays tall and the back hip really opens
from poses_split import pel, front, rear, palm as flatpalm
SIDEBED = (.66, -.02, .50, 1.15, 0, .42, .04)
def onbed(x, y, z=.42): return dict(wrist=(x, y, z + .034), pole=(.7, .6, .2), palm=(-.2, 0, -1), fingers=(.15, -1, 0), curl=.16)
def onhip(x, y, z): return dict(wrist=(x, y, z), pole=(-1, .5, .1), palm=(1, .12, -.12), fingers=(.10, -.95, -.30), curl=.34)
EX["splithands"] = ex(
  dict(pelvis=pel(18, .44), spine=(0, 0, 0), neck=(-6, 0, 0), L=front(.44), R=rear(.44), AL=onbed(.47, -.14), AR=onhip(-.215, .02, .565)),
  dict(pelvis=pel(9, .335), spine=(-5, 0, 0), neck=(-1, 0, 0), L=front(.335), R=rear(.335), AL=onbed(.47, -.14), AR=onhip(-.215, .02, .465)),
  cam=(-68, 9), cam2=(-20, 20), muscles={"hamL": 1, "hipflexR": 1}, props=[SIDEBED], fit_props=True)

# Sitting on the heels is there for the top of the feet: only the shins and the feet are lit
from poses_fold import EX as FOLD
EX["heelsit"] = dict(FOLD["heelsit"], muscles={"instep": 1, "shin": 1})
