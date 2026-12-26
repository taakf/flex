# Flex

One flexibility session a day, shown in moving pictures. From stiff to splits, legs behind the head and behind the back, and backbends.

**Open it on an iPhone:** https://taakf.github.io/flex → Share → Add to Home Screen. After that it also works without internet.

## How it works

- Two sessions take turns: *Front split* and *Middle split*. Miss a day and the next one is simply waiting.
- Only stretches, the real splits from the first day. 17 to 19 minutes in the first six days, then 20 to 26. There is a 5 minute version for bad days and one for the bed.
- At first nothing is needed, from the second week on the edge of a bed. If something is not there, something else comes. Two yoga blocks or a split machine can be switched on in Settings; then they are offered as another way of the same exercise.
- Tap *pause*, then tap her: the position from another side.
- A voice can say every step, so that nobody has to look at the phone (Settings → Voice).
- Every exercise has a harder picture. The app asks before it moves on. It never does so by itself. *Too easy* in the pause menu brings it at once.
- *Sore* makes softer what is sore. *It hurts* takes out what touches that place for a week.
- Up to 13 days away nothing is lost. After a longer break it starts a little lower.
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
| `src/engine/hurt.ts` | what is left out when something hurts |
| `src/engine/missing.ts` | exercises whose picture is still to be made |
| `src/engine/run.ts` | the clock of a running session |
| `src/engine/view.ts` | what a screen shows at this second: one source for words, numbers and the figure |
| `src/engine/random.test.ts` | a user who taps everything, for years |
| `src/app` | `useFlex` and `usePlayer`: everything the screens can do, without any looks |
| `src/screens` | the looks |
| `src/stage` | draws the figure and knows where her joints are in the picture |
| `src/lib/clips.ts`, `src/lib/voice.ts` | the voice: one recording per sentence; without one the voice of the phone says it |
| `src/sw.ts` | keeps the app, its pictures and the voice on the phone |
| `public/ex` | per exercise: the movement (sheets of frames), the end position, the same with the working muscle lit, a small one, and `…-b` the position from another side; `src/stage/figures.json` says how they are cut. `…_bed` is the same exercise on a mattress, `…feet` the wide sit while only the feet move. The app uses both where they exist |
| `test/iphone` | opens the app on a simulated iPhone, adds it to the home screen and trains, also without internet: Actions → iPhone → Run workflow |
| `studio` | makes the pictures: poses as text, built in Blender, turned into photographs and set in motion ([how](studio/README.md)) |

In development, `?speed=20` plays a session 20 times faster.

## Saved data

For a later app or an assistant that should read or write the progress. It is one JSON object, stored in the browser as `flex.v1` and exported with Settings → Save my progress. Days are written `YYYY-MM-DD`.

```jsonc
{
  "v": 1,
  "program": 4,                                      // a new number starts the ladders again, the log stays
  "log": [{ "d": "2027-01-04", "s": "A", "m": 15 }], // day, session, minutes; "short": true for the 5 minute version, "bed": true in bed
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
  "room": "blue",                                    // blue, brown, burgundy, grey
  "sound": "on",                                     // on, music, off
  "voice": true
}
```

A session that was left in the middle is stored as `flex.live`.

## Credits

- The woman is made up and shows nobody real. Her body, clothes and feet were shaped with [TRELLIS.2](https://github.com/microsoft/TRELLIS.2) (MIT) from pictures an image model drew for this app; the mesh that bends and its skeleton come from [MPFB](https://extensions.blender.org/add-ons/mpfb/) and MakeHuman (CC0).
- Every position is built in [Blender](https://www.blender.org) and turned into a photograph with [Z-Image-Turbo](https://github.com/Tongyi-MAI/Z-Image) (Apache 2.0), which runs in [ComfyUI](https://github.com/comfyanonymous/ComfyUI) on a home computer. Between two photographs she is moved by the 3D figure. [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Apache 2.0) finds her face.
- Typeface: [Commissioner](https://github.com/kosbarts/Commissioner), SIL Open Font License 1.1 (`src/fonts`).
- Built with React, Tailwind CSS, shadcn/ui, Motion and Vite.
