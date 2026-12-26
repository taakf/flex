/* Which picture of a film comes next. The three parts lie one after the other: in, hold, out. The last picture of one is the pose the next
   begins with, and the hold ends as it begins. */

/** start: she waits. in: goes in, then holds. hold: she is there. out: leaves, then waits. show: all of it, again and again. */
export type Want = 'start' | 'in' | 'hold' | 'out' | 'show'

export interface Parts {
  fps: number
  /** pictures of each part */
  in: number; hold: number; out: number
  /** for every second picture of the way out the one of the way in that looks like it, and the other way round */
  toIn: number[]; toOut: number[]
  /** how far she moves in the hold: 0 = not at all */
  sways: number
}

export const total = (f: Parts) => f.in + f.hold + f.out
export const partAt = (f: Parts, i: number) => (i < f.in ? 'in' : i < f.in + f.hold ? 'hold' : 'out')
/** 0 = at the start, 1 = in the position */
export function depthAt(f: Parts, i: number) {
  const p = partAt(f, i)
  return p === 'hold' ? 1 : p === 'in' ? i / Math.max(f.in - 1, 1) : 1 - (i - f.in - f.hold) / Math.max(f.out - 1, 1)
}
/** Where a film begins that was not on the page before. */
export const first = (f: Parts, want: Want) => (want === 'hold' ? f.in : want === 'out' ? f.in + f.hold : 0)

const leaves = (w: Want) => w === 'out' || w === 'start' || w === 'show'
const waits = (w: Want) => w === 'out' || w === 'start'

/** The picture after this one. The same one again: she has arrived. */
export function after(f: Parts, i: number, want: Want): number {
  const end = f.in + f.hold
  if (i === 0 && want === 'start') return 0
  if (i === end - 1) return leaves(want) ? end : f.in
  if (i === total(f) - 1) return waits(want) ? i : 0
  return i + 1
}

/** Below this she only breathes in the hold: the way out can begin at any moment. */
export const CALM = 0.02
/** Seconds of a hold with more movement that may still be played, faster, before she leaves. */
const LATE = 0.7

/** Something else is wanted while she is at picture i: go on, go on faster, or begin elsewhere. */
export function turn(f: Parts, i: number, want: Want): { to?: number; rate?: number } {
  const p = partAt(f, i), end = f.in + f.hold, twin = (list: number[], k: number, most: number) => Math.min(list[Math.min(Math.round(k / 2), list.length - 1)] ?? 0, most - 1)
  if (want === 'show') return {}
  if (!waits(want)) return p === 'out' && i < total(f) - 1 ? { to: twin(f.toIn, i - end, f.in) } : {}
  if (p === 'in') return i ? { to: end + twin(f.toOut, i, f.out) } : want === 'out' ? { to: total(f) - 1 } : {}
  if (p === 'out') return {}
  const left = (end - i) / f.fps
  // the hold has just come round, or she only breathes: nobody sees the difference
  if ((i - f.in) / f.fps < 0.2 || f.sways < CALM) return { to: end }
  return left <= LATE ? {} : { rate: Math.min(left / LATE, 2.4) }
}

/** The pace at which the hold comes round for the last time just when these seconds are over, so that she leaves without a hurry. */
export function pace(f: Parts, seconds: number) {
  const one = f.hold / f.fps, rounds = Math.max(1, Math.round(seconds / one)), rate = (rounds * one) / seconds
  return seconds > 0 && rate > 0.8 && rate < 1.25 ? rate : 1
}
