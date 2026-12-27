import { addDays, dayKey, daysBetween } from '@/lib/day'
import { restsFor } from './hurt'
import { AWAY, counts, KEEP, leftover, readLive, saveLive, warmed, type Live } from './live'
import { askQuiet, easier, exerciseOf, finish, fitted, higher, homeKey, hurts, longest, missingOf, pains, plan, rated, rebuilt, reply, sessionNow, settle, sooner, stalls, tooEasy, without, type Answer, type Plan, type Question } from './plan'
import { photoDue } from './photo'
import { TRACKS } from './program'
import { again as once, back, begin, didOf, FAR, LEAD, share, waiting, withItems, type Run } from './run'
import { getState, update } from './store'
import type { Exercise, Felt, Goal, Kit, Need, PlayItem, Session, Spot, State } from './types'

/* Everything that can happen to a session from the first tap to the last, without any screen:
   what is known goes in, what is known afterwards comes out. */

export interface Now { state: State; live: Live }

const today = (l: Live) => dayKey(new Date(l.start))
/** The plan with the items as they are now, after everything that was changed on the way. */
const planOf = (l: Live): Plan => ({ ...l.plan, items: l.run.items })
const with_ = (l: Live, run: Run): Live => ({ ...l, plan: { ...l.plan, items: run.items }, run })
/** The question on the screen in the middle of a session: only after "Too easy". The others come at the end. */
export const asked = (l: Live): Question | undefined => (l.run.phase === 'ask' ? l.early?.q : undefined)

export function start(state: State, now: Date, short: boolean): Now {
  const p = plan(state, now, short)
  return { state: settle(state, dayKey(now)), live: { plan: p, run: begin(p.items), start: now.getTime(), at: now.getTime() } }
}

/** Other items from here on, without the question about this ladder. */
const others = (state: State, live: Live, run: Run, items: PlayItem[], track: string): Live => {
  const l = with_(live, withItems(run, fitted(items, run.n, live.plan.session.hero, longest(state))))
  return { ...l, plan: { ...l.plan, asks: l.plan.asks.filter((q) => q.track !== track) } }
}

/** The exercise on the screen easier, only for today. Whoever needs that is not asked for more on the same day.
    Said while the clock waits for a helper, it means that nobody is there. */
export function makeEasier({ state, live }: Now): Now {
  const track = live.run.items[live.run.n].track
  const items = easier(state, planOf(live), live.run.n, new Date(live.start), waiting(live.run))
  return { state, live: { ...others(state, live, live.run, items, track), eased: [...new Set([...(live.eased ?? []), track])] } }
}

/** Is there a next picture that may come at once, when somebody says "Too easy"? */
const step = ({ state, live }: Now) => (live.run.over || live.run.phase === 'ask' ? undefined : tooEasy(state, planOf(live), live.run.n, new Date(live.start)))
export const canHarder = (now: Now) => !!step(now)

/** "Too easy": the question about it comes now. The sign decides, not the feeling. */
export function harder(now: Now): Now {
  const q = step(now), { run } = now.live
  return q ? { ...now, live: { ...now.live, early: { q, run }, run: { ...run, phase: 'ask', lead: 0 } } } : now
}

const again = (state: State, live: Live): Live => with_(live, withItems(live.run, fitted(rebuilt(state, planOf(live), live.run.n, new Date(live.start)), live.run.n, live.plan.session.hero, longest(state))))

/** What this exercise needs is not here: something else comes, only today. */
export function notHere({ state, live }: Now, need: Need): Now {
  const s = without(state, need, today(live))
  return { state: s, live: again(s, live) }
}

/** At home: with the blocks, on the machine, or without them. It is remembered. */
export function chooseWay({ state, live }: Now, id: string, way: Kit | 'none'): Now {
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
export function itHurts({ state, live }: Now, spot: Spot, sudden: boolean): Now {
  const { items, n, phase, t } = live.run, here = items[n], before = phase === 'ready' && n ? items[n - 1] : undefined
  const s = hurts(state, spot, today(live), sudden, [...(before ? deeper(state, before) : []), ...(here && (!before || t >= INTO) ? deeper(state, here) : [])])
  const l = { ...live, early: undefined, plan: { ...live.plan, asks: [] } }
  return { state: s, live: { ...again(s, l), hurt: true } }
}

/** The session that was left goes on. What hurts or is sore by now, or is not here any more, has gone out of it in the meantime; after a while away the hold begins again,
    after a long one something easy comes first. Nothing left: then it is over. */
export function resume({ state, live }: Now, now = Date.now()): Live {
  const day = today(live), away = now - live.at, missing = missingOf(state, day), rests = (i: PlayItem) => !!restsFor(pains(state), i.ex.id) || (!!i.ex.need && missing.includes(i.ex.need))
  const hurt = live.run.items.slice(live.run.n).some(rests), sore = state.sore === day && (!live.plan.sore || String(state.soreAt ?? '') !== String(live.plan.soreAt ?? ''))
  const l = live.alone || (!hurt && !sore) ? live
    : again(state, { ...live, early: undefined, ...(hurt ? { hurt: true } : {}), plan: { ...live.plan, asks: [], ...(sore ? { sore: true, soreAt: state.soreAt?.length ? state.soreAt : undefined } : {}) } })
  if (l.run.over) return l
  if (away > KEEP) return warmed(l, (i) => !rests(i))
  const inside = l.run.phase === 'work'
  return { ...l, run: away > AWAY && inside ? once(l.run) : { ...l.run, lead: inside ? FAR : 0 } }
}

/** This hold once more, or the one before when it has only just begun: never one that hurts now, or that needs something that is not here.
    Right after "next" it leads exactly to where one was. */
export function goBack({ state, live }: Now): Now {
  const { run } = live
  const prior = run.items[run.n - 1]?.ex
  const missing = state.missing?.d === today(live) ? state.missing.needs : []
  const gone = !prior || !!restsFor(pains(state), prior.id) || (!!prior.need && missing.includes(prior.need))
  const before = !gone && ((!!run.left && run.phase === 'ready') || run.phase !== 'work' || run.t <= 5)
  return { state, live: { ...live, run: before ? back(run) : once(run) } }
}

/** The answer after "Too easy". */
export function answer({ state, live }: Now, yes: boolean): Now {
  const { early, ...l } = live
  if (!early) return { state, live }
  // not yet: this exercise goes on where it was. Yes: the next picture at once, and it stays
  if (!yes) return { state, live: { ...l, run: { ...early.run, lead: early.run.phase === 'work' ? LEAD : 0 } } }
  const { state: s, items } = higher(state, planOf(l), l.run.n, new Date(l.start))
  return { state: s, live: others(s, l, early.run, items, early.q.track) }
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
  /** the split that was trained today as it is on its ladder: how did it feel? Only where nothing else is asked */
  hero?: string
  /** the questions of today that have no answer yet */
  asks: Question[]
  /** the hour it began at */
  hour: number
}

/** What comes the day after, at the same hour: in the morning another one may be due than in the evening. */
export const tomorrow = (s: State, day: string, hour: number) => sessionNow(s, new Date(`${addDays(day, 1)}T${String(hour).padStart(2, '0')}:00`))

/** Over, or left early. One finished exercise is enough for the day to count. */
export function end({ state, live }: Now): Ended {
  const { run } = live
  const saved = counts(run)
  const minutes = Math.max(1, Math.round(run.total / 60))
  const did = didOf(run), asks = saved && !live.hurt ? live.plan.asks.filter((q) => did.has(q.track) && !live.eased?.includes(q.track)) : []
  const part = share(run) < 0.5 && !did.has(live.plan.session.hero)
  const o = { minutes, eased: live.eased, hurt: live.hurt, part }
  const before = saved ? finish(state, planOf(live), did, new Date(live.start), o) : state
  const { hero } = live.plan.session, last = before.log.at(-1)
  const real = saved && did.has(hero) && !!last && !last.short && !last.light && !last.bed && !last.sore && !last.hurt && !last.part && !live.eased?.includes(hero) && run.items.some((i) => i.track === hero && !i.standIn && !i.prep)
  const hour = new Date(live.start).getHours(), next = tomorrow(before, today(live), hour), e: Ended = { hour, saved, state: before, next, picture: exerciseOf(before, next.hero), answers: [], before, minutes, asks, ...(saved && part ? { share: share(run) } : {}) }
  return real && !asks.length ? { ...e, hero } : e
}

/** Ended by hand on the first page: enough for today, however little it was. */
export function stop(n: Now): State {
  const s = end(n).state, last = s.log.at(-1)
  return last?.part && last.d === today(n.live) ? { ...s, log: [...s.log.slice(0, -1), { ...last, enough: true }] } : s
}

/** Trained today? One that was left after a few minutes and forgotten is offered again. */
export const isDone = (s: State, day: string) => s.log.some((e) => e.d === day && (!e.part || !!e.enough))

/** What the answers change comes after everything that was done. */
function after(e: Ended, before: State, answers: Answer[], day: string): Ended {
  const state = answers.reduce((s, a) => reply(s, a.q, a.yes, day), before), next = tomorrow(state, day, e.hour)
  return { ...e, state, next, picture: exerciseOf(state, next.hero), answers, before, asks: e.asks.filter((q) => !answers.some((a) => a.q.track === q.track)) }
}

/** The answer to a question at the end. */
export const say = (e: Ended, q: Question, yes: boolean, day: string): Ended => after(e, e.before, [...e.answers.filter((a) => a.q.track !== q.track), { q, yes }], day)
/** A yes that is taken back is a "not yet". The other answers stay. */
export const takeBack = (e: Ended, track: string, day: string): Ended => after(e, e.before, e.answers.map((a) => (a.q.track === track ? { ...a, yes: false } : a)), day)

/** "How was the front split?" */
export const rate = (e: Ended, felt: Felt, day: string): Ended => (e.hero ? after(e, rated(e.before, e.hero, felt), e.answers, day) : e)
/** "Too easy", and the next picture may come at once: the question about it. */
export const mayStep = (e: Ended): Question | undefined => (e.hero && !e.answers.some((a) => a.q.track === e.hero) ? sooner(e.state, e.hero) : undefined)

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
    photo: feet and round back have no hold they could be photographed in. blocks: hands higher up in the first steps of the front split. up: somebody who always trains right after getting up would never get to the deep ones */
export type Small = { kind: 'quiet'; spot: Spot } | { kind: 'sit' } | { kind: 'stall'; track: string } | { kind: 'copy' } | { kind: 'up' } | { kind: 'blocks' } | { kind: 'photo'; goal: Goal }

const COPY = 30
/** So many mornings in a row. */
const MORNINGS = 6
/** After so many front split days the app asks about the sit bone. */
const SIT = 8
const fronts = (s: State) => s.log.filter((e) => e.s === 'A' && !e.short && !e.part).length

export function smallQuestion(s: State, day: string): Small | undefined {
  const over = askQuiet(s, day)
  if (over) return { kind: 'quiet', spot: over.spot }
  const n = Math.floor(fronts(s) / SIT)
  if (n > 0 && !pains(s).some((x) => x.spot === 'sitbone') && !s.told.includes(`sit:${n}`)) return { kind: 'sit' }
  if (s.hurt) return undefined
  // with the hands low the chest leans over the front leg, and the front of the back hip gets little of it. Asked right after the first front split
  const last = s.log.at(-1)
  if (last?.s === 'A' && !last.bed && !last.short && !last.part && (s.tracks.front?.lv ?? 0) < 2 && !s.kit.includes('blocks') && !s.told.includes('blocks')) return { kind: 'blocks' }
  const whole = s.log.filter((e) => !e.short)
  if (!s.up && !s.told.includes('up') && whole.length >= MORNINGS && whole.slice(-MORNINGS).every((e) => e.am)) return { kind: 'up' }
  const track = stalls(s, day)
  if (track) return { kind: 'stall', track }
  const seen = !last?.bed && !last?.short && (['feet', 'knot'] as const).find((g) => photoDue(s, g, day))
  if (seen) return { kind: 'photo', goal: seen }
  const first = s.log[0]?.d
  const copy = s.told.findLast((x) => x.startsWith('copy:'))?.slice(5) ?? first
  if (copy && daysBetween(copy, day) >= COPY && s.log.length >= 10) return { kind: 'copy' }
  return undefined
}

/** Sitting does not hurt: asked again after the next eight front split days. */
export const sits = (s: State): State => ({ ...s, told: [...s.told.filter((x) => !x.startsWith('sit:')), `sit:${Math.floor(fronts(s) / SIT)}`] })

/** Blocks or thick books are there: from now on the session is one at home, and the hands go on them. Asked only once. */
export const hasBlocks = (s: State, yes: boolean): State => ({ ...tell(s, 'blocks'), ...(yes ? { kit: ['blocks' as const, ...(s.place === 'home' ? s.kit.filter((k) => k !== 'blocks') : [])], place: 'home' as const } : {}) })

/** The copy was made, or not wanted this time: it comes again in a month. */
export const copied = (s: State, day: string): State => ({ ...s, told: [...s.told.filter((x) => !x.startsWith('copy:')), `copy:${day}`] })

/** What is said once at the end. The app cannot call anybody, the phone can. After three evenings in bed in a row: what the bed can do and what it cannot. */
export function onceLine(s: State, now = new Date()): { id: string; say: string } | undefined {
  if (!s.log.length) return undefined
  // the hour one has just begun at: that is the one that fits
  const h = new Date(+now - 20 * 60_000 + 30 * 60_000).getHours()
  if (!s.told.includes('call')) return { id: 'call', say: `Want a reminder? Tell Siri: “Set an alarm every day at ${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}.”` }
  if (!s.told.includes('bedline') && s.log.length >= 3 && s.log.slice(-3).every((e) => e.bed)) return { id: 'bedline', say: 'The floor builds the split, the bed keeps it.' }
  // four short ones in a row: that is fine for a week, and one should know what it does
  if (!s.told.includes('shortline') && s.log.length >= 4 && s.log.slice(-4).every((e) => e.short)) return { id: 'shortline', say: 'Short sessions keep it. Long ones build it.' }
  // always right after waking up: the round stretches would stay out for good
  if (s.told.includes('up') && !s.up && !s.told.includes('upline') && s.log.at(-1)?.am) return { id: 'upline', say: 'Legs behind the back need a later hour. Train in the evening once a week.' }
}

/** Something that is said only once was said. */
export const tell = (s: State, what: string): State => (s.told.includes(what) ? s : { ...s, told: [...s.told, what] })
