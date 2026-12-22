"""Final choice of camera where the first one hid the working muscle or a limb."""
# low and from behind at an angle: shows that the forearms are on the floor, and the inner thigh
OVER = {"frog": dict(cam=(120, 20), cam2=(28, 20)), "halffrog": dict(cam=(-146, 23), cam2=(-24, 20)), "middlehands": dict(cam=(134, 21), cam2=(-24, 20)), "pigeon": dict(cam=(62, 42), cam2=(100, 24)), "lbh2": dict(cam=(74, 30), cam2=(150, 32)),
        "couch": dict(melt=True), "reachback": dict(melt=True), "legside": dict(melt=True), "wallstraddle": dict(melt=True),
        "splitlow": dict(bright=True), "splitlift": dict(bright=True), "middlelow": dict(bright=True)}