import type { StageMode } from './move'

/* Which picture of a film comes next. The three parts lie one after the other: in, hold, out; the last picture of one is the pose
   the next begins with, and the hold ends as it begins. */

export interface Parts { in: number; hold: number; out: number; /** every second picture: its twin on the other way */ toIn: number[]; toOut: number[]; /** how far she moves in the hold */ sways: number }
export type Part = 'in' | 'hold' | 'out'

export const total = (f: Parts) => f.in + f.hold + f.out
export const partOf = (f: Parts, i: number): Part => (i < f.in ? 'in' : i < f.in + f.hold ? 'hold' : 'out')
/** how far she is in the position: 0 = start, 1 = there */
export function poseOf(f: Parts, i: number) {
  const p = partOf(f, i)
  return p === 'hold' ? 1 : p === 'in' ? i / Math.max(f.in - 1, 1) : 1 - (i - f.in - f.hold) / Math.max(f.out - 1, 1)
}

/** Does she leave the position in this mode as soon as the hold has come round? */
const leaves = (m: StageMode) => m === 'show' || m === 'reps' || m === 'out'

/** The picture after this one. The same one again: she has arrived and stays. */
export function after(f: Parts, i: number, mode: StageMode): number {
  const end = f.in + f.hold
  if (i === end - 1) return leaves(mode) ? end : f.in
  if (i === total(f) - 1) return mode === 'out' ? i : 0
  // reps: only touch the position, then out again
  if (mode === 'reps' && i === f.in) return end
  return i + 1
}

/** Below this she only breathes in the hold: whatever moment it is, the way out can begin. */
export const CALM = 0.02
/** Seconds of a hold that may still be played, faster, before she leaves. */
const LATE = 0.7

/** What is asked for changes while she is at picture i: go on as you are, a little faster, or begin elsewhere. */
export function turnTo(f: Parts, i: number, mode: StageMode, fps: number): { to?: number; rate?: number } {
  const p = partOf(f, i), end = f.in + f.hold, twin = (list: number[], k: number, most: number) => Math.min(list[Math.min(Math.round(k / 2), list.length - 1)] ?? 0, most - 1)
  if (mode === 'show' || mode === 'reps') return {}
  if (mode === 'out') {
    if (p === 'in') return { to: end + twin(f.toOut, i, f.out) }
    if (p === 'out') return {}
    const left = (end - i) / fps
    if (left <= LATE) return {}
    return f.sways < CALM ? { to: end } : { rate: Math.min(left / LATE, 2.4) }
  }
  // into the position and stay: from the way out she turns round where she is
  return p === 'out' ? { to: twin(f.toIn, i - end, f.in) } : {}
}
