import { EX } from './exercises'
import { finish, type Plan } from './plan'
import { TRACKS } from './program'
import { didOf, share, type Run } from './run'
import { update } from './store'

/* A session that was left in the middle, so that a phone call or a closed app loses nothing. */

export interface Live { plan: Plan; run: Run; start: number; at: number }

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
    if (!l.run.items.every((i) => TRACKS[i.track] && EX[i.ex?.id])) return null
    return l
  } catch { return null }
}

/** A session that was left too long ago to go on: what was done counts for its own day. True if there was one. */
export function countLeft(now = Date.now()): boolean {
  const l = readLive(true, now)
  if (!l) return false
  saveLive(null)
  if (share(l.run) >= 0.5) update((s) => finish(s, l.plan, didOf(l.run), new Date(l.start), Math.max(1, Math.round(l.run.total / 60))))
  return true
}
