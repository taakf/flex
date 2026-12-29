import { EX } from './exercises'
import { levelOf, reps, trains } from './plan'
import { SESSIONS, TRACKS } from './program'
import { firstReady, readyFor } from './ready'
import type { Pace, PlayItem, State } from './types'

/* One exercise on its own, without the program: from the page of a stretch. It is not written down and moves no ladder. */

/** The ladder an exercise belongs to and its rung; without a rung it only helps there. */
export function homeOf(id: string): { track: string; lv?: number } | undefined {
  for (const t of Object.values(TRACKS)) {
    const lv = t.levels.findIndex((l) => l.ex === id)
    if (lv >= 0) return { track: t.id, lv }
  }
  for (const t of Object.values(TRACKS)) if (t.more === id || t.levels.some((l) => [l.first, l.easy, l.later, l.also?.ex, l.open, l.prep, l.rest].includes(id))) return { track: t.id }
  for (const x of SESSIONS) for (const b of x.bed) if (b.ex === id) return { track: b.track }
  for (const x of SESSIONS) for (const b of x.slots) if (b.between === id) return { track: b.track }
  const from = Object.values(EX).find((e) => [e.without, e.am, ...Object.values(e.home ?? {})].includes(id))
  return from && from.id !== id ? homeOf(from.id) : undefined
}

/** May it be done right now, cold and alone? What has been reached, the first two rungs of a ladder that is open, and what only helps.
    Never what loads neck or spine before the ladder has got there. */
export function mayDo(s: State, id: string): boolean {
  // the same exercise can be a rung of two ladders: having got there on one of them is enough
  if (Object.values(TRACKS).some((t) => (s.tracks[t.id] || trains(s, t.id)) && t.levels.some((l, lv) => l.ex === id && lv <= levelOf(s, t.id)))) return true
  const home = homeOf(id), ex = EX[id]
  if (!home) return !ex.care
  if (home.lv === undefined) {
    // the flat split comes with the raised legs, and not before
    const up = TRACKS[home.track].levels.findIndex((l) => l.first === id && l.grow)
    return !ex.care && up <= levelOf(s, home.track)
  }
  const { rest, grow } = TRACKS[home.track].levels[home.lv]
  return home.lv <= 1 && !ex.care && !rest && !grow
}

/** Both sides, two rounds; what is hard on the neck only one, and short. The first round begins with slow in and out. */
export function single(id: string, pace?: Pace): PlayItem[] {
  const ex = EX[id], track = homeOf(id)?.track ?? 'front', seconds = ex.tempo ? Math.round(60 / ex.tempo) * ex.tempo : ex.care ? 20 : 60
  return Array.from({ length: ex.care || ex.tempo ? 1 : 2 }, (_, set) => (ex.sides ? ([0, 1] as const) : [undefined]).map((side, i): PlayItem => ({
    ex, track, slot: 0, side, set, seconds, move: ex.tempo ? seconds : set || ex.still || ex.care ? 0 : 15, ready: set || i ? readyFor(ex, 'same', pace) : firstReady(readyFor(ex, ex.care ? 'fresh' : 'next', pace), pace), beats: ex.back ? reps(ex, seconds) : [], ...(ex.helper && !set && !i ? { helper: true } : {}),
  }))).flat()
}
