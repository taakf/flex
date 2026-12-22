import type { Beat, PlayItem } from './types'

/* The clock of a session, without any screen: time goes in, sounds come out. */

export interface Run {
  items: PlayItem[]
  n: number
  phase: 'ready' | 'work'
  /** seconds into this phase */
  t: number
  /** short count-in after a pause */
  lead: number
  /** seconds really worked on each ladder; its preparation apart, with a + after the name */
  work: Record<string, number>
  /** seconds since the start; pauses do not count */
  total: number
  over: boolean
}

/** switch: same exercise, other side or next set. change: a new exercise. */
export type Sound = 'start' | 'switch' | 'change' | 'press' | 'release' | 'done'

export const LEAD = 3

export const begin = (items: PlayItem[]): Run => ({ items, n: 0, phase: 'ready', t: 0, lead: 0, work: {}, total: 0, over: items.length === 0 })

const credit = (r: Run, seconds: number): Run['work'] => {
  const { track, prep } = r.items[r.n]
  const key = prep ? `${track}+` : track
  return { ...r.work, [key]: (r.work[key] ?? 0) + seconds }
}

function next(r: Run): Run {
  return r.n + 1 < r.items.length ? { ...r, n: r.n + 1, phase: 'ready', t: 0, lead: 0 } : { ...r, over: true }
}

/** Let `dt` seconds pass. */
export function advance(r: Run, dt: number): { run: Run; sound?: Sound } {
  if (r.over) return { run: r }
  if (r.lead > 0) {
    const lead = Math.max(0, r.lead - dt)
    return { run: { ...r, lead }, sound: lead === 0 && r.phase === 'work' ? 'start' : undefined }
  }
  const item = r.items[r.n]
  const t = r.t + dt
  const run = { ...r, t, total: r.total + dt }
  if (r.phase === 'ready') {
    return t < item.ready ? { run } : { run: { ...run, phase: 'work', t: 0 }, sound: 'start' }
  }
  if (t >= item.seconds) {
    const after = next({ ...run, work: credit(run, item.seconds) })
    return { run: after, sound: after.over ? 'done' : after.items[after.n].ex.id === item.ex.id ? 'switch' : 'change' }
  }
  // in and out is over: stay now
  if (item.move && !item.ex.tempo && r.t < item.move && t >= item.move) return { run, sound: 'start' }
  const beat = item.beats.find((b) => b.at > r.t && b.at <= t)
  return { run, sound: beat?.sound }
}

/** What to say during the hold right now, if anything. */
export const beatNow = (r: Run): Beat | undefined => (r.phase === 'work' ? r.items[r.n].beats.findLast((b) => b.at <= r.t) : undefined)

/** Seconds left on the screen. */
export const left = (r: Run) => Math.max(0, Math.ceil((r.phase === 'ready' ? r.items[r.n].ready : r.items[r.n].seconds) - r.t - 1e-6))

/** The user is in position already. */
export const go = (r: Run): Run => (r.phase === 'ready' ? { ...r, phase: 'work', t: 0, lead: 0 } : r)

/** This hold once more. */
export const again = (r: Run): Run => ({ ...r, phase: 'ready', t: 0, lead: 0 })

/** Leave out what is left of the exercise on the screen. */
export function skip(r: Run): Run {
  const { track, ex } = r.items[r.n]
  const kept = r.phase === 'work' ? { ...r, work: credit(r, r.t) } : r
  let n = r.n
  while (n + 1 < r.items.length && r.items[n + 1].track === track && r.items[n + 1].ex.id === ex.id) n++
  return next({ ...kept, n })
}

/** Ladders that were worked on for at least half of the planned time. */
export function didOf(r: Run): Set<string> {
  const planned: Record<string, number> = {}
  for (const i of r.items) if (!i.prep) planned[i.track] = (planned[i.track] ?? 0) + i.seconds
  return new Set(Object.keys(planned).filter((k) => (r.work[k] ?? 0) >= planned[k] / 2 - 0.5))
}

/** How much of the session is done, 0 to 1. */
export function share(r: Run) {
  const all = r.items.reduce((s, i) => s + i.seconds, 0)
  return all ? Object.values(r.work).reduce((s, x) => s + x, 0) / all : 0
}