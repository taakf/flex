import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import math
EX = {}
# left = the side being stretched. Hands and feet that stay on the floor have the same target in start and end.


# ---------- building blocks of this file
def both(f): return dict(L=f(1), R=f(-1))
def arms(f): return dict(AL=f(1), AR=f(-1))


def arch(*j):
    """spine bend joint by joint, lowest first (degrees, - = arches back)"""
    return dict(flex=sum(j), side=0, twist=0, w=[-x for x in j] if sum(j) < 0 else list(j))


def bend(flex, *w): return dict(flex=flex, side=0, twist=0, w=list(w))


def palms(x, y, pole, z=.024, back=False, turn=0.0, curl=.28):
    """both palms flat on the floor (wrist joint 2.4 cm up); back=True: fingers toward +Y"""
    t = 1 if back else -1
    return arms(lambda s: dict(wrist=(x * s, y, z), pole=(pole[0] * s, pole[1], pole[2]), palm=(.18 * s * t, 0, -1), fingers=(turn * s, t, .08), curl=curl))


def facedown(tz, sz, point, toes, x=.06, xs=.10):
    """straight legs of a body lying on its front"""
    return both(lambda s: dict(thigh=(x * s, 1, tz), shin=(xs * s, 1, sz), knee=D, point=point, toes=toes))


def kneel(x=0.0, y=0.0): return both(lambda s: dict(thigh=(x * s, y, -1), shin=(0, 1, -.025), point=77, toes=20))


def feet(y, z=.075, point=0.0, pole=(.03, -1, .9)): return both(lambda s: dict(ankle=(.12 * s, y, z), pole=(pole[0] * s, pole[1], pole[2]), point=point))


def tip(v, t):
    """an offset measured on the upright head, for a head tipped forward by t degrees"""
    a = math.radians(t); return (v[0], v[1] * math.cos(a) - v[2] * math.sin(a), v[1] * math.sin(a) + v[2] * math.cos(a))


def lean(v, t):
    """the same for a head tipped sideways by t degrees (+ = left)"""
    a = math.radians(t); return (v[0] * math.cos(a) + v[2] * math.sin(a), v[1], -v[0] * math.sin(a) + v[2] * math.cos(a))


CROSSED = dict(L=dict(ankle=(-.028, -.364, .0105), pole=(1, -.35, .067), point=25, toes=5), R=dict(ankle=(0, -.232, .012), pole=(-1, -.35, .067), point=25, toes=5))
SEAT = dict(tilt=-3, at=(0, 0, .0214))

# ---------- on the front
UPPER = (.45, .75, 1.1, 1.3, 1.3)                           # the curve sits in the upper back, little in the low back
EX["cobra"] = ex(                                           # low cobra: elbows bent and close to the ribs, belly and hips down
  dict(pelvis=dict(tilt=88.4, at=(0,0,.171)), spine=bend(-5,.6,1,1,1,1), neck=(13.7,0,0), **facedown(-.112,-.09,73.8,4.5), **palms(.235,-.53,(.35,1,.6))),
  dict(pelvis=dict(tilt=83, at=(0,0,.1719)), spine=bend(-53.4,*UPPER), neck=(-23.7,0,0), **facedown(-.1133,-.0921,74.4,.6), **palms(.235,-.53,(.12,1,.15))),
  cam=(76,9), cam2=(38,15), muscles={"abs":1,"upback":.6})
EX["chinlift"] = ex(
  dict(pelvis=dict(tilt=90, at=(0,0,.1796)), spine=bend(-6.7,.3,.6,1,1.3,1.6), neck=(12.6,0,0), **facedown(-.141,-.08,73.6,.8), **palms(.30,.025,(.6,0,.5),z=.030,back=True)),
  dict(pelvis=dict(tilt=92, at=(0,0,.182)), spine=bend(-11.2,.3,.6,1,1.3,1.6), neck=(-70,0,0), **facedown(-.149,-.078,73.5,.5), **palms(.30,.025,(.6,0,.5),z=.030,back=True)),
  cam=(50,12), cam2=(110,20), muscles={"neckback":1,"upback":.5})
def onforearms(y): return arms(lambda s: dict(wrist=(.17*s,y,.024), pole=(.25*s,1,-.5), palm=(-.18*s,0,-1), fingers=(-.08*s,-1,.08), curl=.28))
EX["scorpion"] = ex(
  dict(pelvis=dict(tilt=87.6, at=(0,.123,.167)), spine=bend(-45.1,.9,1.1,1.1,1,.8), neck=(-10,0,0), **both(lambda s: dict(thigh=(.12*s,1,0), shin=(-.084*s,.035,1), point=25)), **onforearms(-.5976)),
  dict(pelvis=dict(tilt=144.3, at=(0,0,.2105)), spine=arch(-18.8,-25.9,-29,-26.1,-19.4), neck=(-57.9,0,0), **both(lambda s: dict(thigh=(.06*s,1,1.693), shin=(-.06*s,-1,.03), point=43.5)), **onforearms(-.5976)),
  cam=(74,9), cam2=(30,20), muscles={"abs":1,"quad":.8,"upback":.8})
W45 = (.572, -.900, .024)                                   # left hand of the chest roll: halfway between sideways and overhead
def rollarms(x, y, pole): return dict(AL=dict(wrist=W45, pole=(.2,.5,1), palm=(-.13,-.13,-1), fingers=(.707,-.707,.08), curl=.25), AR=dict(wrist=(x,y,.024), pole=pole, palm=(.18,.02,-1), fingers=(.15,-1,.08), curl=.28))
EX["chestroll"] = ex(                                       # yaw -90 + roll 90: tilt 90 = face down, tilt 0 = on the left side
  dict(pelvis=dict(yaw=-90, roll=90, tilt=90.8, at=(0,0,.1795)), spine=bend(-7,.3,.6,1,1.3,1.6), neck=(14.2,0,0), L=dict(thigh=(.06,1,-.146), shin=(.10,1,-.079), knee=D, point=73.5, toes=0), R=dict(ankle=(-.181,.882,.030), pole=(-.28,0,-1), point=72, toes=0), **rollarms(-.302,-.40,(-.5,.4,.9))),
  dict(pelvis=dict(yaw=-90, roll=90, tilt=1.6, at=(.2185,.0605,.1364)), spine=dict(flex=-2.4, side=-8.7, twist=5.1, w=[.8,1,1,1,.8]), neck=(-3.9,65.3,-10.4), L=dict(thigh=(0,1,.181), shin=(.04,1,-.024), knee=(-1,0,0), point=35, toes=0), R=dict(ankle=(.470,.430,.075), pole=(-.1,-.1,1), point=18.4, toes=0), **rollarms(-.274,-.413,(-.6,.8,.3))),
  via=dict(pelvis=dict(yaw=-90, roll=90, tilt=45.2, at=(.0947,.0442,.213)), spine=dict(flex=-4.7, side=4.5, twist=2.5, w=[.6,.8,1,1.1,1.2]), neck=(5,30,-5), L=dict(thigh=(.03,1,-.105), shin=(.07,1,.013), knee=(-.7,0,-.7), point=54, toes=0), R=dict(ankle=(.10,.74,.36), pole=(-1,-.1,.1), point=50, toes=0), **rollarms(-.288,-.407,(-.6,.6,.6))),
  cam=(-32,24), cam2=(-90,20), muscles={"pecL":1,"deltL":.7})

# ---------- kneeling
def onpillow(ty, sl, point): return both(lambda s: dict(thigh=(0,ty,-1), shin=(0,1,sl), point=point, toes=15))
def lowback(o, palm, fingers, t, curl):                     # palms on the back of the pelvis, fingers down; t = how far the pelvis leans
    return arms(lambda s: dict(wrist=("pelvis", tip((o[0]*s,o[1],o[2]),t)), pole=(.75*s,1,.1), palm=tip((palm[0]*s,palm[1],palm[2]),t), fingers=tip((fingers[0]*s,fingers[1],fingers[2]),t), curl=curl))
EX["camel"] = ex(                                           # hands stay on the back of the pelvis, hips above the knees, chest lifts first
  dict(pelvis=dict(tilt=0, at=(0,0,.5157)), spine=bend(0,*UPPER), neck=(0,0,0), **onpillow(0,-.1106,76.3), **lowback((.0873,.0334,.13),(-.0116,-1,-.123),(-.0714,.123,-1),0,.204)),
  dict(pelvis=dict(tilt=-6, at=(0,-.012,.5098)), spine=bend(-40,*UPPER), neck=(-8,0,0), **onpillow(.05,-.1124,76.4), **lowback((.0866,.0357,.13),(-.0147,-1,-.0963),(-.0792,.0963,-1),-6,.197)),
  cam=(76,9), cam2=(140,14), muscles={"abs":1,"hipflex":.8,"quad":.5}, props=[(0,-.05,.52,.34,0,.05,.022)], fit_props=True)
EX["wrists"] = ex(
  dict(pelvis=dict(tilt=78, at=(0,0,.5323)), spine=bend(-9,1,1,1,1,.8), neck=(-8,0,0), **kneel(), **palms(.19,-.4783,(.6,1,0))),
  dict(pelvis=dict(tilt=74.4, at=(0,-.2339,.4599)), spine=bend(-6,1,1,1,1,.8), neck=(-14,0,0), **kneel(0,.6446), **palms(.19,-.4783,(.6,1,0))),
  via=dict(pelvis=dict(tilt=76.2, at=(0,-.117,.513)), spine=bend(-7.5,1,1,1,1,.8), neck=(-11,0,0), **kneel(0,.294), **palms(.19,-.4783,(.6,1,0))),
  cam=(80,8), cam2=(140,20), muscles={"wrist":1,"forearm":.9})
EX["puppychin"] = ex(                                       # forehead down -> chin and chest down; knees and hands stay where they are
  dict(pelvis=dict(tilt=136.8, at=(0,.1109,.4871)), spine=bend(-32.8,.4,.7,1,1.3,1.2), neck=(3.2,0,0), **kneel(.40), **palms(.19,-.916,(.7,.1,.7))),
  dict(pelvis=dict(tilt=150, at=(0,0,.4621)), spine=arch(14,-12.3,-12.3,-14.7,-13.5), neck=(-120.1,0,0), **kneel(.44,.26), **palms(.19,-.916,(.7,.1,.7))),
  via=dict(pelvis=dict(tilt=144, at=(0,.0538,.4774)), spine=arch(5.5,-8,-8.9,-12.2,-10.9), neck=(-84.6,0,0), **kneel(.42,.13), **palms(.19,-.916,(.7,.1,.7))),
  cam=(72,12), cam2=(140,20), muscles={"lat":1,"upback":1,"delt":.7})
def pray(ux, uy, uz, f, fy, fz): return arms(lambda s: dict(upper=(ux*s,uy,uz), fore=(-f*s,fy,fz), palm=(-s,0,0), fingers=(-.05*s,fy,fz), curl=.2))
BED = (0, -1.005, .90, .48, 0, .45, .04)
EX["puppybed"] = ex(
  dict(pelvis=dict(tilt=73.3, at=(0,.0604,.529)), spine=bend(-.4,.5,.8,1,1.2,1.2), neck=(48.4,0,0), **kneel(0,-.0998), **pray(-.048,-.9635,-.2634,.5207,.4299,.7376)),
  dict(pelvis=dict(tilt=119.5, at=(0,-.0145,.5259)), spine=bend(-24.3,.5,.8,1,1.2,1.2), neck=(45.8,0,0), **kneel(0,-.0379), **pray(-.0141,-.8927,.4508,.5192,.6739,.5257)),
  cam=(110,14), cam2=(70,12), muscles={"lat":1,"tri":.9,"upback":.7}, props=[BED], fit_props=True)

# ---------- bridges and the chest stand
UPW = (.4, .7, 1, 1.3, 1.3)
EDGE = (0, -.60, .90, .52, 0, .42, .04)
EX["bridgeup"] = ex(
  dict(pelvis=dict(tilt=-90, at=(0,-.06,-.0057)), spine=(0,0,0), neck=(-6.4,0,0), **feet(-.40,.478,0,(.03,.6,1)), **palms(.20,.62,(.5,.3,1))),
  dict(pelvis=dict(tilt=-82.7, at=(0,.32,.93)), spine=bend(-88.5,*UPW), neck=(-20,0,0), **feet(-.40,.495,45,(.03,-.3,1)), **palms(.20,.62,(.6,1,0))),
  via=dict(pelvis=dict(tilt=-90.2, at=(0,.20,.4918)), spine=bend(-54,*UPW), neck=(-25.5,0,0), **feet(-.40,.488,37.1,(.03,.2,1)), **palms(.20,.62,(.5,.2,1))),
  cam=(80,8), cam2=(150,16), muscles={"delt":1,"lat":.8,"upback":.8,"abs":.7}, props=[EDGE], fit_props=True)
BRIDGE = dict(pelvis=dict(tilt=-56.7, at=(0,.092,.814)), spine=bend(-108.5,*UPW), neck=(-20,0,0), **feet(-.20,point=-1.1), **palms(.20,.62,(.6,1,0)))
EX["bridge"] = ex(
  dict(pelvis=dict(tilt=-90, at=(0,0,-.0014)), spine=(0,0,0), neck=(-8.5,0,0), **feet(-.20,point=22.2), **palms(.20,.62,(.6,.3,1))), BRIDGE,
  via=dict(pelvis=dict(tilt=-84, at=(0,.06,.34)), spine=bend(-44,*UPW), neck=(-17.8,0,0), **feet(-.20,point=-26.6), **palms(.20,.62,(.5,.2,1))),
  cam=(80,8), cam2=(150,16), muscles={"abs":1,"hipflex":.8,"delt":.8,"lat":.6})
EX["bridgeclose"] = ex(BRIDGE,
  dict(pelvis=dict(tilt=-52.1, at=(0,.244,.8655)), spine=bend(-139.2,*UPW), neck=(-12,0,0), **feet(-.06,point=10), **palms(.20,.29,(.6,1,0))),
  cam=(80,8), cam2=(150,16), muscles={"abs":1,"hipflex":.9,"upback":.7})
def armsbehind(y): return arms(lambda s: dict(wrist=(.30*s,y,.030), pole=(.6*s,.2,.6), palm=(.18*s,0,-1), fingers=(-.05*s,1,.06), curl=.25))
EX["cheststand"] = ex(
  dict(pelvis=dict(tilt=176.4, at=(0,.1923,.3626)), spine=arch(-15,-18,-18,-18,-14.4), neck=(-60,0,0), **both(lambda s: dict(thigh=(.10*s,.0872,.9962), shin=(0,.0872,.9962), knee=(0,.3,1), point=25)), **armsbehind(.3709)),
  dict(pelvis=dict(tilt=263.5, at=(0,0,.3407)), spine=arch(-26,-34.3,-37.5,-36.7,-30.9), neck=(-89.5,0,0), **both(lambda s: dict(thigh=(.10*s,-.978,.207), shin=(0,-.362,-.932), knee=(0,.3,1), point=20.5)), **armsbehind(.3709)),
  via=dict(pelvis=dict(tilt=220, at=(0,.096,.377)), spine=arch(-20.5,-26.2,-27.7,-27.4,-22.7), neck=(-74.8,0,0), **both(lambda s: dict(thigh=(.10*s,-.595,.804), shin=(0,-.974,.227), knee=(0,.3,1), point=22.8)), **armsbehind(.3709)),
  cam=(72,10), cam2=(30,20), muscles={"abs":1,"upback":.8,"neckfront":.6})

# ---------- sitting and standing
def laced(t, pole):
    """fingers laced behind a head that is tipped forward by t degrees"""
    return arms(lambda s: dict(wrist=("head", tip((.1336*s,.0689,.0641+.005*s),t)), pole=(pole[0]*s,pole[1],pole[2]), palm=tip((-.0105*s,-1,-.1944),t), fingers=tip((-s,.2886,.1569),t), curl=.288))
def hang(sp, nk, pole): return dict(pelvis=SEAT, spine=bend(sp,.5,.8,1,1.3,1.4), neck=(nk,0,0), **CROSSED, **laced(sp+nk-3,pole))
EX["neckhang"] = ex(hang(3,0,(1,-.1,.1)), hang(24,57,(.30,-.35,-1)), via=hang(13.5,28.5,(.8,-.5,-.35)), cam=(100,12), cam2=(60,12), muscles={"neckback":1,"upback":.4})
def tipped(sp, nk):
    t = sp+nk
    return dict(pelvis=SEAT, spine=dict(flex=3,side=sp,twist=0,w=[.5,.8,1,1.3,1.4]), neck=(0,nk,0), **CROSSED,
                AL=dict(wrist=(.40,.02,.024), pole=(.8,.6,0), palm=(-.18,0,-1), fingers=(.3,-1,.08), curl=.28),
                AR=dict(wrist=("head", lean((0,.0192,.2064),t)), pole=(-1,-.15,.5), palm=lean((-.4992,-.0057,-1),t), fingers=lean((1,0,-.8593),t), curl=.454))
EX["neckside"] = ex(tipped(0,0), tipped(-4,-36), via=tipped(-2,-18), cam=(20,12), cam2=(150,16), muscles={"necksideL":1})
def standside(x, z, side, nk, a, b, hand, fx):
    d = lambda t, y: (-math.sin(math.radians(t)), y, math.cos(math.radians(t)))
    return dict(pelvis=dict(tilt=0, at=(x,.02,z)), spine=dict(flex=0,side=side,twist=0,w=[.8,1,1.1,1.1,.9]), neck=(0,nk,0), **both(lambda s: dict(ankle=(.12*s,0,.075), pole=(.02*s,-1,0), point=-4)),
                AL=dict(upper=d(a,-.06), fore=d(b,-.10), palm=(-math.cos(math.radians(b)),0,-math.sin(math.radians(b))), curl=.2), AR=dict(wrist=("kneeR",hand), pole=(-1,.8,0), palm=(1,0,0), fingers=(fx,-.10,-1), curl=.22))
EX["sidebend"] = ex(standside(0,.961,0,0,5,1,(-.0906,-.0013,.3735),-.025), standside(.037,.9605,-40,-12,50,64,(-.0859,-.0005,.2257),.072), cam=(14,10), cam2=(120,14), muscles={"sideL":1,"latL":.7})









