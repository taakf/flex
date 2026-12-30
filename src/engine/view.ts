import { EX } from './exercises'
import { signOf, toldOf } from './guide'
import { exerciseOf, rungOf, whereOf, type Question } from './plan'
import { TRACKS } from './program'
import { beatNow, leaving, left, pressLeft, waiting, type Run } from './run'
import type { Exercise, Need, PlayItem, State } from './types'

/* What the screen says at every moment of a session. Only words and numbers: how it looks is decided elsewhere. */

export interface View {
  /** whose picture is on the screen, and is it the mirrored one */
  ex: Exercise
  mirror: boolean
  /** get: into the position. rock: slowly in and out. feet: only the feet move. reps: at the pace of the exercise. hold, press: she stays.
      out: out of the one before */
  doing: 'get' | 'rock' | 'feet' | 'reps' | 'hold' | 'press' | 'out'
  name: string
  /** what is new now stands large: the exercise, or the other side; below it what belongs to it */
  head: string
  sub: string
  /** the one thing to do now */
  line: string
  /** the feet, in three words, where it makes a difference: while one gets into it */
  feet?: string
  /** which side, always by its name */
  side?: string
  /** the same exercise goes on: "Switch sides", or "Round 2" */
  again?: string
  /** she lies the other way round than just now */
  turns?: boolean
  /** seconds that are left: of getting ready, or of the hold */
  seconds: number
  /** the count-in after a pause */
  lead?: number
  /** seconds of a press that are left, or of staying up */
  press?: number
  /** on the way down: how many times more */
  more?: number
  /** while getting ready: what to watch out for. The first time, and before something risky every time: then it is said aloud, too */
  note?: string
  care?: boolean
  /** the clock stands until somebody has said that a helper is there */
  waits?: boolean
}

/** Seconds a line stays before the usual one is back. */
const SAID = 8
/** From here on it is said what comes next; in a short hold only in its last third. */
const SOON = 10

/** How strong it should pull, said once in the first hold of a session. */
const PULL = ['Medium pull, no pain', 'Strong pull, no pain']
/** And in the split itself, once one knows where it pulls: six to seven out of ten, in words. */
const SMILE = 'Strong pull, you could still smile'
export const PULLS = [...PULL, SMILE]
/** Sessions until the second one: five of each kind, so that it does not come on the day when the holds get longer. */
export const GENTLE = 10

export const ROCK = 'Rock slowly in and out'
export const STILL = 'Now hold still'
/** And once in the hold what the feet do, where they matter and the line of the hold does not say it anyway. */
const still = (ex: Exercise) => { const c = /toes/i.test(ex.hold) ? undefined : signOf(ex.id, true)?.say; return c === 'Point your toes' ? `${STILL}, toes pointed` : c === 'Flex your feet' ? `${STILL}, feet flexed` : STILL }
/** before what can hurt a neck or a spine */
export const SOMEBODY = 'Is somebody there to help you?'
/** How to press, said with the first press of a session: more brings nothing more, and a sudden one is what tears a groin. */
export const STRENGTH = 'Build up slowly, half strength'
/** And the same to read, for whoever has the voice off. */
export const PRESSING = 'Only when it says so. Build up over three seconds, to half strength.'
/** One more hold for the side that is behind. */
export const BEHIND = 'Once more, your stiffer side'
const presses = (i: PlayItem) => !!i.ex.press && i.beats.some((b) => b.text === i.ex.press![0])
/** Is this the first one that presses against the floor? The arch only lifts, that is something else. */
export const firstPress = (items: PlayItem[], n: number, at: number) => presses(items[n]) && items[n].beats.find((b) => b.text === items[n].ex.press![0])!.at === at && !items.slice(0, n).some(presses)
/** What the feet do at the start of a wide sit: first with a stop at the full point, later without one. */
const pointing = (f: NonNullable<PlayItem['feet']>) => (f.stay ? 'Point, hold three seconds, let go' : 'Point and let go, keep moving')

const capital = (x: string) => x.replace(/^./, (c) => c.toUpperCase()), small = (x: string) => (x.startsWith('DeMarlo') ? x : x.replace(/^./, (c) => c.toLowerCase()))

/** What it is for, in a few words: "For the front split". What is not a stretch says why it is there. */
export const whatFor = (ex: Exercise, track: string) => (ex.why ? capital(ex.why) : `For ${TRACKS[track].goal}`)

/** Said only where it is new: not under the split itself, and not twice in a row for the same goal. */
const tells = ({ ex, track }: PlayItem, prior?: PlayItem) => !!ex.why || (!ex.name.toLowerCase().includes(TRACKS[track].goal.replace(/^(the|a) /, '')) && (!prior || TRACKS[prior.track].goal !== TRACKS[track].goal))

/** What is left of a long hold, only said aloud: in a split, with the head down or behind a leg nobody sees the number. Never while something is pressed,
    and never so close to another word that one of them would be cut off. */
export const HALF = 'Half way', TEN = 'Ten more seconds'
const LONG = { half: 75, ten: 45 }
export function timesOf({ ex, seconds, beats }: PlayItem): { at: number; text: string }[] {
  if (ex.tempo) return []
  const pressed = (t: number) => beats.findLast((b) => b.at <= t)?.sound === 'press', free = (t: number, before: number, after: number) => !pressed(t) && !beats.some((b) => b.at > t - before && b.at < t + after)
  // where a word comes at the half anyway, both are said together
  const half = seconds / 2, on = beats.find((b) => b.sound !== 'press' && Math.abs(b.at - half) < 1)
  return [...(seconds >= LONG.half && (on || free(half, 6, 4)) ? [{ at: on?.at ?? half, text: HALF }] : []), ...(seconds >= LONG.ten && free(seconds - 10, 4, 3) ? [{ at: seconds - 10, text: TEN }] : [])]
}

/** The first real hold of a session: there it is said how strong it should pull. */
const opens = (items: PlayItem[], n: number) => items.slice(0, n).every((i) => i.ex.tempo)
/** In the split itself, once one knows where it pulls. */
const smiles = (i: PlayItem, sessions: number) => sessions >= GENTLE && !i.standIn && !i.prep && ['front', 'middle'].includes(i.track)
/** Is something said right after "Now hold still"? How strong it should pull, or where, as long as that is new: with the first hold, and where that one said how strong, with the second. */
export const spoken = (items: PlayItem[], n: number, sessions: number) => { const i = items[n]; return opens(items, n) || (!i.soft && (items[n - 1]?.ex.id !== i.ex.id || (items[n - 1].side !== i.side && opens(items, n - 1))) && (smiles(i, sessions) || (!!i.ex.feel && (sessions < GENTLE || !!i.fresh)))) }

/** The first moment of a hold at which nothing else is said, long enough for one sentence. */
function pause(items: PlayItem[], n: number, sessions: number): number | undefined {
  const i = items[n], { beats, seconds } = i, times = timesOf(i), last = seconds - Math.min(SOON, seconds / 3) - SAID
  // a later round begins with it; whoever goes in once and stays hears the word for that first
  for (let t = i.move ? i.move + 4 + (spoken(items, n, sessions) ? SAID : 0) : i.set && !i.ex.still ? 0 : 6; t <= last; t++)
    if (beats.findLast((b) => b.at <= t)?.sound !== 'press' && !beats.some((b) => b.at > t - SAID && b.at < t + 6) && !times.some((x) => x.at > t - 5 && x.at < t + 6)) return t
  return undefined
}
const tipped = new WeakMap<PlayItem[], Map<string, { at: number; text: string } | undefined>>()
/** What most people get wrong, as the one thing to do about it: once for each side, as soon as nothing else is said. Once it is known, only for the first side. */
export function tipOf(items: PlayItem[], n: number, sessions = 99): { at: number; text: string } | undefined {
  const known = sessions >= GENTLE, key = `${n} ${known}`, all = tipped.get(items) ?? new Map<string, { at: number; text: string } | undefined>()
  if (all.has(key)) return all.get(key)
  const { ex, side, soft } = items[n], has = (k: number) => !items[k].soft && pause(items, k, sessions) !== undefined
  const before = items.slice(0, n).some((i, k) => i.ex.id === ex.id && (known || i.side === side) && has(k)), at = ex.tip && !soft && !before ? pause(items, n, sessions) : undefined
  const tip = at === undefined ? undefined : { at, text: ex.tip! }
  tipped.set(items, all.set(key, tip))
  return tip
}

/** Left and right are the same picture, mirrored. */
export const mirrored = (i: PlayItem) => i.side !== undefined && (i.side === 1) !== !!i.ex.sides?.flip

/** What comes after this hold. */
const then = (item: PlayItem, next?: PlayItem) => (!next ? 'Almost done' : next.ex.id !== item.ex.id ? `Next: ${small(next.ex.name)}` : next.stiff ? 'Next: your stiffer side' : next.side !== item.side ? 'Next: the other side' : 'Next: once more')

/** `sessions` = trained so far: the first week stays gentle. */
export function viewOf(r: Run, sessions = 99): View {
  const item = r.items[r.n], { ex } = item, prior = r.items[r.n - 1], before = !r.swap && prior?.ex.id === ex.id ? prior : undefined
  const turns = !!before && before.side !== item.side, side = item.side === undefined ? undefined : ex.sides?.say[item.side]
  let gone = 0
  for (let k = r.n - 1; before && r.items[k]?.ex.id === ex.id; k--) if (r.items[k].side === item.side) gone++
  const again = before && (item.stiff ? BEHIND : turns && (before.set === item.set || !gone) ? 'Switch sides' : `Round ${gone + 1}`)
  const base = { ex, mirror: mirrored(item), name: ex.name, side, again, turns, seconds: left(r), head: turns ? side! : ex.name, sub: again ?? side ?? (tells(item, prior) ? whatFor(ex, item.track) : '') }

  if (r.phase !== 'work') {
    // where the legs cross, the other one lies on top the next time: that has to be known before one is in it
    const line = before && ex.still && ex.mind ? ex.mind : ex.how
    if (leaving(r)) return { ...base, ex: prior.ex, mirror: mirrored(prior), name: prior.ex.name, side: undefined, again: undefined, turns: false, head: 'Come out', sub: '', line: prior.ex.out!, doing: 'out' }
    const warning = ex.risk ?? (ex.why && `${capital(ex.why)}.`)
    // the very first time what has to be ready, and the warning with the second go
    const second = before?.fresh && r.items[r.n - 2]?.ex.id !== ex.id
    // read already, while it stood still for a helper
    const note = item.soft && !ex.care ? undefined : ex.care ? (before || (item.helper && !r.waits) ? undefined : warning) : !before && item.fresh ? ex.first ?? warning : second && ex.first ? warning : undefined
    if (waiting(r)) return { ...base, line: SOMEBODY, note, care: true, waits: true, doing: 'get' }
    return { ...base, line, feet: toldOf(ex.id), note, ...(note && ex.care ? { care: true } : {}), doing: 'get' }
  }

  const count = r.lead > 0 ? { lead: Math.ceil(r.lead) } : {}, usual = item.set > 0 && ex.mind && !ex.still && !item.soft ? ex.mind : ex.hold
  const beat = beatNow(r), press = pressLeft(r)
  if (beat && press !== undefined) return { ...base, ...count, press, line: beat.text, doing: 'press' }
  const doing = ex.tempo ? 'reps' as const : r.t < item.move ? (item.feet ? 'feet' as const : 'rock' as const) : 'hold' as const
  // up and down: on the way down the way back, and how often it still comes
  if (beat && ex.back) { const more = item.beats.filter((b) => b.sound === 'press' && b.at > r.t).length; if (more || r.lead) return { ...base, ...count, line: beat.text, ...(more ? { more } : {}), doing: 'reps' } }
  // a short one goes from the rocking right into its last seconds: first she has to hold still
  const stills = !!item.move && !ex.tempo && r.t >= item.move && r.t < item.move + 4
  if (!r.lead && !stills && left(r) <= Math.min(SOON, item.seconds / 3)) return { ...base, line: then(item, r.items[r.n + 1]), doing }
  if (doing === 'reps') return { ...base, ...count, line: usual, doing }
  if (doing !== 'hold') return { ...base, ...count, line: item.feet ? pointing(item.feet) : ex.rock ?? ROCK, doing }
  if (beat && r.t < beat.at + SAID) return { ...base, ...count, line: beat.text, doing }
  const tip = tipOf(r.items, r.n, sessions)
  if (tip && r.t >= tip.at && r.t < tip.at + SAID) return { ...base, ...count, line: tip.text, doing }
  if (item.move && r.t < item.move + 4) return { ...base, ...count, line: still(ex), doing }
  // early in the first real hold: how strong it should pull, and from the next one on where
  if (item.move && r.t < item.move + 4 + SAID) {
    const line = opens(r.items, r.n) ? PULL[sessions < GENTLE ? 0 : 1] : item.soft ? undefined : smiles(item, sessions) ? SMILE : ex.feel
    if (line) return { ...base, ...count, line, doing }
  }
  return { ...base, ...count, line: usual, doing }
}

// ── the question ─────────────────────────────────────────────────────────────

export interface Asking {
  /** the picture it is about: what one does today, for a layer or a choice the new one */
  ex: Exercise
  /** what the question is for, small above it, where it is not said in the question itself */
  head: string
  /** the question itself */
  text: string
  yes: string
  no: string
}

export function asking(s: State, q: Question): Asking {
  const { levels } = TRACKS[q.track], now = exerciseOf(s, q.track), more = rungOf(s, q.track) - levels.length, name = q.next ? small(levels.find((l) => l.ex === q.next)?.step ?? EX[q.next].name) : ''
  // one leg after the other: the stiffer one decides
  const yes = now.sides ? 'Yes, both sides' : 'Yes'
  switch (q.kind) {
    // about the picture that is there: what comes after it is said when it has come
    case 'next': return { ex: now, head: '', text: `${capital(stepName(q.track, now))}: ${small(q.ready)}`, yes, no: 'Not yet' }
    case 'higher': return { ex: now, head: levels.at(-1)!.higher!.ask, text: q.ready, yes, no: 'Not yet' }
    case 'choice': return { ex: EX[q.next!], head: levels.find((l) => l.ex === q.next)!.choice!, text: `Add ${name}?`, yes: 'Yes', no: 'No' }
    // past the last picture it is the height that goes back, not the picture
    case 'back': if (more >= 0 && q.now === now.id) return { ex: now, head: q.ready, text: `Back to ${small(whereOf(q.track, more))}?`, yes: 'Yes', no: 'No, stay' }
      return { ex: EX[q.next!], head: q.ready, text: `Back to ${name}?`, yes: 'Yes', no: 'No, stay' }
  }
}

/** A picture of a ladder in a few words: the steps of a split have their own. */
export const stepName = (track: string, ex: Exercise) => TRACKS[track].levels.find((l) => l.ex === ex.id)?.step ?? ex.name

/** What an answer changed, in one line. */
export function answerText(q: Question, yes: boolean): string {
  if (!yes) return q.kind === 'choice' ? 'Left out. You find it under Stretches.' : q.kind === 'back' ? 'It stays.' : 'It asks again soon.'
  return 'From next time on.'
}

// ── what has to be there ─────────────────────────────────────────────────────

/** Everyday words for what a session needs. */
export const NEEDS: Record<Need, string> = {
  roll: 'a rolled towel',
  towel: 'a towel or T-shirt',
  towels: 'two folded towels',
  wall: 'a wall',
  bed: 'a bed or sofa',
  lift: 'folded towels',
}
