import { addDays, dayKey, daysBetween, isMorning } from '@/lib/day'
import { EX, inFront } from './exercises'
import { ACHE, APART, BRIEF, CALM, HIGHER, INSTEAD, LONGREST, MUSCLES, PARTS, REST, restsFor, SAY, STRICT, TWICE } from './hurt'
import { GIVES, GOALS, liftOn, SESSIONS, STEP, TRACKS, growth } from './program'
import { betweenFor, firstReady, readyFor, roomFor } from './ready'
import { secondsOf, type Run } from './run'
import type { Beat, Exercise, Hurt, Kit, Level, Low, Need, Pain, Part, Place, PlayItem, Session, Slot, Spot, State, TrackState } from './types'

export interface Plan {
  session: Session
  items: PlayItem[]
  minutes: number
  place: Place
  short: boolean
  /** the first day after a break: one set of everything, nothing new */
  light?: boolean
  sore?: boolean
  /** sore only there; left out: everywhere */
  soreAt?: Part[]
  hurt?: Spot
  /** just up: softer exercises stand in for what bends the back far */
  early?: boolean
  /** what has to be there today, in the order it is needed */
  needs: Need[]
  /** the questions of today, two at most: they come when everything is done, the split first */
  asks: Question[]
}

/** next: ready for the next picture? higher: one layer more? choice: something that is not only stretching.
    back: it was made easier three times in a row, stay with the easier one? */
export interface Question {
  kind: 'next' | 'higher' | 'choice' | 'back'
  track: string
  /** the picture now, and the one the question is about */
  now: string
  next?: string
  /** what to look for */
  ready: string
}
export interface Answer { q: Question; yes: boolean }

type Stage = 0 | 1 | 2

/** Sessions of one kind until the next stage of the dose: the first week, then longer splits, a second set of what helps and presses, then the full time. */
const BORDERS = [3, 10]
/** Minutes. No session gets longer. What gives way, one after the other, stands in GIVES; the third set of the split goes last of all. */
export const MOST: Record<string, number> = { front: 33, middle: 35 }
/** Whoever takes more time to get into position gets it on top, and so does a split that stands still: what helps it takes nothing away. */
const HELP = 4
export const longest = (s: State, hero: string, today = dayKey()) => MOST[hero] + roomFor(s.pace) + (['front', 'back', 'inner'].includes(helps(s, hero, today) ?? '') ? HELP : 0) + (hero === 'front' && stiffNow(s, today) ? 2 : 0)
/** Without its own number a picture is asked about from the third time on, and again after two more. */
const ASK = 3
const AGAIN = 2
/** Questions in one session. */
const MANY = 2
/** Slow points at the start of a wide sit, while one settles in: four that stay at the full point, and after so many sessions
    (two months) eight quick ones without a stop. Let go in between, never flexed: with straight legs toes pulled up cost depth, a point does not. */
const FEET = { seconds: 32, slow: { tempo: 8, stay: 3 }, quick: { tempo: 4, stay: 0 }, after: 60 }
/** The arch of a foot that stands on the floor anyway: up for ten seconds, twice, in the first set, once it was said how strong it should pull. It takes no time of its own. */
const ARCH = [27, 42]
/** Strong points in the pause between the two holds that press the feet: three slow ones, three seconds each at the end. */
const POINTS = 3
/** Seconds of a hold on the split machine. It takes the place of the last one on the floor, and of the second frog. One step after the floor holds have their full length there are two, and from the next time on the second one has a press: sitting there nothing can slip, so it does not have to wait until one is low down like the ones on the floor. */
const WHEEL = 120
const wheelsOf = (c: Context) => (c.stage === 2 && steps(c.s, c.session, late(c, c.session.hero)) >= 2 ? 2 : 1)
/** The last step of the front split with both legs on the floor. */
const FLAT = TRACKS.front.levels.findIndex((l) => l.grow) - 1
/** Longer without training: a light day. Longer still: every ladder starts lower. */
const BREAK = 7
export const LONG = 14
/** After four weeks away the dose climbs again, like for a beginner: so many sessions until everything is as before. */
const BACK = 10
/** A split that has not moved for eight weeks: a step takes six to fifteen of them, so after four nearly everybody would be asked who is doing fine. Whoever is faster is past the step before the question comes.
    What the answer changes lasts four weeks, then it is asked again; after an answer that changes nothing in eight. */
export const STALL = { after: 56, lasts: 28, again: 56 }
/** The front split that is clearly higher comes first, and once more at the end: seconds, for so many days. Then it is asked again; where both are the same after so many. */
export const STIFF = { seconds: 45, lasts: 28, again: 56 }
/** Presses join from the eighth session of a kind on. One thing grows at a time: first longer holds and more sets, then a stronger pull (GENTLE in view.ts), then the presses, then the full time. */
const PRESS = 7

const at = (s: State, track: string): TrackState => s.tracks[track] ?? { lv: 0, n: 0 }
const end = (track: string) => TRACKS[track].levels.length - 1
/** Past the last picture something else grows, one small step at a time: the height under the legs, or the way the heels come closer. In the words of the ladder: under each leg, away. */
export const whereOf = (track: string, more: number, say: 'how' | 'where' = 'where') => { const h = TRACKS[track].levels[end(track)].higher!; return h[say].replace('#', h.marks[more]) }
/** So many steps there are past the last picture. */
const past = (track: string) => (TRACKS[track].levels[end(track)].higher?.marks.length ?? 1) - 1
/** The rung on a ladder. Past the last picture there are more of them. Never past the last one: a later version of the program may have fewer than the one that saved the progress. */
export const rungOf = (s: State, track: string) => Math.min(at(s, track).lv, end(track) + past(track))
export const levelOf = (s: State, track: string) => Math.min(at(s, track).lv, end(track))
/** What a ladder shows now. More than the first height is said in words. */
export function exerciseOf(s: State, track: string): Exercise {
  const { ex, higher } = TRACKS[track].levels[levelOf(s, track)]
  const more = rungOf(s, track) - levelOf(s, track)
  return higher && more ? { ...EX[ex], how: whereOf(track, more, 'how') } : EX[ex]
}

/** Was everything there that this day is for? The short version has little more than the split, the bed no split, and right after waking up the legs behind head and back stay out. */
const LEGS = 'B'
const whole = (e: State['log'][number]) => !e.part && !e.short && !e.bed && !(e.am && e.s === LEGS)

/** The next session is the next one in the row. Days missed change nothing, and one that was left early comes again.
    One that was not whole does not use up its turn: on the next day that can be whole it comes again if it has waited longer than the other one, once or twice, in turns.
    Otherwise whoever has time only every second or every third day would never train half of the goals. */
export function nextSession(s: State, can = true): Session {
  const log = s.log.filter((e) => !e.part), last = log.at(-1)
  if (!last) return SESSIONS[0]
  const next = SESSIONS[(SESSIONS.findIndex((x) => x.id === last.s) + 1) % SESSIONS.length]
  const was = (id: string) => log.findLastIndex((e) => e.s === id && whole(e))
  const row = log.length - 1 - log.findLastIndex((e) => e.s !== last.s), wait = log.filter(whole).length % 2 ? 2 : 1
  if (!can || whole(last) || row > wait || was(last.s) >= was(next.id)) return next
  return SESSIONS.find((x) => x.id === last.s) ?? next
}
/** Can today be whole? Not in bed, and not right after waking up. */
const wholeToday = (s: State, now: Date) => placeOf(s, dayKey(now)) !== 'bed' && !justUp(s, now)

/** A session shorter than this is hardly one. */
const LITTLE = 6 * 60
/** The session of the day: the next one in the row. When so much hurts that next to nothing is left of it, the other one, where that one has more. */
export function sessionNow(s: State, now: Date): Session {
  const due = nextSession(s, wholeToday(s, now))
  if (!pains(s).length) return due
  const long = (x: Session) => secondsOf(plan(s, now, false, 0, x).items), mine = long(due)
  return mine >= LITTLE ? due : SESSIONS.find((x) => x.id !== due.id && long(x) > mine) ?? due
}

/** "In bed" holds for the day it was chosen. */
export const placeOf = (s: State, today: string): Place => (s.bed === today ? 'bed' : s.place)

/** Just up, as far as the clock and what was said about it tell. */
export const justUp = (s: State, now: Date) => isMorning(now) && (s.woke === dayKey(now) || (s.up !== dayKey(now) && s.up !== 'always'))

const full = (s: State, session: Session) => s.log.filter((e) => e.s === session.id && !e.short && !e.part)
const stageOf = (done: number) => BORDERS.filter((x) => done >= x).length as Stage

/** How many sessions since the seventh went well? They are counted together, not in a row: a sore day is one that does not count, it takes nothing back. `less`: as it was so many sessions ago. */
function went(s: State, session: Session, less = 0): number {
  const all = full(s, session), mine = less ? all.slice(0, -less) : all
  return mine.slice(BORDERS[1] - 4).filter((e) => !e.sore && !e.hurt && !e.eased?.length).length
}
/** From the eleventh session of a kind on the split stays longer after every four of them. */
const steps = (s: State, session: Session, less = 0) => Math.floor(went(s, session, less) / 4)
/** The first day of a new position gets the time and the number of goes of the session before: never something new and more of it at once. */
const late = (c: Context, track: string): 0 | 1 => { const t = at(c.s, track); return t.n === 0 && t.lv > 0 && c.used > 0 ? 1 : 0 }
/** The time of the split of the day. */
function heroHold(c: Context): number {
  const slot = c.session.slots.find((x) => x.track === c.session.hero)!, [first, second, third] = slot.seconds!, less = late(c, slot.track), stage = stageOf(c.used - less)
  if (stage < 2) return stage ? second : first
  const way = slot.step ? [second, slot.step, third] : [second, third]
  return way[Math.min(steps(c.s, c.session, less), way.length - 1)]
}

// ── after a break ────────────────────────────────────────────────────────────

const missed = (from: string, to: string) => daysBetween(from, to) - 1

/** Sessions since four weeks or more without any. Nothing when there was no such break, or when it is made up for. By the days, not by the order they were written down in: one evening with a wrong date is no break. */
function since(s: State, today: string, mine: (e: State['log'][number]) => boolean): number | undefined {
  const log = s.log.filter((e) => e.d <= today).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0))
  let n = 0, to = today
  for (let k = log.length - 1; k >= 0 && n < BACK; k--) {
    if (missed(log[k].d, to) >= 2 * LONG) return n
    if (mine(log[k])) n++
    to = log[k].d
  }
  return undefined
}

/** How many sessions the body is used to: how strong a stretch should pull hangs on it. */
export function practice(s: State, today = dayKey()): number {
  const n = since(s, today, (e) => !e.short), all = s.log.filter((e) => !e.short).length
  return n === undefined ? all : Math.min(all, BORDERS[0] + n)
}

/** What was there before comes back quickly. */
const again = (lv: number, best: number, since?: string): TrackState => ({ lv, n: 0, ask: 2, best, since })

const lower = (s: State, k: string, by: number, today: string): TrackState => {
  const now = rungOf(s, k)
  const lv = Math.max(now - by, 0)
  const best = Math.max(at(s, k).best ?? 0, now)
  return lv < best ? again(lv, best, today) : { lv, n: 0, since: today }
}

/** The day of the last session. Not the one that was written down last: a phone whose date was wrong for an evening has put it into last month, or into the next one. */
export const lastDay = (s: State, today: string) => s.log.reduce<string | undefined>((d, e) => (e.d <= today && (!d || e.d > d) ? e.d : d), undefined)

/** After two weeks without training every ladder starts a picture lower, after four weeks two. */
export function settle(s: State, today: string): State {
  const last = lastDay(s, today)
  if (!last) return s
  const off = missed(s.back && s.back > last ? s.back : last, today)
  if (off < LONG) return s
  const tracks = Object.fromEntries(Object.keys(s.tracks).map((k) => [k, lower(s, k, off >= 2 * LONG ? 2 : 1, today)]))
  return grounded({ ...s, back: today, tracks })
}

/** No ladder stands higher than what it needs from the others. One whose first picture needs more than there is waits again. */
function grounded(s: State): State {
  const k = Object.keys(s.tracks).find((id) => !open(s, id, levelOf(s, id)))
  if (!k) return s
  const { [k]: t, ...others } = s.tracks
  const lv = levelOf(s, k) - 1
  return grounded({ ...s, tracks: lv < 0 ? others : { ...others, [k]: again(lv, Math.max(t.best ?? 0, lv + 1), t.since) } })
}

// ── one exercise ─────────────────────────────────────────────────────────────

interface Context {
  s: State
  session: Session
  now: Date
  today: string
  /** sessions of this kind so far, and of both; short ones do not count */
  done: number
  all: number
  /** of this kind those on which what takes turns could come: a day that is short, soft or in bed does not use one up */
  turn: number
  stage: Stage
  /** sessions of this kind the body is used to: fewer than `done` after a long break */
  used: number
  place: Place
  short: boolean
  light: boolean
  sore: boolean
  /** every place that rests now, and what it hurt in */
  hurt: Spot[]
  pains: Hurt[]
  /** how much has to give way because it gets too long, see MOST */
  plain: number
  /** just up; and whether that changed anything */
  early: boolean
  swapped: boolean
}

/** The choice at home is kept for all pictures that share the same things: whoever puts the machine away for one step of the split does not get it back with the next one. */
export const homeKey = (id: string) => Object.values(EX[id].home ?? {})[0] ?? id

export const kitOf = (s: State, id: string): Kit | 'none' | undefined => {
  const home = EX[id].home
  const have = (Object.keys(home ?? {}) as Kit[]).filter((k) => s.kit.includes(k))
  if (!have.length) return undefined
  const way = s.way[homeKey(id)] ?? s.way[id]
  if (way && (way === 'none' || have.includes(way))) return way
  return have[0]
}
/** Is the split machine part of this exercise today? All but the last hold stay on the floor: the split itself is the best practice for it, and there the ladder goes on. */
export const wheels = (s: State, id: string) => !!EX[id].home?.machine && kitOf(s, id) === 'machine'

/** Two places that hurt at the same time: then it was too much for all of it, and for a week after the second one there is one easy round of everything. */
const worn = (s: State, today: string) => {
  const all = pains(s).filter((x) => !APART.includes(x.spot))
  return new Set(all.map((x) => x.spot)).size > 1 && all.some((x) => daysBetween(x.from, today) < 7)
}

/** Does it hurt where a mistake costs months? */
const strict = (all: Hurt[]) => all.some((x) => STRICT.includes(x.spot))
/** Is today about what hurts? There, or because the split itself rests. A wrist that hurts takes nothing from a split. */
const holds = (s: State, hero: string, all = pains(s)) => strict(all) || !!restsFor(all, exerciseOf(s, hero).id)

/** Is this one softer today, because what it pulls at is sore? */
const softer = (ex: Exercise, c: Context) => c.sore && (!c.s.soreAt?.length || PARTS.some((p) => c.s.soreAt!.includes(p.id) && p.pulls.some((m) => (ex.works[m] ?? 0) >= 0.5)))

/** What really comes: something else in the first hours of the morning, when it hurts there, or when something is not here.
    `same`: it still counts for the ladder. */
function pick(id: string, c: Context): { ex: Exercise; same: boolean } | null {
  let ex = EX[id]
  let same = true
  const missing = c.s.missing?.d === c.today ? c.s.missing.needs : []
  for (let k = 0; k < 5; k++) {
    const spot = restsFor(c.pains, ex.id)
    const next = spot ? INSTEAD[spot]?.[ex.id] ?? '-'
      : c.early && ex.am ? ex.am
      : ex.need && missing.includes(ex.need) ? ex.without
      : undefined
    if (!next) break
    if (c.early && next === ex.am) c.swapped = true
    if (next === '-') return null
    // an equal stretch for the morning counts. A pigeon is no leg behind the head: for that one has to be up for a while
    if (!(c.early && next === ex.am && next !== 'pigeon')) same = false
    ex = EX[next]
  }
  // what comes instead for one place may pull at another one, or need what is not here
  if (restsFor(c.pains, ex.id) || (ex.need && missing.includes(ex.need))) return null
  return { ex, same }
}

const round = (seconds: number, ex: Exercise) =>
  ex.tempo ? Math.max(1, Math.round(seconds / ex.tempo)) * ex.tempo : Math.round(seconds / 5) * 5

export const DEEPER = 'Come up a little, breathe, sink deeper'

/** So many times somebody has to be there first, before the clock of a risky one starts. */
const HELPED = 8

/** The first hold of a wide sit begins with the feet. Not when a foot hurts. */
const feetFor = (ex: Exercise, seconds: number, nth: number, c: Context): PlayItem['feet'] =>
  ex.feet && !nth && seconds >= 60 && !c.hurt.includes('foot') ? (c.all < FEET.after ? FEET.slow : FEET.quick) : undefined

/** The arch of the foot in front, or of both: ten seconds up, ten seconds of nothing, once more. Not when a foot hurts. */
const archFor = (ex: Exercise, seconds: number, c: Context): Beat[] => {
  if (!ex.arch || seconds < 60 || c.hurt.includes('foot')) return []
  const [lift, release] = ex.arch
  return ARCH.flatMap((t): Beat[] => [{ at: t, text: lift, sound: 'press' }, { at: t + 10, text: release, sound: 'release' }])
}

/** Up a little and deeper again beats staying at one depth. As long as the feet move, nothing else does. */
function deeper(ex: Exercise, seconds: number, feet = false): Beat[] {
  const beats: Beat[] = []
  if (!ex.tempo && (!ex.still || ex.deeper)) for (let t = feet ? 60 : 30; t <= seconds - 20; t += 30) beats.push({ at: t, text: ex.deeper ?? DEEPER, sound: 'deeper' })
  return beats
}

/** Up and down in one's own rhythm: nobody sees the phone upside down, so each way has its tone, and the seconds up there count down. */
export function reps(ex: Exercise, seconds: number): Beat[] {
  const n = Math.round(seconds / ex.tempo!), down = (ex.tempo! + ex.stay!) / 2
  return Array.from({ length: n }, (_, k): Beat[] => [{ at: k * ex.tempo!, text: ex.hold, sound: 'press' }, { at: k * ex.tempo! + down, text: ex.back!, sound: 'release' }]).flat()
}

/** Twenty seconds to settle, ten to press at half strength, then let go and sink; in a long hold a second time.
    `once`: where the presses only start low down, a long hold has one in the first four sessions with them, not four a day at once. */
function presses(ex: Exercise, seconds: number, once = false, arch = false): Beat[] {
  if (!ex.press || ex.tempo || seconds < 60) return deeper(ex, seconds)
  const [press, release] = ex.press
  const at = seconds >= 90 && !once ? [20, 50] : [20], beats = at.flatMap((t): Beat[] => [{ at: t, text: press, sound: 'press' }, { at: t + 10, text: release, sound: 'release' }])
  // and once more a little deeper after the last one, where the hold is long enough: the pull fades when nothing moves
  if (!arch && (!ex.still || ex.deeper)) for (let t = at.at(-1)! + 35; t <= seconds - 20; t += 30) beats.push({ at: t, text: ex.deeper ?? DEEPER, sound: 'deeper' })
  return beats
}

/** The chest stand and the lying fold both rest on the neck. Whoever added the one has them in turns, never both on one day. */
const NECK = ['lying', 'stand']
const both = (id: string, c: Context) => NECK.includes(id) && NECK.every((k) => c.session.slots.some((x) => x.track === k) && c.s.tracks[k] && TRACKS[k].levels[levelOf(c.s, k)].rest)
/** The turn of the other one. */
const others = (id: string, c: Context) => both(id, c) && c.turn % 2 === NECK.indexOf(id)
const resting = (id: string, level: Level, c: Context) => others(id, c) || (!!level.turns && (both(id, c) ? c.turn % 4 === 2 : c.turn % 2 === 1))

/** On the machine today? Not in the short version, on no gentle day, and not where it hurts. `id`: the step of the middle split. */
const wheelOf = (id: string, c: Context) => c.place === 'home' && !c.short && !c.light && wheels(c.s, id) && !softer(EX[id], c) && !restsFor(c.pains, 'machine') && !restsFor(c.pains, id)

/** Sets of a place today. */
const setsOf = (slot: Slot, c: Context, stage: Stage) =>
  slot.track === 'frog' && wheelOf(TRACKS.middle.levels[levelOf(c.s, 'middle')].ex, c) ? 1 : slot.less && levelOf(c.s, slot.less[0]) >= slot.less[1] ? 1 : slot.sets[slot.keep && stage === 2 && steps(c.s, c.session) < 2 ? 1 : stage]

/** Everything one place in the session asks for. */
function itemsFor(slot: Slot, index: number, c: Context): PlayItem[] {
  const { s } = c
  const track = TRACKS[slot.track], stage = stageOf(c.used - late(c, track.id))
  const t = at(s, track.id)
  let lv = Math.min(levelOf(s, track.id), slot.most ?? end(track.id))
  const sore = softer(EX[track.levels[lv].ex], c), gentle = c.light || sore
  // the short version is done cold: the picture before the current one, and never a deep one
  if (c.short) lv = Math.min(Math.max(lv - 1, 0), track.cold ?? lv)
  else if (c.hurt.some((x) => HIGHER[x]?.includes(track.id))) lv = Math.max(lv - 1, 0)
  let level: Level = track.levels[lv]
  let own = lv === levelOf(s, track.id)
  // the deepest positions come every time, only not on a gentle day nor where the morning swaps them anyway
  const calm = gentle || strict(c.pains) || !!restsFor(c.pains, level.ex) || (c.early && !!EX[level.ex].am)
  // the first height is hardly higher than the floor: the flat holds stay as they were, and two raised ones join
  const start = !!level.firsts && rungOf(s, track.id) === lv, low = start ? level.low : undefined, first = low ?? level.first
  if (level.rest && (calm || resting(track.id, level, c))) {
    if (c.early && EX[level.ex].am) c.swapped = true
    const other = others(track.id, c), between = !calm && !other ? level.quiet : undefined, easy = other && track.id === 'stand' ? track.levels[0].ex : low ?? level.rest
    level = between ? { ...between, ready: '' } : track.levels.find((x) => x.ex === easy) ?? { ex: easy, ready: '' }
    own = false
  }
  // the easy day of a ladder that is past this picture has the next form of it
  if (!own && level.later && lv < levelOf(s, track.id) && !c.short && !gentle) level = { ex: level.later, ready: '' }
  // the easy day of a ladder may have its own picture for the same step
  const other = own && slot.most !== undefined && !c.short ? level.easy : undefined
  if (other) level = { ex: other, ready: '' }

  const id = level.ex, hero = track.id === c.session.hero
  const base = hero ? heroHold(c) : slot.seconds?.[stage] ?? 60
  let seconds = level.grow ? growth(level.grow, own ? t.n : 9) : base
  let sets = level.sets ?? setsOf(slot, c, stage)
  const near = start && !!level.firsts
  if (near) sets = Math.min(sets, 2)
  // a harder picture that also has more goes than the one before: the first three times with one less
  if (level.sets && level.sets > 2 && !level.grow && own && t.n < 3) sets--
  const gives = GIVES[c.session.id], over = c.plain - gives.length
  // sets of its own a rung keeps, but for one
  sets = Math.max(level.sets && !track.extra ? Math.min(sets, 2) : 1, sets - gives.slice(0, c.plain).filter((x) => x === track.id).length)
  if (over > 0 && !hero) sets = Math.min(sets, 2)
  if (over > 1 && hero && !level.grow) sets = Math.min(sets, 2)
  // past flat, on a day when no leg goes up: the floor ends the stretch, two are plenty
  if (hero && !level.grow && track.levels[lv].grow) sets = Math.min(sets, 2)
  if (track.id === 'hipflex' && extra(s, c) === 'front') sets++
  if (c.short) { sets = slot.short!.sets; seconds = slot.short!.seconds === 'hold' ? Math.min(seconds, EX[id].sides ? 60 : 90) : slot.short!.seconds }
  else if (c.light) sets = 1
  else if (sore) sets = Math.max(1, Math.floor(sets / 2))

  const it = pick(id, c)
  if (!it) return []
  // nothing to lay the legs on: then the floor, and as low as one is, not flat yet
  if (start && first && it.ex.id !== id && track.levels.some((x) => x.grow && x.first === it.ex.id)) it.ex = EX[first]
  // nothing to lay a leg on: a raised hold is short, the one on the floor in its place is as long as ever
  const floor = hero && !!level.grow && !c.short && !calm && it.ex.id !== id
  if (floor) { seconds = base; sets = Math.min(sets, 2) }
  let { ex } = it
  own &&= it.same
  if (own && !c.short && ex.id === level.ex) ex = { ...ex, how: exerciseOf(s, track.id).id === ex.id ? exerciseOf(s, track.id).how : ex.how }
  const say = c.hurt.map((x) => SAY[x]?.[ex.id]).find(Boolean)
  if (say) ex = { ...ex, ...say }
  if (it.ex.id !== id && ex.sides && !EX[id].sides) {
    // one side at a time where the exercise it stands in for works both: they share the time
    const total = sets * seconds
    sets = Math.max(1, Math.floor((sets * 2) / 3))
    // right after getting up this is all the back of the front leg gets before the split: not less than 45
    seconds = Math.max(c.early ? 45 : 20, total / (2 * sets))
  }
  seconds = round(seconds, ex)

  // presses: never in the first set, never on the first day of a new picture
  const from = typeof slot.press === 'number' ? slot.press : slot.press ? 0 : 99
  const ripe = c.used >= PRESS && !c.short && !gentle && !calmed(s, track.id, c.today) && (t.n > 0 || t.lv === 0), push = ripe && lv >= from
  const once = typeof slot.press === 'number' && (lv < from || (lv === from && t.n < 5))

  const wheel = hero && wheelOf(id, c)
  /** one hold and no more: then the press comes in that one */
  const lone = sets === 1 && !level.first && !hero
  const items: PlayItem[] = []
  let set = 0
  const add = (e: Exercise, time: number, o: { prep?: boolean; standIn?: boolean; stiff?: boolean } = {}) => {
    const before = items.at(-1)?.ex.id === e.id
    const fresh = !before && !s.seen.includes(e.id)
    for (const side of o.stiff ? [s.stiff!.side] : sidesOf(e, s)) {
      const same = items.at(-1)?.ex.id === e.id
      // every exercise starts with slow in-and-out, so the first hold is never cold; what comes cold gets more of it
      const nth = items.filter((i) => i.ex.id === e.id && i.side === side).length, feet = feetFor(e, time, nth, c), arch = nth ? [] : archFor(e, time, c)
      const pushes = !!e.press && !e.tempo && time >= 60 && (e.kit === 'machine' ? ripe && nth > 0 && went(s, c.session) > 8 : push && (set > 0 || lone))
      const move = e.tempo ? time : feet ? FEET.seconds : set > 0 || e.still ? 0 : c.short ? 20 : time >= 60 ? 15 : 10
      items.push({
        ex: e, track: track.id, slot: index, side, set, seconds: time, move,
        ready: readyFor(e, same ? 'same' : fresh ? 'fresh' : 'next', s.pace, items.some((i) => i.ex.need === 'lift')),
        // where both would come into one hold the press goes first, and the arch once after it
        beats: e.back ? reps(e, time) : pushes ? [...presses(e, time, once || !!arch.length, !!arch.length), ...arch.slice(2)] : arch.length ? [...arch, ...deeper(e, time, true)] : deeper(e, time, !!feet),
        ...(feet ? { feet } : {}),
        ...(fresh ? { fresh } : {}),
        ...(o.prep ? { prep: true } : {}),
        ...(o.standIn ? { standIn: true } : {}),
        ...(o.stiff ? { stiff: true } : {}),
        ...(e.helper && !same && t.n < HELPED ? { helper: true } : {}),
      })
    }
    set++
  }
  const side = (id: string | undefined, time: number) => {
    const x = id ? pick(id, c) : null
    if (x) add(x.ex, round(time, x.ex), { prep: true })
  }

  const extras = !c.short
  // neck and wrists get ready right before they carry something
  if (extras && level.prep && ex.id === level.ex) { side(level.prep, 30); set = 0 }
  if (extras && level.open && !c.light && !gives.slice(0, c.plain).includes('open')) { side(level.open, 60); set = 0 }
  // what opens the exercise: one set more where a rung has its own number of sets, otherwise the first of them
  if (extras && level.first && (level.grow && level.sets ? true : sets > 1)) {
    const times = near ? level.firsts! : 1, usual = level.firstFor ?? (near ? base : 60), opens = near ? first : level.first
    // past flat the machine takes the last of the flat holds
    for (let k = 0; k < (wheel ? times - 1 : times); k++) side(opens, usual)
    if (wheel) for (let k = 0; k < wheelsOf(c); k++) add(EX.machine, WHEEL, { prep: true })
    if (!(level.grow && level.sets)) sets--
  }
  // the other raised one, unless nothing is here to put under the foot
  for (let k = 0; extras && !gentle && pick(level.also?.ex ?? id, c)?.ex.id === level.also?.ex && k < (level.also?.sets ?? 0); k++) side(level.also!.ex, seconds)
  // what stands in for the exercise was just there for longer, to get ready for it: that was it already
  if (!own && !floor && items.some((i) => i.prep && i.ex.id === ex.id && i.seconds > seconds)) return items
  const last = wheel && !level.grow
  for (let k = 0; k < (last ? sets - 1 : sets); k++) add(ex, seconds, { standIn: !own })
  if (last) for (let k = 0; k < wheelsOf(c); k++) add(EX.machine, WHEEL, { standIn: true })
  // and once more for the side that is clearly behind
  if (hero && own && !floor && !gentle && !c.short && !strict(c.pains) && inFront(ex) && stiffNow(s, c.today)) add(ex, STIFF.seconds, { stiff: true })
  // the pause after the first hold: three slow ones by one's own strength, and the holds stay as long as they are
  const free = slot.between && !c.short && !gentle && items.length > 1 ? pick(slot.between, c)?.ex : undefined
  if (free && free.id === slot.between) {
    const time = free.tempo! * POINTS, fresh = !s.seen.includes(free.id)
    items.splice(1, 0, { ex: free, track: track.id, slot: index, side: undefined, set: 0, seconds: time, move: time, ready: fresh ? readyFor(free, 'fresh', s.pace) : betweenFor(s.pace), beats: reps(free, time), prep: true, ...(fresh ? { fresh } : {}) })
  }
  return items
}

/** What a stalled split gets for four weeks: one more round of what stops it, with the legs up, too. */
const helps = (s: State, hero: string, today: string) => (s.stall?.what && s.stall.track === hero && daysBetween(s.stall.from, today) < STALL.lasts ? s.stall.what : undefined)
const extra = (s: State, c: Context) => {
  const what = c.short || c.light || softer(exerciseOf(s, c.session.hero), c) ? undefined : helps(s, c.session.hero, c.today)
  return what && ['front', 'back', 'inner'].includes(what) ? what : undefined
}

/** Is there one more for the stiffer side these weeks? */
const stiffNow = (s: State, today: string) => s.stiff?.side !== undefined && daysBetween(s.stiff.from, today) < STIFF.lasts
/** Left first; where the leg in front names the side, the stiffer one: what comes first gets a little more. */
const sidesOf = (e: Exercise, s: State): (0 | 1 | undefined)[] => (!e.sides ? [undefined] : s.stiff?.side === 1 && inFront(e) ? [1, 0] : [0, 1])

/** The list for bed: always the same, no pressing, no ladder moves. */
function bedItems(c: Context): PlayItem[] {
  return c.session.bed.flatMap((b, index) => {
    if (c.short && !b.short) return []
    const it = pick(b.ex ?? TRACKS[b.track].levels[Math.min(levelOf(c.s, b.track), b.most ?? 0)].ex, c)
    if (!it) return []
    const { ex } = it
    const sets = c.short ? b.short!.sets : c.light ? 1 : softer(ex, c) ? Math.max(1, Math.floor(b.sets[c.stage] / 2)) : b.sets[c.stage]
    const seconds = round(c.short ? b.short!.seconds : typeof b.seconds === 'number' ? b.seconds : b.seconds[c.stage], ex)
    const fresh = !c.s.seen.includes(ex.id)
    return Array.from({ length: sets }, (_, set) => sidesOf(ex, c.s).map((side, k): PlayItem => {
      const feet = feetFor(ex, seconds, set, c)
      return {
        ex, track: b.track, slot: index, side, set, seconds, standIn: true,
        move: ex.tempo ? seconds : feet ? FEET.seconds : set > 0 || ex.still ? 0 : 15,
        ready: readyFor(ex, set > 0 || k ? 'same' : fresh ? 'fresh' : 'next', c.s.pace),
        beats: ex.back ? reps(ex, seconds) : deeper(ex, seconds, !!feet),
        ...(feet ? { feet } : {}),
        ...(fresh && !set && !k ? { fresh } : {}),
      }
    })).flat()
  })
}

// ── the whole session ────────────────────────────────────────────────────────

export const minutesOf = (items: PlayItem[]) => Math.max(1, Math.round(secondsOf(items) / 60))

function contextOf(state: State, now: Date, short: boolean, only?: Session): Context {
  const today = dayKey(now)
  const s = settle(state, today)
  const session = only ?? sessionNow(s, now)
  const last = lastDay(state, today)
  const done = full(s, session).length
  // after four weeks away the dose climbs once more, only faster
  const n = since(s, today, (e) => e.s === session.id && !e.short && !e.part), used = n === undefined ? done : Math.min(done, BORDERS[1] - BACK + n)
  return { s, session, now, today, done, turn: full(s, session).filter((e) => whole(e) && !e.light && !e.sore && !e.hurt).length, all: s.log.filter((e) => !e.short && !e.part).length, stage: stageOf(used), used, place: placeOf(s, today), short, light: (!!last && missed(last, today) >= BREAK) || worn(s, today), sore: s.sore === today, hurt: pains(s).map((x) => x.spot), pains: pains(s), plain: 0, early: justUp(s, now), swapped: false }
}

/** After four weeks away: are the holds shorter than before, until they have grown again? */
export const regrows = (s: State, now: Date) => SESSIONS.some((x) => { const c = contextOf(s, now, false, x); return c.used < c.done && c.used < 2 * BORDERS[1] })

/** Has a place left the session? In the short version what opens the split stays. */
const gone = (s: State, slot: Slot) => (!!slot.until && rungOf(s, slot.until[0]) >= slot.until[1]) || (!!slot.from && levelOf(s, slot.from[0]) < slot.from[1])

/** What opens a day whose own first stretches all rest: the first one that hurts nothing. */
const WARM: Record<string, string[]> = { front: ['lungelong', 'halfsplit'], middle: ['frog', 'widestand', 'straddle'] }

/** Never a split first. On most days the places before it see to that; where something hurts and all of them rest, one minute of something easier comes before it. */
function warmed(items: PlayItem[], c: Context): PlayItem[] {
  const hero = c.session.hero, first = items[0]
  if (first?.track !== hero || (first.ex.id !== 'machine' && !TRACKS[hero].levels.some((x) => x.ex === first.ex.id))) return items
  const ex = WARM[hero]?.map((id) => ({ id, x: pick(id, c)?.ex })).find(({ id, x }) => x?.id === id)?.x
  if (!ex) return items
  const seconds = round(ex.sides ? 45 : 60, ex)
  return [...sidesOf(ex, c.s).map((side, k): PlayItem => ({ ex, track: hero, slot: first.slot, side, set: 0, seconds, move: k ? 0 : 15, ready: readyFor(ex, k ? 'same' : 'next', c.s.pace), beats: deeper(ex, seconds), prep: true })), ...items]
}

/** `from`: the places before that one are over already, and do not count when the same exercise would come twice. `only`: this session, whichever is next. */
export function plan(state: State, now = new Date(), short = false, from = 0, only?: Session): Plan {
  const c = contextOf(state, now, short, only)
  const { s, session } = c
  const raw = () => {
    if (c.place === 'bed') return bedItems(c)
    return warmed(session.slots.flatMap((slot, index) => {
      // the back of the front leg is what stops the split: one more set for it, right before the hips
      // and when the inner thighs are what stops the other one, the half frog right after the frog. They come back for it, too, when their place is over
      const what = extra(s, c), more = (slot.track === 'half' && what === 'back') || (slot.track === 'frog' && what === 'inner') ? TRACKS[slot.track].more : undefined, over = !short && gone(s, slot)
      if (!joins(s, slot.track) || (short && !slot.short) || (over && !more)) return []
      if (slot.track === 'half' && GIVES[session.id].slice(0, c.plain).includes('half') && what !== 'back') return []
      const items = over ? [] : itemsFor(slot, index, c)
      if (more) {
        const it = pick(more, c)
        if (it) items.push(...sidesOf(it.ex, s).map((side, k): PlayItem => ({ ex: it.ex, track: slot.track, slot: index, side, set: 9, seconds: 60, move: k ? 0 : 15, ready: readyFor(it.ex, k ? 'same' : 'next', s.pace), beats: deeper(it.ex, 60), prep: true })))
      }
      return items
    }), c)
  }
  const build = () => {
    // one preparation is enough for two exercises that need the same one
    const had = new Set<string>()
    const one = raw().filter((x) => { if (!x.ex.why || !x.prep) return true; const dup = had.has(x.ex.id); had.add(x.ex.id); return !dup })
    // two exercises that rest can have the same one in their place, or one that is in the session anyway: it comes once, where it gets the most time
    const time = new Map<string, number>(), key = (x: PlayItem) => `${x.ex.id} ${x.slot}`
    for (const x of one) time.set(key(x), (time.get(key(x)) ?? 0) + x.seconds)
    const most = (x: PlayItem) => one.every((y) => y.ex.id !== x.ex.id || y.slot === x.slot || y.slot < from || time.get(key(y))! < time.get(key(x))! || (time.get(key(y)) === time.get(key(x)) && y.slot > x.slot))
    const all = c.hurt.length ? one.filter(most) : one
    // after the tap on Start the phone has to be put down first
    return all.map((x, n) => (n ? x : { ...x, ready: firstReady(x.ready, s.pace) }))
  }
  let items = build()
  const most = longest(s, session.hero, c.today)
  while (minutesOf(items) > most && c.plain < GIVES[session.id].length + 2) { c.plain++; items = build() }
  // so much hurts that nothing of it is left: a minute each of what hurts nowhere
  if (!items.length && c.hurt.length) items = CALM.flatMap(([id, track], slot): PlayItem[] => {
    const ex = pick(id, c)?.ex
    return ex?.id !== id ? [] : sidesOf(ex, s).map((side, k) => ({ ex, track, slot, side, set: 0, seconds: 60, move: k ? 0 : 15, ready: readyFor(ex, k ? 'same' : 'next', s.pace), beats: deeper(ex, 60), prep: true }))
  }).map((x, n) => (n ? x : { ...x, ready: firstReady(x.ready, s.pace) }))
  if (measured(c)) items = checks(items, session.hero, { hips: c.done < HIPS || c.done % 3 === 0, reach: session.id === 'A' && reachDue(s, c.today), lighter: ![undefined, 'pinch'].includes(helps(s, session.hero, c.today)) })
  const needs = [...new Set(items.map((i) => i.ex.need).filter((x): x is Need => !!x && x !== 'wall'))]
  return { session, items, minutes: minutesOf(items), place: c.place, short, needs, asks: asksOf(items, c), ...(c.light ? { light: true } : {}), ...(c.sore ? { sore: true, ...(s.soreAt?.length ? { soreAt: s.soreAt } : {}) } : {}), ...(c.hurt.length ? { hurt: c.hurt[0] } : {}), ...(c.swapped ? { early: true } : {}) }
}

/** On a day like any other the split is asked how low it got. */
const measured = (c: Context) => !c.short && !c.light && !holds(c.s, c.session.hero, c.pains) && c.place !== 'bed' && !softer(exerciseOf(c.s, c.session.hero), c)

/** Shortly before the end of the last hold of the split, on each side: feel with the hand how low one is. Afterwards nobody would know. */
export const HOWLOW = 'Hand under your pelvis: how low?'
/** With a leg on towels both hands carry: then a look has to do. */
export const LOOKLOW = 'Look down: how low is your pelvis?'
/** Is it asked in this one? */
export const asksLow = (i: PlayItem) => i.beats.some((b) => b.text === HOWLOW || b.text === LOOKLOW)
/** While a split stands still, the last seconds of the hold before that one: the legs learn to hold what the hands held. */
export const LIGHTER = 'Lighter hands, your legs hold you'
const CHECK = 20
/** One hold earlier, while there is still one to put it right in: turned hips make a front split look lower than it is. In the first sessions every time, later every third one. */
export const SQUARED = 'Touch your hip bones: both facing forward?'
const HIPS = 6
/** Once a week, near the end of the round back, sitting, always in the same position: how close one gets. Sitting one hand is free for it, with the arms under the knees none is. */
export const CLOSE = 'Hand between mouth and pelvis: how close?'
const WEEK = 7
export const reachDue = (s: State, today: string) => { const last = s.log.findLast((e) => e.reach && e.d <= today); return !last || daysBetween(last.d, today) >= WEEK }
export function checks(items: PlayItem[], hero: string, { hips, reach, lighter }: { hips?: boolean; reach?: boolean; lighter?: boolean } = {}) {
  // with a leg on towels both hands carry: there nobody lets go to feel for the hips
  const real = (i: PlayItem) => i.track === hero && !i.prep && !i.standIn, up = (i: PlayItem) => TRACKS[hero].levels.some((l) => l.grow && l.ex === i.ex.id), sits = reach ? items.findLastIndex((i) => i.ex.id === 'roundsit') : -1
  const near = (x: PlayItem, text: string) => { const at = x.seconds - CHECK; return at < 10 ? x : { ...x, beats: [...x.beats.filter((b) => b.at < at - 9), { at, text, sound: 'deeper' as const }] } }
  return items.map((x, n) => {
    if (n === sits) return near(x, CLOSE)
    if (!real(x)) return x
    const mine = items.flatMap((i, k) => (real(i) && i.side === x.side ? [k] : [])), last = mine.at(-1) === n
    let y = x
    if (lighter && !last && n === mine.at(-2)) y = near(y, LIGHTER)
    if (hips && hero === 'front' && !up(x) && n === (mine.at(-2) ?? n)) {
      // in the first round only once she stays; never into a press
      const at = x.move ? x.move + 12 : 6
      if (!y.beats.some((b) => (b.sound !== 'deeper' || b.text === LIGHTER) && b.at > at - 12 && b.at < at + 9)) y = { ...y, beats: [...y.beats.filter((b) => b.at < at - 9 || b.at > at + 9), { at, text: SQUARED, sound: 'deeper' as const }].sort((a, b) => a.at - b.at) }
    }
    return last ? near(y, up(x) ? LOOKLOW : HOWLOW) : y
  })
}

/** Save a finished session. `did` are the ladders that were really worked on (not skipped), `eased` the ones made easier, `own` those of them that were on their own step, `been` the exercises one was in. */
export function finish(state: State, p: Plan, did: Set<string>, now = new Date(), o: { minutes?: number; answers?: Answer[]; eased?: string[]; chose?: string[]; hurt?: boolean; part?: boolean; own?: Set<string>; been?: Set<string> } = {}): State {
  const today = dayKey(now)
  let s = settle(state, today)
  const eased = o.eased ?? []
  const tracks = { ...s.tracks }
  const quiet = p.short || p.light || p.place === 'bed'
  // what was sore was only kept warm; the rest of the day counts like any other
  const soft = (id: string) => !!p.sore && (!p.soreAt || softer(exerciseOf(s, id), { sore: true, s: { ...s, soreAt: p.soreAt } } as Context))
  for (const id of did) {
    // taken out while this session waited: it stays out
    if (!tracks[id] && TRACKS[id].extra) continue
    const t = tracks[id] ?? { lv: 0, n: 0, since: today }
    const real = p.items.some((i) => i.track === id && !i.standIn && !i.prep) && (!o.own || o.own.has(id)) && !eased.includes(id) && !o.chose?.includes(id)
    tracks[id] = quiet || soft(id) || !real ? t : { ...t, n: t.n + 1 }
  }
  const seen = [...new Set([...s.seen, ...p.items.filter((i) => did.has(i.track) && (!o.been || o.been.has(i.ex.id))).map((i) => i.ex.id)])]
  const flags = { ...(p.short ? { short: true } : {}), ...(o.part ? { part: true } : {}), ...(p.place === 'bed' ? { bed: true } : {}), ...(p.light ? { light: true } : {}), ...(soft(p.session.hero) ? { sore: true } : {}), ...(o.hurt || (p.hurt && holds(s, p.session.hero)) ? { hurt: true } : {}), ...(eased.length ? { eased } : {}), ...(p.early ? { am: true } : {}) }
  s = { ...s, tracks, seen, log: [...s.log, { d: today, s: p.session.id, m: o.minutes ?? p.minutes, ...flags }] }
  for (const a of o.answers ?? []) s = reply(s, a.q, a.yes, today)
  return s
}

// ── the ladders ──────────────────────────────────────────────────────────────

export const open = (s: State, track: string, lv: number) =>
  (TRACKS[track].levels[lv]?.needs ?? []).every(([t, min]) => levelOf(s, t) >= min)

/** A ladder joins when its first picture has what it needs from the others, and one that serves no goal only when somebody adds it. Once trained, it stays. */
export const joins = (s: State, track: string) => !!s.tracks[track] || (!TRACKS[track].extra && open(s, track, 0))

/** Is this ladder part of the sessions now? */
export const trains = (s: State, track: string) =>
  joins(s, track) && SESSIONS.some((x) => x.slots.some((y) => y.track === track && !gone(s, y)))

/** The next rung that can be reached: what somebody said no to is left out. */
export function nextRung(s: State, track: string): number | undefined {
  const { levels } = TRACKS[track]
  if (levelOf(s, track) === end(track)) return rungOf(s, track) < end(track) + past(track) ? rungOf(s, track) + 1 : undefined
  let lv = levelOf(s, track) + 1
  while (levels[lv]?.choice && s.told.includes(`no:${track}`)) lv++
  return levels[lv] ? lv : undefined
}

/** What the next question about a ladder is, whenever it comes. */
export function question(s: State, track: string): Question | undefined {
  const { levels } = TRACKS[track]
  const level = levels[levelOf(s, track)]
  const to = nextRung(s, track)
  const q = { track, now: level.ex, ready: level.ready }
  if (to === undefined || !open(s, track, Math.min(to, end(track)))) return undefined
  if (to > end(track)) return { ...q, kind: 'higher' }
  return { ...q, kind: levels[to].choice ? 'choice' : 'next', next: levels[to].ex }
}

/** After something hurt there: no presses, and not higher, before those weeks are over. */
const calmed = (s: State, id: string, today: string) => !!s.calm && today < s.calm.until && s.calm.tracks.includes(id)

/** Which goal a ladder leads to or helps with: the first ones are the most important. */
const rank = (id: string) => { const n = GOALS.findIndex((g) => g.way.includes(id) || g.help.includes(id)); return n < 0 ? GOALS.length : n }

/** Two questions at most after a session: the split first, then the ladders that have waited longest, and among those the ones of the more important goal. */
function asksOf(items: PlayItem[], c: Context): Question[] {
  const { s, session } = c
  // the same session once more on one day asks nothing: a step wants two different days
  if (s.log.some((e) => e.d === c.today && e.s === session.id)) return []
  if (c.short || c.light || (c.sore && !s.soreAt?.length) || strict(c.pains) || c.place === 'bed') return []
  const late = (id: string) => at(s, id).n + 1 - (at(s, id).ask ?? TRACKS[id].levels[levelOf(s, id)].ask ?? ASK)
  const real = [...new Set(items.filter((i) => !i.standIn && !i.prep && !softer(i.ex, c) && i.ex.id !== TRACKS[i.track].levels[levelOf(s, i.track)].easy).map((i) => i.track))]
  const eased = real.find((id) => {
    const { kept, since } = at(s, id)
    const mine = full(s, session).filter((e) => e.d > (kept ?? since ?? '')).slice(-3)
    return levelOf(s, id) > 0 && mine.length === 3 && mine.every((e) => e.eased?.includes(id) || (id === session.hero && tooHigh(s, id, e.low)))
  })
  const back = (id: string): Question => ({ kind: 'back', track: id, now: TRACKS[id].levels[levelOf(s, id)].ex, next: TRACKS[id].levels[levelOf(s, id) - 1].ex, ready: at(s, id).lv && id === session.hero && full(s, session).at(-1)?.low ? 'Three times in a row you were higher than this step.' : 'You made it easier three times in a row.' })
  const first = (id: string) => Number(id === session.hero)
  // a split is asked how low it got, and that says when it goes on. Only its first step has a sign of its own
  const due = real.filter((id) => id !== eased && !(id === session.hero && levelOf(s, id) > 0) && late(id) >= 0 && !calmed(s, id, c.today) && question(s, id)).sort((a, b) => first(b) - first(a) || late(b) - late(a) || rank(a) - rank(b))
  const asks = [...(eased ? [back(eased)] : []), ...due.map((id) => question(s, id)!)].slice(0, MANY)
  return asks.sort((a, b) => first(b.track) - first(a.track))
}

export function reply(s: State, q: Question, yes: boolean, today: string): State {
  const t = at(s, q.track)
  const level = TRACKS[q.track].levels[levelOf(s, q.track)]
  const put = (x: TrackState): State => ({ ...s, tracks: { ...s.tracks, [q.track]: x } })
  if (q.kind === 'back') return yes ? setLevel(s, q.track, rungOf(s, q.track) - 1, today) : put({ ...t, kept: today })
  if (!yes) {
    if (q.kind === 'choice') return { ...put({ ...t, ask: t.n + 1 }), told: [...s.told, `no:${q.track}`] }
    // the splits ask every second time. Everything else asks less often the longer it takes, or there would be two questions on every single day: "Too easy" is always there
    return put({ ...t, no: (t.no ?? 0) + 1, ask: t.n + (level.again ?? AGAIN) + (SESSIONS.some((x) => x.hero === q.track) ? 0 : Math.min(t.no ?? 0, 2)) })
  }
  return setLevel(s, q.track, nextRung(s, q.track) ?? rungOf(s, q.track), today)
}

/** Move to another picture. */
export function setLevel(s: State, track: string, lv: number, today = dayKey()): State {
  const to = Math.max(Math.min(lv, end(track) + past(track)), 0)
  const now = rungOf(s, track)
  // choosing the first picture of a ladder that has not joined yet brings it in
  if (to === now && s.tracks[track]) return s
  const best = Math.max(at(s, track).best ?? 0, now)
  return { ...s, tracks: { ...s.tracks, [track]: to < best ? again(to, best, today) : { lv: to, n: 0, since: today } } }
}

/** Take a ladder that was chosen by hand out again. */
export function takeOut(s: State, track: string): State {
  const { [track]: _, ...tracks } = s.tracks
  return open(s, track, 0) && !TRACKS[track].extra ? s : { ...s, tracks }
}

// ── in the middle of a session ───────────────────────────────────────────────

/** The session that runs, as it is in the program now. */
const running = (p: Plan) => SESSIONS.find((x) => x.id === p.session.id)

/** A change on the way makes no session longer than any may be: the last extra round of what matters least goes, the one of the split comes last. */
export function fitted(items: PlayItem[], n: number, hero: string, most = MOST[hero]): PlayItem[] {
  let all = items
  while (minutesOf(all) > most) {
    const here = all[n], can = all.filter((x, k) => k > n && !(x.slot === here.slot && x.set === here.set) && all.some((y) => y.slot === x.slot && y.ex.id === x.ex.id && y.set < x.set))
    const out = can.findLast((x) => x.track !== hero) ?? can.at(-1)
    if (!out) break
    all = all.filter((x, k) => k <= n || x.slot !== out.slot || x.set !== out.set || x.ex.id !== out.ex.id)
  }
  return all
}

/** Seconds the rest takes about when it has to be shorter from here on, and how much more it may be. */
const FEW = 300, OVER = 30
/** Seconds of work before a split that comes cold otherwise. */
const WARMUP = 120
/** "Only five more minutes": the split stays, at least its last hold on each side, warm like always. Then the round back, then the other holds of the split, then what comes next. `most`: the seconds that were left of it, when it was made short before. */
export function shortened(state: State, p: Plan, run: Run, most = FEW + OVER): PlayItem[] {
  const { items, n } = run, { hero } = p.session, split = (i: PlayItem) => i.track === hero && !i.prep
  // both sides of one round belong together; what is there for one side only is not needed now
  const pair = (a: PlayItem | undefined, b: PlayItem) => !!a && a.side !== undefined && b.side !== undefined && a.side !== b.side && a.ex.id === b.ex.id && a.set === b.set
  const groups: { from: number; all: PlayItem[] }[] = []
  for (let k = n; k < items.length; k++) { const i = items[k], g = groups.at(-1), was = g?.all.at(-1); if (i.stiff && k > n) continue; if (g && was && g.all.length < 2 && pair(was, i) && was.slot === i.slot) g.all.push(i); else groups.push({ from: k, all: [i] }) }
  const kept = new Set<(typeof groups)[number]>(), done = Object.values(run.work).reduce((a, b) => a + b, 0), before = items.slice(0, n)
  const made = (set = kept) => {
    const list = groups.filter((g) => set.has(g)).flatMap((g) => g.all)
    return list.map((i, k): PlayItem => {
      const was = k ? list[k - 1] : before.at(-1)
      if (i === items[n] || was?.ex.id === i.ex.id) return i
      // it follows something else than before: time to get there, and nobody goes into it without moving first
      const cold = !i.move && !i.ex.still && !i.ex.tempo && !before.some((x) => x.ex.id === i.ex.id) && !list.slice(0, k).some((x) => x.ex.id === i.ex.id)
      return { ...i, ready: Math.max(i.ready, readyFor(i.ex, 'next', state.pace)), ...(cold && !i.beats.some((b) => b.at < 14) ? { move: 10 } : {}) }
    })
  }
  const add = (g: (typeof groups)[number] | undefined, must = false) => { if (g && !kept.has(g) && (must || secondsOf(made(new Set([...kept, g]))) <= Math.min(most, FEW + OVER))) kept.add(g) }
  // what one is in is done to its end, the other side, too
  const here = items[n], last = before.at(-1)
  if (run.phase === 'work' || pair(last, here)) add(groups[0], true)
  const holds = groups.filter((g) => split(g.all[0]))
  if (holds.length) {
    add(holds.at(-1), true)
    if (!before.some(split)) {
      const first = groups.indexOf(holds[0]), long = (g: (typeof groups)[number]) => g.all.reduce((a, i) => a + i.seconds, 0)
      for (let k = first - 1, warm = done + (k > 0 && kept.has(groups[0]) ? long(groups[0]) - (run.phase === 'work' ? run.t : 0) : 0); k >= 0 && warm < WARMUP * 2; k--) { add(groups[k], warm < WARMUP); if (k && kept.has(groups[k])) warm += long(groups[k]) }
    }
  }
  add(groups.find((g) => g.all[0].track === 'round'))
  for (const g of holds.toReversed()) add(g)
  for (const g of groups) if (!groups.slice(groups.indexOf(g)).some((x) => split(x.all[0]))) add(g)
  return [...before, ...made()]
}

/** The rest of the session once more, after something changed: not here, another way at home, it hurts.
    `whole`: also what had gone out of it before this hold, everything after the last one that was done. */
export function rebuilt(state: State, p: Plan, n: number, now: Date, whole = false): PlayItem[] {
  const here = whole ? p.items.slice(0, n).findLast((i) => Number.isInteger(i.slot)) ?? { slot: 0, set: 0 } : p.items[n]
  // what was held already stays done: the first side, and the rounds before a warm-up that came in between
  const before = p.items.slice(0, n), key = (i: PlayItem) => `${i.slot} ${i.ex.id} ${i.side} ${i.set} ${!!i.prep} ${!!i.stiff}`, had = new Map<string, number>()
  for (const i of before) had.set(key(i), (had.get(key(i)) ?? 0) + 1)
  const items = plan(state, now, p.short, here.slot, running(p)).items.filter((i) => {
    if (i.slot < here.slot || (i.slot === here.slot && i.set < here.set)) return false
    const k = key(i), n = had.get(k) ?? 0
    if (n) had.set(k, n - 1)
    return !n
  })
  return [...before, ...items]
}

/** For today only: from here on, this exercise goes on with an easier picture, or softer where there is none.
    `alone`: it asks for a helper and nobody is there. Then only one that needs nobody will do, however far down it is, and without any it is left out. */
export function easier(state: State, p: Plan, n: number, now: Date, alone = false): PlayItem[] {
  const here = p.items[n]
  const c = contextOf(state, now, p.short, running(p))
  const track = TRACKS[here.track]
  const lv = levelOf(c.s, here.track)
  const level = track.levels[lv]
  const mine = here.ex.id === level.ex || Object.values(EX[level.ex].home ?? {}).includes(here.ex.id)
  // the low one of the days between goes down to the flat one, like the high one itself
  const between = !!here.standIn && here.ex.id === level.quiet?.ex
  // down the ladder: not to one that is as deep itself, and to one with a helper only from another one
  const under = [(rungOf(c.s, here.track) === lv && level.low) || level.rest, ...track.levels.slice(0, lv).map((x) => x.ex).reverse()].filter((x) => x !== undefined), rung = (x: string) => track.levels.find((l) => l.ex === x)
  const id = alone ? under.find((x) => { const q = pick(x, c); return q && !q.ex.helper }) : p.place === 'bed' || here.prep || (!between && (here.standIn || !mine)) ? undefined : under.find((x) => !rung(x)?.rest && (here.ex.helper || !EX[x].helper))
  const it = id ? pick(id, c) : null
  // a hold with a time of its own keeps it
  const own = id ? rung(id)?.grow : undefined
  // the stiffer side once more is left out then
  const rest = p.items.slice(n).filter((i, k) => i.slot === here.slot && (it || !alone || i.ex.id !== here.ex.id) && (!i.stiff || !k))
  const calm = (i: PlayItem): PlayItem => ({ ...i, beats: i.ex.back ? reps(i.ex, i.seconds) : i.soft ? [] : deeper(i.ex, i.seconds, !!i.feet) })
  const changed: PlayItem[] = []
  if (!it || it.ex.id === here.ex.id) for (const i of rest) changed.push(calm(i.ex.id === here.ex.id ? { ...i, helper: undefined, soft: true, ex: { ...i.ex, how: i.ex.ease ?? 'Come higher, softer', hold: i.ex.back ? i.ex.hold : 'Higher and softer' } } : i))
  else for (const i of rest) {
    if (i.ex.id !== here.ex.id) { changed.push(calm(i)); continue }
    const { ex } = it, time = (s: number) => round(own ? growth(own, 9) : s, ex)
    const base = { ...i, ex, standIn: true, fresh: false, move: 0, feet: undefined, helper: undefined }
    if (!!ex.sides === !!i.ex.sides) changed.push(calm({ ...base, seconds: time(Math.max(i.seconds, level.grow ? 45 : 0)) }))
    // both sides at once: one hold for the two. One side at a time: they share the time
    else if (!ex.sides) { if (!changed.some((x) => x.ex.id === ex.id && x.set === i.set)) changed.push(calm({ ...base, side: undefined, seconds: time(Math.max(45, i.seconds * 2)) })) }
    else for (const side of [0, 1] as const) changed.push(calm({ ...base, side, seconds: time(Math.max(20, i.seconds / 2)) }))
  }
  if (changed[0]) changed[0] = { ...changed[0], ready: readyFor(changed[0].ex, 'next', state.pace) }
  return [...p.items.slice(0, n), ...changed, ...p.items.slice(n).filter((i) => i.slot !== here.slot)]
}

/** "Too easy": the question of this ladder now instead of on its day. The sign decides, not the calendar. */
export function tooEasy(state: State, p: Plan, n: number, now: Date): Question | undefined {
  const here = p.items[n], today = dayKey(now), s = settle(state, today), id = here.track
  if (p.short || p.light || p.place === 'bed' || strict(pains(s)) || here.prep || here.standIn || here.soft || calmed(s, id, today)) return undefined
  if (p.sore && softer(here.ex, { sore: true, s: { ...s, soreAt: p.soreAt } } as Context)) return undefined
  // where this day always keeps the same picture a yes would change nothing today: the other day asks
  const most = p.session.slots[here.slot]?.most
  const levels = TRACKS[id].levels, lv = levelOf(s, id)
  if (most !== undefined && (lv >= most || [levels[lv].easy, levels[lv + 1]?.easy].includes(here.ex.id))) return undefined
  const q = sooner(s, id)
  // nor where the same thing stands in for the next one, too: right after getting up, or without what it needs
  return q?.next && pick(q.next, contextOf(state, now, p.short, running(p)))?.ex.id === here.ex.id ? undefined : q
}

/** The question about the next picture, where it may come before its day. */
export function sooner(s: State, id: string): Question | undefined {
  const q = question(s, id)
  return q && q.kind !== 'choice' ? q : undefined
}

/** The first step with a leg up. */
const UP = STEP.flat
/** The step a split stands on when it got so low: from any one straight to the one that looks like it. With a leg up only a flat one goes on, one towel each time. */
function stands(s: State, track: string, low: Low, today: string): number {
  const now = rungOf(s, track)
  if (calmed(s, track, today)) return now
  // "Too easy" has brought one up already today: the next towel comes on another day
  return now < UP ? Math.max(now, STEP[low]) : low === 'flat' && at(s, track).since !== today ? nextRung(s, track) ?? now : now
}
/** Higher than she is on this step. With a leg up a fist is still fine: the towel lifts the pelvis, too. */
export const tooHigh = (s: State, track: string, low?: Low) => { const now = rungOf(s, track); return !!low && STEP[low] < (now < UP ? now : UP - 1) }

/** How low the split of the day got, said right after it: that decides the step, not the calendar. `stay`: the new step was not wanted.
    `turned`: the hips were not square, and a step counts only with square ones. */
export function lowered(s: State, id: string, low: Low, today: string, stay = false, turned = false): State {
  const last = s.log.length - 1, up = liftOn(id, rungOf(s, id)), to = stands(s, id, low, today)
  const noted: State = { ...s, log: s.log.map((e, i) => (i === last ? { ...e, low, ...(up ? { up } : {}), ...(turned ? { turned } : {}) } : e)) }
  if (!stay && !turned && to > rungOf(s, id)) return setLevel(noted, id, to, today)
  const t = at(s, id)
  return { ...noted, tracks: { ...s.tracks, [id]: { ...t, no: (t.no ?? 0) + 1 } } }
}

/** And after a yes: from here on the next picture. What was just too easy does not come once more to get ready for it. */
export function higher(state: State, p: Plan, n: number, now: Date): { state: State; items: PlayItem[] } {
  const here = p.items[n], today = dayKey(now), s = settle(state, today)
  const up = setLevel(s, here.track, nextRung(s, here.track) ?? rungOf(s, here.track), today)
  const items = rebuilt(up, p, n, now).filter((i, k) => k < n || i.slot !== here.slot || !i.prep || i.ex.id !== here.ex.id)
  // nobody goes into it cold
  const set = items[n]?.slot === here.slot && !here.set ? items[n].set : -1
  return { state: up, items: items.map((i, k) => (k >= n && i.slot === here.slot && i.set === set && !i.move && !i.ex.still ? { ...i, move: 15 } : i)) }
}

/** Something is not here today: what needs it is swapped or left out, only for today. */
export const without = (s: State, need: Need, today: string): State =>
  ({ ...s, missing: { d: today, needs: [...new Set([...missingOf(s, today), need])] } })
/** It is here after all. */
export const found = (s: State, need: Need, today: string): State => ({ ...s, missing: { d: today, needs: missingOf(s, today).filter((x) => x !== need) } })
export const missingOf = (s: State, today: string): Need[] => (s.missing?.d === today ? s.missing.needs : [])

// ── something hurts ──────────────────────────────────────────────────────────

/** Everything that rests now, the one told last first. */
export const pains = (s: State): Hurt[] => (s.hurt ? [s.hurt, ...(s.others ?? [])] : [])
const withPains = (s: State, [hurt, ...others]: Hurt[]): State => {
  const { hurt: _, others: __, ...rest } = s
  return hurt ? { ...rest, hurt, ...(others.length ? { others } : {}) } : rest
}

/** A second place does not end the rest of the first one. `kind`: a dull ache, something sudden, or a nerve that tingles. */
export const hurts = (s: State, spot: Spot, today: string, kind: Pain = false, during: string[] = []): State => {
  const twice = s.healed?.some((x) => x.spot === spot && daysBetween(x.d, today) < TWICE.within)
  const until = addDays(today, kind === true ? LONGREST : twice ? TWICE.rest : MUSCLES.includes(spot) && !kind ? ACHE : REST), was = pains(s).find((x) => x.spot === spot), old = was?.until ?? ''
  const not = [...new Set([...(was?.not ?? []), ...during])]
  // it rested already: a wrong tap today leads back to that, and not to nothing
  const { before: first, ...own } = was ?? {}, before = was && was.from !== today ? own as Hurt : first
  return withPains(s, [{ ...(before ? { before } : {}), spot, from: today, until: old > until ? old : until, ...(twice || was?.again ? { again: true as const } : {}), ...(not.length ? { not } : {}) }, ...pains(s).filter((x) => x.spot !== spot)])
}

/** The place to ask about: the one whose rest ended first. */
export const askQuiet = (s: State, today: string): Hurt | undefined => pains(s).filter((x) => today >= x.until).sort((a, b) => a.until.localeCompare(b.until))[0]
/** Is it time to ask whether it is quiet again? */
export const asksQuiet = (s: State, today: string) => !!askQuiet(s, today)

/** Quiet: back in, one picture lower and a week without presses. A sit bone needs two quiet weeks and starts two lower.
    A muscle that only ached for a day or two goes on where it was. */
export function quiet(s: State, yes: boolean, today: string, which?: Spot): State {
  const all = pains(s), it = all.find((x) => x.spot === which) ?? askQuiet(s, today) ?? s.hurt
  if (!it) return s
  const { spot } = it, longer = (n: number, days = REST) => withPains(s, all.map((x) => (x === it ? { ...x, until: addDays(today, days), yes: n } : x)))
  const ached = MUSCLES.includes(spot) && !it.again && daysBetween(it.from, it.until) <= BRIEF
  if (!yes) return longer(0, ached && daysBetween(it.from, today) < BRIEF ? ACHE : REST)
  if (spot === 'sitbone' && !it.yes) return longer(1)
  const mine = Object.keys(s.tracks).filter((k) => restsFor([it], TRACKS[k].levels[levelOf(s, k)].ex))
  const tracks = ached ? s.tracks : { ...s.tracks, ...Object.fromEntries(mine.map((k) => [k, lower(s, k, spot === 'sitbone' ? 2 : 1, today)])) }
  // after a sit bone the front split never comes back past flat
  if (spot === 'sitbone' && tracks.front && tracks.front.lv > FLAT) tracks.front = { ...tracks.front, lv: FLAT }
  const until = addDays(today, spot === 'sitbone' ? 14 : ached ? BRIEF : 7), old = s.calm && today < s.calm.until ? s.calm : undefined
  const healed = ached ? s.healed ?? [] : [...(s.healed ?? []).filter((x) => x.spot !== spot), { spot, d: today }]
  return grounded({ ...withPains(s, all.filter((x) => x !== it)), ...(healed.length ? { healed } : {}), tracks, calm: { until: old && old.until > until ? old.until : until, tracks: [...new Set([...(old?.tracks ?? []), ...mine])] } })
}

/** It was a wrong tap: as if nothing had been said. */
export const notHurt = (s: State, spot = s.hurt?.spot): State => withPains(s, pains(s).flatMap((x) => (x.spot !== spot ? [x] : x.before ? [x.before] : [])))

// ── a split that does not move ───────────────────────────────────────────────

/** The split to ask about: no new picture for eight weeks and the last two answers were "not yet". Only the one that comes next, because that one is on the page. */
export function stalls(s: State, today: string): string | undefined {
  if (s.stall && daysBetween(s.stall.from, today) < (['front', 'back', 'inner'].includes(s.stall.what ?? '') ? STALL.lasts : STALL.again)) return undefined
  const id = nextSession(s).hero, t = s.tracks[id]
  return t && (t.no ?? 0) >= 2 && t.since && daysBetween(t.since, today) >= STALL.after && nextRung(s, id) !== undefined ? id : undefined
}

export const stalled = (s: State, track: string, what: NonNullable<State['stall']>['what'], today: string): State => ({ ...s, stall: { track, what, from: today } })

/** Which side is behind: asked after a front split day once the hips have learned to stay square. */
export const asksSide = (s: State, today: string) => !s.stiff || daysBetween(s.stiff.from, today) >= (s.stiff.side === undefined ? STIFF.again : STIFF.lasts)
export const stiffer = (s: State, side: 0 | 1 | undefined, today: string): State => ({ ...s, stiff: { ...(side === undefined ? {} : { side }), from: today } })

// ── small things the screens ask for ─────────────────────────────────────────

/** Different days with training. */
export const daysTrained = (s: State) => new Set(s.log.map((e) => e.d)).size

/** How much of the last step is behind one. Past flat it is the height that grows, one towel at a time: the first of them is not the end of the way. */
export function lastPart(s: State, goal: string): number {
  const high = TRACKS[goal]?.levels.at(-1)?.higher
  return high ? Math.max(rungOf(s, goal) - TRACKS[goal].levels.length + 2, 0) / high.marks.length : 0
}

/** How far a goal is: pictures reached of all pictures. The first one counts only once it was trained. */
export function wayOf(s: State, goal: string): [number, number] {
  const mine = GOALS.find((g) => g.id === goal)!.way
  const sum = (f: (k: string) => number) => mine.reduce((n, k) => n + f(k), 0)
  return [sum((k) => (s.tracks[k] && (levelOf(s, k) || s.tracks[k].n) ? levelOf(s, k) + 1 : 0)), sum((k) => TRACKS[k].levels.length)]
}

export type Piece = 'ok' | 'now' | 'far'
/** The same, piece by piece, one ladder after the other: what is behind one, where one is, and what is still to come. A ladder that is over is all behind one. */
export function piecesOf(s: State, goal: string): Piece[] {
  const { way } = GOALS.find((g) => g.id === goal)!, begun = (k: string) => !!s.tracks[k] && (levelOf(s, k) > 0 || s.tracks[k].n > 0), none = !way.some(begun)
  return way.flatMap((k, i) => { const at = begun(k) ? levelOf(s, k) + (trains(s, k) ? 0 : 1) : none && !i ? 0 : -1; return TRACKS[k].levels.map((_, n): Piece => (n < at ? 'ok' : n === at ? 'now' : 'far')) })
}
