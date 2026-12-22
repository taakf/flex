import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
EX = {}
# left = the side being stretched


def palm(x, y, pole=(.5, .8, .2), f=(0, -1), z=.034, curl=.14):
    """palm really flat on the floor: thumb side a little higher, so heel of the hand, knuckles and fingertips all touch. f = where the fingers point"""
    s = 1 if x >= 0 else -1; fx, fy = f[0] * s, f[1]
    return dict(wrist=(x, y, z), pole=(pole[0] * s, pole[1], pole[2]), palm=(.25 * fy * s, -.25 * fx * s, -1), fingers=(fx, fy, 0), curl=curl)


def tip(x, y, z=.17, pole=(.35, .9, .1), slope=.45, curl=.24):
    """hand tented on its fingertips: fingers point down and a little forward, wrist z above the floor"""
    s = 1 if x >= 0 else -1; d = (1 - slope * slope) ** .5
    return dict(wrist=(x, y, z), pole=(pole[0] * s, pole[1], pole[2]), palm=(0, d, -slope), fingers=(.12 * s, -slope, -d), curl=curl)


LU = dict(AL=grab("kneeL",.068,-.168,-.117,palm=(-.036,.883,-.467),fingers=(-1,0,.1),pole=(.8,0,-.5),curl=.42), AR=grab("kneeL",-.13,-.207,-.178,palm=(-.036,.883,-.467),fingers=(1,0,-.1),pole=(-1,0,.4),curl=.42))
EX["legup"] = ex(
  dict(pelvis=dict(tilt=-90, at=(0,0,None)), neck=(-19,0,0), L=dict(thigh=(.10,.47,.88), shin=(0,-.975,.20), knee=(-.034,.829,-.438), point=15), R=dict(thigh=(-.03,-1,0), shin=(-.03,-1,-.03), knee=U, point=18), **LU),
  dict(pelvis=dict(tilt=-90, at=(0,0,None)), neck=(-19,0,0), L=dict(thigh=(.10,.47,.88), shin=(.10,.47,.88), knee=(-.034,.829,-.438), point=-6), R=dict(thigh=(-.03,-1,0), shin=(-.03,-1,-.03), knee=U, point=18), **LU),
  cam=(70,12), cam2=(20,24), muscles={"hamL":1,"calfL":.4})
JH = dict(AL=grab("ankleL",.07,.085,.09,palm=(0,-1,0),fingers=(-.85,0,-.5),pole=(1,.3,.1),curl=.5), AR=grab("ankleR",-.07,.085,.09,palm=(0,-1,0),fingers=(.85,0,-.5),pole=(-1,.3,.1),curl=.5))
EX["jackknife"] = ex(
  dict(pelvis=dict(tilt=46, at=(0,.284,.603)), spine=(48,0,0), neck=(22,0,0), L=dict(ankle=(.11,0,.075), pole=(.12,-1,.2), point=-25), R=dict(ankle=(-.11,0,.075), pole=(-.12,-1,.2), point=-25), **JH),
  dict(pelvis=dict(tilt=113, at=(0,.075,1.008)), spine=(48,0,0), neck=(8,0,0), L=dict(ankle=(.11,0,.075), pole=(.12,-1,.2), point=0), R=dict(ankle=(-.11,0,.075), pole=(-.12,-1,.2), point=0), **JH),
  via=dict(pelvis=dict(tilt=79, at=(0,.215,.84)), spine=(48,0,0), neck=(16,0,0), L=dict(ankle=(.11,0,.075), pole=(.12,-1,.2), point=-22), R=dict(ankle=(-.11,0,.075), pole=(-.12,-1,.2), point=-22), **JH),
  cam=(78,8), cam2=(150,14), muscles={"ham":1,"calf":.5})
EX["leanback"] = ex(
  dict(pelvis=dict(tilt=0, at=(0,0,None)), neck=(4,0,0), L=kneelleg(.10), R=kneelleg(-.10),
       AL=grab("chest",-.02,-.285,-.035,palm=(-.35,1,-.15),fingers=(-.7,.35,.62),pole=(.43,-.25,-.87),curl=.32), AR=grab("chest",.02,-.240,-.035,palm=(.30,1,-.1),fingers=(.7,.14,.68),pole=(-.43,-.23,-.88),curl=.32)),
  dict(pelvis=dict(tilt=-37, at=(0,.253,None)), neck=(12,0,0), L=dict(thigh=(.08,-.60,-.80), shin=(0,1,-.035), point=72), R=dict(thigh=(-.08,-.60,-.80), shin=(0,1,-.035), point=72),
       AL=grab("chest",-.02,-.249,.144,palm=(-.35,.71,-.72),fingers=(-.7,.65,.28),pole=(.43,-.72,-.54),curl=.32), AR=grab("chest",.02,-.213,.117,palm=(.30,.74,-.68),fingers=(.7,.52,.46),pole=(-.43,-.71,-.56),curl=.32)),
  cam=(66,8), cam2=(20,14), muscles={"quad":1,"hipflex":.5})
EX["leglifts"] = ex(
  dict(pelvis=dict(tilt=7, at=(0,0,None)), spine=(17,0,0), neck=(-8,0,0), L=dict(thigh=(-.02,-1,.04), shin=(-.02,-1,-.04), knee=U, point=25), R=dict(thigh=(.02,-1,.04), shin=(.02,-1,-.04), knee=U, point=25), AL=palm(.24,-.51), AR=palm(-.24,-.51)),
  dict(pelvis=dict(tilt=7, at=(0,0,None)), spine=(19,0,0), neck=(-8,0,0), L=dict(thigh=(-.02,-1,.235), shin=(-.02,-1,.235), knee=U, point=30), R=dict(thigh=(.02,-1,.235), shin=(.02,-1,.235), knee=U, point=30), AL=palm(.24,-.51), AR=palm(-.24,-.51)),
  cam=(70,8), cam2=(20,16), muscles={"hipflex":1,"quad":.8})
EX["deadlift"] = ex(
  dict(pelvis=dict(tilt=5, at=(0,.03,.958)), neck=(0,0,0), L=dict(ankle=(.06,0,.075), pole=(.1,-1,0), point=-9), R=dict(thigh=(-.04,.12,-1), shin=(0,.75,-.66), knee=F, point=15), AL=dict(upper=(.22,-.05,-1), fore=(.08,-.2,-1)), AR=dict(upper=(-.22,-.05,-1), fore=(-.08,-.2,-1))),
  dict(pelvis=dict(tilt=86, at=(0,.13,1.0)), neck=(-8,0,0), L=dict(ankle=(.06,0,.075), pole=(.1,-1,0), point=-3), R=dict(thigh=(-.02,1,.03), shin=(0,1,.03), knee=D, point=10), AL=dict(upper=(.04,-.05,-1), fore=(0,-.08,-1)), AR=dict(upper=(-.04,-.05,-1), fore=(0,-.08,-1))),
  cam=(82,8), cam2=(30,16), muscles={"hamL":1,"gluteL":.7})
EX["squat"] = ex(
  dict(pelvis=dict(tilt=24, at=(0,.25,.66)), spine=(8,0,0), neck=(-12,0,0), L=dict(ankle=(.18,0,.07), pole=(.45,-1,.3), turn=20, point=-26), R=dict(ankle=(-.18,0,.07), pole=(-.45,-1,.3), turn=20, point=-26),
       AL=dict(wrist=(.027,-.36,.95), pole=(.4,.1,-1), palm=RR, fingers=(0,-.4,.92)), AR=dict(wrist=(-.027,-.36,.95), pole=(-.4,.1,-1), palm=LL, fingers=(0,-.4,.92))),
  dict(pelvis=dict(tilt=20, at=(0,.22,.29)), spine=(14,0,0), neck=(-18,0,0), L=dict(ankle=(.18,0,.062), pole=(.45,-1,.3), turn=20, point=-28), R=dict(ankle=(-.18,0,.062), pole=(-.45,-1,.3), turn=20, point=-28),
       AL=dict(wrist=(.027,-.38,.60), pole=(.1,.1,-1), palm=RR, fingers=(0,-.4,.92)), AR=dict(wrist=(-.027,-.38,.60), pole=(-.1,.1,-1), palm=LL, fingers=(0,-.4,.92))),
  via=dict(pelvis=dict(tilt=22, at=(0,.235,.475)), spine=(11,0,0), neck=(-15,0,0), L=dict(ankle=(.18,0,.068), pole=(.45,-1,.3), turn=20, point=-33), R=dict(ankle=(-.18,0,.068), pole=(-.45,-1,.3), turn=20, point=-33),
       AL=dict(wrist=(.027,-.37,.78), pole=(.25,.1,-1), palm=RR, fingers=(0,-.4,.92)), AR=dict(wrist=(-.027,-.37,.78), pole=(-.25,.1,-1), palm=LL, fingers=(0,-.4,.92))),
  cam=(42,9), cam2=(120,12), muscles={"calf":1,"add":.6})


KY, KZ = .07, .081                      # left knee joint on the pillow
CUSH = (.13, KY - .07, .42, .30, 0, .05, .03)


def lun(tilt, lean, shin=(0, 1, -.125), point=76, x=.05, y=KY, z=KZ, heel=-.56):
    """lunge with the left knee on a flat pillow: the knee stays where it is, the thigh leans `lean` degrees forward, the right foot stays flat"""
    a, t = math.radians(lean), math.radians(tilt); d = (x, math.sin(a), -math.cos(a)); q = .443 / (1 + x * x) ** .5
    hy, hz = y - q * d[1], z - q * d[2]                                     # hip joints
    dy, dz = hy - heel, hz - .075; c = (dy * dy + dz * dz) ** .5            # right hip to right ankle, then the slope of the right shin
    up = math.acos((.443 ** 2 + c * c - .45 ** 2) / (2 * .443 * c)) - math.atan2(dz, dy)
    p = math.degrees(math.atan2(hy - .443 * math.cos(up) - heel, hz + .443 * math.sin(up) - .075)) + 2
    return dict(pelvis=dict(tilt=tilt, at=(0, hy + .057 * math.cos(t), hz + .057 * math.sin(t) + .001)),
                L=dict(thigh=d, shin=shin, point=point), R=dict(ankle=(-.12, heel, .075), pole=(-.05, -1, .8), point=p))


def on(dx, dy, dz, palm=(.1,-.25,-1), fingers=(.08,-1,-.22), pole=(-.6,1,-.3), curl=.42):
    """hand resting on the right thigh or knee"""
    return dict(wrist=("kneeR", (dx, dy, dz)), palm=palm, fingers=fingers, pole=pole, curl=curl)


def lh(dz): return on(.050, .125, dz, palm=(-.20,-.10,-1), fingers=(-.80,-.60,-.20), pole=(1,.1,.1), curl=.40)      # left hand lying on top of the right hand
EX["lunge"] = ex(
  dict(lun(2,2), spine=(0,0,0), neck=(0,0,0), AL=lh(.176), AR=on(-.02,.155,.134,fingers=(.08,-1,-.33))),
  dict(lun(-6,31), spine=(3,0,0), neck=(3,0,0), AL=lh(.153), AR=on(-.02,.155,.106)),
  via=dict(lun(-1,17), spine=(1.5,0,0), neck=(1.5,0,0), AL=lh(.164), AR=on(-.02,.155,.119,fingers=(.08,-1,-.28))),
  cam=(72,9), cam2=(20,14), muscles={"hipflexL":1,"quadL":.75}, props=[CUSH])
EX["lungereach"] = ex(
  dict(lun(2,2), spine=(0,0,0), neck=(0,0,0),
       AL=dict(upper=(.2,.02,-1), fore=(.08,-.15,-1), palm=(-1,.25,0), fingers=(.02,-.2,-1), curl=.3), AR=on(-.02,.175,.140)),
  dict(lun(-4,31), spine=(0,-28,0), neck=(0,-6,0),
       AL=dict(upper=(-.18,-.06,1), fore=(-.66,-.10,.75), palm=(-.70,0,-.71), fingers=(-.73,-.1,.68), curl=.2), AR=on(-.02,.175,.117,pole=(-.7,1,0))),
  via=dict(lun(-3,28), spine=(0,-12,0), neck=(0,-3,0),                      # elbow low on the way up: the hand passes beside the face and never leaves the picture
       AL=dict(upper=(.86,-.05,-.50), fore=(-.10,-.07,.99), palm=(-.80,-.12,-.58), fingers=(-.58,-.05,.81), curl=.3), AR=on(-.02,.175,.120,pole=(-.68,1,-.05))),
  cam=(32,10), cam2=(110,12), muscles={"hipflexL":1,"quadL":.6,"sideL":.7}, props=[CUSH])
LFE = dict(pelvis=dict(tilt=-2, at=(0,-.10,None)), spine=(-4,0,0), neck=(0,0,0), L=dict(thigh=(.05,.50,-.86), shin=(-.03,.37,.93), point=35), R=dict(ankle=(-.12,-.56,.075), pole=(-.05,-1,.8), point=-3),
       AL=grab("ankleL",.073,.075,.135,palm=(-1,-.1,.1),fingers=(-.05,.55,-.83),pole=(.9,.3,.1),curl=.62), AR=grab("kneeR",-.01,.118,.075,palm=(0,-.15,-1),fingers=(.1,-.98,.1),pole=(-.6,1,-.3),curl=.35))
EX["lungefoot"] = ex(
  dict(lun(0,17), spine=(0,0,0), neck=(0,0,0),
       AL=grab("ankleL",.10,-.20,.42,palm=(-1,0,0),fingers=(0,.5,-.85),pole=(.9,.3,.1),curl=.35), AR=on(-.02,.155,.114)),
  dict(lun(-4,31,shin=(-.03,.37,.93),point=35,z=.049), spine=(-2,0,0), neck=(0,0,0),
       AL=grab("ankleL",.073,.075,.135,palm=(-1,-.1,.1),fingers=(-.05,.55,-.83),pole=(.9,.3,.1),curl=.62), AR=on(-.02,.155,.103)),
  cam=(82,8), cam2=(150,14), muscles={"quadL":1,"hipflexL":.9}, props=[CUSH])
EX["lungehead"] = ex(LFE,
  dict(pelvis=dict(tilt=16, at=(0,-.24,None)), spine=dict(flex=-78,side=0,twist=0,w=[1,1,1,1,1]), neck=(-26,0,0), L=dict(thigh=(.05,.82,-.57), shin=(-.15,.42,.90), point=50), R=dict(ankle=(-.12,-.56,.075), pole=(-.05,-1,.8), point=-17),
       AL=grab("ankleL",.075,.045,.165,palm=(-1,0,0),fingers=(0,.6,-.8),pole=(.6,-.3,1),curl=.6), AR=grab("ankleL",-.095,.045,.165,palm=(1,0,0),fingers=(0,.6,-.8),pole=(-1,-.2,1),curl=.6)),
  via=dict(pelvis=dict(tilt=8, at=(0,-.18,None)), spine=dict(flex=-40,side=0,twist=0,w=[1,1,1,1,1]), neck=(-10,0,0), L=dict(thigh=(.05,.68,-.73), shin=(-.09,.40,.92), point=42), R=dict(ankle=(-.12,-.56,.075), pole=(-.05,-1,.8), point=-9),
       AL=grab("ankleL",.080,.055,.16,palm=(-1,0,0),fingers=(0,.6,-.8),pole=(1,.3,.5),curl=.6), AR=dict(wrist=(-.36,-.10,1.02), pole=(-.8,-.6,.1), palm=(.6,.5,-.3), fingers=(.1,.3,.95), curl=.3)),
  cam=(80,8), cam2=(150,14), muscles={"hipflexL":1,"quadL":1,"abs":.6})
EX["anklerock"] = ex(
  dict(pelvis=dict(tilt=18, at=(0,.10,None)), spine=(14,0,0), neck=(-8,0,0), L=dict(ankle=(.11,-.32,.075), pole=(.1,-1,.6), point=-9), R=kneelleg(-.05),
       AL=dict(wrist=(.215,-.24,.625), pole=(.9,.6,-.2), palm=(-.45,-.25,-1), fingers=(-.12,-1,-.22), curl=.42), AR=dict(wrist=(.012,-.23,.622), pole=(-1,.4,0), palm=(.55,-.25,-1), fingers=(.20,-1,-.20), curl=.42)),
  dict(pelvis=dict(tilt=40, at=(0,-.10,None)), spine=(40,0,0), neck=(-12,0,0), L=dict(ankle=(.11,-.32,.075), pole=(.1,-1,.6), point=-40), R=dict(thigh=(-.04,.526,-.851), shin=(0,1,-.03), point=74), AL=palm(.27,-.69,pole=(.6,.8,.2)), AR=palm(-.05,-.69,pole=(.6,.8,.2))),
  via=dict(pelvis=dict(tilt=29, at=(0,.0,None)), spine=(27,0,0), neck=(-10,0,0), L=dict(ankle=(.11,-.32,.075), pole=(.1,-1,.6), point=-27), R=dict(thigh=(-.045,.27,-.96), shin=(0,1,-.033), point=73),
       AL=dict(wrist=(.40,-.46,.40), pole=(.7,.9,0), palm=(-.35,.2,-.9), fingers=(0,-.95,-.3), curl=.3), AR=dict(wrist=(-.12,-.46,.40), pole=(-.8,.8,0), palm=(.35,.2,-.9), fingers=(0,-.95,-.3), curl=.3)),
  cam=(92,9), cam2=(35,14), muscles={"calfL":1})


def pel(tilt, z, roll=0):
    """pelvis placed so that the middle of the two hip joints is z above the floor"""
    return dict(tilt=tilt, roll=roll, at=(0, 0, z + .057 * math.sin(math.radians(tilt)) + .001))


def front(z, point=8, up=0, x=-.03, foot=.070):
    """straight front leg from a hip joint z above the floor down to the heel on the floor (up: heel this much higher)"""
    q = (z - foot - up) / .893; d = (x, -(1 - q * q) ** .5, -q); return dict(thigh=d, shin=d, knee=U, point=point)


def rear(z, point=77, x=.03, knee=.036):
    """back leg from a hip joint z above the floor: knee, shin and top of the foot on the floor"""
    q = (z - knee) / .443; return dict(thigh=(x, (1 - q * q) ** .5, -q), shin=(.02, 1, -.045), knee=D, point=point)


def raised(slope, point=70, x=.03):
    """straight back leg that rises toward the foot (shin on a pillow)"""
    return dict(thigh=(x, 1, slope), shin=(x, 1, slope), knee=D, point=point)


def half(tilt, back, y=.10, x=.05, heel=-.589):
    """half split: the right knee stays on its pillow, the right thigh leans `back` degrees toward the heel, the left heel stays planted"""
    a, t = math.radians(back), math.radians(tilt); d = (-x, -math.sin(a), -math.cos(a)); q = .443 / (1 + x * x) ** .5
    return dict(pelvis=dict(tilt=tilt, at=(0, y - q * d[1] + .057 * math.cos(t), KZ - q * d[2] + .057 * math.sin(t) + .001)),
                R=dict(thigh=d, shin=(0, 1, -.125), point=76), L=dict(ankle=(.11, heel, .079), pole=(0, -.4, 1), point=0))


EX["halfsplit"] = ex(
  dict(half(8, 0), spine=(2,0,0), neck=(2,0,0), AL=dict(wrist=(.18,-.20,.577), pole=(1,.6,.1), palm=(-.35,-.2,-1), fingers=(-.05,-1,-.15), curl=.35), AR=dict(wrist=(.015,-.20,.578), pole=(-1,.4,.1), palm=(.35,-.2,-1), fingers=(.10,-1,-.15), curl=.35)),
  dict(half(58, 12), spine=(1,0,0), neck=(0,0,0), AL=tip(.29,-.40,.188,slope=.35), AR=tip(-.10,-.40,.191,slope=.35)),
  via=dict(half(33, 6), spine=(1.5,0,0), neck=(1,0,0), AL=dict(wrist=(.35,-.31,.46), pole=(1,.8,.1), palm=(-.4,.3,-.8), fingers=(.02,-.7,-.7), curl=.3), AR=dict(wrist=(-.10,-.31,.45), pole=(-1,.8,.1), palm=(.4,.3,-.8), fingers=(0,-.7,-.7), curl=.3)),
  cam=(74,10), cam2=(-30,18), muscles={"hamL":1,"calfL":.6}, props=[(-.13,.03,.42,.30,0,.05,.03)])


SC = dict(cam=(-68,9), cam2=(60,14), muscles={"hamL":1,"hipflexR":1})
EX["splithands"] = ex(
  dict(pelvis=pel(42,.42), spine=(10,0,0), neck=(-18,0,0), L=front(.42), R=rear(.42), AL=tip(.30,-.30,.185), AR=tip(-.30,-.30,.185)),
  dict(pelvis=pel(22,.29), spine=(-2,0,0), neck=(-8,0,0), L=front(.29), R=rear(.29), AL=tip(.30,-.27,.193,slope=.35), AR=tip(-.30,-.27,.193,slope=.35)), **SC)
EX["splitlow"] = ex(
  dict(pelvis=pel(34,.347), spine=(6,0,0), neck=(-14,0,0), L=front(.347), R=rear(.347), AL=tip(.35,-.24,.187), AR=tip(-.35,-.24,.187)),
  dict(pelvis=pel(14,.197), spine=(-6,0,0), neck=(-4,0,0), L=front(.197), R=rear(.197), AL=tip(.35,-.18,.19), AR=tip(-.35,-.18,.19)), props=[(.145,-.18,.27,.34,0,.12,.05)], **SC)
def low(z, up): return dict(pelvis=pel(14,z), spine=(-6,0,0), neck=(-4,0,0), L=front(z,up=up), R=rear(z), AL=tip(.35,-.18,.19), AR=tip(-.35,-.18,.19))      # end of splitlow, front heel `up` metres off the floor
EX["splitlift"] = ex(low(.197,0), low(.188,.110), cam=(74,7), cam2=(-50,13), muscles={"hipflexL":1,"quadL":.8}, props=[(.145,-.18,.27,.34,0,.12,.05)])
FL, FR = dict(L=front(.108,20), R=rear(.130,77)), dict(tilt=17, z=.119, roll=5.7)                      # flat split: the left buttock sinks a little lower than the right hip
SE = dict(pelvis=pel(**FR), spine=(-7,-6,0), neck=(-5,1,0), **FL, AL=palm(.30,-.11), AR=palm(-.30,-.11))
EX["split"] = ex(
  dict(pelvis=pel(30,.31), spine=(4,0,0), neck=(-12,0,0), L=front(.31,12), R=rear(.31), AL=tip(.30,-.24,.187), AR=tip(-.30,-.24,.187)), SE, **SC)
EX["splitup"] = ex(SE,
  dict(pelvis=pel(14,.119,5.7), spine=(-26,-6,0), neck=(-8,1,0), **FL, AL=dict(wrist=(.15,.04,1.30), pole=(.8,-.3,.2), palm=(-1,-.1,0), fingers=(-.05,.12,1), curl=.12), AR=dict(wrist=(-.15,.04,1.30), pole=(-.8,-.3,.2), palm=(1,-.1,0), fingers=(.05,.12,1), curl=.12)),
  via=dict(pelvis=pel(15.5,.119,5.7), spine=(-17,-6,0), neck=(-6,1,0), **FL, AL=dict(wrist=(.80,-.16,.62), pole=(.2,.9,-.3), palm=(0,-1,-.3), fingers=(1,-.1,.1), curl=.15), AR=dict(wrist=(-.80,-.16,.62), pole=(-.2,.9,-.3), palm=(0,-1,-.3), fingers=(-1,-.1,.1), curl=.15)),
  cam=(-68,8), cam2=(60,14), muscles={"hamL":1,"hipflexR":1,"abs":.4})
def OS(z): return dict(pelvis=pel(28,z), spine=(2,0,0), neck=(-12,0,0), AL=tip(.30,-.24,.187), AR=tip(-.30,-.24,.187))      # hips 15 cm higher, on the fingertips
def OE(z, roll=0): return dict(pelvis=pel(17,z,roll), spine=(-7,-roll,0), neck=(-5,0,0), AL=palm(.30,-.11), AR=palm(-.30,-.11))
EX["oversplit"] = ex(
  dict(OS(.27), L=front(.27,14,up=.115), R=rear(.27)),
  dict(OE(.119,5.7), L=front(.108,20,up=.176), R=rear(.130)), props=[(.10,-.70,.5,.34,0,.12,.05)], **SC)
EX["oversplitback"] = ex(
  dict(OS(.26), L=front(.26,14), R=raised(-.14)),
  dict(OE(.11), L=front(.11,20), R=raised(.083)),
  cam=(-68,9), cam2=(60,14), muscles={"hipflexR":1,"hamL":.8}, props=[(-.10,.62,.5,.34,0,.12,.05)])
EX["oversplitboth"] = ex(
  dict(OS(.27), L=front(.27,14,up=.140), R=raised(-.120)),
  dict(OE(.12), L=front(.12,20,up=.205), R=raised(.100)), props=[(.10,-.70,.5,.34,0,.14,.05), (-.10,.62,.5,.34,0,.14,.05)], **SC)
EX["longlunge"] = ex(
  dict(pelvis=pel(42,.44), spine=(10,0,0), neck=(-18,0,0), L=dict(ankle=(.10,-.572,.075), pole=(0,-.3,1), point=10), R=rear(.44), AL=tip(.30,-.30,.18), AR=tip(-.30,-.30,.18)),
  dict(pelvis=pel(28,.33), spine=(2,0,0), neck=(-12,0,0), L=dict(ankle=(.10,-.857,.075), pole=(0,-.3,1), point=4), R=rear(.33), AL=tip(.30,-.28,.19), AR=tip(-.30,-.28,.19)), **SC)


def wal(tilt, lean): return lun(tilt, lean, (0,.04,1), 75, .02, .209, .049, -.49)      # couch stretch: left knee on a pillow at the foot of the wall, left shin straight up the wall
WALL = dict(cam=(68,8), cam2=(20,14), props=[(0,.279,1.1,.06,0,1.76,.02), (.12,.099,.42,.30,0,.05,.03)])
EX["couch"] = ex(
  dict(wal(30,45), spine=(6,0,0), neck=(-14,0,0), AL=tip(.12,-.42,.188), AR=on(-.02,.10,.095,pole=(-1,.3,.3))),
  dict(wal(-6,36.9), spine=(3,0,0), neck=(3,0,0), AL=dict(wrist=(-.080,-.365,.667), palm=(-.20,-.10,-1), fingers=(-.80,-.60,-.14), pole=(1,.1,.1), curl=.40), AR=on(-.02,.155,.096,fingers=(.08,-1,-.15))),
  via=dict(wal(12,41), spine=(4,0,0), neck=(-5,0,0), AL=dict(wrist=(.10,-.40,.63), pole=(1,.4,.2), palm=(-.3,.2,-.9), fingers=(-.35,-.80,-.4), curl=.35), AR=on(-.02,.128,.096,pole=(-1,.6,0))),
  muscles={"quadL":1,"hipflexL":.8}, **WALL)
EX["reachback"] = ex(
  dict(wal(-2,36.9), spine=(-2,0,0), neck=(0,0,0),
       AL=dict(wrist=(.17,.02,1.65), pole=(.6,-1,0), palm=(-.7,.7,0), fingers=(0,0,1), curl=.15), AR=dict(wrist=(-.17,.02,1.65), pole=(-.6,-1,0), palm=(.7,.7,0), fingers=(0,0,1), curl=.15)),
  dict(wal(-3,36.9), spine=(-22,0,0), neck=(12,0,0),
       AL=dict(wrist=(.15,.211,1.49), pole=(.7,-1,0), palm=(.25,1,0), fingers=(.05,0,1), curl=.14), AR=dict(wrist=(-.15,.211,1.49), pole=(-.7,-1,0), palm=(-.25,1,0), fingers=(-.05,0,1), curl=.14)),
  muscles={"quadL":1,"hipflexL":.8,"lat":.8,"upback":.6}, **WALL)
SQ = dict(R=dict(thigh=(.02,-1,.035), shin=(1,.10,-.02), point=12), AR=dict(upper=(-.66,-.75,-.02), fore=(-.02,.978,.21), palm=(-.1,.1,1), fingers=(-.25,.96,.1), curl=.3))
EX["sidequad"] = ex(
  dict(pelvis=dict(tilt=0, roll=-88, at=(0,0,None)), spine=(4,8,0), neck=(4,-38,0), **SQ, L=dict(thigh=(.906,-.42,-.02), shin=(.34,.94,-.02), point=25),
       AL=grab("ankleL",-.64,-.21,.138,palm=(0,-.05,-1),fingers=(1,-.1,-.1),pole=(-.2,.8,.5),curl=.3)),
  dict(pelvis=dict(tilt=0, roll=-88, at=(0,0,None)), spine=(-4,8,0), neck=(2,-37,0), **SQ, L=dict(thigh=(.993,.12,-.02), shin=(-.90,.435,0), point=35),
       AL=grab("ankleL",-.075,.075,.062,palm=(-.1,-.1,-1),fingers=(.90,.40,-.10),pole=(-.1,.8,.5),curl=.8)),
  cam=(42,25), cam2=(165,20), muscles={"quadL":1,"hipflexL":.7})


# ---------------------------------------------------------------- standing straight leg raises, right hand on a wall
SIDEWALL = [(-.65, -.10, .06, 1.1, 0, 1.72, .02)]
WH = dict(wrist=(-.582,-.15,1.25), pole=(-.1,.35,-1), palm=(-1,0,0), fingers=(0,-.55,.84), curl=.14)      # right hand flat on the wall


def hip(x, y, z, fx, px):
    """left hand resting on the left hip, fingers forward"""
    return dict(wrist=(x, y, z), pole=(1,.45,.1), palm=(-1, px, -.12), fingers=(fx, -.95, -.30), curl=.34)


def fwd(deg):
    """straight left leg lifted `deg` degrees in front of the vertical"""
    a = math.radians(deg); d = (.02, -math.sin(a), -math.cos(a))
    return dict(thigh=d, shin=d, knee=(0, -math.cos(a), math.sin(a)), point=48)


def out(deg, point):
    """straight left leg lifted `deg` degrees to the side, kneecap forward and up"""
    a = math.radians(deg); d = (math.sin(a), -.10, -math.cos(a))
    return dict(thigh=d, shin=d, knee=(.30 * math.sin(a), -.75, .75 * math.sin(a)), point=point)


SL = dict(spine=(2,0,0), neck=(1,0,0), R=dict(ankle=(-.060,-.055,.075), pole=(-.05,-1,0), point=0), AR=WH, AL=hip(.216,.045,1.092,-.10,.12))
EX["leghold"] = ex(
  dict(SL, pelvis=dict(tilt=-1, at=(0,0,.965)), L=fwd(25)),
  dict(SL, pelvis=dict(tilt=-3, at=(0,0,.963)), L=fwd(75)),
  cam=(68,9), cam2=(15,14), muscles={"hipflexL":1,"quadL":.8}, props=SIDEWALL)
SO = dict(R=dict(ankle=(-.070,-.055,.075), pole=(-.05,-1,0), point=0), AR=WH)
EX["legside"] = ex(
  dict(SO, pelvis=dict(tilt=0, roll=-3, at=(0,0,.972)), spine=(0,2,0), neck=(2,0,0), L=out(22,34), AL=hip(.214,.045,1.107,-.10,.12)),
  dict(SO, pelvis=dict(tilt=0, roll=-17, at=(0,0,.998)), spine=(0,11,0), neck=(2,3,0), L=out(65,45), AL=hip(.199,.035,1.192,-.23,.17)),
  cam=(14,8), cam2=(62,14), muscles={"gluteL":1,"hipflexL":.5}, props=SIDEWALL)
