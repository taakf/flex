import type { Beat, PlayItem } from './types'

/* The clock of a session, without any screen: time goes in, sounds come out. It never waits for a tap: whoever needs longer stops it.
   Only before what can hurt a neck or a spine it stands until somebody says that a helper is there. */

export interface Run {
  items: PlayItem[]
  n: number
  /** ask: "Too easy" was said, and the clock stands still for one question */
  phase: 'ready' | 'work' | 'ask'
  /** seconds into this phase; below zero one still gets out of the exercise before */
  t: number
  /** short count-in after a pause */
  lead: number
  /** seconds really worked on each ladder; what prepares, opens or closes it apart, with a + after the name */
  work: Record<string, number>
  /** the same for every exercise, as ladder/exercise: what was only passed over with "next" is not in it. Missing in a session that was begun before this was counted */
  by?: Record<string, number>
  /** seconds since the start; pauses do not count */
  total: number
  over: boolean
  /** this moment came with a tap, not with the clock */
  hand?: boolean
  /** left with "next" just now: the way back leads exactly there */
  left?: { n: number; t: number; work: Record<string, number>; by?: Record<string, number>; ready?: boolean; waits?: boolean }
  /** the exercise before was left behind: how to get out of it is not said any more */
  clear?: boolean
  /** another exercise stands here than a moment ago: it says its name, not "the other side" */
  swap?: boolean
  /** a risky one: nothing counts before somebody has said that a helper is there */
  waits?: boolean
}

/** start: hold it now. still: enough of in and out. side: same exercise, other side or next set. change: a new exercise. */
export type Sound = 'start' | 'still' | 'side' | 'change' | 'press' | 'release' | 'deeper' | 'done'

/** seconds to get back into the position after a pause, and when one was away from it: from the first page, or to fetch something */
export const LEAD = 10, FAR = 15
/** Seconds at least when another exercise stands there all of a sudden: nobody has seen it coming. */
export const SWAP = 30
/** Seconds for getting out of the position before, where it is said how. */
export const OUT = 6
/** Seconds after a change by the clock in which "next" still means what was there before. */
const LATE = 1

/** How to get out of the one before is said the first time, and always when it is a risky one. */
export function comesOut(items: PlayItem[], n: number): boolean {
  const last = items[n - 1]
  return !!last?.ex.out && !!items[n] && items[n].ex.from !== last.ex.id && (!!last.ex.care || items.some((i) => i.fresh && i.ex.id === last.ex.id))
}
/** Right now one gets out of the one before. */
export const leaving = (r: Run) => r.phase === 'ready' && r.t < 0 && r.n > 0

const opened = (r: Run, clear = false): Run => ({ ...r, phase: 'ready', t: !clear && comesOut(r.items, r.n) ? -OUT : 0, lead: 0, clear, hand: undefined, left: undefined, swap: undefined, waits: r.items[r.n].helper })

/** Out of the one before already, and nobody has said yet that a helper is there. */
export const waiting = (r: Run) => !!r.waits && r.phase === 'ready' && r.t >= 0
/** Now somebody is there: the time to get ready begins. */
export const helped = (r: Run): Run => ({ ...r, waits: undefined, t: 0, hand: true })

export function begin(items: PlayItem[]): Run {
  const r: Run = { items, n: 0, phase: 'ready', t: 0, lead: 0, work: {}, by: {}, total: 0, over: items.length === 0 }
  return items.length ? opened(r) : r
}

const keyOf = ({ track, prep }: PlayItem) => (prep ? `${track}+` : track), oneOf = (i: PlayItem) => `${keyOf(i)}/${i.ex.id}`
const credit = (r: Run, seconds: number): Pick<Run, 'work' | 'by'> => {
  const i = r.items[r.n], key = keyOf(i), one = oneOf(i)
  return { work: { ...r.work, [key]: (r.work[key] ?? 0) + seconds }, by: r.by && { ...r.by, [one]: (r.by[one] ?? 0) + seconds } }
}

const next = (r: Run): Run => (r.n + 1 < r.items.length ? opened({ ...r, n: r.n + 1 }) : { ...r, over: true })

const cue = (before: PlayItem, r: Run): Sound => (r.over ? 'done' : r.items[r.n].ex.id === before.ex.id ? 'side' : 'change')

/** Let `dt` seconds pass. The first picture of a page can be older than the moment the clock was started: then no time has passed. */
export function advance(r: Run, dt: number): { run: Run; sound?: Sound } {
  if (r.over || r.phase === 'ask' || waiting(r) || !(dt > 0)) return { run: r }
  if (r.lead > 0) {
    const lead = Math.max(0, r.lead - dt)
    return { run: { ...r, lead }, sound: lead === 0 && r.phase === 'work' ? 'start' : undefined }
  }
  const item = r.items[r.n]
  const t = r.t + dt
  if (r.waits && t >= 0) return { run: { ...r, t: 0 } }
  const run = { ...r, t, total: r.total + dt }
  if (r.phase === 'ready') return t < item.ready ? { run } : { run: { ...run, phase: 'work', t: 0, hand: undefined, left: undefined }, sound: 'start' }
  if (t >= item.seconds) {
    const after = next({ ...run, ...credit(run, item.seconds) })
    return { run: after, sound: cue(item, after) }
  }
  // in and out is over: stay now
  if (item.move && !item.ex.tempo && r.t < item.move && t >= item.move) return { run, sound: 'still' }
  return { run, sound: item.beats.find((b) => b.at > r.t && b.at <= t)?.sound }
}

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
export const left = (r: Run) => {
  const rest = (r.phase === 'work' ? r.items[r.n].seconds : r.items[r.n].ready) - Math.max(r.t, 0)
  // a last blink of it is still one second: nobody ever sees a nought
  return rest > 0 ? Math.max(1, Math.ceil(rest - 1e-6)) : 0
}

/** Seconds everything from item n on takes, with the ways out in between. */
export const secondsOf = (items: PlayItem[], n = 0) => items.slice(n).reduce((s, i, k) => s + i.ready + i.seconds + (k && comesOut(items, n + k) ? OUT : 0), 0)

/** Seconds until the end of the session, for "8 minutes left". */
export const toGo = (r: Run) => (r.over ? 0 : secondsOf(r.items, r.n) - (r.phase === 'work' ? r.items[r.n].ready : 0) - r.t)

/** "Start now": into the hold, or on with it without the count-in. */
export const go = (r: Run): Run => (r.lead > 0 ? { ...r, lead: 0 } : r.phase === 'ready' ? { ...r, phase: 'work', t: 0, lead: 0, hand: true, left: undefined, waits: undefined } : r)

/** After a stop on the way into position there is always enough time left to get there. */
export const roomy = (r: Run, far?: boolean): Run => {
  const ready = r.items[r.n].ready, more = Math.min(far ? FAR : LEAD, ready)
  return r.phase === 'ready' && ready - r.t < more ? { ...r, t: ready - more } : r
}

/** The way to the phone and back: so many seconds until this hold begins, whatever is gone of them. */
export const room = (r: Run, seconds: number): Run => ({ ...again(r), items: r.items.map((i, k) => (k === r.n ? { ...i, ready: Math.max(i.ready, seconds) } : i)) })

/** This hold once more. */
export const again = (r: Run): Run => ({ ...r, phase: 'ready', t: 0, lead: 0, clear: true, hand: true, left: undefined })

/** The hold before this one once more; at the very beginning the first one again. Right after "next": exactly where one was. */
export const back = (r: Run): Run =>
  r.left && r.phase === 'ready' ? { ...r, n: r.left.n, t: r.left.t, work: r.left.work, by: r.left.by, phase: r.left.ready ? 'ready' : 'work', lead: r.left.ready ? 0 : LEAD, clear: true, hand: true, swap: undefined, left: undefined, waits: r.left.waits } : again({ ...r, n: Math.max(r.n - 1, 0) })

const kept = (r: Run): Run => (r.phase === 'work' ? { ...r, ...credit(r, r.t) } : r)

/** The finger came down just after the clock had gone on by itself. While it waits for a helper the clock stands: there no finger is late. */
const late = (r: Run) => !r.hand && !r.lead && !waiting(r) && (r.t < 0 ? r.t + OUT : r.t) < LATE && (r.n > 0 || r.phase === 'work')

/** "Next" is always the next exercise: what is left of this one, with its other side and its other rounds, is left out. Where a helper is asked for, it leaves that one out. */
export function skip(r: Run): Run {
  if (r.phase === 'ask' || late(r)) return r
  const ready = r.phase === 'ready'
  if (ready && r.t < 0) return { ...r, t: 0, clear: true, hand: true }
  const { track, ex } = r.items[r.n]
  let n = r.n
  while (n + 1 < r.items.length && r.items[n + 1].track === track && r.items[n + 1].ex.id === ex.id) n++
  const x = next({ ...kept(r), n })
  // nobody was in it yet: then there is no way out of it to be told
  return x.over ? x : { ...x, ...(ready ? { t: 0, clear: true } : {}), hand: true, left: { n: r.n, t: r.t, work: r.work, by: r.by, ...(ready ? { ready } : {}), ...(waiting(r) ? { waits: true } : {}) } }
}

/** Go on with other items from here: made easier, not here, another way at home, it hurts. */
export function withItems(r: Run, items: PlayItem[]): Run {
  const was = r.items[r.n]?.ex.id, x: Run = { ...kept(r), items: items.map((i, k) => (k === r.n && i.ex.id !== was && i.ready < SWAP ? { ...i, ready: SWAP } : i)) }
  // nothing is left from here on: over, and the last one stays the last one
  return items[r.n] ? { ...opened(x, true), over: false, hand: true, swap: true } : { ...x, n: Math.max(items.length - 1, 0), over: true }
}

/** Ladders that were worked on for at least half of the planned time. */
export function didOf(r: Run): Set<string> {
  const planned: Record<string, number> = {}
  for (const i of r.items) if (!i.prep) planned[i.track] = (planned[i.track] ?? 0) + i.seconds
  return new Set(Object.keys(planned).filter((k) => (r.work[k] ?? 0) >= planned[k] / 2 - 0.5))
}

/** Ladders whose own step was worked on for at least half of its time. What stands in for it, like the machine for the split on the floor, says nothing about the step. */
export function ownOf(r: Run): Set<string> {
  const { by } = r, own = r.items.filter((i) => !i.prep && !i.standIn)
  return new Set(own.map((i) => i.track).filter((k) => {
    const mine = own.filter((i) => i.track === k)
    return !by || [...new Set(mine.map(oneOf))].reduce((s, x) => s + (by[x] ?? 0), 0) >= mine.reduce((s, i) => s + i.seconds, 0) / 2 - 0.5
  }))
}

/** Exercises one was really in. */
export const wereIn = (r: Run): Set<string> => new Set(r.items.filter((i) => !r.by || (r.by[oneOf(i)] ?? 0) > 0).map((i) => i.ex.id))

/** How much of the session is done, 0 to 1. */
export function share(r: Run) {
  const all = r.items.reduce((s, i) => s + i.seconds, 0)
  return all ? Object.values(r.work).reduce((s, x) => s + x, 0) / all : 0
}
