import type { Plan } from './plan'
import type { Run } from './run'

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

export function readLive(now = Date.now()): Live | null {
  try {
    const l = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Live | null
    if (!l || !Array.isArray(l.run?.items) || now - l.at > KEEP || l.run.over) return null
    return l
  } catch { return null }
}