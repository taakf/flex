"""Final choice of camera where the first one hid the working muscle, a limb, or what carries the weight.
The second block came from the blind test: the angle from which a first-time viewer can copy the exercise."""
OVER = {"couch": dict(melt=True), "reachback": dict(melt=True, cam=(68, 11), cam2=(100, 12)), "legside": dict(melt=True), "wallstraddle": dict(melt=True),
        "splitlow": dict(bright=True, nospill=True), "splithands": dict(nospill=True), "longlunge": dict(nospill=True), "splitlift": dict(bright=True), "middlelow": dict(bright=True, cam=(150, 22), cam2=(0, 24)),
        # from the side and a little behind: the bent knees, the forearms on the floor, the inner thigh, and the hips going back and down
        "frog": dict(cam=(120, 26), cam2=(40, 24)), "halffrog": dict(cam=(-125, 24), cam2=(10, 34)), "middlehands": dict(cam=(150, 24), cam2=(12, 14)),
        # the side where the hands can be seen
        "figure4": dict(cam=(54, 25), cam2=(-55, 24)), "pigeon": dict(cam=(56, 25), cam2=(110, 28)), "ninety": dict(cam=(-62, 23), cam2=(20, 32)),
        "twist": dict(cam=(-25, 42), cam2=(0, 58)), "chestroll": dict(cam=(62, 28), cam2=(-90, 20)), "seattwist": dict(cam=(60, 14), cam2=(110, 14)),
        "cradle": dict(cam=(32, 15), cam2=(100, 14)), "foottoface": dict(cam=(-22, 16), cam2=(30, 14)), "lbh": dict(cam=(58, 12), cam2=(-30, 14)),
        "lbhlying": dict(cam=(118, 17), cam2=(35, 25)), "lbh2": dict(cam=(82, 26), cam2=(0, 50)),
        # no arm that ends as a stump behind the body
        "pointhold": dict(cam=(100, 10), cam2=(40, 12)), "straddle": dict(cam=(48, 23), cam2=(112, 16)), "straddleside": dict(cam=(4, 18), cam2=(40, 16)),
        "pancakeflat": dict(cam=(0, 30), cam2=(60, 16)), "neckhang": dict(cam=(45, 14), cam2=(100, 12)), "heelraise": dict(cam=(140, 8), cam2=(60, 8), nospill=True),
        "ploughbed": dict(cam=(100, 14), cam2=(48, 16)), "puppybed": dict(cam=(104, 13), cam2=(75, 16)),
        "puppychin": dict(cam=(38, 26), cam2=(110, 16)), "sidequad": dict(cam=(8, 32), cam2=(-20, 20))}