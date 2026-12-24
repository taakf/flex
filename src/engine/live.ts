import { EX } from './exercises'
import type { Answer, Plan } from './plan'
import { TRACKS } from './program'
import { didOf, type Run } from './run'

/* A session that was left in the middle, so that a phone call or a closed app loses nothing. */

export interface Live {
  plan: Plan
  run: Run
  start: number
  at: number
  /** the question of today, once it was answered */
  answers?: Answer[]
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

/** The session that can go on; with `old` the one that was left too long ago for that. */
export function readLive(old = false, now = Date.now()): Live | null {
  try {
    const l = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Live | null
    if (!l || !Array.isArray(l.run?.items) || l.run.over || now - l.at > KEEP !== old) return null
    // written by an older version of the app that had other ladders
    if (!l.run.items.every((i) => TRACKS[i.track] && EX[i.ex?.id] && i.slot !== undefined)) return null
    return l
  } catch { return null }
}

/** One finished exercise is enough for the day to count. */
export const counts = (r: Run) => didOf(r).size > 0
