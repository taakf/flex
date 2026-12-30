import { dayKey } from '@/lib/day'
import { EX } from './exercises'
import type { Plan, Question } from './plan'
import { SESSIONS, TRACKS } from './program'
import { again, didOf, type Run } from './run'
import type { LogEntry, PlayItem, Spot } from './types'

/* A session that was left in the middle, so that a phone call or a closed app loses nothing. */

export interface Live {
  plan: Plan
  run: Run
  start: number
  at: number
  /** somebody said "Too easy": the question on the screen, and where the session goes on after a "not yet" */
  early?: { q: Question; run: Run }
  /** ladders that were made easier today */
  eased?: string[]
  /** ladders whose step was chosen by hand while it waited: what is trained in it is still the step before */
  chose?: string[]
  /** something hurt during it */
  hurt?: boolean
  /** the places that rested when its list was made, and those of them that were said while it was open */
  around?: Spot[]
  said?: Spot[]
  /** "Only five more minutes": whatever changes after that, it stays that short. So many seconds of work the whole one had */
  cut?: number
  /** one stretch from its own page: nothing of the program */
  alone?: boolean
}

const KEY = 'flex.live'
/** So long it goes on over midnight, too; else a session belongs to its day. After that one is cold again, and it goes on with something easy first. */
export const KEEP = 3600_000
/** Longer away than this: nobody is in the hold any more, it begins again with the time to get ready. */
export const AWAY = 600_000

export function saveLive(l: Live | null) {
  try {
    if (l) localStorage.setItem(KEY, JSON.stringify(l))
    else localStorage.removeItem(KEY)
  } catch { /* storage blocked: only the way back is lost */ }
}

const stored = (): Live | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Live | null } catch { return null } }

/** Until the seventh version the clock could wait for a tap, and a question came right after its exercise. */
function older(l: Live | null): Live | null {
  if (!l?.plan || !Array.isArray(l.run?.items)) return l
  const r = l.run, phase = r.phase as string, last = r.n + 1 >= r.items.length
  const run: Run = phase === 'wait' ? { ...r, phase: 'ready', t: 0 } : phase !== 'ask' || l.early ? r : last ? { ...r, phase: 'work', t: r.items[r.n].seconds - 1 } : { ...r, n: r.n + 1, phase: 'ready', t: 0 }
  return { ...l, plan: { ...l.plan, asks: Array.isArray(l.plan.asks) ? l.plan.asks : [] }, run }
}

const whole = (n: unknown) => typeof n === 'number' && Number.isFinite(n)
/** Written by an older version of the app that had other exercises, or damaged: it cannot go on. */
const fits = (l: Live) => typeof l.plan?.session?.title === 'string' && Array.isArray(l.plan.items) && l.plan.items.every(Boolean) && l.run.items.every((i) => TRACKS[i.track] && EX[i.ex?.id] && i.slot !== undefined && whole(i.seconds) && whole(i.ready)) && !!l.run.items[l.run.n] && whole(l.run.t) && whole(l.plan.minutes)

/** The session that can go on: all day long. With `old` the one of a day before. */
export function readLive(old = false, now = Date.now()): Live | null {
  try {
    const l = older(stored())
    if (!l || !Array.isArray(l.run?.items) || l.run.over || !fits(l)) return null
    return (now - l.at <= KEEP || dayKey(new Date(l.start)) === dayKey(new Date(now))) === old ? null : l
  } catch { return null }
}

/** Cold again after a long break: the first exercise of the day comes once more, one round, and then it goes on where it was. `may`: not when it hurts by now. */
export function warmed(l: Live, may: (i: PlayItem) => boolean = () => true): Live {
  const { items, n } = l.run, here = items[n], [first] = items
  // one is in it already, or in the one that was put in after the last break: that one begins again
  if (here.slot === first.slot || (here.prep && here.ex.id === first.ex.id) || !may(first)) return { ...l, run: again(l.run) }
  const warm = items.filter((i) => i.slot === first.slot && i.set === first.set && may(i)).map((i) => ({ ...i, slot: here.slot - 0.5, prep: true, fresh: undefined })), all = [...items.slice(0, n), ...warm, ...items.slice(n)]
  return { ...l, plan: { ...l.plan, items: all }, run: { ...again(l.run), items: all } }
}

/** One finished exercise is enough for the day to count. */
export const counts = (r: Run) => didOf(r).size > 0

/** What was done of a session that cannot go on, because its exercises are not in the app any more: the day still counts. */
export function leftover(): LogEntry | undefined {
  try {
    const l = older(stored())
    if (!l || !Array.isArray(l.run?.items) || fits(l) || !counts(l.run)) return undefined
    const all = l.run.items.reduce((s, i) => s + i.seconds, 0), did = Object.values(l.run.work).reduce((s, x) => s + x, 0), s = l.plan?.session?.id
    return { d: dayKey(new Date(l.start)), s: SESSIONS.some((x) => x.id === s) ? s : 'A', m: Math.max(1, Math.round((l.run.total || did) / 60)), ...(did < all / 2 ? { part: true } : {}) }
  } catch { return undefined }
}
