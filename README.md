# Flex

One flexibility session a day, shown in moving pictures. Four goals: the front and the middle oversplit, both legs crossed behind the back with the face down to the pelvis, and a high pointed foot.

**Open it on an iPhone:** https://taakf.github.io/flex → Share → Add to Home Screen. After that it also works without internet.

## How it works

- Two sessions take turns: *Front split* and *Middle split*. Miss a day and the next one is simply waiting.
- Only stretches, the real splits from the first day. 21 to 26 minutes in the first six days, then 24 to 35. There is a version of about 5 minutes for bad days and one for the bed.
- At first nothing is needed, from the second week on the edge of a bed. If something is not there, something else comes. A split machine can be switched on under *Change today*; then it is offered as another way of the middle split.
- The color on her shows where to feel it. A tap on her pauses. The color runs out of the block with the clock second by second; while you press, the block turns black.
- Eight colors, light, dark or like the iPhone, and five rooms for her (Settings). Three views of a session: Standard, Focus, and Distance with everything as large as it gets.
- A voice can say what to do, how strong it should pull and when to change sides, so that nobody has to look at the phone (Settings → Voice and sounds: Detailed, Essential or Off).
- After a split the app asks how low it was: one tap on what still fits under the pelvis. From that comes the next step, and a line that sinks to the floor on the goal page. It can be undone. In a front split one more tap says that the hips were turned: then the day does not count. Once a week the same question for the reach, from the mouth to the pelvis.
- Everything else has a harder picture, too. There the app asks before it moves on. *Too easy* in the pause menu brings it at once.
- In long holds the voice says *Half way* and *Ten more seconds*. In the pause one tap makes the rest about five minutes long, with the split in it.
- *Watch yourself* films the last ten seconds of a split and plays them once. Nothing of it is kept. Photos of the same position are taken over the first one, and play one after the other from three on.
- *How to do it* explains every stretch in three to five short steps, twenty of them also seen from above.
- *Sore* makes softer what is sore. *It hurts* takes out what loads that place for a week, after something sudden for four, and says what comes instead.
- Up to 13 days away nothing is lost. After a longer break it starts a little lower.
- *Progress* shows the way to each goal step by step, the days in a row, milestones, weeks and months. A day on which pain left nothing to train does not break the row.
- Everything is stored on the phone. There is no account and no server.

Why the program looks the way it does: [docs/PROGRAM.md](docs/PROGRAM.md).

## Work on it

```
npm install
npm run dev      # http://localhost:5173/flex/
npm test         # plays through months of training and checks every session
npm run build
npm run proof    # writes the lists in docs/PROGRAM.md: the days, the ladders and what stands behind every exercise
python scripts/voice.py MODEL VOICES    # records new sentences of the voice, after words were changed
```

Every push to `main` is tested and published by GitHub Actions.

| Where | What |
|---|---|
| `src/engine/exercises.ts` | every exercise: name, how to get there, what to do while holding, the risk in one line |
| `src/engine/program.ts` | the ladders (easy to hard), the two sessions and the goals |
| `src/engine/proof.ts` | for every exercise: the studies, measurements or coaches behind it |
| `src/engine/plan.ts` | what to do today, what a session changes, the questions |
| `src/engine/hurt.ts` | what rests when something hurts, and what stands in for it |
| `src/engine/run.ts` | the clock of a running session |
| `src/engine/view.ts` | what a screen says at this second: one source for words and numbers |
| `src/engine/random.test.ts` | a user who taps everything, for years |
| `src/app` | `useFlex` and `usePlayer`: everything the pages can do, without any looks. `journal.ts`: days in a row, weeks, milestones. `brief.ts`: the one sentence about today. `look.ts`: the colors |
| `src/pages` | the pages: Today, a session, its end, Progress and the goals, Stretches, "It hurts", photos, Settings |
| `src/ui` | what they are made of: buttons, lists, the week, how a page opens and closes |
| `src/stage` | her, drawn by the graphics chip: the film, her breath, the color in the muscle, her shadow. The clock of the session decides which picture of a film is seen |
| `src/lib/clips.ts`, `src/lib/voice.ts` | the voice: one recording per sentence; without one it is only read |
| `src/sw.ts` | keeps the app, its pictures and the voice on the phone |
| `public/stage` | per exercise the photograph, one grey picture that says where she is, which muscle is stretched and how she moves when she breathes, and the film of how she gets into the position. `src/stage/photos.json` and `films.json` say the rest |
| `public/cut` | the same photographs cut out, for lists and pages. `public/above`: positions from above |
| `test/iphone` | opens the app on a simulated iPhone, adds it to the home screen and trains, also without internet: Actions, iPhone, Run workflow |
| `studio` | the positions as text, built in Blender ([how](studio/README.md)) |

In development, `?speed=20` plays a session 20 times faster.

## Saved data

For a later app or an assistant that should read or write the progress. It is one JSON object, stored in the browser as `flex.v1` and exported with Settings → Save a copy. Days are written `YYYY-MM-DD`.

```jsonc
{
  "v": 1,
  "program": 5,                                      // a new number starts the ladders again, the log stays
  "log": [{ "d": "2027-01-04", "s": "A", "m": 15 }], // day, session, minutes; "short": true for the 5 minute version, "bed": true in bed; "low": how low the split was (higher, forearm, handfist, hand, fist, fingers, flat), "up": how many cm each foot stood up then, "turned": true with hips that were not square, "reach": the same words for mouth to pelvis
  "tracks": { "front": { "lv": 1, "n": 6, "at": "splitmid" } }, // per ladder: step, sessions done on it, its picture by name (the name counts, not the number); the other fields say when to ask next and what was answered
  "place": "anywhere",                               // anywhere, home
  "bed": "2027-01-04",                               // the day "in bed" was chosen for
  "sore": "2027-01-04",                              // the day "sore" was chosen for
  "soreAt": ["upper"],                               // where: behind, inner, front, upper; without it everywhere
  "hurt": { "spot": "groin", "from": "2027-01-04", "until": "2027-01-11" }, // what rests, and until when: the place told last
  "others": [],                                      // every other place that rests, in the same form
  "healed": [{ "spot": "knee", "d": "2026-12-20" }], // places that hurt before, and the day they were quiet again
  "calm": { "until": "2027-01-25", "tracks": ["middle"] }, // after that: no presses on these ladders until this day
  "missing": { "d": "2027-01-04", "needs": ["wall"] }, // what was not there that day
  "stall": { "track": "front", "what": "back", "from": "2027-04-01" }, // a split that did not move for six weeks: what stops it
  "kit": ["blocks", "machine"],                      // what is at home
  "way": { "straddle": "blocks" },                   // which way was chosen last
  "back": "2027-02-01",                              // first day after a break of two weeks or more
  "seen": ["straddle"],                              // exercises met before
  "told": ["orange"],                                // things said once
  "steps": [{ "t": "front", "ex": "splitmid", "d": "2027-02-01" }], // every step reached, and its day
  "rested": ["2027-01-20"],                          // days on which pain left nothing to train
  "theme": "dark", "colour": "lavender", "view": "distance", // how it looks
  "sound": "on",                                     // on, music, off
  "voice": true
}
```

A session that was left in the middle is stored as `flex.live`.

## Credits

- The woman is made up and shows nobody real. Her body, clothes and feet were shaped with [TRELLIS.2](https://github.com/microsoft/TRELLIS.2) (MIT) from pictures an image model drew for this app; the mesh that bends and its skeleton come from [MPFB](https://extensions.blender.org/add-ons/mpfb/) and MakeHuman (CC0).
- Every position is built in [Blender](https://www.blender.org) and turned into a photograph with [Z-Image-Turbo](https://github.com/Tongyi-MAI/Z-Image) (Apache 2.0), which runs in [ComfyUI](https://github.com/comfyanonymous/ComfyUI) on a home computer. From one photograph and the way of the 3D figure [Wan](https://github.com/Wan-Video) (Apache 2.0) makes the films.
- Built with React, Tailwind CSS, shadcn/ui, Motion and Vite.
