# The studio: how the pictures are made

You describe a start pose and an end pose in a Python file; the studio renders them. Read the header of `flexlib.py` (pose fields) and `kit.py` (building blocks), then copy the style of `poses_a.py`.

## What you need
Blender 5.2 (`$env:BLENDER` = path of `blender.exe`), PowerShell 7, Python with `pillow` and `numpy`. The figure is in `body.blend`; `make_body.py` made it with the free MPFB human model (CC0).

## Run and look
```powershell
./r.ps1 -Poses ./poses_all.py -Ids splithands,frog -Out ./out/look -Size 330 -Samples 8
python sheet.py ./out/look ./out/look.png 2 330 splithands,frog
```
Then open the PNG. Columns: start, end, end from the second camera. `report.json` in the output folder gives joint positions and the lowest point of each body part at the start (`contactsA`) and at the end (`contacts`; z = 0 is the floor). `python floor.py ./out/look` lists whatever hovers above the floor or sinks into it.

When it is right: `./final.ps1 -Ids splithands` renders the final frames and puts the files into `public/ex`. The frames lie the same distance apart along the way, and an elbow or knee that would snap from one side to the other turns over slowly (`FLIPS` in the output names them: look at those). `poses_all.py` collects all pose files, `poses_over.py` holds the final choice of camera. What each exercise should look like is written in `EXERCISES.md`.

## Conventions
- The figure faces -Y. +X is its LEFT. +Z is up. Metres.
- The stretched side is the LEFT side (the app mirrors the picture for the right side).
- `tilt`: 0 upright, 90 face down (head toward -Y), -90 on the back (head toward +Y).
- Leg directions are world directions: standing leg (0,0,-1), leg straight forward on the floor (0,-1,-.02), straight back (0,1,-.03).
- A straight leg needs `knee` = where the kneecap faces: up (0,0,1) when lying on the back or sitting, down (0,0,-1) when lying on the front or for the back leg of a split, forward (0,-1,0) when standing.
- `at` is the pelvis centre. The hip joints sit about 0.06 in front of it (toward the belly) and 0.11 to each side.
- `at=(x, y, None)` drops the body until it rests on the floor. Say which parts carry it if the default is wrong: `pelvis=dict(..., rest=["thighL","shinL"])`. Part names: seat, back, head, thighL/R, shinL/R, footL/R, upperarmL/R, forearmL/R, handL/R.
- Lengths: thigh .443, shin .45, ankle joint to sole .075, ankle to ball of foot about .135, upper arm .29, forearm .27, pelvis centre to shoulders about .47, pelvis centre to top of head about .83.
- Kneeling upright: pelvis z .525. Flat palm: wrist z .042 (`flat(x, y)`). Fingertips: `tips(x, y)`. Forearm on the floor: `forearm(x_elbow, y_elbow, "L")`.
- A hand holding something: `grab("ankleL", dx, dy, dz, palm=..., fingers=...)`; offsets are in world metres from that joint. Joints: pelvis, chest, head, hip, knee, shinmid, ankle, toe, shoulder, elbow, wrist, plus L or R.
- Do not use an absolute ankle target together with a leg that cannot reach it: check that hip-to-ankle is under .89.
- Give a hand or a foot the same way in every pose of one exercise: always as a place (`ankle=`/`wrist=`) or always as angles (`thigh=`, `shin=`). The studio stops if you mix them, because the movement would then not end at the end pose. `via=` is an optional pose in between.
- Options of `ex`: `near=("kneeL", .66)` close-up around a joint (radius in metres; the picture fades out at its edges), `melt=True` lets a wall fade away, `bright=True` more light from the camera side, `nospill=True` keeps the orange glow off an arm or a leg that stands next to the working muscle and stops light from shining red through a thin hand, `wide=True` makes the round mat wider than the picture, for a body lying across it whose head would otherwise hang in the dark.
- Props are boxes `(cx, cy, size_x, size_y, z_bottom, z_top, corner_radius)`: pillow about `(x, y, .5, .34, 0, .12, .05)`, wall `(0, .9, 1.6, .06, 0, 1.5, .02)`. Use a prop only if the exercise text names it.

## What a good picture shows
1. Someone who has never heard of the exercise can copy it from the end picture alone: every contact point, the straight and the bent leg, and the hands are visible.
2. The start is a natural position to begin from, close to the end, so the movement between them is short and shows exactly what moves.
3. Anatomically true: knees bend only like knees, feet rest on the floor, hands touch what they hold (gap under 2 cm), nothing sinks more than about 2 cm into the floor or floats above it, no limb passes through another. Contacts between about -.02 and .005 are right; a soft buttock or belly may sink to -.03.
4. The camera shows the shape in profile or three-quarter view: `cam=(azimuth, height)`: 0 is in front of the figure, 90 from its left, 180 behind. Height 8 to 25. Choose the view where the stretch is clearest and limbs overlap least. `cam2` is only for checking: pick a very different angle.
5. The stretched muscles are listed in `muscles` with weights 0 to 1 (main 1, second about .6). Names: ham, quad, hipflex, add, glute, calf, shin, instep, sole, toes, side, lat, pec, delt, tri, forearm, wrist, neckside (add L or R for one side), and lowback, upback, abs, neckback, neckfront.
6. Relaxed head: face looking where a person would look, neck not kinked.

Check every exercise from both cameras and fix it until all six points hold. Compare with your knowledge of the real exercise, not only with the text.
