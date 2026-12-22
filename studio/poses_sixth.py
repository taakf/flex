import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
"""Sixth round (22 Dec): what the check of every exercise against its sources asked for."""
from kit import *
from poses_fold import legs, arms
EX = {}

# Jack-knife: feet flat, chest on the thighs, the hands hold the ankles; the hips go up and the chest stays where it is
def side(shin, thigh, hipflex, sp, nk, hand, px=.0):
    """seen from the side: shin and thigh = degrees they lean away from upright; the pelvis follows from the hip joint"""
    s, t = math.radians(shin), math.radians(thigh); ay, az = -.078, .078
    ky, kz = ay - .45 * math.sin(s), az + .45 * math.cos(s); hy, hz = ky + .443 * math.sin(t), kz + .443 * math.cos(t)
    T = hipflex - thigh; a = math.radians(T)
    oy = -.06 * math.cos(a) + .03 * math.sin(a); oz = -.06 * math.sin(a) - .03 * math.cos(a)
    return dict(pelvis=dict(tilt=T, at=(0, hy - oy, hz - oz)), spine=dict(flex=sp, side=0, twist=0, w=[1.2, 1.2, 1, .8, .6]), neck=(nk, 0, 0),
                **legs(ankle=(.105, ay, az), pole=(px, -1, .2), point=-shin, toes=0), **arms(wrist=("ankleL", hand), pole=(1, .6, .2), palm=(-.95, -.35, -.10), fingers=(-.20, -.95, -.35), curl=.85))
EX["jackknife"] = ex(side(34, 92, 122, 56, 18, (.073, .046, .101)), side(15, 27, 131, 60, 14, (.069, .050, .097)), via=side(25, 58, 127, 58, 16, (.071, .048, .099)),
                     cam=(78, 9), cam2=(125, 14), muscles={"ham": 1, "lowback": .6})

# High middle split: the way a stiff body does it on the first day. Hands on the floor, straight legs, the feet slide apart from 100 to 138 degrees
def wide(deg, tilt, sp, nk, hy, pole, x=.17, y=0, turn=0):
    """deg = angle between the two straight legs; the hips hang as high as the legs allow"""
    h = math.radians(deg / 2); d = (math.sin(h), y, -math.cos(h)); hz = .893 * math.cos(h) + .070
    return dict(pelvis=dict(tilt=tilt, at=(0, 0, hz + .057 * math.sin(math.radians(tilt)))), spine=(sp, 0, 0), neck=(nk, 0, 0), **legs(thigh=d, shin=d, knee=F, point=0, turn=turn),
                **arms(wrist=(x, hy, .045), pole=pole, palm=D, fingers=F, curl=.15))
EX["middlehands"] = ex(wide(100, 104, 2, -30, -.56, (.6, .75, .2)), wide(138, 82, -7, -14, -.56, (.6, .75, .2)), via=wide(119, 92, -3, -21, -.56, (.6, .75, .2)), cam=(141, 27), cam2=(24, 14), muscles={"add": 1})

# High front split, first picture of the ladder from now on: the hips stop where a stiff body really stops in the first weeks (legs about 110 degrees apart)
from poses_split import pel, front, rear
# A chair on each side: nine of the coaches hold the high split up on both sides, so the chest stays tall and both hips face forward
def chair(x, y=-.10, w=.38, d=.38, top=.44, back=.36):
    """seat, four legs and a low back, made of boxes (x, y, width, depth, from, to, rounding)"""
    a, b, t = w / 2 - .022, d / 2 - .022, .036
    return [(x, y, w, d, top - .045, top, .016)] + [(x + i * a, y + j * b, t, t, 0, top - .03, .008) for i in (-1, 1) for j in (-1, 1)] + \
           [(x + i * a, y + b, t, t, top - .01, top + back, .008) for i in (-1, 1)] + [(x, y + b, w - .03, .026, top + back - .13, top + back, .010)]
def onseat(k, x=.415, y=-.13, top=.44): return dict(wrist=(x * k, y, top + .034), pole=(.7 * k, .6, .2), palm=(-.2 * k, 0, -1), fingers=(.15 * k, -1, 0), curl=.16)
CHAIRS = chair(.53) + chair(-.53)
EX["splithands"] = ex(
  dict(pelvis=pel(14, .465), spine=(0, 0, 0), neck=(-6, 0, 0), L=front(.465), R=rear(.465), AL=onseat(1), AR=onseat(-1)),
  dict(pelvis=pel(9, .375), spine=(-5, 0, 0), neck=(-2, 0, 0), L=front(.375), R=rear(.375), AL=onseat(1), AR=onseat(-1)),
  cam=(-60, 13), cam2=(-20, 20), muscles={"hamL": 1, "hipflexR": 1}, props=CHAIRS, fit_props=True)

# Tortoise: sitting wide with bent knees, the arms go under the knees and out to the sides, the chest sinks, the heels slide away
def tort(tilt, z, sp, nk, ankle, kpole, wrist, apole, fingers, point=0, curl=.12):
    return dict(pelvis=dict(tilt=tilt, at=(0, 0, z)), spine=(sp, 0, 0), neck=(nk, 0, 0), **legs(ankle=ankle, pole=kpole, point=point),
                **arms(wrist=wrist, pole=apole, palm=D, fingers=fingers, curl=curl))
EX["tortoise"] = ex(
  tort(31, .108, 40, -16, (.37, -.545, .079), (.22, -.1, 1), (.565, -.215, .046), (.1, -.9, .25), (1, .15, 0)),
  tort(50, .125, 44, -34, (.46, -.70, .079), (.2, -.05, 1), (.64, -.24, .046), (.2, -.9, .2), (1, .25, 0)),
  cam=(78, 20), cam2=(30, 24), muscles={"ham": 1, "glute": .6, "lowback": .7})

# Head push: hands laced behind the head, elbows wide; the head pushes back, the hands hold against it
from poses_back import hang
EX["headpress"] = ex(hang(5, 15, (1, -.05, .12)), hang(-2, -7, (1, .22, .10)), cam=(140, 12), cam2=(50, 12), muscles={"neckback": 1})

# Back over the edge: on the back on a bed or a bench, the shoulder blades at its edge; head and arms go down behind it
from poses_back import both, arch, arms as armpair
COT = (0, -.145, .95, .95, 0, .42, .04)
def edge(spine, neck, wr, pole, palm, fingers, curl=.22, tilt=-89, z=.424):
    return dict(pelvis=dict(tilt=tilt, at=(0, 0, z)), spine=spine, neck=(neck, 0, 0), **both(lambda k: dict(ankle=(.12 * k, -.46, .4899), pole=(.03 * k, -.4, 1), point=32)),
                **armpair(lambda k: dict(wrist=(wr[0] * k, wr[1], wr[2]), pole=(pole[0] * k, pole[1], pole[2]), palm=(palm[0] * k, palm[1], palm[2]), fingers=(fingers[0] * k, fingers[1], fingers[2]), curl=curl)))
EX["chestedge"] = ex(
  edge(arch(4, 2, -3, -5, -4), 6, (.17, .52, .97), (1, .1, 0), (-1, .1, 0), (0, .1, 1)),
  edge(arch(6, 2, -13, -20, -15), -8, (.19, 1.02, .088), (1, 0, .3), (0, .5, .86), (0, .88, -.47)),
  via=edge(arch(5, 2, -8, -12, -9), 0, (.19, 1.00, .56), (1, 0, .3), (-.5, .2, .84), (0, 1, .1)),
  cam=(104, 12), cam2=(40, 22), muscles={"upback": 1, "lat": .9, "pec": .7, "abs": .3}, props=[COT], fit_props=True)
