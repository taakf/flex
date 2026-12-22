import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
EX = {}


# ---------- helpers: give the LEFT limb, the right one is mirrored ----------
def _m(v):
    return (v[0], (-v[1][0], v[1][1], v[1][2])) if isinstance(v[0], str) else (-v[0], v[1], v[2])


def _mirror(d):
    r = {}
    for k, v in d.items():
        if k in ("ankle", "wrist") and isinstance(v[0], str): r[k] = (v[0][:-1] + "R", _m(v)[1])
        else: r[k] = _m(v) if isinstance(v, tuple) else v
    return r


def legs(**d): return dict(L=d, R=_mirror(d))
def arms(**d): return dict(AL=d, AR=_mirror(d))


def press(f, n=U, side="L", roll=.30, dip=.23):
    """hand lying flat on a surface: f = where the fingers point, n = the direction the surface faces. A small roll keeps the thumb out of the surface."""
    s = 1 if side == "L" else -1
    t = (f[1]*n[2]-f[2]*n[1], f[2]*n[0]-f[0]*n[2], f[0]*n[1]-f[1]*n[0])            # thumb side
    return dict(palm=tuple(-a + s*roll*b for a, b in zip(n, t)), fingers=tuple(a - dip*b for a, b in zip(f, n)))


# ---------- feet ----------
SIT = legs(thigh=(-.113,-.955,-.25), shin=(0,1,-.045), point=72, toes=-8)                 # buttocks on the heels, tops of the feet flat
KNEEHANDS = lambda y: arms(wrist=(.21,y,.045), pole=(.5,1,.3), palm=D, fingers=F, curl=.12)      # palms on the floor in front of the knees: they take the weight
EX["heelsit"] = ex(
  dict(pelvis=dict(tilt=72, at=(0,.20,None)), spine=(8,0,0), neck=(-24,0,0), **legs(thigh=(-.107,-.47,-.87), shin=(0,1,-.045), point=72, toes=-8), **KNEEHANDS(-.13)),
  dict(pelvis=dict(tilt=46, at=(0,.426,None)), spine=(10,0,0), neck=(-18,0,0), **SIT, **KNEEHANDS(-.13)),
  cam=(112,11), cam2=(50,14), muscles={"instep":1,"shin":.8,"quad":.5})
EX["toesit"] = ex(
  dict(pelvis=dict(tilt=78, at=(0,.15,None)), spine=(8,0,0), neck=(-24,0,0), **legs(thigh=(-.09,-.42,-.9), shin=(.03,.945,.335), point=-19, toes=-90), **KNEEHANDS(-.16)),
  dict(pelvis=dict(tilt=56, at=(0,.33,None)), spine=(10,0,0), neck=(-20,0,0), **legs(thigh=(-.09,-.85,-.50), shin=(.03,.945,.335), point=-19, toes=-90), **KNEEHANDS(-.16)),
  cam=(112,10), cam2=(50,14), muscles={"sole":1,"toes":1})
BACK = arms(wrist=(.27,.72,.046), pole=(.25,1,0), curl=0, **press((.7,.7,0)))
EX["insteplift"] = ex(
  dict(pelvis=dict(tilt=-34, at=(0,.426,None)), spine=(8,0,0), neck=(14,0,0), **SIT, **BACK),
  dict(pelvis=dict(tilt=-38, at=(0,.466,None)), spine=(6,0,0), neck=(16,0,0), **legs(thigh=(-.113,-.993,.02), shin=(0,.944,-.329), point=82, toes=-8), **BACK),
  cam=(78,7), cam2=(140,14), muscles={"instep":1,"shin":1})
FT = dict(pole=(.45,1,0), palm=(0,1,-.2), fingers=(0,-.2,-1), curl=.1)                      # hands standing on the fingertips
EX["demipointe"] = ex(
  dict(pelvis=dict(tilt=25, at=(0,.502,.273)), spine=(2,0,0), neck=(-8,0,0), **legs(thigh=(-.01,-.94,.335), shin=(-.101,.842,-.54), point=-15, toes=-42, turn=24), **arms(wrist=(.25,-.09,.205), **FT)),
  dict(pelvis=dict(tilt=14, at=(0,.328,.277)), spine=(2,0,0), neck=(-4,0,0), **legs(thigh=(-.02,-.97,-.255), shin=(-.08,.998,.046), point=-4, toes=-88, turn=24), **arms(wrist=(.25,-.09,.205), **FT)),
  via=dict(pelvis=dict(tilt=19.5, at=(0,.415,.289)), spine=(2,0,0), neck=(-6,0,0), **legs(thigh=(-.016,-1,.043), shin=(-.095,.965,-.259), point=-9.5, toes=-65, turn=24), **arms(wrist=(.25,-.09,.205), **FT)),
  cam=(100,8), cam2=(150,14), muscles={"toes":1,"sole":.8,"calf":.5})
WALL = dict(AL=dict(wrist=(.16,-.596,1.36), pole=(.4,.2,-1), curl=0, **press(U,B)), AR=dict(upper=(-.18,.02,-1), fore=(-.10,-.14,-1)))
EX["heelraise"] = ex(
  dict(pelvis=dict(tilt=0, at=(0,0,.962)), **legs(ankle=(.10,-.078,.078), pole=F, point=0, toes=0), **WALL),
  dict(pelvis=dict(tilt=0, at=(0,-.113,1.064)), **legs(ankle=(.10,-.191,.180), pole=F, point=64, toes=-62), **WALL),
  cam=(112,6), cam2=(60,8), muscles={"calf":1,"sole":.5}, props=[(0,-.67,.56,.05,0,1.90,.015)], fit_props=True)
SITTING = dict(pelvis=dict(tilt=-14, at=(0,0,None), rest=dict(seat=1)), spine=(6,0,0), neck=(6,0,0), **arms(wrist=(.25,.26,.046), pole=(.3,1,0), curl=0, **press((.6,.8,0))))
EX["pointhold"] = ex(
  dict(**SITTING, **legs(thigh=(-.045,-1,.068), shin=(-.045,-1,-.094), knee=U, point=-18, toes=-18)),
  dict(**SITTING, **legs(thigh=(-.045,-1,.043), shin=(-.045,-1,-.028), knee=U, point=84, toes=4)),
  cam=(40,12), cam2=(90,7), muscles={"calf":.8,"sole":1,"instep":.5})
# both hands on the right thigh, the left one on top of the right one
EX["kneelpoint"] = ex(
  dict(pelvis=dict(tilt=4, at=(0,.10,.598)), L=dict(thigh=(0,.06,-1), shin=(0,.98,-.14), point=48, toes=20), R=dict(ankle=(-.12,-.45,.075), pole=(-.05,-1,.8)),
    AL=dict(wrist=("kneeR",(.072,.147,.206)), pole=(1,.25,-.5), palm=(-.171,.409,-.945), fingers=(-.807,-.554,-.253), curl=.27), AR=dict(wrist=("kneeR",(-.003,.175,.161)), pole=(-.8,.9,-.2), palm=(.305,.191,-.98), fingers=(.072,-.966,-.268), curl=.34)),
  dict(pelvis=dict(tilt=8, at=(0,.05,.561)), L=dict(thigh=(0,.10,-1), shin=(0,.98,-.14), point=67, toes=6), R=dict(ankle=(-.12,-.45,.075), pole=(-.05,-1,.8)),
    AL=dict(wrist=("kneeR",(.073,.167,.190)), pole=(1,.25,-.5), palm=(-.173,.313,-.981), fingers=(-.81,-.574,-.193), curl=.27), AR=dict(wrist=("kneeR",(-.002,.190,.141)), pole=(-.8,.9,-.2), palm=(.302,.09,-.995), fingers=(.068,-.988,-.169), curl=.34)),
  cam=(76,7), cam2=(140,14), muscles={"instepL":1,"toesL":.7})

# ---- folds on the shoulders, always on folded blankets: shoulders and upper arms on the blankets, neck free, back of the head on the floor 8 cm lower.
# The shoulders stay in the same place (y = .10) in all of them, so one picture leads to the next. ----
def nape(f): return dict(flex=f, side=0, twist=0, w=[3,1.5,.6,.2])          # the neck bends mostly at its base, the back of the head lies flat on the floor
BLANKETS = [(0,-.079,.75,.42,0,.027,.012), (0,-.075,.742,.416,.027,.0535,.012), (0,-.077,.75,.42,.0535,.08,.012)]
BEHIND = arms(wrist=(.25,-.445,.069), pole=(.5,.1,1.84), palm=(-.25,-.315,-1), fingers=(0,-1,-.315), curl=.12)      # arms along the other way: upper arms on the blankets, hands on the floor
OVER = dict(pelvis=dict(tilt=-220, at=(0,.005,.610)), spine=(72,0,0), neck=nape(57), **legs(thigh=(-.06,.85,-.428), shin=(-.02,.85,-.428), knee=(0,-.4,-.9), point=10, toes=-75), **BEHIND)
EARS = dict(pelvis=dict(tilt=-290.3, at=(0,.196,.510)), spine=(144.3,0,0), neck=nape(54.9), **legs(thigh=(.13,.334,-.943), shin=(0,1,-.036), point=74, toes=-10))
EX["plough"] = ex(
  dict(pelvis=dict(tilt=-148, at=(0,-.330,.353)), spine=(38,0,0), neck=nape(-.7), **legs(thigh=(.02,.96,.20), shin=(0,-.72,.69), point=25, toes=0), **BEHIND),
  OVER, via=dict(pelvis=dict(tilt=-187, at=(0,-.178,.533)), spine=(56,0,0), neck=nape(33), **legs(thigh=(-.022,.935,-.02), shin=(-.035,.50,.80), knee=(0,-.4,-.9), point=8, toes=-40), **BEHIND),
  cam=(86,9), cam2=(130,16), muscles={"lowback":1,"upback":.9,"ham":.8,"neckback":.6}, props=BLANKETS, fit_props=True)
EX["kneesears"] = ex(
  OVER, dict(EARS, **BEHIND),
  via=dict(pelvis=dict(tilt=-253, at=(0,.103,.582)), spine=(106,0,0), neck=nape(56.5), **legs(thigh=(.06,.58,-.81), shin=(0,1,.15), knee=(0,-.4,-.9), point=38, toes=-30), **BEHIND),      # feet lifted a little while they turn over
  cam=(86,9), cam2=(150,16), muscles={"lowback":1,"upback":1,"neckback":.8}, props=BLANKETS, fit_props=True)
EX["frontbend"] = ex(
  dict(pelvis=dict(tilt=-295, at=(0,.206,.497)), spine=(148.5,0,0), neck=nape(55.8), **legs(thigh=(.138,.372,-.923), shin=(0,1,-.035), point=74, toes=-10), **arms(wrist=("kneeL",(.081,-.088,.204)), pole=(1,-.26,.36), palm=(-.616,-.52,-.682), fingers=(-.721,.681,.128), curl=.30)),
  dict(pelvis=dict(tilt=-322, at=(0,.263,.424)), spine=(172,0,0), neck=nape(61), **legs(thigh=(.18,.587,-.81), shin=(0,1,-.030), point=75, toes=-10), **arms(wrist=("kneeL",(.074,-.122,.177)), pole=(1,-.3,.4), palm=(-.513,-.396,-.838), fingers=(-.759,.628,.168), curl=.31)),
  cam=(100,9), cam2=(155,16), muscles={"lowback":1,"upback":1,"neckback":.9}, props=BLANKETS, fit_props=True)
# the same fold supported: hands hold the back, the legs lie level on a bed behind the head
BED = [(0,.89,.86,.50,0,.23,.015), (0,.885,.90,.53,.23,.45,.045)]
HOLD = arms(wrist=(.110,-.053,.316), pole=(.12,-1,-.015), palm=(-.133,1.029,.117), fingers=(-.206,-.089,.976), curl=.115)
EX["ploughbed"] = ex(
  dict(pelvis=dict(tilt=-203, at=(0,-.038,.609)), spine=(52,0,0), neck=nape(62.6), **legs(thigh=(-.02,.80,-.60), shin=(-.03,-.25,.97), knee=(0,0,-1), point=35, toes=0), **HOLD),
  dict(pelvis=dict(tilt=-201, at=(0,-.042,.610)), spine=(50,0,0), neck=nape(62.6), **legs(thigh=(-.045,1,-.119), shin=(-.03,1,-.119), knee=(0,0,-1), point=74, toes=-8), **HOLD),
  cam=(80,9), cam2=(48,16), muscles={"lowback":1,"upback":.9,"ham":.7,"neckback":.5}, props=BLANKETS+BED, fit_props=True)
# ---- round back, sitting and standing ----
# roundfold: each forearm passes under both thighs, the hand comes up around the outside of the OTHER thigh
EX["roundfold"] = ex(
  dict(pelvis=dict(tilt=-22.4, at=(0,0,None), rest=dict(seat=1)), spine=(70,0,0), neck=(74,0,0), **legs(ankle=(.06,-.55,.078), pole=(-.08,-.3,1), point=38.7, toes=0),
    AL=dict(wrist=("kneeL",(-.051,.043,-.240)), pole=(1,-.1,-.9), palm=(-.002,.72,.756), fingers=(-.995,.086,.049), curl=.15), AR=dict(wrist=("kneeR",(.051,.003,-.165)), pole=(-1,-.1,-.9), palm=(.002,.72,.756), fingers=(.995,.086,.049), curl=.15)),
  dict(pelvis=dict(tilt=4.5, at=(0,0,None), rest=dict(seat=1)), spine=(74,0,0), neck=(21,0,0), **legs(ankle=(.065,-.90,.080), pole=(-.08,-.3,1), point=8, toes=0),
    AL=dict(wrist=("kneeL",(-.059,.119,-.133)), pole=(1,.9,-.35), palm=(.049,.086,1.039), fingers=(-.995,.036,.093), curl=.15), AR=dict(wrist=("kneeR",(.083,.037,-.097)), pole=(-1,.9,-.35), palm=(-.049,.086,1.039), fingers=(.995,.036,.093), curl=.34)),
  cam=(72,10), cam2=(20,20), muscles={"lowback":1,"upback":.9,"ham":.5,"neckback":.5})
def standing(pt, z=.078): return legs(ankle=(.10,-.078,z), pole=F, point=pt, toes=0)
EX["rolldown"] = ex(
  dict(pelvis=dict(tilt=0, at=(0,0,.963)), spine=dict(flex=14, side=0, twist=0, w=[.2,.4,.8,1.2,1.4]), neck=(46,0,0), **standing(-4), **arms(upper=(.16,-.08,-1), fore=(.05,-.14,-1), palm=(-.95,.35,0), fingers=(-.02,-.10,-1), curl=.36)),
  dict(pelvis=dict(tilt=45, at=(0,.107,.997)), spine=dict(flex=88, side=0, twist=0, w=[1,1,1,1,.8]), neck=(26,0,0), **standing(8,.070), **arms(upper=(.03,-.05,-1), fore=(-.04,-.08,-1), palm=(-.55,.8,0), fingers=(-.05,-.06,-1), curl=.38)),
  cam=(74,8), cam2=(28,12), muscles={"lowback":1,"upback":.8,"ham":.7})

# ---- on the back ----
def pike(chest, sp, nk, el, **a):   # straight legs together, el degrees above the horizontal toward the head
    e = math.radians(el); y, z = math.cos(e), math.sin(e); d = (-.066, y, z)
    return dict(pelvis=dict(tilt=chest-sp, at=(0,0,None)), spine=dict(flex=sp, side=0, twist=0, w=[2,1.5,.7,.3,.1]), neck=dict(flex=nk, side=0, twist=0, w=[4,1,-1,-2]),
                **legs(thigh=d, shin=d, knee=(0,z,-y), point=8, toes=0), **a)
EX["lyingpike"] = ex(
  pike(-90, 5, -7, 86, **arms(wrist=("kneeL",(.127,-.098,-.080)), pole=(1,-.2,-.5), palm=(-.293,.978,.142), fingers=(-.871,-.315,.377), curl=.233)),
  pike(-93, 35, -4, 31, **arms(wrist=("kneeL",(.121,.095,.081)), pole=(1,-.35,-.1), palm=(-.664,.486,-.593), fingers=(-.673,-.016,.739), curl=.46)),
  via=pike(-91.5, 20, -5.4, 58, **arms(wrist=("kneeL",(.126,.020,.086)), pole=(1,-.28,-.3), palm=(-.618,.777,-.271), fingers=(-.696,-.331,.637), curl=.428)),
  cam=(96,9), cam2=(48,20), muscles={"ham":1,"lowback":.8})

# ---- deep squat, the hands hold a bed edge (feet and hands stay where they are) ----
EDGE = [(0,-.696,.86,.40,0,.23,.015), (0,-.706,.90,.43,.23,.45,.045)]
GRIP = arms(wrist=(.17,-.513,.465), pole=(.35,.25,-1), palm=(-.109,-.007,-1), fingers=(.06,-1,.30), curl=.568)
def seat(tilt, nk, y, z, pt, az, tn, px):
    return dict(pelvis=dict(tilt=tilt, at=(0,y,z)), spine=dict(flex=3, side=0, twist=0, w=[1.2,1,.9,.6,.3]), neck=(nk,0,0), **legs(ankle=(.18,0,az), pole=(px,-1,.3), turn=tn, point=pt, toes=0), **GRIP)
EX["squathold"] = ex(seat(45,-28,.270,.655,-24.5,.063,0,.532), seat(20,-18,.293,.275,-18.5,.059,6.9,.415), via=seat(33,-23,.339,.430,-19.7,.061,7.2,.409),
  cam=(78,9), cam2=(125,14), muscles={"calf":1,"add":.6}, props=EDGE, fit_props=True)

# ---- hollow body: low back on the floor, shoulders and legs just off it ----
def lying(chest, sp, neck, thigh, shin, point, up, fore, palm):
    return dict(pelvis=dict(tilt=chest-sp, at=(0,0,None)), spine=dict(flex=sp, side=0, twist=0, w=[1.6,1.4,1,.6,.4]), neck=neck, **legs(thigh=thigh, shin=shin, knee=U, point=point, toes=0), **arms(upper=up, fore=fore, palm=palm, fingers=fore, curl=.17))
EX["hollow"] = ex(
  lying(-90, 11, dict(flex=-5.6, side=0, twist=0, w=[4,1,-1,-2]), (-.02,-.04,1), (-.03,-1,-.02), 25, (0,.02,1), (0,.02,1), (-.45,-1,0)),
  lying(-69, 42, dict(flex=10, side=0, twist=0, w=[1,1,1,1]), (-.052,-1,.17), (-.052,-1,.17), 42, (-.05,.90,.43), (-.10,.90,.43), (-.45,-.38,.80)),
  cam=(66,9), cam2=(28,22), muscles={"abs":1})
