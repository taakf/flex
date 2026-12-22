import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
EX = {}
LEGS = dict(L=dict(thigh=(.17,-1,0), shin=(.17,-1,-.03), knee=(.35,0,1), point=26), R=dict(thigh=(-.17,-1,0), shin=(-.17,-1,-.03), knee=(-.35,0,1), point=26))
ARMS = dict(AL=dict(wrist=(.50,-.02,.045), pole=(1,.2,-.1), palm=U, fingers=(.30,-1,.05), curl=.45), AR=dict(wrist=(-.50,-.02,.045), pole=(-1,.2,-.1), palm=U, fingers=(-.30,-1,.05), curl=.45))
EX["rest"] = ex(
  dict(pelvis=dict(tilt=-90, at=(0,0,None)), neck=(-14,0,0), **LEGS, **ARMS),
  dict(pelvis=dict(tilt=-90, at=(0,0,None)), neck=(-14,0,0), **LEGS, **ARMS),
  cam=(38,34), cam2=(52,26), muscles={})
HL = dict(L=dict(ankle=(.11,-.41,.075), pole=(.05,-1,1.2), point=0), R=dict(ankle=(-.11,-.41,.075), pole=(-.05,-1,1.2), point=0),
          AL=dict(wrist=(.34,-.05,.040), pole=(1,.3,.1), palm=D, fingers=F), AR=dict(wrist=(-.34,-.05,.040), pole=(-1,.3,.1), palm=D, fingers=F))
EX["hiplift"] = ex(
  dict(pelvis=dict(tilt=-90, at=(0,-.055,None)), neck=(-14,0,0), **HL),
  dict(pelvis=dict(tilt=-115, at=(0,0,.305)), spine=(-10,0,0), neck=(48,0,0), **HL),
  cam=(70,10), cam2=(28,22), muscles={"glute":1,"hipflex":.7,"quad":.3})