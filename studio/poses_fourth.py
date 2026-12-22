import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
"""Fourth round, after the second blind test (22 Dec): calmer end positions, the hands and the gap to the floor can be seen."""
from kit import *
import math
from poses_hips import EX as HP
EX = {}

# Figure four: the lower thigh stands upright instead of being squeezed to the chest, the arms are almost straight, so the crossed legs look like a 4
LIE = dict(tilt=-90, at=(0,0,.017))
S = HP["figure4"]["start"]
EX["figure4"] = ex(
  S,
  dict(pelvis=LIE, spine=(0,0,0), neck=(2,0,0), L=dict(ankle=(-.135,.165,.445), pole=(.95,-.22,.22), point=5), R=dict(ankle=(-.12,-.335,.40), pole=(-.02,.55,.84), point=12),
       AL=dict(wrist=(-.035,-.02,.330), pole=(.75,.35,-.3), palm=(-.10,.95,-.28), fingers=(-.97,-.05,.10), curl=.55), AR=dict(wrist=(-.215,-.03,.300), pole=(-.85,.25,-.3), palm=(.10,.92,-.35), fingers=(.97,-.02,.12), curl=.55)),
  via=dict(pelvis=LIE, spine=(0,0,0), neck=(2,0,0), L=dict(ankle=("kneeR",(-.03,.09,.055)), pole=(.95,-.1,.3), point=5), R=dict(ankle=(-.11,-.41,.075), pole=(-.05,-1,1.2), point=0),
       AL=dict(wrist=(.12,-.14,.27), pole=(.7,.3,.3), palm=(-.3,.6,-.7), fingers=(-.6,-.7,.1), curl=.3), AR=dict(wrist=(-.25,-.10,.24), pole=(-.85,.25,-.3), palm=(.2,.8,-.5), fingers=(.5,-.6,.3), curl=.35)),
  cam=(-40,22), cam2=(48,20), muscles={"gluteL":1})
# Frog: it starts with the hips well forward over the hands, so everybody sees them go back and down
G = HP["frog"]
EX["frog"] = dict(G, start=dict(G["start"], pelvis=dict(tilt=87, at=(0,-.17,.42)), L=dict(thigh=(.735,.32,-.598), shin=(0,1,-.11), point=0, turn=58), R=dict(thigh=(-.735,.32,-.598), shin=(0,1,-.11), point=0, turn=58)))
H_ = HP["halffrog"]
EX["halffrog"] = dict(H_, start=dict(H_["start"], pelvis=dict(tilt=88, at=(0,-.17,.36)), L=dict(thigh=(.945,.19,-.266), shin=(.945,.19,-.266), knee=F, point=0), R=dict(thigh=(-.755,.41,-.512), shin=(-.06,1,-.02), point=0, turn=64)))
from poses_third import EX as TH, legs, arms, FT, LEG
from poses_back2 import EX as BL, lying

# Kneeling point: from the knee on the floor to the knee clearly up, the weight on the top of the foot; both hands on the front thigh
def thighhands(dyl, dzl, dyr, dzr):
    return dict(AL=dict(wrist=("kneeR",(.075,dyl,dzl)), pole=(1,.25,-.5), palm=(-.17,.30,-1), fingers=(-.80,-.58,-.20), curl=.27), AR=dict(wrist=("kneeR",(-.003,dyr,dzr)), pole=(-.8,.9,-.2), palm=(.30,.10,-1), fingers=(.07,-1,-.17), curl=.34))
FRONTFOOT = dict(ankle=(-.12,-.42,.075), pole=(-.05,-1,.8))
EX["kneelpoint"] = ex(
  dict(pelvis=dict(tilt=2, at=(0,.06,.525)), spine=(2,0,0), neck=(6,0,0), L=dict(thigh=(0,0,-1), shin=(0,1,-.035), point=72, toes=10), R=FRONTFOOT, **thighhands(.15,.10,.17,.075)),
  dict(pelvis=dict(tilt=9, at=(0,.026,.66)), spine=(2,0,0), neck=(6,0,0), L=dict(thigh=(0,.12,-1), shin=(0,.957,-.29), point=80, toes=6), R=FRONTFOOT, **thighhands(.165,.155,.19,.135)),
  cam=(84,8), cam2=(60,12), muscles={"instepL":1,"toesL":.7,"shinL":.6})

# Toe crouch: the knees stay clearly up in the air, the thighs end about level
T_ = TH["demipointe"]
EX["demipointe"] = ex(T_["start"],
  dict(pelvis=dict(tilt=17, at=(0,.385,.286)), spine=(2,0,0), neck=(-5,0,0), **legs(thigh=(-.018,-1,-.03), shin=(-.09,.985,-.17), point=-7.5, toes=-72, turn=24), **arms(wrist=(.29,.13,.205), **FT)),
  cam=(82,7), cam2=(60,10), muscles={"toes":1,"sole":.8,"calf":.5})

# Side lift: a narrow bench, knee and calf of the upper leg lie on it from the start, the lower leg goes from the floor up under the bench
C_ = TH["copenhagen"]
EX["copenhagen"] = ex(
  dict(C_["start"], pelvis=dict(tilt=0, roll=-72, yaw=0, at=(-.008,0,.295)), spine=dict(flex=0, side=8, twist=0), L=LEG(.995,-.01,.02,15), R=LEG(.985,0,-.165,20)),
  dict(C_["end"], L=LEG(.995,-.01,-.085,15), R=LEG(.99,0,-.045,20)),
  cam=(17,12), cam2=(-16,9), bright=True, muscles={"addL":1,"sideR":.5}, props=[(.82,.05,.80,.32,.31,.37,.03),(1.13,-.05,.05,.05,0,.33,.012),(1.13,.15,.05,.05,0,.33,.012)], fit_props=True)

# Head lift: the head comes clearly off the floor
EX["necklift"] = dict(TH["necklift"], end=lying(27), cam=(96,5), cam2=(72,10))
# Knee over shoulder: the same pose sitting upright, so the back does not lean on nothing
def hip(tilt, at):
    t = math.radians(tilt); y, z = -.06, -.03                                     # the hip joints seen from the pelvis centre, standing
    return at[1] + y * math.cos(t) - z * math.sin(t), at[2] + y * math.sin(t) + z * math.cos(t)
def situp(P, deg, z):
    """everything but the straight right leg turns forward around the hip joints; z = new height of the pelvis centre"""
    a = math.radians(deg); c, s_ = math.cos(a), math.sin(a); v = lambda d: (d[0], d[1] * c - d[2] * s_, d[1] * s_ + d[2] * c)
    p = P["pelvis"]; h0, h1 = hip(p["tilt"], p["at"]), hip(p["tilt"] + deg, (0, 0, z))
    def w(q): r = v((q[0], q[1] - h0[0], q[2] - h0[1])); return (r[0], r[1] + h1[0], r[2] + h1[1])
    def arm(A): return dict(A, wrist=(A["wrist"][0], v(A["wrist"][1])) if isinstance(A["wrist"][0], str) else w(A["wrist"]), pole=v(A["pole"]), palm=v(A["palm"]), fingers=v(A["fingers"]))
    return dict(P, pelvis=dict(p, tilt=p["tilt"] + deg, at=(0, 0, z)), L=dict(P["L"], ankle=w(P["L"]["ankle"]), pole=v(P["L"]["pole"])), AL=arm(P["AL"]), AR=arm(P["AR"]))
S_ = TH["legtoshoulder"]
EX["legtoshoulder"] = dict(S_, start=situp(S_["start"], 38, .044), end=situp(S_["end"], 40, .044), cam=(52,14), cam2=(90,12))

# Both knees past the shoulders: every hand keeps its own foot, the feet do not cross
B_ = HP["bothshoulders"]
def own(x, y, z, pole, off, palm, fingers, apole):
    return dict(L=dict(ankle=(x,y,z), pole=pole, point=10, turn=0), R=dict(ankle=(-x,y,z), pole=(-pole[0],pole[1],pole[2]), point=10, turn=0),
                AL=dict(wrist=("ankleL",off), pole=apole, palm=palm, fingers=fingers, curl=.45), AR=dict(wrist=("ankleR",(-off[0],off[1],off[2])), pole=(-apole[0],apole[1],apole[2]), palm=(-palm[0],palm[1],palm[2]), fingers=(-fingers[0],fingers[1],fingers[2]), curl=.45))
EX["bothshoulders"] = dict({k: v for k, v in B_.items() if k != "via"},
  start=dict(B_["start"], **own(.132,.512,.617,(.26,-.53,-.81),(-.010,-.018,.041),(-.55,.65,-.53),(.58,.77,.26),(-.11,-.63,-.77))),
  end=dict(B_["end"], **own(.062,.640,.458,(.83,.53,-.17),(-.006,-.030,.052),(-.38,.42,-.82),(.52,.83,.19),(-.10,-.85,-.52))), cam=(84,17), cam2=(120,20))

# ---- After the third blind test: whatever should lie on the floor lies on it, and nothing hangs in the air without a reason ----
from poses_own import EX as OW
def head(P, f): return dict(P, neck=dict(flex=f, side=0, twist=0))
F4 = EX["figure4"]; EX["figure4"] = dict(F4, start=head(F4["start"], -15), via=head(F4["via"], -15), end=head(F4["end"], -15))       # the back of the head on the floor
T4 = HP["twist"]; EX["twist"] = dict(T4, start=head(T4["start"], -12), via=dict(T4["via"], neck=dict(twist=27.5, side=0, flex=-4)))
def palmsup(P): return dict(P, AL=dict(wrist=(.45,.02,.022), pole=(1,.2,-.1), palm=U, fingers=(.30,-1,.02), curl=.45), AR=dict(wrist=(-.45,.02,.022), pole=(-1,.2,-.1), palm=U, fingers=(-.30,-1,.02), curl=.45))
R4 = OW["rest"]; EX["rest"] = dict(R4, start=palmsup(R4["start"]), end=palmsup(R4["end"]))
K4 = EX["kneelpoint"]; EX["kneelpoint"] = dict(K4, start=dict(K4["start"], pelvis=dict(tilt=2, at=(0,.06,.490))),
  end=dict(K4["end"], pelvis=dict(tilt=9, at=(0,.026,.640)), L=dict(thigh=(0,.12,-1), shin=(0,.943,-.333), point=80, toes=6)))
# the bench stands on four legs, wide enough for the lower leg to pass between them
EX["copenhagen"] = dict(EX["copenhagen"], props=[(.82,.05,.80,.42,.31,.37,.03)] + [(x, y, .05, .05, 0, .33, .012) for x in (.47, 1.17) for y in (-.125, .225)])
# a long pillow from the belly to behind the hips
EX["middlelow"] = dict(HP["middlelow"], props=[(0,-.13,.34,.60,0,.14,.05)])

# rock the baby: at the start the right forearm passes under and in front of the ankle, as it does at the end
CR = HP["cradle"]; EX["cradle"] = dict(CR, start=dict(CR["start"], AL=dict(CR["start"]["AL"], wrist=(.18,-.508,.304)), AR=dict(CR["start"]["AR"], wrist=(-.041,-.535,.250), pole=(-.9,-.1,-.7))))

# both legs behind the head: the hands rest side by side on the belly with straight wrists
L2 = HP["lbh2"]; EX["lbh2"] = dict(L2, end=dict(L2["end"], AL=dict(wrist=(.182,.255,.243), pole=(.92,-.30,.07), palm=(-.10,.45,-.89), fingers=(-.97,-.20,-.05), curl=.18), AR=dict(wrist=(-.182,.250,.243), pole=(-.92,-.30,.07), palm=(.10,.45,-.89), fingers=(.97,-.24,-.05), curl=.18)))
