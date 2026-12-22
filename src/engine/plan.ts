import { dayKey, daysBetween, isMorning } from '@/lib/day'
import { EX } from './exercises'
import { SESSIONS, TRACKS } from './program'
import type { Beat, Exercise, Place, PlayItem, Session, Slot, State, TrackState } from './types'

export interface Plan {
  session: Session
  items: PlayItem[]
  minutes: number
  short: boolean
  /** the first session after a break: one set of everything, nothing new */
  easy?: boolean
}

/** seconds to get into position */
const READY = { fresh: 30, next: 12, change: 8 }
/** sessions on a picture before the hold grows */
const STEP = 3
/** sessions on a picture before the next one is offered, and before it is offered again after a "not yet" */
const ASK = 8
const ASK_AGAIN = 4
/** A main stretch that stalls (three "not yet" in a row) gets one more set for five more questions, about six weeks. Then a normal month. */
const STUCK = 3
/** Minutes. No session gets longer: the small extra of the later months gives way first, then the extra set of a stretch that stalls. */
const MOST = 20
/** blankets that can still come on top of the first one when a split is past flat */
const MORE = 5
const stalls = (no = 0) => no % (STUCK + 5) >= STUCK

const at = (s: State, track: string): TrackState => s.tracks[track] ?? { lv: 0, n: 0 }
const end = (track: string) => TRACKS[track].levels.length - 1
const top = (track: string) => end(track) + (TRACKS[track].levels[end(track)].higher ? MORE : 0)
/** The rung on a ladder. Every rung past the last picture is one more blanket. */
export const rungOf = (s: State, track: string) => Math.min(at(s, track).lv, top(track))
export const isTop = (s: State, track: string) => rungOf(s, track) === top(track)
/** The picture on a ladder. */
export const levelOf = (s: State, track: string) => Math.min(at(s, track).lv, end(track))
/** What a ladder shows now. With more than one blanket the cue says how many. */
export function exerciseOf(s: State, track: string): Exercise {
  const { ex, higher } = TRACKS[track].levels[levelOf(s, track)]
  const more = rungOf(s, track) - levelOf(s, track)
  return higher && more ? { ...EX[ex], cue: higher.cue.replace('#', String(more + 1)) } : EX[ex]
}
/** In how many of the sessions a ladder comes: one that is trained every day needs as many days as the others, not half. */
const often = (track: string) => Math.max(1, SESSIONS.filter((x) => x.slots.some((y) => y.tracks.includes(track))).length)
/** which of its three hold times a ladder has reached */
const step = (track: string, n: number) => Math.min(Math.floor(n / (STEP * often(track))), 2)
/** Sessions until the next picture is offered. The deepest ones come only every second time and the turns between count
    half, so one and a half times the number means twice as many sessions. */
const wait = (track: string, lv: number) => ASK * often(track) * (TRACKS[track].levels[Math.min(lv, end(track))].rest ? 1.5 : 1)
/** A rung below one that was reached before: what was there already is offered after four sessions. */
const again = (track: string, lv: number, n: number, best: number): TrackState => ({ lv, n, ask: n + ASK_AGAIN * often(track), best })

/** The next session is the next one in the row. Days missed change nothing. */
export function nextSession(s: State): Session {
  const last = s.log.at(-1)
  return SESSIONS[last ? (SESSIONS.findIndex((x) => x.id === last.s) + 1) % SESSIONS.length : 0]
}

/** Which ladder a slot shows this time when several take turns, and how often that one has been here before. */
function turn(s: State, session: Session, slot: Slot) {
  const nth = s.log.filter((e) => e.s === session.id).length
  const row = slot.tracks
  const id = row[nth % row.length]
  const count = (list: string[]) => list.filter((x) => x === id).length
  return { id, times: Math.floor(nth / row.length) * count(row) + count(row.slice(0, nth % row.length)) }
}

/** "In bed" holds for the day it was chosen. */
export const placeOf = (s: State, today: string): Place => (s.bed === today ? 'bed' : 'floor')

/** Days without training between two dates. After a week of them the first day is a light one, and that is all:
    nothing was lost after 18 days. After two weeks the ladders start lower. */
const missed = (from: string, to: string) => daysBetween(from, to) - 1
const BREAK = 7
const LONG = 14

/** After a long break every ladder starts a little lower. */
export function settle(s: State, today: string): State {
  const last = s.log.at(-1)
  if (!last) return s
  const off = missed(s.back && s.back > last.d ? s.back : last.d, today)
  if (off < LONG) return s
  const month = off >= 2 * LONG
  const lower = (k: string, t: TrackState): TrackState => {
    const now = Math.min(t.lv, top(k))
    const lv = Math.max(now - (month ? 2 : 1), 0)
    const best = Math.max(t.best ?? 0, now)
    const n = month ? 0 : lv < now ? STEP * often(k) : Math.min(t.n, STEP * often(k))
    return lv < best ? again(k, lv, n, best) : { lv, n }
  }
  return grounded({ ...s, back: today, tracks: Object.fromEntries(Object.entries(s.tracks).map(([k, t]) => [k, lower(k, t)])) })
}

/** No ladder stands higher than what it needs from the others. One whose first picture needs more than there is waits again. */
function grounded(s: State): State {
  const k = Object.keys(s.tracks).find((id) => !open(s, id, levelOf(s, id)))
  if (!k) return s
  const { [k]: t, ...others } = s.tracks
  const lv = levelOf(s, k) - 1
  return grounded({ ...s, tracks: lv < 0 ? others : { ...others, [k]: again(k, lv, STEP * often(k), Math.max(t.best ?? 0, lv + 1)) } })
}

const round = (seconds: number, ex: Exercise) =>
  ex.tempo ? Math.max(1, Math.round(seconds / ex.tempo)) * ex.tempo : Math.round(seconds / 5) * 5

/** Every 30 seconds a little deeper: going deeper again and again beats staying at one depth. */
function deeper(ex: Exercise, seconds: number): Beat[] {
  const beats: Beat[] = []
  if (!ex.tempo && !ex.still) for (let t = 30; t <= seconds - 15; t += 30) beats.push({ at: t, text: 'Breathe out, a little deeper', sound: 'release' })
  return beats
}

/** Two presses of 10 seconds in the last 40 seconds of the hold, each followed by letting go and going deeper. */
function presses(ex: Exercise, seconds: number, move: number): Beat[] {
  // 45 seconds are too short for the slow in-and-out of a first set and for presses
  if (!ex.press || ex.tempo || seconds - 40 < move) return deeper(ex, seconds)
  const [press, release] = ex.press
  const t = seconds - 40
  return [
    { at: t, text: press, sound: 'press' }, { at: t + 10, text: release, sound: 'release' },
    { at: t + 20, text: press, sound: 'press' }, { at: t + 30, text: release, sound: 'release' },
  ]
}

interface Context { session: Session; now: Date; short: boolean; easy: boolean; /** no extra set today */ plain?: boolean }

/** Everything one slot asks for. */
export function itemsFor(s: State, slot: Slot, group: number, c: Context): PlayItem[] {
  const { id, times } = turn(s, c.session, slot)
  const track = TRACKS[id]
  const now = levelOf(s, id)
  // the short version is done cold, so it uses the picture before the current one, and never a deep one
  const level = track.levels[c.short ? Math.min(Math.max(now - 1, 0), track.cold ?? now) : now]
  // the deepest positions come only every second time, and not on the first day after a break
  const rests = !c.short && !!level.rest && (c.easy || (times + (track.shift ?? 0)) % 2 === 1)
  let ex = EX[rests ? level.rest! : level.ex]
  if (ex.bed && placeOf(s, dayKey(c.now)) === 'bed') {
    if (ex.bed === '-') return []
    ex = EX[ex.bed]
  }
  if (isMorning(c.now) && ex.am) ex = EX[ex.am]
  const standIn = ex.id !== track.levels[now].ex
  if (!standIn) ex = exerciseOf(s, id)

  const more = !c.plain && id === c.session.hero && stalls(at(s, id).no) ? 1 : 0
  let sets = c.short || c.easy ? 1 : ((standIn ? undefined : level.sets) ?? slot.sets) + more
  // a deep picture never comes cold: its first set is the easier one
  const opener = level.rest && !rests && !standIn && sets > 1 ? EX[level.rest] : undefined
  const grown = step(id, at(s, id).n)
  // an easier picture in the place of one with short holds is an old friend: it gets the normal time of the ladder,
  // or the longest of its own
  const normal = track.levels.find((x) => x.ex === level.rest)?.grow?.[2] ?? track.grow[Math.min(grown + 1, 2)]
  const usual = rests || (ex.id !== level.ex && level.grow) ? normal : (level.grow ?? track.grow)[grown]
  let seconds = c.short ? Math.min(slot.short!, usual * 1.5) : usual
  if (ex.sides && !EX[track.levels[0].ex].sides && !opener) {
    // one side at a time where the ladder usually works both: share the time between the sides
    const total = sets * seconds
    sets = Math.max(1, Math.floor((sets * 2) / 3))
    seconds = Math.max(20, total / (2 * sets))
  }
  seconds = round(seconds, ex)

  const items: PlayItem[] = []
  const add = (e: Exercise, side: PlayItem['side'], time: number, set: number, prep = false) => {
    const again = items.at(-1)?.ex.id === e.id
    const fresh = !again && !s.seen.includes(e.id)
    const ready = again ? READY.change : fresh ? READY.fresh : READY.next
    // every new area starts with slow in-and-out, so the first hold is never cold
    const move = e.tempo ? time : set > 0 || e.still ? 0 : time >= 60 ? 15 : 10
    // the short version is done cold: no presses there
    const beats = slot.press && !c.short && !c.easy ? presses(e, time, move) : deeper(e, time)
    items.push({ ex: e, track: id, side, ready, seconds: time, move, beats, group, set, fresh, standIn, prep })
  }
  // the side that goes first gets the colder stretch, so it changes every time this exercise comes
  const first = Math.floor(times / (level.rest ? 2 : 1)) % 2 ? 'right' : 'left'
  const sidesOf = (e: Exercise): PlayItem['side'][] => (e.sides ? [first, first === 'left' ? 'right' : 'left'] : [undefined])
  for (let k = 0; k < sets; k++) {
    if (opener && k === 0) { for (const side of sidesOf(opener)) add(opener, side, round(normal, opener), k, true); continue }
    // neck and wrists get ready right before they carry something
    if (level.prep && !c.short && !standIn && k === (opener ? 1 : 0)) add(EX[level.prep], undefined, round(30, EX[level.prep]), 0, true)
    for (const side of sidesOf(ex)) add(ex, side, seconds, k)
  }
  return items
}

export function plan(state: State, now = new Date(), short = false): Plan {
  const today = dayKey(now)
  const s = settle(state, today)
  const session = nextSession(s)
  const last = state.log.at(-1)
  const easy = !!last && missed(last.d, today) >= BREAK
  const done = s.log.filter((e) => e.s === session.id && !e.short).length
  const c: Context = { session, now, short, easy }
  const slots = session.slots.filter((x) => {
    const { id } = turn(s, session, x)
    // in bed there is no flat split to open the deeper one, so there it stays
    if (x.until && levelOf(s, x.until[0]) >= x.until[1] && placeOf(s, today) !== 'bed') return false
    return joins(s, id) && (short ? x.short : done >= (x.from ?? 0) || s.tracks[id])
  })
  const build = (list: Slot[], plain = false) => list.reduce<PlayItem[]>((items, slot, i) => {
    const group = items.at(-1)?.group ?? -1
    // the slot it belongs to may be missing in the short version
    const same = slot.joined && list[i - 1] === session.slots[session.slots.indexOf(slot) - 1]
    // one preparation is enough for two stretches that need the same one
    const had = (x: PlayItem) => EX[x.ex.id].why && items.some((y) => y.prep && y.ex === x.ex)
    return [...items, ...itemsFor(s, slot, same ? Math.max(group, 0) : group + 1, { ...c, plain }).filter((x) => !(x.prep && had(x)))]
  }, [])
  let items = build(slots)
  for (const plain of [false, true]) if (minutesOf(items) > MOST) items = build(slots.filter((x) => !x.from), plain)
  return { session, items, minutes: minutesOf(items), short, easy }
}

/** Is the session in bed a different one today? */
export function placesDiffer(s: State, now = new Date()) {
  const ids = (bed?: string) => plan({ ...s, bed }, now).items.map((i) => i.ex.id).join()
  return ids(dayKey(now)) !== ids()
}

export const minutesOf = (items: PlayItem[]) => Math.max(1, Math.round(items.reduce((t, i) => t + i.ready + i.seconds, 0) / 60))

/** Save a finished session. `did` are the ladders that were really worked on (not skipped). */
export function finish(state: State, p: Plan, did: Set<string>, now = new Date(), minutes = p.minutes): State {
  const today = dayKey(now)
  const s = settle(state, today)
  const tracks = { ...s.tracks }
  for (const id of did) {
    const t = at(s, id)
    const real = p.items.some((i) => i.track === id && !i.standIn)
    tracks[id] = p.short || p.easy ? t : { ...t, n: t.n + (real ? 1 : 0.5) }
  }
  const seen = [...new Set([...s.seen, ...p.items.filter((i) => did.has(i.track)).map((i) => i.ex.id)])]
  return { ...s, tracks, seen, log: [...s.log, { d: today, s: p.session.id, m: minutes, ...(p.short ? { short: true } : {}) }] }
}

export const open = (s: State, track: string, lv: number) =>
  (TRACKS[track].levels[lv]?.needs ?? []).every(([t, min]) => levelOf(s, t) >= min)

/** A ladder joins when its first picture has what it needs from the others. Once trained, it stays. */
export const joins = (s: State, track: string) => !!s.tracks[track] || open(s, track, 0)

/** Is this ladder part of the sessions already? Some join later: by date, or when others are far enough. */
export function trains(s: State, track: string): boolean {
  if (s.tracks[track]) return true
  return joins(s, track) && SESSIONS.some((x) => x.slots.some((y) => y.tracks.includes(track) && s.log.filter((e) => e.s === x.id && !e.short).length >= (y.from ?? 0)))
}

/** One question at most after a session: ready for the next picture of this ladder? */
export function offer(s: State, p: Plan, did: Set<string>): string | undefined {
  if (p.short || p.easy) return undefined
  const due = (id: string) => at(s, id).ask ?? wait(id, levelOf(s, id))
  const late = (id: string) => (at(s, id).n - due(id)) / often(id)
  // the ladder that has waited longest; the main stretch of the session first when two waited equally long
  return [...new Set([p.session.hero, ...p.items.map((i) => i.track)])].filter((id) => {
    if (!did.has(id)) return false
    const t = at(s, id)
    const lv = rungOf(s, id)
    // in bed or in the morning the real picture was not shown: ask a little later
    const later = p.items.some((i) => i.track === id && !i.standIn) ? 0 : ASK_AGAIN
    return !isTop(s, id) && t.n >= due(id) + later && open(s, id, lv + 1)
  }).sort((a, b) => late(b) - late(a))[0]
}

/** What the question is about: the next picture, or one more blanket. */
export function question(s: State, track: string): { ex: Exercise; name: string; ready: string } {
  const { levels } = TRACKS[track]
  const { ex, ready, higher } = levels[levelOf(s, track)]
  const next = EX[levels[rungOf(s, track) + 1]?.ex]
  return next ? { ex: next, name: next.name, ready } : { ex: EX[ex], name: higher?.ask ?? '', ready }
}

export const reply = (s: State, track: string, yes: boolean) => (yes ? setLevel(s, track, rungOf(s, track) + 1) : notYet(s, track))

/** Move to another picture. It starts with a middle hold; what loads the neck or goes past flat starts with a short one. */
export function setLevel(s: State, track: string, lv: number): State {
  const { levels } = TRACKS[track]
  const to = Math.min(Math.max(lv, 0), top(track))
  const now = rungOf(s, track)
  // choosing the first picture of a ladder that has not joined yet brings it in
  if (to === now && s.tracks[track]) return s
  const picture = levels[Math.min(to, end(track))]
  const slow = (picture.rest && picture.grow) || EX[picture.ex].still
  const n = to === now || (to > now && slow) ? 0 : STEP * often(track)
  const best = Math.max(at(s, track).best ?? 0, now)
  return { ...s, tracks: { ...s.tracks, [track]: to < best ? again(track, to, n, best) : { lv: to, n, ask: n + wait(track, to) } } }
}

export function notYet(s: State, track: string): State {
  const t = at(s, track)
  return { ...s, tracks: { ...s.tracks, [track]: { ...t, ask: t.n + ASK_AGAIN * often(track), no: (t.no ?? 0) + 1 } } }
}

/** In the middle of a session: from here on, this ladder goes on with the easier picture. */
export function easier(s: State, p: Plan, n: number, now: Date): { state: State; items: PlayItem[] } | null {
  const item = p.items[n]
  const slot = p.session.slots.find((x) => x.tracks.includes(item.track))
  const lv = rungOf(s, item.track)
  if (!slot || lv === 0) return null
  const state = setLevel(s, item.track, lv - 1)
  const fresh = itemsFor(state, slot, item.group, { session: p.session, now, short: p.short, easy: !!p.easy })
  const second = item.side && p.items.some((i) => i.track === item.track && i.set === item.set && i.side && i.side !== item.side && p.items.indexOf(i) < n)
  // an extra set that the easier rung does not have: its last set once more
  const from = Math.min(item.set, fresh.at(-1)?.set ?? 0)
  const rest = fresh.filter((i) => i.set > from || (i.set === from && (!second || !i.side || i.side === item.side)))
  const after = p.items.slice(n + 1).filter((i) => i.track !== item.track)
  return { state, items: [...p.items.slice(0, n), ...rest, ...after] }
}

/** Different days with training. */
export const daysTrained = (s: State) => new Set(s.log.map((e) => e.d)).size