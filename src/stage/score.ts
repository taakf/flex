/* Which picture of a film is seen when. A film has the way into a position and the way out of it; the position itself is the photograph,
   which breathes by itself. The clock of the session decides everything: she arrives in the position in the very second the hold begins,
   so one goes when she goes. */

/** how many pictures there are of the way in, of an older kind of hold, and of the way out, one after the other */
export interface Parts { in: number; hold: number; out: number; fps: number }

export const total = (f: Parts) => f.in + f.hold + f.out
/** how far she is in the position at this picture: 0 = at the start, 1 = there */
export function poseOf(f: Parts, i: number) {
  if (i <= f.in - 1) return i / Math.max(f.in - 1, 1)
  return i < f.in + f.hold ? 1 : 1 - (i - f.in - f.hold) / Math.max(f.out - 1, 1)
}

/** Seconds the finished position is shown first: that is where one wants to get. */
const LOOK = 2.4
/** Seconds she waits at the start before she goes. */
const REST = 0.8
/** So long she stays in the position when she has shown the way once: shorter than that she would only go to and fro. */
const STAY = 3
/** The way out may be a little faster than the way in. */
const QUICK = 1.6

// between two pictures there is a place, too: the screen is faster than the film, and the stage mixes the two
const into = (f: Parts, s: number) => Math.min(Math.max(s * f.fps, 0), f.in - 1)
const outOf = (f: Parts, s: number, rate = 1) => f.in + f.hold + Math.min(Math.max(s * f.fps * rate, 0), f.out - 1)

/** The place in the film, or nothing: the photograph. `old`: still the side before this one. `next`: where the film goes on after the photograph. */
export interface Act { at?: number; old?: boolean; next?: number }

/** She gets out of the one before. */
export const leave = (f: Parts | undefined, t: number): Act => (f ? { at: outOf(f, t) } : {})

/** Second t of a "get ready" that is T seconds long.
    again: the same exercise once more or on the other side, so first she comes out of it. low: it begins from the start, not in the position. */
export function ready(f: Parts | undefined, t: number, T: number, again = false, low = false): Act {
  if (!f) return {}
  const way = (f.in - 1) / f.fps, back = (f.out - 1) / f.fps / QUICK, shown: Act = { next: f.in + f.hold }
  // never cut to the start: whoever is in a position comes out of it, and one sees the way at the same time
  if (low) return again ? { at: 0 } : T < LOOK + back + REST ? { at: 0 } : t < LOOK ? shown : t < LOOK + back ? { at: outOf(f, t - LOOK, QUICK) } : { at: 0 }
  const go = T - way
  if (again && T >= way + back + 0.6) return t < back ? { old: true, at: outOf(f, t, QUICK) } : { at: into(f, t - go) }
  const look = Math.min(LOOK, go - REST - back)
  if (look < 1) return { at: into(f, t - go) }
  if (t < look) return shown
  if (t < look + back) return { at: outOf(f, t - look, QUICK) }
  // time enough to show the way once before it counts
  const s = t - look - back - REST, leaves = go - REST - back
  if (leaves - (look + back + REST + way) < STAY || t >= leaves + back) return { at: into(f, t - go) }
  return s < way ? { at: into(f, s) } : t < leaves ? shown : { at: outOf(f, t - leaves, QUICK) }
}

/** Slowly in and out, one way there and back in `pace` seconds, `far` = how far out she goes. It begins and ends in the position. */
export function rock(f: Parts | undefined, t: number, pace: number, far = 1): Act {
  if (!f) return {}
  const x = (t % pace) / pace, p = far * (0.5 - 0.5 * Math.cos(2 * Math.PI * x))
  return { at: x < 0.5 ? f.in + f.hold + p * (f.out - 1) : (1 - p) * (f.in - 1) }
}

/** Seconds until she lies the other way round, where she first comes out of the old side. */
export function flips(f: Parts | undefined, T: number) {
  const way = f ? (f.in - 1) / f.fps : 0, back = f ? (f.out - 1) / f.fps / QUICK : 0
  return f && T >= way + back + 0.6 ? back : 0
}

/** Too hard today: she goes in only this far, stays there, and comes out from there. */
export const EASED = 0.45
export function eased(f: Parts | undefined, a: Act, pose = EASED): Act {
  if (!f) return a
  const top = Math.round(pose * (f.in - 1)), at = a.at ?? top
  return { ...a, at: at <= f.in - 1 ? Math.min(at, top) : Math.max(at, f.in + f.hold + Math.round((1 - pose) * (f.out - 1))) }
}

/** The page of one stretch: the position first, then once slowly out of it and back in, then the position again, over and over. */
export function tour(f: Parts | undefined, t: number): Act {
  if (!f) return {}
  const way = (f.in + f.out) / f.fps * 1.25, x = t % (LOOK + way + 3)
  return x < LOOK || x >= LOOK + way ? { next: f.in + f.hold } : rock(f, x - LOOK, way)
}

/** Into the position, stay there, and out again, over and over: it begins and ends at the start. */
export function reps(f: Parts | undefined, t: number, pace: number, stay: number): Act {
  if (!f) return {}
  const x = t % pace, way = (pace - stay) / 2, soft = (k: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(Math.max(k, 0), 1))
  if (x < way) return { at: soft(x / way) * (f.in - 1) }
  return x < way + stay ? { next: f.in + f.hold } : { at: f.in + f.hold + soft((x - way - stay) / way) * (f.out - 1) }
}
