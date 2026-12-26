import { EX } from './exercises'
import type { Answer, Plan, Question } from './plan'
import { TRACKS } from './program'
import { didOf, type Run } from './run'

/* A session that was left in the middle, so that a phone call or a closed app loses nothing. */

export interface Live {
  plan: Plan
  run: Run
  start: number
  at: number
  /** the questions of today that were answered */
  answers?: Answer[]
  /** somebody said "Too easy": the question on the screen, and where the session goes on after a "not yet" */
  early?: { q: Question; run: Run }
  /** ladders that were made easier today */
  eased?: string[]
  /** something hurt during it */
  hurt?: boolean
}

const KEY = 'flex.live'
const KEEP = 3 * 3600_000

export function saveLive(l: Live | null) {
  try {
    if (l) localStorage.setItem(KEY, JSON.stringify(l))
    else localStorage.removeItem(KEY)
  } catch { /* storage blocked: only the way back is lost */ }
}

/** Until the seventh version a session had one question. */
function older(l: Live | null): Live | null {
  if (!l?.plan || !l.run || l.plan.asks) return l
  const { ask: q } = l.plan as unknown as { ask?: Question }, { ask: n } = l.run as unknown as { ask?: number }
  return { ...l, plan: { ...l.plan, asks: q ? [q] : [] }, run: { ...l.run, asks: n === undefined ? [] : [n] } }
}

/** The session that can go on; with `old` the one that was left too long ago for that. */
export function readLive(old = false, now = Date.now()): Live | null {
  try {
    const l = older(JSON.parse(localStorage.getItem(KEY) ?? 'null') as Live | null)
    if (!l || !Array.isArray(l.run?.items) || l.run.over || now - l.at > KEEP !== old) return null
    // written by an older version of the app that had other ladders
    if (!l.run.items.every((i) => TRACKS[i.track] && EX[i.ex?.id] && i.slot !== undefined)) return null
    return l
  } catch { return null }
}

/** One finished exercise is enough for the day to count. */
export const counts = (r: Run) => didOf(r).size > 0
