import { addDays, dayKey, daysBetween } from '@/lib/day'
import { APART, restsFor } from './hurt'
import { AWAY, counts, KEEP, leftover, readLive, saveLive, warmed, type Live } from './live'
import { askQuiet, asksSide, CLOSE, easier, exerciseOf, finish, fitted, higher, homeKey, hurts, longest, missingOf, pains, levelOf, lowered, plan, rebuilt, reply, sessionNow, shortened, settle, stalls, tooHigh, tooEasy, without, type Answer, type Plan, type Question } from './plan'
import { photoDue } from './photo'
import { TRACKS } from './program'
import { again as once, back, begin, didOf, FAR, LEAD, ownOf, roomy, share, toGo, waiting, wereIn, withItems, type Run } from './run'
import { getState, update } from './store'
import type { Exercise, Goal, Kit, Low, Need, Pain, PlayItem, Session, Spot, State } from './types'

/* Everything that can happen to a session from the first tap to the last, without any screen:
   what is known goes in, what is known afterwards comes out. */

export interface Now { state: State; live: Live }

const today = (l: Live) => dayKey(new Date(l.start))
const spots = (s: State): Spot[] => pains(s).map((x) => x.spot)
/** The plan with the items as they are now, after everything that was changed on the way. */
const planOf = (l: Live): Plan => ({ ...l.plan, items: l.run.items })
const with_ = (l: Live, run: Run): Live => ({ ...l, plan: { ...l.plan, items: run.items }, run })
/** The question on the screen in the middle of a session: only after "Too easy". The others come at the end. */
export const asked = (l: Live): Question | undefined => (l.run.phase === 'ask' ? l.early?.q : undefined)

export function start(state: State, now: Date, short: boolean): Now {
  const p = plan(state, now, short)
  return { state: settle(state, dayKey(now)), live: { plan: p, run: begin(p.items), start: now.getTime(), at: now.getTime(), around: spots(state) } }
}

/** "Too easy" was said, and the phone put away before the answer: whatever is tapped then means the exercise that was there, where it was. */
export const plain = (n: Now): Now => { const { early, ...live } = n.live; return early && live.run.phase === 'ask' ? { ...n, live: { ...live, run: early.run } } : n }

/** It was made short: then it stays short, whatever else has changed. `most`: so many seconds were left of it. */
function few(state: State, live: Live, most?: number): Live {
  const { run } = live
  if (!live.cut || run.over) return live
  const items = shortened(state, planOf(live), run, most)
  return with_(live, items[run.n] === run.items[run.n] ? { ...run, items } : withItems(run, items))
}
/** It has to save so many seconds, or it is not worth a button. */
const WORTH = 150
/** "Only five more minutes", in the pause: the rest shorter from here on, and the split stays. Nothing when little is left anyway. */
export function shorter({ state, live }: Now): Now | undefined {
  if (live.cut || live.alone || live.plan.short || live.run.over || live.run.phase === 'ask') return undefined
  const l = few(asOf(state, live), { ...live, cut: live.run.items.reduce((s, i) => s + i.seconds, 0) })
  return !l.run.over && toGo(l.run) <= toGo(live.run) - WORTH ? { state, live: l } : undefined
}

/** Nothing more is asked about this ladder today. */
export const unasked = (l: Live, track: string): Live => ({ ...l, plan: { ...l.plan, asks: l.plan.asks.filter((q) => q.track !== track) } })
/** Its step was chosen by hand while this session waited: it trains the step before, and asks nothing about it. */
export const chosen = (l: Live, track: string): Live => ({ ...l, chose: [...new Set([...(l.chose ?? []), track])] })
/** That was taken back. */
export const unchosen = (l: Live, track: string): Live => ({ ...l, chose: l.chose?.filter((t) => t !== track) })
/** Other items from here on, without the question about this ladder. */
const others = (state: State, live: Live, run: Run, items: PlayItem[], track: string): Live => {
  const l = few(state, with_(live, withItems(run, fitted(items, run.n, live.plan.session.hero, longest(state, live.plan.session.hero, today(live))))), toGo(run))
  return unasked(l, track)
}

/** The exercise on the screen easier, only for today. Whoever needs that is not asked for more on the same day.
    Said while the clock waits for a helper, it means that nobody is there. */
export function makeEasier(now: Now): Now {
  const { state, live } = plain(now)
  const track = live.run.items[live.run.n].track
  const s = asOf(state, live), items = easier(s, planOf(live), live.run.n, new Date(live.start), waiting(live.run))
  return { state, live: { ...others(s, live, live.run, items, track), eased: [...new Set([...(live.eased ?? []), track])] } }
}

/** Is there a next picture that may come at once, when somebody says "Too easy"? */
const step = ({ state, live }: Now) => (live.run.over || live.run.phase === 'ask' ? undefined : tooEasy(asOf(state, live), planOf(live), live.run.n, new Date(live.start)))
export const canHarder = (now: Now) => !!step(now)

/** "Too easy": the question about it comes now. The sign decides, not the feeling. */
export function harder(now: Now): Now {
  const q = step(now), { run } = now.live
  return q ? { ...now, live: { ...now.live, early: { q, run }, run: { ...run, phase: 'ask', lead: 0 } } } : now
}

function again(is: State, live: Live, whole = false): Live {
  const state = asOf(is, live), { run } = live, { hero } = live.plan.session, items = fitted(rebuilt(state, planOf(live), run.n, new Date(live.start), whole), run.n, hero, longest(state, hero, today(live)))
  // a step that was chosen meanwhile is in it from here on
  const chose = live.chose?.filter((t) => !items.slice(run.n).some((i) => i.track === t))
  return few(state, with_({ ...live, ...(chose ? { chose: chose.length ? chose : undefined } : {}) }, withItems(run, items)), whole ? undefined : toGo(run))
}

/** What this exercise needs is not here: something else comes, only today. */
export function notHere(now: Now, need: Need): Now {
  const { state, live } = plain(now)
  const s = without(asOf(state, live), need, today(live))
  return { state: s, live: again(s, live) }
}

/** At home: with the blocks, on the machine, or without them. It is remembered. */
export function chooseWay(now: Now, id: string, way: Kit | 'none'): Now {
  const { state, live } = plain(now)
  const s = { ...state, way: { ...state.way, [homeKey(id)]: way } }
  return { state: s, live: again(s, live) }
}

/** Seconds of getting ready after which one is on the way into the next one: before that it was the one before that hurt. */
const INTO = 5
/** It hurt in this one: then in the deeper ones of its ladder, too. Whoever took an easier one before is not sent back into the harder one. */
function deeper(state: State, i: PlayItem): string[] {
  const { levels } = TRACKS[i.track], k = levels.findIndex((l) => l.ex === i.ex.id)
  return [i.ex.id, ...(k >= 0 ? levels.slice(k + 1).map((l) => l.ex) : i.prep ? [] : [exerciseOf(state, i.track).id])]
}
/** Something hurts: the rest of today and the days after go on without what pulls there, and without the exercise it hurt in. */
export function itHurts(now: Now, spot: Spot, kind: Pain): Now {
  const { state, live } = plain(now)
  const { items, n, phase, t } = live.run, here = items[n], before = phase === 'ready' && n ? items[n - 1] : undefined
  const s = hurts(state, spot, today(live), kind, [...(before ? deeper(state, before) : []), ...(here && (!before || t >= INTO) ? deeper(state, here) : [])])
  const l = { ...live, early: undefined, plan: { ...live.plan, asks: [] } }
  return { state: s, live: { ...again(s, l), hurt: true, around: spots(s), said: [...new Set([...(live.said ?? []), spot])] } }
}

/** Said after four in the morning, when the next day has begun: this session belongs to the one before, and it counts for it all the same. */
const onDay = (s: State, day: string, here: string): State => (here === day ? s : { ...s, ...(s.sore === here ? { sore: day } : {}), ...(s.missing?.d === here ? { missing: { d: day, needs: [...new Set([...missingOf(s, day), ...s.missing.needs])] } } : {}) })

/** The same for whatever changes in the session itself. */
const asOf = (s: State, l: Live): State => onDay(s, today(l), dayKey())

/** The session that was left goes on. What hurts or is sore by now, or is not here any more, has gone out of it in the meantime; after a while away the hold begins again,
    after a long one something easy comes first. Nothing left: then it is over. `here`: the day it is now. */
export function resume({ state: is, live }: Now, now = Date.now(), here = dayKey(new Date(now))): Live {
  const day = today(live), state = onDay(is, day, here)
  const away = now - live.at, missing = missingOf(state, day), pulls = (i: PlayItem) => !!restsFor(pains(state), i.ex.id), rests = (i: PlayItem) => pulls(i) || (!!i.ex.need && missing.includes(i.ex.need)), left_ = live.run.items.slice(live.run.n)
  // what is only not here is no pain: the day does not say so later
  const hurt = left_.some(pulls), lacks = left_.some(rests), sore = state.sore === day && (!live.plan.sore || String(state.soreAt ?? '') !== String(live.plan.soreAt ?? ''))
  // one of the places the list was made around hurts no more, or that was a wrong tap: what is still to come is whole again, with its questions. What still hurts keeps its rest
  const now_ = spots(state), known = live.around, gone = known ? known.some((x) => !now_.includes(x)) : (!!live.hurt || !!live.plan.hurt) && !now_.length, well = gone && !hurt
  const said = [...(live.said ?? []), ...(hurt && known ? now_.filter((x) => !known.includes(x)) : [])].filter((x, i, all) => now_.includes(x) && all.indexOf(x) === i)
  // it began sore, and that was a slip, too, or is over
  const fit = !!live.plan.sore && state.sore !== day, better = well || fit
  const l = live.alone || (!lacks && !sore && !better) ? live
    : again(state, { ...live, early: undefined, ...(hurt || well ? { hurt: hurt || said.length > 0 || undefined, around: now_, said: said.length ? said : undefined } : {}), plan: { ...live.plan, ...(well ? { hurt: now_[0] } : {}), ...(fit ? { sore: undefined, soreAt: undefined } : {}), asks: !hurt && !sore && !better ? live.plan.asks : better && !hurt && !sore && !(well && said.length) ? plan(state, new Date(live.start), live.plan.short, 0, live.plan.session).asks.filter((q) => !live.eased?.includes(q.track)) : [], ...(sore ? { sore: true, soreAt: state.soreAt?.length ? state.soreAt : undefined } : {}) } }, better || gone)
  if (l.run.over) return l
  if (away > KEEP) return warmed(l, (i) => !rests(i))
  const inside = l.run.phase === 'work'
  // on the way into position the phone was put away: there is time again to get there
  return { ...l, run: away > AWAY && inside ? once(l.run) : inside ? { ...l.run, lead: FAR } : roomy({ ...l.run, lead: 0 }, true) }
}

/** This hold once more, or the one before when it has only just begun: never one that hurts now, or that needs something that is not here.
    Right after "next" it leads exactly to where one was. */
export function goBack(now: Now, here = dayKey()): Now {
  const { state, live } = plain(now)
  const { run } = live
  const prior = run.items[run.n - 1]?.ex
  const missing = missingOf(onDay(state, today(live), here), today(live))
  const gone = !prior || !!restsFor(pains(state), prior.id) || (!!prior.need && missing.includes(prior.need))
  const before = !gone && ((!!run.left && run.phase === 'ready') || run.phase !== 'work' || run.t <= 5)
  return { state, live: { ...live, run: before ? back(run) : once(run) } }
}

/** The answer after "Too easy". */
export function answer({ state, live }: Now, yes: boolean): Now {
  const { early, ...l } = live
  if (!early) return { state, live }
  // not yet: this exercise goes on where it was, and the end of the session does not ask the same once more. Yes: the next picture at once, and it stays
  if (!yes) return { state, live: { ...unasked(l, early.q.track), run: roomy({ ...early.run, lead: early.run.phase === 'work' ? LEAD : 0 }) } }
  const is = asOf(state, l), { state: s, items } = higher(is, planOf(l), l.run.n, new Date(l.start))
  return { state: is === state ? s : { ...s, sore: state.sore, missing: state.missing }, live: others(s, l, early.run, items, early.q.track) }
}

export interface Ended {
  /** did anything count? */
  saved: boolean
  state: State
  /** what comes next: the session and its picture */
  next: Session
  picture: Exercise
  /** the answers of today and how things were before them, so that each can be taken back */
  answers: Answer[]
  before: State
  minutes: number
  /** too little for the day to count: how much of it was done */
  share?: number
  /** the split that was trained today as it is on its ladder: how low did it get? */
  hero?: string
  /** the answer to that, and whether the step it leads to was not wanted */
  low?: Low
  stay?: boolean
  /** and with hips that were not square: then it says nothing about the step */
  turned?: boolean
  /** once a week: how close did the mouth get to the pelvis? */
  reach?: true
  /** the questions of today that have no answer yet */
  asks: Question[]
  /** the hour it began at */
  hour: number
}

/** What comes the day after, at the same hour: in the morning another one may be due than in the evening. */
export const tomorrow = (s: State, day: string, hour: number) => sessionNow(s, /* before four it is still the day before */ new Date(`${addDays(day, hour < 4 ? 2 : 1)}T${String(hour).padStart(2, '0')}:00`))

/** Over, or left early. One finished exercise is enough for the day to count. */
export function end({ state, live }: Now): Ended {
  const { run } = live
  const saved = counts(run)
  const minutes = Math.max(1, Math.round(run.total / 60))
  const did = didOf(run), own = ownOf(run), asks = saved && !live.hurt ? live.plan.asks.filter((q) => did.has(q.track) && own.has(q.track) && !live.eased?.includes(q.track) && !live.chose?.includes(q.track)) : []
  const part = share(run) < 0.5 && !did.has(live.plan.session.hero)
  const o = { minutes, eased: live.eased, chose: live.chose, hurt: live.hurt, part, own, been: wereIn(run) }
  // made so short that less than half was done: it counts like the short version, and nothing gets longer because of it
  const little = !!live.cut && Object.values(run.work).reduce((s, x) => s + x, 0) < live.cut / 2, p = planOf(live)
  const before = saved ? finish(state, little ? { ...p, short: true } : p, did, new Date(live.start), o) : state
  const { hero } = live.plan.session, last = before.log.at(-1)
  const real = saved && did.has(hero) && own.has(hero) && !!last && (!last.short || little) && !last.light && !last.bed && !last.sore && !last.hurt && !last.part && !live.eased?.includes(hero) && run.items.some((i) => i.track === hero && !i.standIn && !i.prep)
  const hour = new Date(live.start).getHours(), next = tomorrow(before, today(live), hour), e: Ended = { hour, saved, state: before, next, picture: exerciseOf(before, next.hero), answers: [], before, minutes, asks, /* the second one of a day takes nothing from the first */ ...(saved && part && !isDone(state, today(live)) ? { share: share(run) } : {}), ...(saved && !live.hurt && did.has('round') && run.items.some((i) => i.beats.some((b) => b.text === CLOSE)) ? { reach: true } : {}) }
  if (!real) return e
  // how low it got answers the question about its next step, too. Only on the first one it cannot tell: higher than a forearm is a wide field
  return { ...e, hero, asks: asks.filter((q) => q.track !== hero || q.kind === 'back' || levelOf(before, hero) === 0) }
}

/** Ended by hand on the first page: enough for today, however little it was. */
export function stop(n: Now): State {
  const s = end(n).state, last = s.log.at(-1)
  return last?.part && last.d === today(n.live) ? { ...s, log: [...s.log.slice(0, -1), { ...last, enough: true }] } : s
}

/** Trained today? One that was left after a few minutes and forgotten is offered again. */
export const isDone = (s: State, day: string) => s.log.some((e) => e.d === day && (!e.part || !!e.enough))

/** The day this session belongs to: the answers count for it, also when it is four in the morning by then. */
export const dayOf = (e: Ended) => e.before.log.at(-1)!.d

/** What the answers change comes after everything that was done. */
function after(x: Ended, answers: Answer[], day: string): Ended {
  // the split went on by itself: then nobody asks about the step that is over
  const { low, hero } = x, e = low && hero ? { ...x, asks: x.asks.filter((q) => q.track !== hero || (q.kind === 'back' ? tooHigh(x.before, hero, low) : low === 'higher' && !x.turned)) } : x
  const base = e.hero && e.low ? lowered(e.before, e.hero, e.low, day, e.stay, e.turned) : e.before, state = answers.reduce((s, a) => reply(s, a.q, a.yes, day), base), next = tomorrow(state, day, e.hour)
  return { ...e, state, next, picture: exerciseOf(state, next.hero), answers, asks: e.asks.filter((q) => !answers.some((a) => a.q.track === q.track)) }
}

/** The answer to a question at the end. */
export const say = (e: Ended, q: Question, yes: boolean, day: string): Ended => after(e, [...e.answers.filter((a) => a.q.track !== q.track), { q, yes }], day)
/** A yes that is taken back is a "not yet", and a split stays on its step. The other answers stay. */
export const takeBack = (e: Ended, track: string, day: string): Ended => after(track === e.hero && !e.answers.some((a) => a.q.track === track) ? { ...e, stay: true } : e, e.answers.map((a) => (a.q.track === track ? { ...a, yes: false } : a)), day)

/** "How low did you get?" `turned`: the hips were not square. */
export const sank = (e: Ended, low: Low, day: string, turned = false): Ended => (e.hero ? after({ ...e, low, turned: turned || undefined, stay: undefined }, e.answers, day) : e)
/** "How close did you get?" It is only noted: no step hangs on it. */
export const near = (e: Ended, reach: Low, day: string): Ended => after({ ...e, before: { ...e.before, log: e.before.log.map((x, i, all) => (i === all.length - 1 ? { ...x, reach } : x)) } }, e.answers, day)

/** A session that was left too long ago to go on: what was done counts for its own day. True if there was one. `opening`: the app is opened again, and nothing of it may go on because it hurts by now. */
export function countLeft(now = Date.now(), opening = false): boolean {
  const last = opening ? readLive(false, now) : null, live = readLive(true, now) ?? (last && resume({ state: getState(), live: last }, now).run.over ? last : null), old = live ? undefined : leftover()
  if (old) { saveLive(null); update((s) => ({ ...s, log: [...s.log, old] })); return true }
  if (!live) return false
  saveLive(null)
  update((state) => end({ state, live }).state)
  return true
}

/** The page of a session could not be drawn: what was done of it counts, and it does not come back. */
export function rescue() {
  try {
    const live = readLive()
    saveLive(null)
    if (live) update((state) => end({ state, live }).state)
  } catch { saveLive(null) }
}

// ── small questions after a session, one on a day ────────────────────────────

/** quiet: does it still hurt there? sit: the one injury that can cost a year begins with pain while sitting. stall: what stops the split? copy: keep a copy of the progress, once a month.
    photo: feet and round back have no hold they could be photographed in. up: somebody who always trains right after getting up would never get to the deep ones */
export type Small = { kind: 'quiet'; spot: Spot } | { kind: 'sit' } | { kind: 'stall'; track: string } | { kind: 'side' } | { kind: 'copy' } | { kind: 'up' } | { kind: 'photo'; goal: Goal }

const COPY = 30
/** So many mornings in a row. */
const MORNINGS = 6
/** After so many front split days the app asks about the sit bone. */
const SIT = 8
/** And after so many which side is behind: turned hips would answer that wrong. */
const SQUARE = 6
const fronts = (s: State) => s.log.filter((e) => e.s === 'A' && !e.short && !e.part).length

export function smallQuestion(s: State, day: string): Small | undefined {
  const over = askQuiet(s, day)
  if (over) return { kind: 'quiet', spot: over.spot }
  const n = Math.floor(fronts(s) / SIT)
  if (n > 0 && !pains(s).some((x) => x.spot === 'sitbone') && !s.told.includes(`sit:${n}`)) return { kind: 'sit' }
  // a wrist or a shoulder says nothing about the rest
  if (pains(s).some((x) => !APART.includes(x.spot))) return undefined
  const last = s.log.at(-1)
  const whole = s.log.filter((e) => !e.short)
  if (!s.up && !s.told.includes('up') && whole.length >= MORNINGS && whole.slice(-MORNINGS).every((e) => e.am)) return { kind: 'up' }
  const track = stalls(s, day)
  if (track) return { kind: 'stall', track }
  // right after a front split, once the hips stay square
  if (last?.s === 'A' && !last.bed && !last.short && !last.part && fronts(s) >= SQUARE && asksSide(s, day)) return { kind: 'side' }
  const seen = !last?.bed && !last?.short && (['feet', 'knot'] as const).find((g) => photoDue(s, g, day))
  if (seen) return { kind: 'photo', goal: seen }
  // a day that is far ahead was written down by a phone whose clock was wrong
  const true_ = (d: string) => !!d && daysBetween(day, d) <= 7, first = s.log.map((e) => e.d).filter(true_).sort()[0]
  const copy = s.told.map((x) => (x.startsWith('copy:') ? x.slice(5) : '')).findLast(true_) ?? first
  if (copy && daysBetween(copy, day) >= COPY && s.log.length >= 10) return { kind: 'copy' }
  return undefined
}

/** Sitting does not hurt: asked again after the next eight front split days. */
export const sits = (s: State): State => ({ ...s, told: [...s.told.filter((x) => !x.startsWith('sit:')), `sit:${Math.floor(fronts(s) / SIT)}`] })

/** The copy was made, or not wanted this time: it comes again in a month. */
export const copied = (s: State, day: string): State => ({ ...s, told: [...s.told.filter((x) => !x.startsWith('copy:')), `copy:${day}`] })

/** What is said once at the end. After three evenings in bed in a row: what the bed can do and what it cannot. */
export function onceLine(s: State): { id: string; say: string } | undefined {
  if (!s.log.length) return undefined
  if (!s.told.includes('bedline') && s.log.length >= 3 && s.log.slice(-3).every((e) => e.bed)) return { id: 'bedline', say: 'The floor builds the split, the bed keeps it.' }
  // four short ones in a row: that is fine for a week, and one should know what it does
  if (!s.told.includes('shortline') && s.log.length >= 4 && s.log.slice(-4).every((e) => e.short)) return { id: 'shortline', say: 'Short sessions keep it. Long ones build it.' }
  // always right after waking up: the round stretches would stay out for good
  if (s.told.includes('up') && !s.up && !s.told.includes('upline') && s.log.at(-1)?.am) return { id: 'upline', say: 'Legs behind the back need a later hour. Train in the evening once a week.' }
}

/** Something that is said only once was said. */
export const tell = (s: State, what: string): State => (s.told.includes(what) ? s : { ...s, told: [...s.told, what] })
