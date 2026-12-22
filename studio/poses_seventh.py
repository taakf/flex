import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
"""Seventh round (22 Dec): the first push-up starts on the edge of the bed; the first free chest stand ends with the feet in the air."""
from kit import *
from poses_back import both, arch, bend, feet, palms, armsbehind, UPW
EX = {}

# Bridge, feet up: starts where Back over the edge ends, shoulder blades on the edge of the bed and the hands on the floor behind it
BED = (0, -.205, .95, .95, 0, .42, .04)
EX["bridgeup"] = ex(
  dict(pelvis=dict(tilt=-89, at=(0, -.06, .424)), spine=arch(6, 2, -13, -20, -15), neck=(-8, 0, 0), **feet(-.28, .49, 20, (.03, -.4, 1)), **palms(.20, .75, (.8, .4, .5))),
  dict(pelvis=dict(tilt=-82.7, at=(0, .44, .93)), spine=bend(-88.5, *UPW), neck=(-20, 0, 0), **feet(-.28, .495, 45, (.03, -.3, 1)), **palms(.20, .75, (.6, 1, 0))),
  via=dict(pelvis=dict(tilt=-88, at=(0, .17, .66)), spine=arch(-6, -10, -16, -20, -18), neck=(-16, 0, 0), **feet(-.28, .492, 34, (.03, -.35, 1)), **palms(.20, .75, (.7, .7, .3))),
  cam=(80, 8), cam2=(150, 16), muscles={"delt": 1, "lat": .8, "upback": .8, "abs": .7}, props=[BED], fit_props=True)

# Chest stand: the legs are over, the feet are still in the air. Feet on the floor beside the head come much later
def up(tilt, y, z, sp, nk, thigh, shin, point):
    return dict(pelvis=dict(tilt=tilt, at=(0, y, z)), spine=arch(*sp), neck=(nk, 0, 0),
                **both(lambda s: dict(thigh=(.10 * s, thigh[0], thigh[1]), shin=(0, shin[0], shin[1]), knee=(0, .3, 1), point=point)), **armsbehind(.3709))
EX["cheststand"] = ex(
  up(176.4, .1923, .3626, (-15, -18, -18, -18, -14.4), -60, (.0872, .9962), (.0872, .9962), 25),
  up(236, .058, .368, (-22.5, -29.1, -31.4, -30.9, -25.7), -80, (-.800, .600), (-.900, -.436), 22),
  via=up(206, .125, .378, (-18.8, -23.4, -24.7, -24.4, -20), -70, (-.36, .933), (-.62, .785), 24),
  cam=(72, 10), cam2=(30, 20), muscles={"abs": 1, "upback": .8, "neckfront": .6})