"""Building blocks for pose files.  from kit import *"""
F, B, U, D, LL, RR = (0, -1, 0), (0, 1, 0), (0, 0, 1), (0, 0, -1), (1, 0, 0), (-1, 0, 0)


def flat(x, y, out=.55, back=.75, turn=0.0, z=.042):
    """palm flat on the floor at (x, y); elbow points out and back; turn > 0 turns the fingers outward"""
    s = 1 if x >= 0 else -1
    return dict(wrist=(x, y, z), pole=(out * s, back, .25), palm=D, fingers=(turn * s, -1, 0), curl=.2)


def tips(x, y, back=.8):
    """fingertips on the floor, hand upright"""
    s = 1 if x >= 0 else -1
    return dict(wrist=(x, y, .165), pole=(.35 * s, back, 0), palm=(0, 1, 0), fingers=D, curl=.2)


def forearm(x, y, side, inward=.12):
    """whole forearm on the floor: (x, y) = elbow. Give the chest height through the pose; the upper arm is solved with IK from the wrist"""
    s = 1 if side == "L" else -1
    return dict(wrist=(x - inward * s, y - .265, .045), pole=(.15 * s, 1, -.6), palm=D, fingers=(-.12 * s, -1, 0), curl=.2)


def grab(joint, dx=0, dy=0, dz=0, palm=U, fingers=F, pole=None, curl=.75):
    d = dict(wrist=(joint, (dx, dy, dz)), palm=palm, fingers=fingers, curl=curl)
    if pole: d["pole"] = pole
    return d


def along(side, flare=.18, front=.02):
    """arm relaxed next to a standing or lying body: give upper/fore yourself for lying bodies"""
    s = 1 if side == "L" else -1
    return dict(upper=(flare * s, front, -1), fore=(flare * .5 * s, -.12, -1))


def kneelleg(x, back=(0, 1, -.035), point=72):
    """thigh straight down, shin back on the floor, top of the foot down (pelvis z = .525)"""
    return dict(thigh=(x, 0, -1), shin=back, point=point)


def straight(d, knee=U, point=8, toes=0):
    return dict(thigh=d, shin=d, knee=knee, point=point, toes=toes)


def ex(start, end, cam=(35, 14), cam2=None, muscles=None, props=(), **kw):
    e = dict(start=start, end=end, cam=cam, muscles=muscles or {}, props=list(props), **kw)
    if cam2: e["cam2"] = cam2
    return e
