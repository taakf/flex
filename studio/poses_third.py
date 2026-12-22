import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
"""Third round: exercises that a first-time viewer could not copy from the picture alone (blind test, 22 Dec)."""
from kit import *
import math
from poses_split import EX as SP, low, palm
from poses_hips import EX as HP
from poses_back import EX as BK, palms, bend, facedown, UPPER
from poses_back2 import EX as BL
from poses_fold import EX as FO, legs, arms, OVER, EARS, BEHIND, BLANKETS
EX = {}

# Cobra: hands beside the chest, elbows bent and clearly off the floor
EX["cobra"] = ex(
  dict(pelvis=dict(tilt=88.4, at=(0,0,.171)), spine=bend(-5,.6,1,1,1,1), neck=(13.7,0,0), **facedown(-.112,-.09,73.8,4.5), **palms(.24,-.40,(.25,1,.9))),
  dict(pelvis=dict(tilt=83, at=(0,0,.1719)), spine=bend(-53.4,*UPPER), neck=(-23.7,0,0), **facedown(-.1133,-.0921,74.4,.6), **palms(.24,-.40,(.15,1,.35))),
  cam=(45,14), cam2=(76,9), muscles={"abs":1,"upback":.6})

# Toe crouch: fingertips beside the hips, so the gap under the knees can be seen
FT = dict(pole=(.45,1,0), palm=(0,1,-.2), fingers=(0,-.2,-1), curl=.1)
EX["demipointe"] = ex(
  dict(pelvis=dict(tilt=25, at=(0,.502,.273)), spine=(2,0,0), neck=(-8,0,0), **legs(thigh=(-.01,-.94,.335), shin=(-.101,.842,-.54), point=-15, toes=-42, turn=24), **arms(wrist=(.29,.13,.205), **FT)),
  dict(pelvis=dict(tilt=14, at=(0,.328,.277)), spine=(2,0,0), neck=(-4,0,0), **legs(thigh=(-.02,-.97,-.255), shin=(-.08,.998,.046), point=-4, toes=-88, turn=24), **arms(wrist=(.29,.13,.205), **FT)),
  via=dict(pelvis=dict(tilt=19.5, at=(0,.415,.289)), spine=(2,0,0), neck=(-6,0,0), **legs(thigh=(-.016,-1,.043), shin=(-.095,.965,-.259), point=-9.5, toes=-65, turn=24), **arms(wrist=(.29,.13,.205), **FT)),
  cam=(92,7), cam2=(50,12), muscles={"toes":1,"sole":.8,"calf":.5})

# Kneeling point: a close-up of the back foot; it starts high on the tops of the toes, then the instep sinks
K = FO["kneelpoint"]
EX["kneelpoint"] = ex(
  dict(K["start"], pelvis=dict(tilt=6, at=(0,.12,.627)), L=dict(thigh=(0,.10,-1), shin=(0,.99,-.10), point=34, toes=30)),
  dict(K["end"], pelvis=dict(tilt=8, at=(0,.05,.545)), L=dict(thigh=(0,.10,-1), shin=(0,.985,-.12), point=72, toes=8)),
  cam=(100,8), cam2=(70,10), muscles={"instepL":1,"toesL":.7,"shinL":.6}, near=("kneeL",.66))

# Active front leg in the low split: the heel goes clearly up
EX["splitlift"] = ex(low(.197,0), low(.188,.17), cam=(58,10), cam2=(100,12), muscles={"hipflexL":1,"quadL":.8}, props=[(.145,-.18,.27,.34,0,.12,.05)])

# Small neck movements: head and chest fill the picture
EX["necklift"] = dict(BL["necklift"], cam=(100,8), cam2=(60,16), near=("head",.55))
EX["chinlift"] = dict(BK["chinlift"], cam=(62,8), cam2=(100,12), near=("head",.60))
# Side lift: a low bench, both legs straight, the lower leg clearly up under the bench at the end
C = HP["copenhagen"]
LEG = lambda x, y, z, pt: dict(thigh=(x, y, z), shin=(x, y, z), knee=F, point=pt)
EX["copenhagen"] = ex(
  dict(C["start"], L=LEG(.925,-.009,.36,15)),
  dict(C["end"], pelvis=dict(tilt=0, roll=-79, yaw=0, at=(-.011,0,.385)), L=LEG(.995,-.01,-.085,15), R=LEG(.985,0,-.09,20)),
  cam=(-26,24), cam2=(4,22), muscles={"addL":1,"sideR":.5}, props=[(.80,.06,.80,.62,.31,.37,.03),(1.14,-.19,.06,.06,0,.33,.012),(1.14,.31,.06,.06,0,.33,.012)], fit_props=True)

# Knee over shoulder: both hands on the lower leg, the left arm inside the leg
T = HP["legtoshoulder"]; HAND = dict(wrist=("ankleL",(.05,-.06,-.03)), pole=(.6,-1,-.2), palm=(-.15,1,0), fingers=(-1,-.1,.15), curl=.8)
EX["legtoshoulder"] = dict(T, start=dict(T["start"], AL=HAND), end=dict(T["end"], AL=HAND), cam=(30,16), cam2=(75,14))

# Knee past toes: both hands stay on the knee, nothing hides it
R_ = SP["anklerock"]; ON = lambda y, z: dict(AL=dict(wrist=("kneeL",(.095,y,z)), pole=(.9,.6,-.2), palm=(-.45,-.25,-1), fingers=(-.12,-1,-.22), curl=.42), AR=dict(wrist=("kneeL",(-.108,y+.01,z-.003)), pole=(-1,.4,0), palm=(.55,-.25,-1), fingers=(.20,-1,-.20), curl=.42))
EX["anklerock"] = dict({k: v for k, v in R_.items() if k != "via"}, start=dict(R_["start"], **ON(.13,.105)),
  end=dict(R_["end"], pelvis=dict(tilt=24, at=(0,-.10,None)), spine=(16,0,0), neck=(-10,0,0), **ON(.15,.075)), cam=(76,9), cam2=(-62,12))

# Deep front fold: it starts with straight legs over the head
D_ = FO["frontbend"]
EX["frontbend"] = dict(D_, start=OVER, via=dict(EARS, **BEHIND), cam=(122,30), cam2=(95,16))

# Round fold: the hands stay under the thighs, no fingers stick out on the other side
def under(P, d):
    a, b = P["AL"]["wrist"], P["AR"]["wrist"]
    return dict(P, AL=dict(P["AL"], wrist=(a[0], (a[1][0] + d, a[1][1], a[1][2])), curl=.5), AR=dict(P["AR"], wrist=(b[0], (b[1][0] - d, b[1][1], b[1][2])), curl=.5))
Q = FO["roundfold"]
EX["roundfold"] = dict(Q, start=under(Q["start"], .075), end=under(Q["end"], .080), cam=(66,14), cam2=(100,12))

# Figure four: the lower foot is given as a place in every pose, so the movement really ends with that leg pulled in
G = HP["figure4"]
EX["figure4"] = dict(G, end=dict(G["end"], R=dict(ankle=(-0.13, -0.21, 0.47), pole=(-0.01, 0.345, 0.175), point=15)))

# Flat fold: elbows low at the end, as on the way there
from poses_a import EX as AA
W = AA["pikefold"]
EX["pikefold"] = dict(W, end=dict(W["end"], AL=dict(W["end"]["AL"], pole=(.55,1,.25)), AR=dict(W["end"]["AR"], pole=(-.55,1,.25))))
