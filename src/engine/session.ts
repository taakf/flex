import { dayKey, daysBetween } from '@/lib/day'
import { OUT } from './hurt'
import { counts, readLive, saveLive, type Live } from './live'
import { askQuiet, easier, exerciseOf, finish, hurts, nextSession, pains, plan, rebuilt, reply, settle, stalls, without, type Answer, type Plan, homeKey } from './plan'
import { again as once, answered, back, begin, didOf, share, withItems, type Run } from './run'
import { update } from './store'
import type { Exercise, Kit, Need, Session, Spot, State } from './types'

/* Everything that can happen to a session from the first tap to the last, without any screen:
   what is known goes in, what is known afterwards comes out. */

export interface Now { state: State; live: Live }

const today = (l: Live) => dayKey(new Date(l.start))
/** The plan with the items as they are now, after everything that was changed on the way. */
const planOf = (l: Live): Plan => ({ ...l.plan, items: l.run.items })
const with_ = (l: Live, run: Run): Live => ({ ...l, plan: { ...l.plan, items: run.items }, run })
/** The question of today, as long as it was not asked. */
const open = (l: Live) => (l.answers?.length ? undefined : l.plan.ask)

export function start(state: State, now: Date, short: boolean): Now {
  const p = plan(state, now, short)
  return { state: settle(state, dayKey(now)), live: { plan: p, run: begin(p.items, p.ask), start: now.getTime(), at: now.getTime() } }
}

/** The exercise on the screen easier, only for today. Whoever needs that is not asked for more on the same day. */
export function makeEasier({ state, live }: Now): Now {
  const track = live.run.items[live.run.n].track
  const items = easier(state, planOf(live), live.run.n, new Date(live.start))
  const ask = open(live)
  const keep = ask && ask.track !== track ? ask : undefined
  const l = with_(live, withItems(live.run, items, keep))
  return { state, live: { ...l, plan: { ...l.plan, ask: keep }, eased: [...new Set([...(live.eased ?? []), track])] } }
}

const again = (state: State, live: Live): Live => with_(live, withItems(live.run, rebuilt(state, planOf(live), live.run.n, new Date(live.start)), open(live)))

/** What this exercise needs is not here: something else comes, only today. */
export function notHere({ state, live }: Now, need: Need): Now {
  const s = without(state, need, today(live))
  return { state: s, live: again(s, live) }
}

/** At home: with the blocks, on the machine, or without anything. It is remembered. */
export function chooseWay({ state, live }: Now, id: string, way: Kit | 'none'): Now {
  const s = { ...state, way: { ...state.way, [homeKey(id)]: way } }
  return { state: s, live: again(s, live) }
}

/** Something hurts: the rest of today and the days after go on without what pulls there. */
export function itHurts({ state, live }: Now, spot: Spot, sudden: boolean): Now {
  const s = hurts(state, spot, today(live), sudden)
  const l = { ...live, plan: { ...live.plan, ask: undefined } }
  return { state: s, live: { ...again(s, l), hurt: true } }
}

/** This hold once more, or the one before when it has only just begun: never one that hurts now, or that needs something that is not here. */
export function goBack({ state, live }: Now): Now {
  const { run } = live
  const prior = run.items[run.n - 1]?.ex
  const missing = state.missing?.d === today(live) ? state.missing.needs : []
  const gone = !prior || pains(state).some((x) => OUT[x.spot].includes(prior.id)) || (!!prior.need && missing.includes(prior.need))
  return { state, live: { ...live, run: gone || (run.phase === 'work' && run.t > 5) ? once(run) : back(run) } }
}

/** The question was answered; closing it without an answer means not yet. */
export function answer(live: Live, yes: boolean): Live {
  const q = live.plan.ask
  return { ...live, run: answered(live.run), answers: q ? [...(live.answers ?? []), { q, yes }] : live.answers }
}

export interface Ended {
  /** did anything count? */
  saved: boolean
  state: State
  /** what comes next: the session and its picture */
  next: Session
  picture: Exercise
  /** the answer of today and how things were before it, so that it can be taken back */
  answer?: Answer
  before?: State
  minutes: number
}

/** Over, or left early. One finished exercise is enough for the day to count. */
export function end({ state, live }: Now): Ended {
  const { run } = live
  const saved = counts(run)
  const minutes = Math.max(1, Math.round(run.total / 60))
  const answers = live.answers ?? []
  const did = didOf(run)
  const part = share(run) < 0.5 && !did.has(live.plan.session.hero)
  const o = { minutes, eased: live.eased, hurt: live.hurt, part }
  const before = saved ? finish(state, planOf(live), did, new Date(live.start), o) : state
  const after = answers.reduce((s, a) => (saved ? reply(s, a.q, a.yes, today(live)) : s), before)
  const next = nextSession(after)
  return { saved, state: after, next, picture: exerciseOf(after, next.hero), minutes, ...(answers.length && saved ? { answer: answers[0], before } : {}) }
}

/** A session that was left too long ago to go on: what was done counts for its own day. True if there was one. */
export function countLeft(now = Date.now()): boolean {
  const live = readLive(true, now)
  if (!live) return false
  saveLive(null)
  update((state) => end({ state, live }).state)
  return true
}

/** A yes that is taken back is a "not yet". */
export const takeBack = (e: Ended, day: string): State => (e.answer && e.before ? reply(e.before, e.answer.q, false, day) : e.state)

// ── small questions on the first screen, one at a time ───────────────────────

/** quiet: does it still hurt there? sit: the one injury that can cost a year begins with pain while sitting. stall: what stops the split? copy: keep a copy of the progress, once a month */
export type Small = { kind: 'quiet'; spot: Spot } | { kind: 'sit' } | { kind: 'stall'; track: string } | { kind: 'copy' }

const COPY = 30
/** After so many front split days the app asks about the sit bone. */
const SIT = 8
const fronts = (s: State) => s.log.filter((e) => e.s === 'A' && !e.short && !e.part).length

export function smallQuestion(s: State, day: string): Small | undefined {
  const over = askQuiet(s, day)
  if (over) return { kind: 'quiet', spot: over.spot }
  const n = Math.floor(fronts(s) / SIT)
  if (n > 0 && !pains(s).some((x) => x.spot === 'sitbone') && !s.told.includes(`sit:${n}`)) return { kind: 'sit' }
  if (s.hurt) return undefined
  const track = stalls(s, day)
  if (track) return { kind: 'stall', track }
  const first = s.log[0]?.d
  const last = s.told.findLast((x) => x.startsWith('copy:'))?.slice(5) ?? first
  if (last && daysBetween(last, day) >= COPY && s.log.length >= 10) return { kind: 'copy' }
  return undefined
}

/** Sitting does not hurt: asked again after the next eight front split days. */
export const sits = (s: State): State => ({ ...s, told: [...s.told.filter((x) => !x.startsWith('sit:')), `sit:${Math.floor(fronts(s) / SIT)}`] })

/** The copy was made, or not wanted this time: it comes again in a month. */
export const copied = (s: State, day: string): State => ({ ...s, told: [...s.told.filter((x) => !x.startsWith('copy:')), `copy:${day}`] })

/** What is said once below "Done for today". The app cannot call anybody, the phone can. After three evenings in bed in a row: what the bed can do and what it cannot. */
export function onceLine(s: State): { id: string; say: string } | undefined {
  if (!s.log.length) return undefined
  if (!s.told.includes('call')) return { id: 'call', say: 'Tell Siri: “Set an alarm every day at 9 pm.”' }
  if (!s.told.includes('bedline') && s.log.length >= 3 && s.log.slice(-3).every((e) => e.bed)) return { id: 'bedline', say: 'The floor builds the split, the bed keeps it.' }
}

/** Something that is said only once was said. */
export const tell = (s: State, what: string): State => (s.told.includes(what) ? s : { ...s, told: [...s.told, what] })
