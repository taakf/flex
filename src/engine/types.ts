/* The words of the program. Everything the app shows or counts is built from these. */

export type Muscle =
  | 'ham' | 'hipflex' | 'quad' | 'add' | 'hip' | 'round' | 'instep' | 'calf'
  | 'back' | 'upback' | 'shoulder' | 'chest' | 'neck' | 'side' | 'twist' | 'wrist' | 'strong'

/** Something that has to be there. Most exercises need nothing. */
export type Need = 'roll' | 'towel' | 'towels' | 'wall' | 'bed' | 'lift'
/** What the person has at home. Only ever a second way of doing something. */
export type Kit = 'machine'

/** One exercise with its moving picture. The texts are all the user reads or hears. */
export interface Exercise {
  id: string
  /** at most 4 words */
  name: string
  /** getting into it: one thing to do, at most 8 words */
  how: string
  /** the same, easier: said when it was too hard and there is no easier exercise */
  ease?: string
  /** during the hold: at most 4 everyday words */
  hold: string
  /** what most people get wrong, turned into the one thing to do about it: said once for each side, at most 8 words. What goes up and down has none: there the words of the hold come with every time */
  tip?: string
  /** the first seconds of a hold, where it is more than "Rock slowly in and out" */
  rock?: string
  /** where it should pull, at most 8 words: early in the first hold of the day */
  feel?: string
  /** one side, then the other: what is said for each, first one first. `flip`: the first one is the mirrored picture */
  sides?: { say: [first: string, second: string]; flip?: boolean }
  /** the two lines of a press inside a hold, at most 5 words each */
  press?: [press: string, release: string]
  /** what can go wrong and what to do about it, at most 12 words: the first time, in a pause, in the exercise view */
  risk?: string
  /** said once, before the very first time, at most 8 words; the warning then waits for the second go */
  first?: string
  /** how to come out, at most 8 words: right after the hold, the first time, and every time when it is a risky one */
  out?: string
  /** only for what is not a stretch: why it is here, shown in place of the goal */
  why?: string
  /** risky for the neck or the spine: the warning comes every time, is spoken, and there is more time to get ready */
  care?: boolean
  /** never alone: the clock stands until somebody says that a helper is there */
  helper?: boolean
  /** goes in once, slowly, and stays: no in-and-out before it, nothing said in between */
  still?: boolean
  /** done as slow repetitions: seconds for one of them, and how many of those it stays in the end position */
  tempo?: number
  stay?: number
  /** of those that stay for a moment: what is said for the way back, at most 4 words */
  back?: string
  /** its own line for every half minute, at most 8 words, where "up a little, sink deeper" makes no sense */
  deeper?: string
  /** other pictures of the same position, for the start of the first hold: the feet go from pulled up to pointed */
  feet?: string
  /** a foot stands on the floor anyway: in the first set its arch lifts twice for a few seconds. What is said for it, and for letting go */
  arch?: [lift: string, release: string]
  /** starts where this one ends: nobody has to get out in between */
  from?: string
  /** what to imagine while holding, from the second set on, at most 8 words */
  mind?: string
  /** has to be there; `without` = the exercise in its place when it is not ('-' = left out) */
  need?: Need
  without?: string
  /** two of what it needs */
  pair?: boolean
  /** what of the person's own it uses */
  kit?: Kit
  /** at home: the same exercise with something the person has */
  home?: Partial<Record<Kit, string>>
  /** in the first hours of the morning, when the back should not round deeply ('-' = left out) */
  am?: string
  /** share of the time that counts for each part of the body; only used to check the program */
  works: Partial<Record<Muscle, number>>
}

/** Three stages, counted in sessions of one kind: 1-3, 4-10, from 11 on. 0: not yet, unless somebody chose that ladder by hand. */
export type Stages = [number, number, number]
/** Seconds per set: at first, after 3 times on the rung, after 6, and so on. */
export type Grow = [number, number, number, ...number[]]

/** What grows once the last picture is there. # stands for the mark one is on. */
export interface Higher {
  /** what the question is for */
  ask: string
  /** said during the hold */
  how: string
  /** where one is, for reading */
  where: string
  /** the two buttons: one step back, one step on */
  less: string
  more: string
  /** the first one is the last picture itself */
  marks: string[]
}

/** One rung of a ladder. */
export interface Level {
  ex: string
  /** the rung in at most 5 words, for the ladder on the progress page; the name of the exercise when left out */
  step?: string
  /** the question whether it is time to move on, at most 12 words: yes means move on */
  ready: string
  /** what the first set is, when it is not the exercise itself */
  first?: string
  /** how long that first set is, when it is not the usual minute */
  firstFor?: number
  /** the first one comes so many times, each as long as the split of the day is held, as long as this is the first height: near the floor nothing is taken away */
  firsts?: number
  /** and as long as it is, this one stands in for `first` and for `rest`: nobody is flat yet */
  low?: string
  /** in the place of the easy day (`most`) this one comes instead: the same step from another side */
  easy?: string
  /** once the ladder is past this picture, the easy day has this one instead: the same stretch, a little further */
  later?: string
  /** another raised one between the first and the exercise itself, held as long as that one */
  also?: { ex: string; sets: number }
  /** one more minute before everything else, where the session has room for it. Stands in GIVES under this name */
  open?: string
  /** sessions trained in all before anybody is asked about it: neck and spine need those weeks, however easy the step before feels */
  after?: number
  /** a short preparation right before the exercise, 30 seconds */
  prep?: string
  /** on a gentle day, and when something hurts, this easier one comes in its place with the normal dose of its ladder */
  rest?: string
  /** it comes only every second time, the other times the one of `rest`: the last backbends, which nobody needs every other day */
  turns?: boolean
  /** on the turns between, this instead of `rest`, when nothing is sore and nothing hurts */
  quiet?: Quiet
  /** seconds and sets, when this rung differs from the rest of its ladder */
  grow?: Grow
  sets?: number
  /** rungs of other ladders that must be reached first (0 = the first picture); on the first rung: when the ladder joins */
  needs?: [track: string, level: number][]
  /** times on the rung before the question, and before it comes again */
  ask?: number
  again?: number
  /** only on the last picture: it goes on past it, one small step at a time */
  higher?: Higher
  /** strength and balance more than stretching: comes only when the person says so. The question for it */
  choice?: string
}

export type Quiet = Pick<Level, 'ex' | 'open' | 'first' | 'firstFor' | 'prep' | 'sets' | 'grow'>

export interface Track {
  id: string
  /** the ladder, in everyday words */
  title: string
  /** what it is for, as the end of a sentence: "for the front split" */
  goal: string
  levels: Level[]
  /** one more stretch in its place when a split stands still for weeks and this is what stops it */
  more?: string
  /** highest rung in the 5-minute version, which is done cold */
  cold?: number
  /** serves none of the goals: comes only for somebody who adds it */
  extra?: boolean
}

/** A place in a session. */
export interface Slot {
  track: string
  sets: Stages
  /** 60 when left out */
  seconds?: Stages
  /** presses in the sets after the first, from the second stage on; a number: only from this rung on */
  press?: boolean | number
  /** never higher than this rung in this place: the easy day of a ladder that goes deep on the other one */
  most?: number
  /** one set from the day a ladder has reached this rung */
  less?: [track: string, level: number]
  /** one more step on the way to the longest holds of a split, so that they do not grow by half on one day */
  step?: number
  /** keeps the sets of the second stage for four good sessions more: the split of the day grows first */
  keep?: boolean
  /** in the pause after the first hold, when there is a second one: the muscles do what the weight just did */
  between?: string
  /** leaves the session when a ladder has reached this rung; past the last picture every height is one more */
  until?: [track: string, level: number]
  /** and only comes into it when a ladder has reached this one */
  from?: [track: string, level: number]
  /** seconds in the 5-minute version ('hold' = as long as the normal hold), and how often; without it the slot is left out there */
  short?: { seconds: number | 'hold'; sets: number }
}

/** One line of the list for bed: always the same, no ladder moves. */
export interface BedSlot {
  track: string
  /** the exercise; without it the rung the ladder is on, never higher than `most` */
  ex?: string
  most?: number
  sets: Stages
  seconds: number | Stages
  /** in the 5-minute version; without it the line is left out there */
  short?: { seconds: number; sets: number }
}

export interface Session {
  id: string
  title: string
  /** ladder whose picture stands on the first screen */
  hero: string
  slots: Slot[]
  bed: BedSlot[]
}

/** Something that happens during a hold. */
export interface Beat { at: number; text: string; sound: 'press' | 'release' | 'deeper' }

/** One thing to do: one exercise, one side, one set. */
export interface PlayItem {
  ex: Exercise
  track: string
  /** 0 = the first side, 1 = the second */
  side?: 0 | 1
  /** seconds to get into position */
  ready: number
  /** seconds of work */
  seconds: number
  /** seconds at the beginning spent moving in and out; the rest is held */
  move: number
  /** in these seconds only the feet move: seconds for one point and letting go, and how many of them it stays at the full point */
  feet?: { tempo: number; stay: number }
  beats: Beat[]
  /** place in the session: one part of the top bar */
  slot: number
  /** first set is 0 */
  set: number
  /** the first time this exercise comes up */
  fresh?: boolean
  /** stands in for the exercise of the ladder (bed, morning, not here, easier turn, short version) */
  standIn?: boolean
  /** prepares for the exercise of the ladder, opens or closes it; doing only this does not count for the ladder */
  prep?: boolean
  /** a softer version of the same picture, for today */
  soft?: boolean
  /** once more for the stiffer side only */
  stiff?: boolean
  /** the first times: the clock waits until somebody is there to help */
  helper?: boolean
}

/** Where the person is today. Anywhere needs nothing. */
export type Place = 'anywhere' | 'home' | 'bed'
/** light or dark; without it as the phone is */
export type Theme = 'light' | 'dark'
export type Colour = 'mint' | 'glacier' | 'lavender' | 'citron' | 'coral' | 'rose' | 'sand' | 'mono'
/** another ground for the training page than that of the colour */
export type Wall = 'white' | 'graphite' | 'sand' | 'glacier'
/** how a session looks: with less around her, or to be read from far away */
export type Look = 'focus' | 'distance'
/** the card of one's own on the first page */
export type Card = 'minutes' | 'steps' | 'history' | 'none'
/** who shows the stretches: everybody in stage/women.ts */
export type Who = 'first'
export type SoundMode = 'on' | 'music' | 'off'
export type Spot = 'sitbone' | 'hip' | 'groin' | 'knee' | 'back' | 'neck' | 'shoulder' | 'wrist' | 'foot' | 'thigh' | 'quad' | 'calf'

/** Where the user is on one ladder. */
export interface TrackState {
  /** may stand past the last picture: every rung there is one small step more */
  lv: number
  /** full sessions done on this rung with its real picture */
  n: number
  /** when to ask again about the next rung */
  ask?: number
  /** "not yet" in a row on this rung */
  no?: number
  /** a higher rung that was reached before: up to there the question comes sooner */
  best?: number
  /** the day this rung was reached */
  since?: string
  /** the day somebody chose to stay on it although it was made easier three times in a row */
  kept?: string
  /** the picture of this rung, by its name: the number alone would mean another one when a picture is added to the ladder */
  at?: string
  /** the same for `best` */
  bestAt?: string
}

export interface LogEntry {
  /** local date, 2026-12-22 */
  d: string
  /** session id */
  s: string
  /** minutes */
  m: number
  short?: boolean
  bed?: boolean
  /** the first day after a break */
  light?: boolean
  /** left before the split was done: the day counts, the session comes again */
  part?: boolean
  /** ended by hand after such a part: enough for that day */
  enough?: boolean
  /** something was sore or hurt on that day */
  sore?: boolean
  hurt?: boolean
  /** ladders that were made easier on that day */
  eased?: string[]
  /** how low the split of the day got, and how many centimetres lay under each foot */
  low?: Low
  up?: number
  /** a front split with hips that were not square: noted, but it moves neither the step nor the line */
  turned?: true
  /** how close the mouth got to the pelvis, sitting with a round back: measured the same way */
  reach?: Low
  /** just up: something softer came in place of what bends the back far */
  am?: boolean
}

/** How low a split got: what still fits under the pelvis. Measured with one's own arm and hand, nobody has a ruler next to the mat. */
export type Low = 'higher' | 'forearm' | 'handfist' | 'hand' | 'fist' | 'fingers' | 'flat'

/** What can be sore. Only what pulls there is made softer. */
export type Part = 'behind' | 'inner' | 'front' | 'upper'

/** Something hurts: what pulls there stays out until `until`, then the question whether it is quiet. */
/** false: a dull ache. true: something sudden or sharp. tingles: a nerve */
export type Pain = boolean | 'tingles'
export interface Hurt { spot: Spot; from: string; until: string; /** it hurt there not long ago already */ again?: true; /** quiet once already: a sit bone needs two */ yes?: number; /** the exercises it hurt in: they rest too, whatever they pull at */ not?: string[]; /** what was known before it was said once more today */ before?: Hurt }

export type Pace = 'short' | 'long'
/** The four goals. */
export type Goal = 'front' | 'middle' | 'knot' | 'feet'

/** A step that was reached: its ladder, its picture (with +2 for two layers past the last one) and the day */
export interface StepOn { t: string; ex: string; d: string }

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
  /** things said once: 'orange', 'pause', 'bed' ... */
  told: string[]
  /** when each step was reached; only for reading */
  steps?: StepOn[]
  /** days on which so much hurt that there was nothing to train: they break no row of days */
  rested?: string[]
  /** where the person is; bed counts only for the day it was chosen */
  place: 'anywhere' | 'home'
  bed?: string
  /** the day "sore" was chosen, and where; without a place everything is softer */
  sore?: string
  soreAt?: Part[]
  /** what hurts: the place told last. Every other one keeps its own rest */
  hurt?: Hurt
  others?: Hurt[]
  /** places that hurt before, and the day each was quiet again */
  healed?: { spot: Spot; d: string }[]
  /** after something hurt: no presses for these ladders until that day */
  calm?: { until: string; tracks: string[] }
  /** what is not here today */
  missing?: { d: string; needs: Need[] }
  /** what is at home, and what was chosen last for an exercise that has more than one way */
  kit: Kit[]
  way: Record<string, Kit | 'none'>
  /** a split that has not moved for four weeks: what stops it, and since when */
  stall?: { track: string; what?: 'front' | 'back' | 'inner' | 'pinch' | 'unsure'; from: string }
  /** which front split is clearly higher, 0 with the left foot in front, and the day it was said; without a side both are about the same */
  stiff?: { side?: 0 | 1; from: string }
  sound: SoundMode
  /** the user's own music goes on, whatever of Flex is heard */
  music?: true
  voice?: boolean
  /** what was on before everything was made quiet */
  was?: { sound: SoundMode; voice: boolean }
  /** up for an hour already, so that the back may bend far in the morning, too: the day it was said, or always */
  up?: string
  /** and the day on which it was not so, for whoever is up for an hour always */
  woke?: string
  theme?: Theme
  /** mint when left out */
  colour?: Colour
  wall?: Wall
  view?: Look
  /** the streak when left out */
  card?: Card
  /** only what has to be known is said aloud */
  brief?: true
  /** she is shown on a bed instead of the floor */
  linen?: boolean
  /** the first one when left out */
  who?: Who
  /** time to get into position; left out: the usual one */
  pace?: Pace
  /** the day of the last photos for a goal, or on which they were not wanted; now: the next hold that fits */
  photo?: Partial<Record<Goal, string>>
  /** what stood there before one was asked for by hand */
  photoWas?: Partial<Record<Goal, string>>
}
