import type { Question } from './plan'
import type { Beat, PlayItem } from './types'

/* The clock of a session, without any screen: time goes in, sounds come out. */

export interface Run {
  items: PlayItem[]
  n: number
  /** wait: it goes on with a tap. ask: this exercise is over and there is a question about it */
  phase: 'wait' | 'ready' | 'work' | 'ask'
  /** seconds into this phase */
  t: number
  /** short count-in after a pause */
  lead: number
  /** seconds really worked on each ladder; what prepares, opens or closes it apart, with a + after the name */
  work: Record<string, number>
  /** seconds since the start; pauses do not count */
  total: number
  over: boolean
  /** the question comes after this item */
  ask?: number
  /** the exercise before was left behind: how to get out of it is not said any more */
  clear?: boolean
}

/** side: same exercise, other side or next set. change: a new exercise. ask: a question, the clock stands still. */
export type Sound = 'start' | 'side' | 'change' | 'press' | 'release' | 'deeper' | 'ask' | 'done'

/** seconds to get back into the position after a pause */
export const LEAD = 8
/** seconds to get into position after "I'm ready" */
const SOON = 8

const askAt = (items: PlayItem[], q?: Question) => {
  const n = q ? items.findLastIndex((i) => i.track === q.track) : -1
  return n < 0 ? undefined : n
}

/** Seconds for getting out of the position before. */
const OUT = 6

/** How to get out of the one before is said the first time, and always when it is a risky one. */
export function leaving(r: Run): boolean {
  const last = r.items[r.n - 1]
  return !r.clear && r.phase === 'ready' && r.t < OUT && !!last?.ex.out && r.items[r.n].ex.from !== last.ex.id && (!!last.ex.care || r.items.some((i) => i.fresh && i.ex.id === last.ex.id))
}

const opened = (r: Run, clear = false): Run => {
  const x: Run = { ...r, phase: 'ready', t: 0, lead: 0, clear }
  return x.items[x.n].wait && !leaving(x) ? { ...x, phase: 'wait' } : x
}

export function begin(items: PlayItem[], q?: Question): Run {
  const r: Run = { items, n: 0, phase: 'ready', t: 0, lead: 0, work: {}, total: 0, over: items.length === 0, ask: askAt(items, q) }
  return items.length ? opened(r) : r
}

const credit = (r: Run, seconds: number): Run['work'] => {
  const { track, prep } = r.items[r.n]
  const key = prep ? `${track}+` : track
  return { ...r.work, [key]: (r.work[key] ?? 0) + seconds }
}

const next = (r: Run): Run => (r.n + 1 < r.items.length ? opened({ ...r, n: r.n + 1 }) : { ...r, over: true })

const cue = (before: PlayItem, r: Run): Sound => (r.over ? 'done' : r.phase === 'ask' ? 'ask' : r.items[r.n].ex.id === before.ex.id ? 'side' : 'change')

/** Let `dt` seconds pass. */
export function advance(r: Run, dt: number): { run: Run; sound?: Sound } {
  if (r.over || r.phase === 'wait' || r.phase === 'ask') return { run: r }
  if (r.lead > 0) {
    const lead = Math.max(0, r.lead - dt)
    return { run: { ...r, lead }, sound: lead === 0 && r.phase === 'work' ? 'start' : undefined }
  }
  const item = r.items[r.n]
  const t = r.t + dt
  const run = { ...r, t, total: r.total + dt }
  // out of the one before: now the clock waits
  if (r.phase === 'ready' && item.wait && !r.clear && t >= OUT) return { run: { ...run, phase: 'wait', t: 0 } }
  if (r.phase === 'ready') return t < item.ready ? { run } : { run: { ...run, phase: 'work', t: 0 }, sound: 'start' }
  if (t >= item.seconds) {
    const worked = { ...run, work: credit(run, item.seconds) }
    const after: Run = r.ask === r.n ? { ...worked, phase: 'ask', t: 0 } : next(worked)
    return { run: after, sound: cue(item, after) }
  }
  // in and out is over: stay now
  if (item.move && !item.ex.tempo && r.t < item.move && t >= item.move) return { run, sound: 'start' }
  return { run, sound: item.beats.find((b) => b.at > r.t && b.at <= t)?.sound }
}

/** The question was answered, or closed: on to the next exercise. */
export const answered = (r: Run): Run => (r.phase === 'ask' ? next({ ...r, ask: undefined }) : r)

/** What to say during the hold right now, if anything. */
export const beatNow = (r: Run): Beat | undefined => (r.phase === 'work' ? r.items[r.n].beats.findLast((b) => b.at <= r.t) : undefined)

/** Seconds of the press that are left, while there is one. */
export function pressLeft(r: Run): number | undefined {
  const beat = beatNow(r)
  if (beat?.sound !== 'press') return undefined
  const end = r.items[r.n].beats.find((b) => b.sound === 'release' && b.at > beat.at)!.at
  return Math.ceil(end - r.t - 1e-6)
}

/** Seconds left on the screen. */
export const left = (r: Run) => Math.max(0, Math.ceil((r.phase === 'work' ? r.items[r.n].seconds : r.items[r.n].ready) - r.t - 1e-6))

/** Seconds until the end of the session, for "8 min left". */
export const toGo = (r: Run) =>
  r.over ? 0 : r.items.slice(r.n).reduce((s, i) => s + i.ready + i.seconds, 0) - (r.phase === 'work' ? r.items[r.n].ready : 0) - (r.phase === 'ask' ? r.items[r.n].ready + r.items[r.n].seconds : r.t)

/** "I'm ready": from waiting to a short count, from the count straight into the hold. */
export const go = (r: Run): Run =>
  r.phase === 'wait' ? { ...r, phase: 'ready', t: Math.max(0, r.items[r.n].ready - SOON), lead: 0, clear: true } : r.phase === 'ready' ? { ...r, phase: 'work', t: 0, lead: 0 } : r

/** "Wait for me": the clock stands until the tap. */
export const stay = (r: Run): Run => (r.phase === 'ready' ? { ...r, phase: 'wait', t: 0, lead: 0 } : r)

/** This hold once more. */
export const again = (r: Run): Run => ({ ...r, phase: 'ready', t: 0, lead: 0, clear: true })

/** The hold before this one once more; at the very beginning the first one again. */
export const back = (r: Run): Run => again({ ...r, n: Math.max(r.n - 1, 0) })

const kept = (r: Run): Run => (r.phase === 'work' ? { ...r, work: credit(r, r.t) } : r)

/** Leave out what is left of the exercise on the screen. A question about it is gone too. */
export function skip(r: Run): Run {
  const { track, ex } = r.items[r.n]
  let n = r.n
  while (n + 1 < r.items.length && r.items[n + 1].track === track && r.items[n + 1].ex.id === ex.id) n++
  return next({ ...kept(r), n, ask: r.ask !== undefined && r.ask <= n ? undefined : r.ask })
}

/** Go on with other items from here: made easier, not here, another way at home, it hurts. */
export function withItems(r: Run, items: PlayItem[], q?: Question): Run {
  const ask = askAt(items, q)
  const x: Run = { ...kept(r), items, ask: ask !== undefined && ask >= r.n ? ask : undefined }
  return items[r.n] ? { ...opened(x, true), over: false } : { ...x, over: true }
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
