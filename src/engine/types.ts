/* The words of the program. Everything the app shows or counts is built from these. */

export type Muscle =
  | 'ham' | 'hipflex' | 'quad' | 'add' | 'hip' | 'round' | 'instep' | 'toes' | 'calf'
  | 'back' | 'upback' | 'shoulder' | 'chest' | 'neck' | 'side' | 'twist' | 'wrist' | 'strong'

/** One exercise with its moving picture. `name` and `cue` are the only words the user reads. */
export interface Exercise {
  id: string
  /** at most 4 words */
  name: string
  /** one thing to do, at most 8 words */
  cue: string
  /** one side, then the other */
  sides?: boolean
  /** done as slow repetitions: seconds for one of them */
  tempo?: number
  /** seconds it stays in the end position within each repetition */
  stay?: number
  /** what to imagine while holding, from the second set on, at most 8 words */
  mind?: string
  /** the two lines of a press inside a hold */
  press?: [press: string, release: string]
  /** what can go wrong, in one line: shown the first time, in a pause and in the exercise view */
  risk?: string
  /** only for what is not a stretch: why it is here, shown in place of the goal */
  why?: string
  /** goes straight into the hold: no slow in-and-out before it */
  still?: boolean
  /** what to do instead on a mattress; '-' = left out there */
  bed?: string
  /** what to do instead in the first hours of the morning (no deep rounding of the back) */
  am?: string
  /** share of the time that counts for each part of the body; only used to check the program */
  works: Partial<Record<Muscle, number>>
}

/** One rung of a ladder. */
export interface Level {
  ex: string
  /** what the user notices when it is time to move on */
  ready: string
  /** a short preparation in the same slot, one set, right before the exercise */
  prep?: string
  /** rungs of other ladders that must be reached first (0 = the first picture); on the first rung: when the ladder joins */
  needs?: [track: string, level: number][]
  /** seconds, when this rung differs from the rest of its ladder */
  grow?: Grow
  /** sets, when this rung differs from its slot */
  sets?: number
  /** a deep picture comes only every second time, the other times this easier one; and one set of it opens the deep days */
  rest?: string
  /** only on the last picture: it goes on past it, one blanket at a time. The question, and the cue with # for how many */
  higher?: { ask: string; cue: string }
}

/** Seconds per set: at first, after 3 sessions on the rung, after 6. */
export type Grow = [number, number, number]

export interface Track {
  id: string
  /** the ladder, in everyday words */
  title: string
  /** what it is for, as the end of a sentence: "for the front split" */
  goal: string
  levels: Level[]
  grow: Grow
  /** highest picture in the 5-minute version, which is done cold */
  cold?: number
  /** 1: takes its easier picture on the other turn */
  shift?: number
}

/** A place in a session. */
export interface Slot {
  /** one ladder, or several that take turns */
  tracks: string[]
  sets: number
  /** presses in every hold that is long enough for them */
  press?: boolean
  /** joins the session after it has been done this many times */
  from?: number
  /** leaves the session on the floor when this ladder has reached this rung */
  until?: [track: string, level: number]
  /** seconds in the 5-minute version; without it the slot is left out there */
  short?: number
  /** belongs to the same part of the top bar as the slot before */
  joined?: boolean
}

export interface Session {
  id: string
  title: string
  /** ladder whose picture stands on the first screen */
  hero: string
  slots: Slot[]
}

/** Something that happens during a hold. */
export interface Beat { at: number; text: string; sound: 'press' | 'release' | 'start' }

/** One thing to do: one exercise, one side, one set. */
export interface PlayItem {
  ex: Exercise
  track: string
  side?: 'left' | 'right'
  /** seconds to get into position */
  ready: number
  /** seconds of work */
  seconds: number
  /** seconds at the beginning spent moving in and out; the rest is held */
  move: number
  beats: Beat[]
  /** part of the top bar */
  group: number
  /** first set is 0 */
  set: number
  /** the first time this exercise comes up */
  fresh?: boolean
  /** stands in for the exercise of the ladder (bed, morning, easier turn, short version) */
  standIn?: boolean
  /** prepares for the exercise of the ladder, or opens it; doing only this does not count for the ladder */
  prep?: boolean
}

export type Place = 'floor' | 'bed'
export type SoundMode = 'on' | 'music' | 'off'

/** Where the user is on one ladder. */
export interface TrackState {
  /** may stand past the last picture: every rung there is one more blanket */
  lv: number
  /** full sessions done on this rung; a stand-in counts half */
  n: number
  /** when to ask again about the next rung */
  ask?: number
  /** how often the answer was "not yet" on this rung */
  no?: number
  /** a higher rung that was reached before: up to there the question comes sooner */
  best?: number
}

export interface LogEntry {
  /** local date, 2026-12-22 */
  d: string
  /** session id */
  s: string
  /** minutes */
  m: number
  /** the 5-minute version */
  short?: boolean
}

export interface State {
  v: 1
  /** version of the program the ladders belong to */
  program: number
  log: LogEntry[]
  tracks: Record<string, TrackState>
  /** the first day after a break of two weeks or more: levels were lowered once, on that day */
  back?: string
  /** exercises that came up before */
  seen: string[]
  /** the day "In bed" was chosen; the next day starts on the floor again */
  bed?: string
  sound: SoundMode
  /** says the exercises out loud */
  voice?: boolean
}