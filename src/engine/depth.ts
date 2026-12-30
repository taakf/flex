import { SESSIONS } from './program'
import type { LogEntry, Low, State } from './types'

/* How low a split got, day by day, and how close the mouth got to the pelvis: the same measure, a hand between two places. In centimetres under the pelvis, about: a hand is not the same on everybody, but it is the same one every time.
   Below zero: past flat, by as much as lies under the feet. */

export interface Depth { d: string; cm: number; /** the hips were not square: it stands there, but the line does not follow it */ turned?: true }

const CM: Record<Low, number> = { higher: 55, forearm: 40, handfist: 28, hand: 18, fist: 10, fingers: 5, flat: 0 }

/** The reading of one session, if there is one. */
export const depthOf = (e: LogEntry): Depth | undefined => (e.low ? { d: e.d, cm: CM[e.low] - (e.up ?? 0), ...(e.turned ? { turned: true as const } : {}) } : undefined)
/** Every reading of a split, the oldest first. */
export function depths(s: State, track: string): Depth[] {
  const day = SESSIONS.find((x) => x.hero === track)?.id
  return s.log.flatMap((e) => (e.s === day ? depthOf(e) ?? [] : []))
}
/** And how close the mouth got to the pelvis. */
export const reaches = (s: State): Depth[] => s.log.flatMap((e) => (e.reach ? [{ d: e.d, cm: CM[e.reach] }] : []))
/** Those the line follows. */
export const square = (all: Depth[]) => all.filter((x) => !x.turned)

/** Where one stands, day by day: the last five without the highest and the lowest. The same body differs by a few centimetres from one evening to the next,
    so a single day is neither a step back nor a record. */
export const settled = (each: Depth[]): Depth[] => square(each).map((x, i, all) => {
  const l = all.slice(Math.max(i - 4, 0), i + 1).map((y) => y.cm).sort((a, b) => a - b), mid = l.length > 2 ? l.slice(1, -1) : l
  return { d: x.d, cm: mid.reduce((a, b) => a + b, 0) / mid.length }
})

/** The marks at the side, from high to deep, and how far apart they stand: the last centimetres are the ones that take longest, so they get the most room. */
export const MARKS: [number, string][] = [[55, ''], [40, 'Forearm'], [18, 'Hand'], [10, 'Fist'], [5, '3 fingers'], [0, 'Floor'], [-10, '10 cm'], [-20, '20 cm'], [-30, '30 cm'], [-40, '40 cm']]
/** The bright line is the floor; for the reach it is where both touch. */
export const markName = (name: string, reach = false) => (reach && name === 'Floor' ? 'Touch' : name)
/** Where a depth stands between the marks: 0 at the first one, 5 on the floor. */
export function place(cm: number): number {
  const i = MARKS.findIndex(([x], k) => k > 0 && cm >= x)
  if (i < 0) return MARKS.length - 1
  const [a] = MARKS[i - 1], [b] = MARKS[i]
  return Math.max(i - 1 + (a - cm) / (a - b), 0)
}

/** In words: what is left to the floor, or how far past it; `reach`: to the pelvis. */
export function depthName(cm: number, reach = false): string {
  if (cm <= -1.25) return `${Math.round(-cm * 2) / 2} cm past flat`
  if (cm < 2.5) return reach ? 'touching' : 'flat'
  return cm < 7.5 ? 'three fingers to go' : cm < 14 ? 'a fist to go' : cm < 23 ? 'a hand to go' : cm < 34 ? 'a hand and a fist to go' : cm < 48 ? 'a forearm to go' : 'more than a forearm to go'
}

/** What is said right after a reading. Never "worse than last time": on almost every second day that would be said to somebody who gets lower all the time. */
export function depthSaid(all: Depth[], reach = false): string {
  const now = all.at(-1)!, before = square(all.slice(0, -1)), was = settled(before).at(-1)
  if (now.turned) return 'Noted. First square, then low.'
  if (!was) return 'Saved. This is where you start.'
  if (!reach && now.cm <= 0 && before.every((x) => x.cm > 0)) return 'Flat. Your first full split.'
  if (now.cm < Math.min(...before.map((x) => x.cm))) return reach ? 'Your closest so far.' : 'Your lowest so far.'
  return now.cm > was.cm + 6 ? `Less ${reach ? 'close' : 'deep'} some days is normal.` : 'Noted. The line counts, not the day.'
}
