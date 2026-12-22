import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import math
from poses_back import both, arms, arch, bend, palms, feet, onforearms, tip, BRIDGE, UPW
EX = {}
# second round. left = the side being stretched. Hands and feet that stay on the floor have the same target in start and end.


# ---------- lying on the back, head 3 to 4 cm up, chin tucked
def lying(neck):
    return dict(pelvis=dict(tilt=-85.1, at=(0,0,.0002)), spine=bend(-8,0,.2,.6,1,1.2), neck=(neck,0,0), **both(lambda s: dict(ankle=(.11*s,-.46,.0699), pole=(.03*s,-.4,1), point=32.3)),
                **arms(lambda s: dict(wrist=(.31*s,-.015,.030), pole=(s,.1,-.239), palm=(-.18*s,0,-1), fingers=(.05*s,-1,.06), curl=.25)))
EX["necklift"] = ex(lying(-7.3), lying(16.9), cam=(112,10), cam2=(60,22), muscles={"neckfront":1})


# ---------- bridge on bent arms, crown of the head lightly on the floor
EX["halfbridge"] = ex(
  dict(pelvis=dict(tilt=-90, at=(0,-.07,.0002)), spine=(0,0,0), neck=(-9.3,0,0), **feet(-.3764,point=26.6), **palms(.20,.62,(.35,.3,1))),
  dict(pelvis=dict(tilt=-84.7, at=(0,-.051,.5924)), spine=bend(-87.2,*UPW), neck=(-6,0,0), **feet(-.3764,point=-11.1), **palms(.20,.62,(.25,.3,1))),
  via=dict(pelvis=dict(tilt=-88, at=(0,-.1031,.3957)), spine=bend(-46,*UPW), neck=(-16.8,0,0), **feet(-.3764,point=-20.2), **palms(.20,.62,(.22,.3,1))),
  cam=(80,8), cam2=(140,16), muscles={"delt":1,"hipflex":.8,"tri":.6})


# ---------- long bridge: feet together, knees straight, shoulders past the hands
EX["bridgelong"] = ex(BRIDGE,
  dict(pelvis=dict(tilt=-62.4, at=(0,.264,.7572)), spine=bend(-76.9,.8,1,1,1.05,1), neck=(-34,0,0), **both(lambda s: dict(ankle=(.06*s,-.26,.075), pole=(0,-.4,1), point=31.3)), **palms(.20,.62,(.6,1,0))),
  cam=(80,8), cam2=(140,14), muscles={"delt":1,"lat":.9,"upback":.8,"abs":.6})


# ---------- forearms on the floor, hips high (toes tucked at the same place in the start)
def onballs(y, z, point, toes): return both(lambda s: dict(ankle=(.11*s,y,z), pole=(0,-1,-.3), point=point, toes=toes))
EX["forearmdog"] = ex(
  dict(pelvis=dict(tilt=101.2, at=(0,.1194,.5055)), spine=bend(-8,1,1,1,1,.8), neck=(-12,0,0), **onballs(.5418,.1648,-51.1,-71), **onforearms(-.62)),
  dict(pelvis=dict(tilt=143.2, at=(0,.0022,.8188)), spine=bend(-10,.8,1,1.1,1.1,1), neck=(-8,0,0), **onballs(.6257,.1095,-25.3,-22), **onforearms(-.62)),
  via=dict(pelvis=dict(tilt=122.2, at=(0,.0608,.6622)), spine=bend(-9,.9,1,1,1,.9), neck=(-10,0,0), **onballs(.584,.158,-38.2,-46.5), **onforearms(-.62)),
  cam=(74,9), cam2=(28,16), muscles={"delt":1,"lat":.6,"ham":.6})



# ---------- seated twist to the left: right leg folded, left foot flat outside the right knee
def twist(flex, side, turn, look, ar, al):
    return dict(pelvis=dict(tilt=-3, roll=3.9, at=(0,0,.028)), spine=dict(flex=flex,side=side,twist=turn,w=[1,1,1,1,.8]), neck=(0,0,look),
                R=dict(ankle=(.2394,-.1109,.0375), pole=(-.35,-1,.1), point=50.6, toes=5), L=dict(ankle=(-.1685,-.4631,.0968), pole=(-.0058,-.1544,1), point=46.3), AR=ar, AL=al)
EX["seattwist"] = ex(
  twist(3,-4,0,0, dict(wrist=(-.061,-.2686,.4125), pole=(-1,.3,-.5), palm=(.363,.644,-.674), fingers=(.857,-.499,-.164), curl=.44),      # hugging the shin
                  dict(wrist=(-.0304,-.3937,.3158), pole=(1,.3,-.5), palm=(.363,.644,-.674), fingers=(-.784,.628,.029), curl=.45)),
  twist(0,0,50,26, dict(wrist=(.2051,-.3152,.64), pole=(.05,-.14,-.16), palm=(1,.1,0), fingers=(.05,-.05,1), curl=.2),                  # right elbow outside the left knee
                   dict(wrist=(.24,.3465,.024), pole=(.6,.5,.1), palm=(.16,-.09,-1), fingers=(.55,1,.08), curl=.28)),
  via=twist(1.5,0,25,13, dict(wrist=(-.0097,-.4342,.6341), pole=(-.0662,-.099,-.1667), palm=(.8,.5,-.35), fingers=(.45,-.1,.85), curl=.25),
                         dict(wrist=(.33,-.40,.30), pole=(1,.3,-.3), palm=(.4,.9,-.24), fingers=(.1,-.3,-.95), curl=.35)),
  cam=(60,13), cam2=(-20,14), muscles={"sideL":1,"gluteL":.7,"upback":.5})



# ---- standing on the straight right leg, the left leg goes up behind, both hands hold the left ankle
def onleg(tilt, y, z, spine, neck, thigh, shin, point, al, ar):
    hand = lambda h: dict(wrist=("ankleL", h[0]), pole=h[1], palm=h[2], fingers=h[3], curl=h[4])
    return dict(pelvis=dict(tilt=tilt, at=(0, y, z)), spine=spine, neck=(neck, 0, 0), R=dict(ankle=(-.07, 0, .075), pole=(0, -1, 0), point=-4),
                L=dict(thigh=thigh, shin=shin, knee=(0, 1, 0), point=point), AL=hand(al), AR=hand(ar))


HOLDFOOT = onleg(15.8, .0556, .9778, bend(-14.2, 1, 1, 1, 1, .8), 2.4, (.04, .4359, -.9), (-.02, .1262, .992), 40,
                 ((.0521, -.0473, .0373), (.6, .8, .2), (-.9487, .3108, -.0587), (.3119, .8881, -.3376), 1.1143),
                 ((-.0309, -.0283, -.0525), (-.6, .8, .2), (.998, .0616, .0123), (-.0563, .9642, -.2593), .9934))
HALFUP = onleg(51.4, .0362, 1.0083, bend(-48.4, .8, 1, 1.05, 1.05, 1), -3.1, (.03, .9783, -.2071), (-.06, -.2675, .9636), 40,
               ((.0541, -.0505, .0205), (1, .1, .5), (-.9571, .2892, .0206), (.2785, .8972, .3427), .9464),
               ((-.0394, -.0243, -.0664), (-1, .1, .5), (.9839, .147, .102), (-.1706, .9428, .2863), 1.0309))
SCORPION = onleg(87.2, .0018, 1.0216, bend(-80.4, .8, 1, 1.05, 1.05, 1), -8.8, (.02, .7689, .6394), (-.1, -.4966, .868), 40,
                 ((.0492, -.0551, .0089), (.4, -.6, 1), (-.9723, .2328, .0212), (.203, .796, .5703), .9225),
                 ((-.0362, -.0053, -.0709), (-.4, -.6, 1), (.9928, .0082, .1191), (-.0714, .8408, .5367), 1.0533))
NEEDLE = onleg(116.6, -.009, 1.0145, bend(-118.8, 1, 1.05, 1.05, 1, .9), -32.8, (.03, .1589, .9873), (-.03, .0722, .9969), 50,
               ((.0539, -.0432, -.0103), (.6, -.6, .8), (-.981, .1889, -.0432), (.1641, .9284, .3334), .9139),
               ((-.0408, -.0503, -.0979), (-.6, -.6, .8), (.9937, .1096, .022), (-.1116, .9646, .2389), 1.0121))
EX["standscorpion"] = ex(HOLDFOOT, SCORPION, via=HALFUP, cam=(70, 8), cam2=(22, 12), muscles={"hipflexL": 1, "quadL": .8, "delt": .8, "upback": .8})
EX["needle"] = ex(SCORPION, NEEDLE, cam=(70, 8), cam2=(22, 12), muscles={"hipflexL": 1, "hamR": .9, "upback": .8, "delt": .7})


# ---- on the forearms: fingers toward -Y, so the wall is on that side
def legup(s, ta, ka, point, x=.03, xs=.02):
    """a leg above the body: ta, ka = lean of thigh and shin, 0 = straight up, + = toward the hands, 180 = down"""
    d = lambda a: (-math.sin(math.radians(a)), math.cos(math.radians(a)))
    return dict(thigh=(x*s, *d(ta)), shin=(xs*s, *d(ka)), knee=(0,1,.2), point=point, toes=0)
def armstand(tilt, y, z, spine, neck, legs): return dict(pelvis=dict(tilt=tilt, at=(0,y,z)), spine=spine, neck=(neck,0,0), **legs, **onforearms(-.45))
EX["forearmstand"] = ex(                                    # one leg is lifted first, the other one follows
  armstand(147.1,.063,.8451, bend(-8,.8,1,1.1,1.1,1), -14, dict(L=legup(1,-14,-14,35,.05), R=dict(thigh=(.009,.466,-.885), shin=(.011,.797,-.604), knee=(0,-1,-.3), point=-8.35, toes=-46.8))),
  armstand(194.3,-.3318,.9082, bend(-13.4,1,1,1,.9,.7), -62, both(lambda s: legup(s,19.5,19.5,35))),
  via=armstand(174,-.1656,.9229, bend(-9,.9,1,1,1,.9), -38, dict(L=legup(1,12,12,35,.04), R=dict(thigh=(-.06,.9945,.1045), shin=(-.04,.9397,.342), knee=(0,.1,-1), point=20, toes=0))),
  cam=(100,9), cam2=(145,14), muscles={"delt":1,"upback":.6,"abs":.5}, props=[(0,-.695,1.1,.06,0,2.0,.02)], fit_props=True)
EX["forearmscorpion"] = ex(                                 # on the way the feet walk down the wall, then come to the head
  armstand(186.1,-.2888,.9187, bend(-6.4,1,1,1,.9,.7), -62, both(lambda s: legup(s,6.1,6.1,35))),
  armstand(253.9,-.2184,.8283, bend(-102.2,1,1.1,1.1,1,.9), -73.3, both(lambda s: legup(s,87.6,211.35,45,.10,-.10))),
  via=armstand(212,-.182,.8883, bend(-56,1,1.1,1.1,1,.9), -68, both(lambda s: legup(s,52.5,136,-26.8,.07,-.03))),
  cam=(98,9), cam2=(140,14), muscles={"abs":1,"upback":.9,"delt":.8}, props=[(0,-.99,1.1,.06,0,2.0,.02)], fit_props=True)

# ---- on the chest, hands beside the ribs, the feet walk up the wall behind
def onchest(tilt, y, z, flex, neck, ay, az, py, point, toes):
    return dict(pelvis=dict(tilt=tilt, at=(0,y,z)), spine=bend(flex,.5,.8,1.1,1.3,1.3), neck=(neck,0,0), **both(lambda s: dict(ankle=(.14*s,ay,az), pole=(.05*s,py,-1), point=point, toes=toes)),
                **arms(lambda s: dict(wrist=(.255*s,.17,.024), pole=(.35*s,.35,1), palm=(-.18*s,0,-1), fingers=(.05*s,-1,.08), curl=.28)))
EX["cheststandwall"] = ex(onchest(163.2,.3028,.3966,-60.4,-103.3, 1.0326,.1599,-.35,-50,-74.3), onchest(185.3,.2418,.4108,-83.8,-101.1, .9923,.8136,.4,-29.7,-31.1),
  cam=(82,10), cam2=(32,15), muscles={"abs":1,"hipflex":.8,"lowback":.7}, props=[(0,1.15,1.1,.06,0,1.3,.02)], fit_props=True)

