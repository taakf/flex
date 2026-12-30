import type { Exercise, Pace } from './types'

/* The seconds before a hold, to get into position: only then does its clock start, so that no second of a stretch is lost on the way there.
   They never get shorter by themselves: getting there takes as long on every day. Whoever is there sooner taps the button, whoever needs longer taps her. */

/** After the tap on Start, before something new, before something that has to be fetched, before what needs care, before another exercise, and before the other side or once more. */
const READY = { first: 30, fresh: 30, fetch: 45, care: 30, next: 20, same: 15 }
/** On the machine one sits down, puts the legs on it and turns the wheel until it pulls. For the second go one stays in it. */
const WHEEL = 45
/** What takes longer: a split is left slowly, turned round, and slid into again; with something under the feet, or with a leg behind the back, longer still. Seconds for the other side or once more. */
const INTO: Record<string, number> = {
  splitfloor: 20, splitmid: 20, splithalf: 20, splitlow: 20, split: 20, oversplitback: 25, oversplit: 25, oversplitboth: 25,
  middlefloor: 20, middlemid: 20, middlehalf: 20, middlelow: 20, middle: 20, middleover: 25,
  ploughbed: 20, kneesears: 20, tortoiseclasp: 20, pigeon: 20, foottoface: 20, legtoshoulder: 20, lbhlying: 25, lbback: 25, lbh2: 30, halfknot: 30, knot: 30,
}
/** And so much more when something else was there before. */
const MORE = 10
/** Off the machine or the floor, the towels under both legs, and slowly in: nobody does that in half a minute. Once they lie there it goes as above. */
const LAID = 75

/** The setting: a third less, or two fifths more. */
const PACE = { short: 0.7, long: 1.4 }
const paced = (seconds: number, pace?: Pace) => (pace ? Math.round(seconds * PACE[pace]) : seconds)
/** Another setting while a session waits: what is still to come follows it. */
export const repaced = <T extends { ready: number }>(items: T[], n: number, from?: Pace, to?: Pace): T[] => items.map((i, k) => (k < n ? i : { ...i, ready: Math.round((i.ready * (to ? PACE[to] : 1)) / (from ? PACE[from] : 1)) }))
/** Minutes a session may be longer when somebody takes more time to get ready: the stretches stay the same. */
export const roomFor = (pace?: Pace) => (pace === 'long' ? 5 : 0)

/** `same`: the other side, or once more. `fresh`: never done before. */
export function readyFor(e: Exercise, when: 'same' | 'next' | 'fresh', pace?: Pace, laid = false): number {
  const into = INTO[e.id] ?? READY.same
  if (when === 'same') return paced(into, pace)
  const usual = e.kit === 'machine' ? WHEEL : when === 'fresh' ? (e.care || e.kit || (e.need && e.need !== 'wall') ? READY.fetch : READY.fresh) : e.care ? READY.care : READY.next
  return paced(Math.max(usual, INTO[e.id] ? into + MORE : 0, e.need === 'lift' && !laid ? LAID : 0), pace)
}

/** The points in the pause: one only sits down and lets the feet go. */
export const betweenFor = (pace?: Pace) => paced(10, pace)

/** The first one of the day: the phone has to be put down first. */
export const firstReady = (ready: number, pace?: Pace) => Math.max(ready, paced(READY.first, pace))
