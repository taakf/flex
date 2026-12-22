# Flex

One flexibility session a day, guided by a moving figure. From stiff to splits, legs behind the head and backbends.

**Open it on an iPhone:** https://taakf.github.io/flex → Share → Add to Home Screen. After that it also works without internet.

## How it works

- Two sessions take turns: *Front split* and *Middle split*. Miss a day and the next one is simply waiting.
- Only stretches, chosen for the most range per minute, the real splits from the first day. About 11 minutes in the first week, then about 15. There is a 5 minute version for bad days.
- Holds grow from 30 to 60 seconds. Then the app asks if you are ready for a harder picture. It never moves on by itself.
- After a longer break it starts a little lower.
- Everything is stored on the phone. There is no account and no server.

Why the program looks the way it does: [docs/PROGRAM.md](docs/PROGRAM.md).

## Work on it

```
npm install
npm run dev      # http://localhost:5173/flex/
npm test         # plays through months of training and checks every session
npm run build
npm run proof    # writes the lists in docs/PROGRAM.md: the days, the ladders and what stands behind every exercise
```

Every push to `main` is tested and published by GitHub Actions.

| Where | What |
|---|---|
| `src/engine/exercises.ts` | every exercise: name, one line of guidance, one line of risk |
| `src/engine/program.ts` | the ladders (easy to hard) and the two sessions |
| `src/engine/proof.ts` | for every exercise: the studies, measurements or coaches behind it |
| `src/engine/plan.ts` | what to do today |
| `src/engine/run.ts` | the clock of a running session |
| `src/screens` | Today, Player, Done, Progress |
| `src/stage` | draws the figure |
| `src/sw.ts` | keeps the app and its pictures on the phone |
| `public/ex` | per exercise: the movement (one to three sheets of frames), the end position, the same with the working muscle lit, and a small one |
| `test/iphone` | opens the app on a simulated iPhone, adds it to the home screen and trains, also without internet: Actions → iPhone → Run workflow |
| `studio` | makes the pictures: poses as text, rendered in Blender ([how](studio/README.md)) |

After changing pictures run `npm run pictures`, so phones load the new ones.

In development, `?speed=20` plays a session 20 times faster.

## Saved data

For a later app or an assistant that should read or write the progress. It is one JSON object, stored in the browser as `flex.v1` and exported with Settings → Save a copy.

```jsonc
{
  "v": 1,
  "program": 3,                                       // a new number starts the ladders again, the log stays
  "log": [{ "d": "2027-01-04", "s": "A", "m": 13 }], // day, session, minutes; "short": true for the 5 minute version
  "tracks": { "front": { "lv": 1, "n": 6 } },         // per ladder: step, sessions done on that step ("ask" = when to ask next, "no" = how often "not yet", "best" = a higher step reached before; past the last split picture every step is one more blanket)
  "bed": "2027-01-04",                                // the day "In bed" was chosen for
  "back": "2027-02-01",                               // first day after a longer break
  "seen": ["straddle"],                                 // exercises met before
  "sound": "on",                                      // on, music, off
  "voice": false
}
```

A session that was left in the middle is stored as `flex.live`.

## Credits

Figure: [MPFB / MakeHuman](https://static.makehumancommunity.org/mpfb.html) base mesh (CC0), posed and rendered in [Blender](https://www.blender.org). Typeface: [Mona Sans](https://github.com/github/mona-sans) (SIL Open Font License).
