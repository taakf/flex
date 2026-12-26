import { EX } from './exercises'
import { exerciseOf, rungOf, type Question } from './plan'
import { TRACKS } from './program'
import { beatNow, leaving, left, pressLeft, type Run } from './run'
import type { Exercise, Need, PlayItem, State } from './types'

/* What the screen says at every moment of a session. Only words and numbers: how it looks is decided elsewhere. */

export interface View {
  /** whose picture is on the screen, and is it the mirrored one */
  ex: Exercise
  mirror: boolean
  /** what the figure does: goes in and out to explain, moves at the pace of the exercise, stays, presses,
      comes up a little and sinks again, gets out of the position */
  figure: 'show' | 'reps' | 'hold' | 'press' | 'dip' | 'out'
  /** only the feet move, at this pace: they have their own pictures */
  feet?: PlayItem['feet']
  /** name of the exercise: large while getting ready, small during the hold */
  name: string
  /** the one thing to do now */
  line: string
  /** which side, always by its name */
  side?: string
  /** the same exercise goes on: on the other side, or once more */
  again?: 'Switch sides' | 'Once more'
  /** how long it will be: "1 minute each side", "6 slow ones" */
  time: string
  /** the large number, and what it counts. After a pause it already shows where it goes on, `lead` counts the seconds until then */
  seconds: number
  counts: 'start' | 'lead' | 'hold' | 'press' | 'nothing'
  lead?: number
  /** the first time: what to watch out for, or why this is here. Before something risky every time, and then it is loud */
  note?: string
  loud?: boolean
  /** a press is on, or was just let go */
  press?: 'press' | 'release'
  /** the last seconds of an exercise: what comes after it */
  next?: Exercise
}

/** Seconds a line stays before the usual one is back. */
const SAID = 8
/** From here on the next exercise is announced. */
const SOON = 10

/** 30 → "30 seconds", 60 → "1 minute" */
export const clock = (seconds: number) => (seconds === 60 ? '1 minute' : seconds === 120 ? '2 minutes' : `${Math.round(seconds)} seconds`)

export const timeOf = (i: PlayItem) => {
  const { tempo } = i.ex
  const text = tempo ? `${Math.round(i.seconds / tempo)} slow ones` : clock(i.seconds)
  return i.side === undefined ? text : `${text} each side`
}

/** How strong it should pull, said once in the first hold of a session. */
const PULL = ['Medium strong, no pain', 'Strong, but you could smile']
/** Sessions until the second one: three of each kind. No study found that longer is needed, and a stronger pull was never worse in men. */
const GENTLE = 6

/** What the feet do at the start of a wide sit: first with a stop at the full point, later without one. */
const pointing = (f: NonNullable<PlayItem['feet']>) => (f.stay ? 'Point, hold three seconds, flex' : 'Point and flex, keep moving')

const capital = (x: string) => x.replace(/^./, (c) => c.toUpperCase())

/** What it is for, in a few words: "For the front split". What is not a stretch says why it is there. */
export const whatFor = (ex: Exercise, track: string) => (ex.why ? capital(ex.why) : `For ${TRACKS[track].goal}`)

/** Left and right are the same picture, mirrored. */
export const mirrored = (i: PlayItem) => i.side !== undefined && (i.side === 1) !== !!i.ex.sides?.flip

/** `sessions` = trained so far: the first week stays gentle. */
export function viewOf(r: Run, sessions = 99): View {
  const item = r.items[r.n], { ex } = item
  const prior = r.items[r.n - 1]
  const before = prior?.ex.id === ex.id ? prior : undefined
  const again = before && (before.side !== item.side && before.set === item.set ? 'Switch sides' as const : 'Once more' as const)
  const base = { ex, mirror: mirrored(item), name: ex.name, line: ex.how, side: item.side === undefined ? undefined : ex.sides?.say[item.side], again, time: timeOf(item) }

  if (r.phase !== 'work') {
    const count = r.phase === 'ready' ? { seconds: left(r), counts: 'start' as const } : { seconds: 0, counts: 'nothing' as const }
    if (leaving(r))
      return { ...base, ...count, ex: prior.ex, mirror: mirrored(prior), name: prior.ex.name, side: undefined, again: undefined, line: prior.ex.out!, figure: 'out' }
    const warning = ex.risk ?? (ex.why && `${capital(ex.why)}.`)
    const second = before?.fresh && r.items[r.n - 2]?.ex.id !== ex.id
    const note = ex.care ? (before ? undefined : warning) : !before && item.fresh ? ex.first ?? warning : second && ex.first ? warning : undefined
    return { ...base, ...count, note, loud: (note && ex.care) || undefined, figure: 'show' }
  }

  const after = r.items[r.n + 1]?.ex
  const next = after && after.id !== ex.id && left(r) <= SOON && !r.lead ? after : undefined
  const count = r.lead > 0 ? { seconds: left(r), lead: Math.ceil(r.lead), counts: 'lead' as const } : { seconds: left(r), counts: 'hold' as const }
  const usual = item.set > 0 && ex.mind ? ex.mind : ex.hold
  if (ex.tempo) return { ...base, ...count, line: usual, figure: 'reps', next }
  if (r.t < item.move) return { ...base, ...count, line: item.feet ? pointing(item.feet) : 'Slowly in and out', figure: 'reps', feet: item.feet, next }

  const beat = beatNow(r)
  const press = pressLeft(r)
  if (beat && press !== undefined) return { ...base, ...(r.lead ? { ...count, seconds: press } : { seconds: press, counts: 'press' as const }), line: beat.text, press: 'press', figure: 'press' }
  if (beat && r.t < beat.at + SAID) return { ...base, ...count, line: beat.text, press: beat.sound === 'release' ? 'release' : undefined, figure: 'dip', next }
  if (item.move && r.t < item.move + 4) return { ...base, ...count, line: item.feet ? 'Now stay, toes long' : 'Now stay', figure: 'hold', next }
  // early in the first hold: how strong it should pull, and from the second exercise on where
  if (item.move && r.t < item.move + 4 + SAID) {
    const line = r.n === 0 || (r.n === 1 && item.side === 1) ? PULL[sessions < GENTLE ? 0 : 1] : item.soft ? undefined : ex.feel
    if (line) return { ...base, ...count, line, figure: 'hold', next }
  }
  return { ...base, ...count, line: usual, figure: 'hold', next }
}

// ── the question ─────────────────────────────────────────────────────────────

export interface Asking {
  /** the picture it is about, and the one of today */
  ex: Exercise
  now: Exercise
  /** the question itself */
  head: string
  /** the new picture in a few words */
  title: string
  /** what to look for before saying yes */
  text: string
  /** the text is what has to be true, not a remark */
  signs?: boolean
  yes: string
  no: string
}

export function asking(s: State, q: Question): Asking {
  const { levels } = TRACKS[q.track]
  const now = exerciseOf(s, q.track)
  const about = { ex: q.next ? EX[q.next] : now, now }
  switch (q.kind) {
    case 'next': return { ...about, head: 'Ready for this?', title: levels.find((l) => l.ex === q.next)?.step ?? EX[q.next!].name, text: q.ready, signs: true, yes: 'Yes, that is true', no: 'Not yet' }
    case 'choice': return { ...about, head: 'Add this one?', title: EX[q.next!].name, text: levels.find((l) => l.ex === q.next)!.choice!, yes: 'Yes', no: 'No' }
    case 'higher': return { ...about, head: `${levels.at(-1)!.higher!.ask}?`, title: levels.at(-1)!.higher!.ask, text: q.ready, signs: true, yes: 'Yes, that is true', no: 'Not yet' }
    case 'back': return { ...about, head: 'Back to this one?', title: levels.find((l) => l.ex === q.next)?.step ?? EX[q.next!].name, text: q.ready, yes: 'Yes', no: 'No, stay' }
  }
}

/** A picture of a ladder in a few words: the steps of a split have their own. */
export const stepName = (track: string, ex: Exercise) => TRACKS[track].levels.find((l) => l.ex === ex.id)?.step ?? ex.name

/** What an answer changed, in one line. */
export function answerText(before: State, after: State, q: Question, yes: boolean): string {
  if (!yes) return q.kind === 'choice' ? 'Left out. You can change it in Progress.' : q.kind === 'back' ? 'It stays.' : 'It asks again soon.'
  // the splits take two yes in a row
  if (rungOf(after, q.track) === rungOf(before, q.track)) return 'Yes again next time, and you move on.'
  return 'From next time on.'
}

// ── what has to be there ─────────────────────────────────────────────────────

/** Everyday words for what a session needs. */
export const NEEDS: Record<Need, string> = {
  roll: 'A rolled towel',
  towel: 'A towel or T-shirt',
  towels: 'Two folded towels',
  wall: 'A wall',
  bed: 'A bed or sofa',
  lift: 'A folded blanket',
}
