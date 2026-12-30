/* Which picture of a film is seen when. A film has the way into a position and the way out of it; the position itself is the photograph,
   which breathes by itself. The clock of the session decides everything: she arrives in the position in the very second the hold begins,
   so one goes when she goes. */

/** how many pictures there are of the way in, of an older kind of hold, and of the way out, one after the other */
export interface Parts {
  /** some films begin earlier: how she gets from sitting, kneeling or standing to where the way in begins. These pictures lie before all others */
  pre?: number
  in: number
  hold: number
  out: number
  fps: number
  /** for each written step of the stretch the picture at which it is done. It never falls, and the last one is the end of the way in */
  steps?: number[]
}

/** The picture the way in begins with, the one it ends with, and the first one of the way out. */
export const begins = (f: Parts) => f.pre ?? 0
export const arrives = (f: Parts) => begins(f) + f.in - 1
export const comesOutAt = (f: Parts) => begins(f) + f.in + f.hold
export const total = (f: Parts) => comesOutAt(f) + f.out
/** how far she is in the position at this picture: 0 = at the start, 1 = there; below 0 she is still getting to the start */
export function poseOf(f: Parts, i: number) {
  const b = begins(f)
  if (i < b) return (i - b) / Math.max(b, f.in - 1)
  if (i <= arrives(f)) return (i - b) / Math.max(f.in - 1, 1)
  return i < comesOutAt(f) ? 1 : 1 - (i - comesOutAt(f)) / Math.max(f.out - 1, 1)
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
const into = (f: Parts, s: number) => begins(f) + Math.min(Math.max(s * f.fps, 0), f.in - 1)
const outOf = (f: Parts, s: number, rate = 1) => comesOutAt(f) + Math.min(Math.max(s * f.fps * rate, 0), f.out - 1)

/** The place in the film, or nothing: the photograph. `old`: still the side before this one. `next`: where the film goes on after the photograph. */
export interface Act { at?: number; old?: boolean; next?: number; /** the position is only shown as what one wants to get to */ goal?: boolean; /** the written step she is at, from 0 */ step?: number }

/** She gets out of the one before. */
export const leave = (f: Parts | undefined, t: number): Act => (f ? { at: outOf(f, t) } : {})

// ── step by step ─────────────────────────────────────────────────────────────

/** Seconds she takes to set off and to stop again, on the way from one step to the next. */
const RAMP = 0.4
/** At most so long she waits after a step, so that whoever goes along has done it, too. */
const WAIT = 4
/** At most so long the finished position is shown before that. */
const LONG = 5
/** One picture goes and another one comes: from the finished position to where one begins. */
const FADE = 0.5

const lasts = (f: Parts, a: number, b: number) => (b <= a ? 0 : (b - a) / f.fps + Math.min(RAMP, (b - a) / f.fps))
/** x seconds after she has left picture a for picture b: she sets off softly and stops softly, whatever the film does. */
function between(f: Parts, a: number, b: number, x: number) {
  const s = (b - a) / f.fps, r = Math.min(RAMP, s), d = s + r
  if (d <= 0 || x >= d) return b
  if (x <= 0) return a
  const gone = x < r ? (x * x) / (2 * r) : x > d - r ? s - (d - x) ** 2 / (2 * r) : x - r / 2
  return a + gone * f.fps
}
/** A place where she waits on her way, so many seconds, and how many of the written steps end there. */
interface Stop { at: number; stay: number; n: number }
/** Where the written steps from number k on end, each place once, as far as they end before `to`. */
function stopsOf(f: Parts, k: number, to: number): Stop[] {
  const all: Stop[] = []
  for (const at of (f.steps ?? []).slice(k)) if (at < to) { const last = all.at(-1); if (last?.at === at) last.n++; else all.push({ at, stay: 0, n: 1 }) }
  return all
}
/** She goes from picture `from` over all stops to picture `to`. Where is she x seconds after she has set off, and which step is that? The next one has number k. */
function along(f: Parts, from: number, to: number, stops: Stop[], k: number, x: number): Act {
  let at = from, left = x, step = k
  for (const s of stops) {
    const d = lasts(f, at, s.at)
    if (left < d) return { at: between(f, at, s.at, left), step }
    left -= d
    at = s.at
    if (left < s.stay) return { at, step: step + Math.max(Math.min(Math.floor((left / s.stay) * s.n), s.n - 1), 0) }
    left -= s.stay
    step += s.n
  }
  return { at: between(f, at, to, left), step: Math.min(step, (f.steps?.length ?? 1) - 1) }
}
const wayOf = (f: Parts, from: number, to: number, stops: Stop[]) => [...stops.map((s) => s.at), to].reduce(([sum, at], p) => [sum + lasts(f, at, p), p], [0, from])[0]

/** A film that begins with how one gets there, and the first time of a stretch: the finished position, then from the start step by step, with time after each.
    She is in the position in the very second the hold begins. With too little time she begins after the first steps; nothing at all: there is not even time for the last of them. */
function guided(f: Parts, t: number, T: number, low: boolean): Act | undefined {
  const b = begins(f), to = low ? b : arrives(f)
  let k = 0
  for (const from of [0, ...stopsOf(f, 0, b).filter((s) => s.at).map((s) => s.at)]) {
    if (from) k = f.steps!.findLastIndex((s) => s <= from) + 1
    // where the stretch itself begins there is a place to wait, too, also when no step ends there
    const steps = stopsOf(f, k, to), stops = b < to && !steps.some((s) => s.at === b) ? [...steps, { at: b, stay: 0, n: 0 }].sort((x, y) => x.at - y.at) : steps
    let spare = T - LOOK - FADE - REST - wayOf(f, from, to, stops)
    if (spare < 0) continue
    // first she waits after the steps, then the position is looked at for longer, and what is left she waits where the stretch itself begins
    const n = steps.reduce((sum, s) => sum + s.n, 0), each = n ? Math.min(WAIT, spare / n) : 0
    spare -= each * n
    const look = LOOK + Math.min(LONG - LOOK, spare)
    spare -= look - LOOK
    for (const s of stops) s.stay = each * s.n + (s.at === b ? spare : 0)
    return t < look ? { next: from, goal: true } : along(f, from, to, stops, k, t - look - FADE - REST)
  }
}

/** Seconds she stops after each step where nobody goes along yet. */
const PAUSE = 1.1
/** From picture `from` with a short stop after each step until she is in the position, where she stays for a while. The next step has number k. */
function onward(f: Parts, from: number, k: number, t: number): Act & { /** seconds all of it takes */ all: number } {
  const to = arrives(f), stops = stopsOf(f, k, to), n = f.steps?.length ?? 0
  for (const s of stops) s.stay = s.n * PAUSE
  // several steps can end in the position: "lean forward", "breathe out"
  const way = wayOf(f, from, to, stops) + stops.reduce((sum, s) => sum + s.stay, 0), done = k + stops.reduce((sum, s) => sum + s.n, 0), left = Math.max(n - done, 1), stay = Math.max(STAY, left * 1.6), all = way + stay
  return t < way ? { ...along(f, from, to, stops, k, t), all } : { next: 0, step: Math.max(Math.min(done + Math.floor(((t - way) / stay) * left), n - 1), 0), all }
}
/** Only this step, from the end of the one before it. Then she stays there, also when it has nothing to move. */
export function onlyStep(f: Parts, k: number, t: number): Act {
  const at = between(f, k ? f.steps![k - 1] : 0, f.steps![k], t - REST / 2)
  return at < arrives(f) ? { at, step: k } : { next: 0, step: k }
}
/** On from where a step has ended, until she is in the position. `over`: she has been there long enough. */
export function onFrom(f: Parts, k: number, t: number): Act & { over?: boolean } {
  const { all, ...a } = onward(f, f.steps![k], k + 1, t)
  return t > all ? { ...a, over: true } : a
}

/** Second t of a "get ready" that is T seconds long.
    again: the same exercise once more or on the other side, so first she comes out of it. low: it begins from the start, not in the position.
    first: this stretch was not done right before, so the whole way to it is shown where there is a film of that. */
export function ready(f: Parts | undefined, t: number, T: number, again = false, low = false, first = !again): Act {
  if (!f) return {}
  const start = begins(f), g = start && first ? guided(f, t, T, low) : undefined
  if (g) return g
  const way = (f.in - 1) / f.fps, back = (f.out - 1) / f.fps / QUICK, shown: Act = { next: comesOutAt(f) }
  // never cut to the start: whoever is in a position comes out of it, and one sees the way at the same time
  if (low) return again ? { at: start } : T < LOOK + back + REST ? { at: start } : t < LOOK ? shown : t < LOOK + back ? { at: outOf(f, t - LOOK, QUICK) } : { at: start }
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
  return { at: x < 0.5 ? comesOutAt(f) + p * (f.out - 1) : begins(f) + (1 - p) * (f.in - 1) }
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
  const top = begins(f) + Math.round(pose * (f.in - 1)), at = a.at ?? top
  return { ...a, at: at <= arrives(f) ? Math.min(at, top) : Math.max(at, comesOutAt(f) + Math.round((1 - pose) * (f.out - 1))) }
}

/** The page of one stretch: the position first, then once slowly out of it and back in, then the position again, over and over.
    Where the film says how one gets there: the position, then all of the way with a short stop after each step. */
export function tour(f: Parts | undefined, t: number): Act {
  if (!f) return {}
  if (begins(f) || f.steps?.length) {
    const first = LOOK + FADE + REST, x = t % (first + onward(f, 0, 0, 0).all), { all: _, ...a } = onward(f, 0, 0, x - first)
    return x < LOOK ? { next: 0, goal: true } : a
  }
  const way = (f.in + f.out) / f.fps * 1.25, x = t % (LOOK + way + 3)
  return x < LOOK || x >= LOOK + way ? { next: comesOutAt(f) } : rock(f, x - LOOK, way)
}
/** so far into the tour the position has been looked at */
export const LOOKED = LOOK

/** Into the position, stay there, and out again, over and over: it begins and ends at the start. */
export function reps(f: Parts | undefined, t: number, pace: number, stay: number): Act {
  if (!f) return {}
  const x = t % pace, way = (pace - stay) / 2, soft = (k: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(Math.max(k, 0), 1))
  if (x < way) return { at: begins(f) + soft(x / way) * (f.in - 1) }
  return x < way + stay ? { next: comesOutAt(f) } : { at: comesOutAt(f) + soft((x - way - stay) / way) * (f.out - 1) }
}
