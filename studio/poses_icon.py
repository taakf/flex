import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
EX = {}
SPL = dict(pelvis=dict(tilt=12, at=(0,0,.135)), spine=(-10,0,0), neck=(-6,0,0), L=dict(thigh=(.03,-1,-.03), knee=(0,0,1), point=42), R=dict(thigh=(-.02,1,-.05), knee=(0,0,-1), point=82),
           AL=dict(upper=(.42,-.10,1), fore=(.10,-.06,1), crease=(0,-1,0), palm=RR, fingers=(.02,0,1)), AR=dict(upper=(-.42,-.10,1), fore=(-.10,-.06,1), crease=(0,-1,0), palm=LL, fingers=(-.02,0,1)))
EX["icon_a"] = ex(SPL, SPL, cam=(78,5), cam2=(60,8), muscles={"hamL":1,"hipflexR":.9,"quadR":.5}, floor=False)
BR = dict(pelvis=dict(tilt=-98, at=(0,-.02,.70)), spine=dict(flex=-108,side=0,twist=0,w=[.8,.9,1.05,1.2,1.0]), neck=(-26,0,0), L=dict(ankle=(.12,-.40,.075), pole=(.05,-1,.9)), R=dict(ankle=(-.12,-.40,.075), pole=(-.05,-1,.9)),
          AL=dict(wrist=(.20,.56,.045), pole=(.2,1,.3), palm=D, fingers=F), AR=dict(wrist=(-.20,.56,.045), pole=(-.2,1,.3), palm=D, fingers=F))
EX["icon_b"] = ex(BR, BR, cam=(84,5), cam2=(66,8), muscles={"abs":.9,"hipflex":.9,"quad":.5}, floor=False)
