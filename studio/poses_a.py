import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
EX = {}
# left = the side being stretched
EX["lunge"] = ex(
  dict(pelvis=dict(tilt=4, at=(0,.12,.515)), L=kneelleg(.10, point=72), R=dict(ankle=(-.12,-.55,.075), pole=(-.1,-1,.8)), AL=grab("kneeR",.07,.10,.10,palm=D), AR=grab("kneeR",-.05,.10,.10,palm=D)),
  dict(pelvis=dict(tilt=-4, at=(0,-.10,.425)), spine=(2,0,0), L=dict(thigh=(.06,.52,-.85), shin=(0,1,-.02), point=75), R=dict(ankle=(-.12,-.55,.075), pole=(-.1,-1,.8)), AL=grab("kneeR",.07,.10,.10,palm=D), AR=grab("kneeR",-.05,.10,.10,palm=D)),
  cam=(68,10), cam2=(150,16), muscles={"hipflexL":1,"quadL":.75})
EX["halfsplit"] = ex(
  dict(pelvis=dict(tilt=10, at=(0,.04,.515)), L=dict(ankle=(.12,-.76,.055), pole=U, point=-5), R=kneelleg(-.05), AL=tips(.34,-.36), AR=tips(-.20,-.36)),
  dict(pelvis=dict(tilt=58, at=(0,.12,.50)), spine=(16,0,0), neck=(4,0,0), L=dict(ankle=(.12,-.70,.055), pole=U, point=-14), R=dict(thigh=(-.05,-.42,-.89), shin=(0,1,-.03), point=72), AL=flat(.36,-.62), AR=flat(-.14,-.62)),
  cam=(66,12), cam2=(-30,22), muscles={"hamL":1,"calfL":.6})
EX["frog"] = ex(
  dict(pelvis=dict(tilt=88, at=(0,0,.44)), spine=(0,0,0), neck=(-12,0,0), L=dict(thigh=(.45,-.05,-.88), shin=(.12,1,-.03), point=10, turn=60), R=dict(thigh=(-.45,-.05,-.88), shin=(-.12,1,-.03), point=10, turn=60), AL=flat(.20,-.62), AR=flat(-.20,-.62)),
  dict(pelvis=dict(tilt=84, at=(0,.04,.235)), spine=(-8,0,0), neck=(-6,0,0), L=dict(thigh=(.94,-.16,-.27), shin=(.06,1,-.03), point=0, turn=70), R=dict(thigh=(-.94,-.16,-.27), shin=(-.06,1,-.03), point=0, turn=70), AL=forearm(.24,-.42,"L"), AR=forearm(-.24,-.42,"R")),
  cam=(28,20), cam2=(165,30), muscles={"add":1})
EX["butterfly"] = ex(
  dict(pelvis=dict(tilt=0, at=(0,0,None)), spine=(6,0,0), L=dict(ankle=(.05,-.36,.05), pole=(1,-.1,.75), point=25), R=dict(ankle=(-.05,-.36,.05), pole=(-1,-.1,.75), point=25), AL=grab("ankleL",.03,-.02,.06,palm=D), AR=grab("ankleR",-.03,-.02,.06,palm=D)),
  dict(pelvis=dict(tilt=16, at=(0,0,None)), spine=(4,0,0), L=dict(ankle=(.05,-.33,.05), pole=(1,-.1,.04), point=25), R=dict(ankle=(-.05,-.33,.05), pole=(-1,-.1,.04), point=25), AL=grab("ankleL",.03,-.02,.06,palm=D), AR=grab("ankleR",-.03,-.02,.06,palm=D)),
  cam=(24,16), cam2=(110,16), muscles={"add":1})
EX["figure4"] = ex(
  dict(pelvis=dict(tilt=-90, at=(0,0,None)), neck=(8,0,0), R=dict(ankle=(-.13,-.50,.075), pole=U), L=dict(ankle=("kneeR",(.05,.10,.09)), pole=(1,-.35,.35), point=0), AL=dict(upper=(.35,-.9,-.12), fore=(.1,-1,0), palm=D, fingers=F), AR=dict(upper=(-.35,-.9,-.12), fore=(-.1,-1,0), palm=D, fingers=F)),
  dict(pelvis=dict(tilt=-84, at=(0,0,None)), spine=(8,0,0), neck=(10,0,0), R=dict(thigh=(-.10,.42,.90), shin=(.02,-.86,.30), point=10), L=dict(ankle=("kneeR",(.05,.06,.09)), pole=(1,-.25,.25), point=0), AL=grab("kneeR",.10,.06,-.16,palm=RR,fingers=(-.6,0,.8)), AR=grab("kneeR",-.10,.06,-.16,palm=LL,fingers=(.6,0,.8))),
  cam=(62,22), cam2=(10,30), muscles={"gluteL":1})
EX["sphinx"] = ex(
  dict(pelvis=dict(tilt=90, at=(0,0,.10)), spine=(-6,0,0), neck=(-6,0,0), L=dict(thigh=(.10,1,-.03), knee=D, point=82), R=dict(thigh=(-.10,1,-.03), knee=D, point=82), AL=flat(.26,-.42,out=1,back=.5), AR=flat(-.26,-.42,out=1,back=.5)),
  dict(pelvis=dict(tilt=84, at=(0,0,.10)), spine=dict(flex=-48,side=0,twist=0,w=[1.1,1.1,1,.9,.6]), neck=(-10,0,0), L=dict(thigh=(.10,1,-.04), knee=D, point=82), R=dict(thigh=(-.10,1,-.04), knee=D, point=82), AL=forearm(.21,-.40,"L",.05), AR=forearm(-.21,-.40,"R",.05)),
  cam=(62,10), cam2=(130,20), muscles={"lowback":.9,"abs":.8})
EX["puppy"] = ex(
  dict(pelvis=dict(tilt=88, at=(0,0,.515)), neck=(-6,0,0), L=kneelleg(.10), R=kneelleg(-.10), AL=flat(.18,-.66), AR=flat(-.18,-.66)),
  dict(pelvis=dict(tilt=112, at=(0,-.02,.52)), spine=dict(flex=-26,side=0,twist=0,w=[.4,.7,1,1.3,1.2]), neck=(-18,0,0), L=kneelleg(.10), R=kneelleg(-.10), AL=dict(wrist=(.19,-1.02,.042), pole=(.6,.1,.6), palm=D, fingers=F), AR=dict(wrist=(-.19,-1.02,.042), pole=(-.6,.1,.6), palm=D, fingers=F)),
  cam=(66,12), cam2=(140,24), muscles={"lat":1,"upback":.9,"delt":.6})
EX["pikefold"] = ex(
  dict(pelvis=dict(tilt=-2, at=(0,0,None)), spine=(4,0,0), L=straight((.05,-1,-.02)), R=straight((-.05,-1,-.02)), AL=flat(.20,-.20,back=1), AR=flat(-.20,-.20,back=1)),
  dict(pelvis=dict(tilt=34, at=(0,0,None)), spine=(46,0,0), neck=(14,0,0), L=straight((.05,-1,-.02),point=0), R=straight((-.05,-1,-.02),point=0), AL=grab("ankleL",.03,.06,.09,palm=D), AR=grab("ankleR",-.03,.06,.09,palm=D)),
  cam=(64,12), cam2=(-20,24), muscles={"ham":1,"lowback":.7,"calf":.5})
EX["toesit"] = ex(
  dict(pelvis=dict(tilt=6, at=(0,.12,None), rest=["thighL","thighR"]), L=dict(thigh=(.09,-.42,-.9), shin=(0,.98,.19), point=-4, toes=-80), R=dict(thigh=(-.09,-.42,-.9), shin=(0,.98,.19), point=-4, toes=-80), AL=grab("kneeL",0,.12,.08,palm=D), AR=grab("kneeR",0,.12,.08,palm=D)),
  dict(pelvis=dict(tilt=-2, at=(0,.33,None), rest=["thighL","thighR"]), L=dict(thigh=(.09,-.87,-.485), shin=(0,.98,.19), point=-6, toes=-82), R=dict(thigh=(-.09,-.87,-.485), shin=(0,.98,.19), point=-6, toes=-82), AL=grab("kneeL",0,.12,.08,palm=D), AR=grab("kneeR",0,.12,.08,palm=D)),
  cam=(66,8), cam2=(140,14), muscles={"sole":1,"toes":1})
EX["bridge"] = ex(
  dict(pelvis=dict(tilt=-90, at=(0,0,None)), L=dict(ankle=(.13,-.42,.075), pole=U), R=dict(ankle=(-.13,-.42,.075), pole=U), AL=dict(wrist=(.24,.62,.06), pole=(.3,.2,1), palm=D, fingers=F), AR=dict(wrist=(-.24,.62,.06), pole=(-.3,.2,1), palm=D, fingers=F)),
  dict(pelvis=dict(tilt=-104, at=(0,.0,.66)), spine=dict(flex=-98,side=0,twist=0,w=[.9,.9,1,1.1,.9]), neck=(-34,0,0), L=dict(ankle=(.13,-.42,.075), pole=(.1,-1,.8)), R=dict(ankle=(-.13,-.42,.075), pole=(-.1,-1,.8)), AL=dict(wrist=(.21,.66,.045), pole=(.3,1,.2), palm=D, fingers=F), AR=dict(wrist=(-.21,.66,.045), pole=(-.3,1,.2), palm=D, fingers=F)),
  cam=(72,8), cam2=(150,16), muscles={"abs":.9,"hipflex":.8,"delt":.8,"lat":.6})
