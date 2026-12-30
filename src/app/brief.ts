import { askQuiet, minutesOf, pains, plan as planned, STALL, STIFF, type Plan } from '@/engine/plan'
import { GOALS, TRACKS } from '@/engine/program'
import type { Live } from '@/engine/live'
import { toGo } from '@/engine/run'
import { tomorrow } from '@/engine/session'
import { stepAt } from '@/engine/steps'
import { unread } from '@/engine/store'
import type { State } from '@/engine/types'
import { addDays, dateName, daysBetween } from '@/lib/day'
import { helpFor, LEG, SPLIT } from './help'
import { stepTitle } from './journal'
import { backOf, backWhy, capital, QUIET, restOf, rowsOf, small } from './words'

/* One sentence about today, and why the session is as it is. Every word of it comes from something the program has really done, or that was really said: nothing is guessed. */

export interface Brief { kind: string; text: string; /** what stands behind it, in whole sentences */ why: string[]; /** a tap leads there instead of to the reasons */ act?: 'hurts' | 'settings' }

/** The side that is behind, as long as it gets more. */
export function stiffFor(s: State, today: string): { side: 0 | 1; from: string; until: string } | undefined {
  const { side, from } = s.stiff ?? {}
  return side === undefined || !from || daysBetween(from, today) >= STIFF.lasts ? undefined : { side, from, until: addDays(from, STIFF.lasts - 1) }
}
/** The split that stands still, as long as it gets help. */
export function stallFor(s: State, today: string): { track: string; what: NonNullable<NonNullable<State['stall']>['what']>; from: string; until: string } | undefined {
  const x = s.stall
  return !x?.what || daysBetween(x.from, today) >= STALL.lasts ? undefined : { track: x.track, what: x.what, from: x.from, until: addDays(x.from, STALL.lasts - 1) }
}
const stiffWhy = (x: NonNullable<ReturnType<typeof stiffFor>>, today: string) => `You said on ${dateName(x.from, today)}: ${small(LEG[x.side])}, your hips stay clearly higher. That side goes first and gets ${STIFF.seconds} seconds more, until ${dateName(x.until, today)}.`
const stallWhy = (x: NonNullable<ReturnType<typeof stallFor>>, today: string) => `Your ${SPLIT[x.track]} had stood still for eight weeks. ${helpFor(x.track, x.what)} Until ${dateName(x.until, today)}.`

/** Is anything of this session really softer because it is sore there? What does not work there stays as it is. */
function softened(s: State, p: Plan, now: Date): boolean {
  const of = (x: Plan) => JSON.stringify(x.items.map((i) => [i.ex.id, i.side, i.seconds, i.soft, i.beats]))
  return of(planned({ ...s, sore: undefined, soreAt: undefined }, now)) !== of(p)
}

interface Day { state: State; plan: Plan; live: Live | null; done: boolean; today: string; now: Date }

/** What comes on the next day. */
export const nextOf = ({ state: s, done, today, now }: Pick<Day, 'state' | 'done' | 'today' | 'now'>) => /* whoever trained right after getting up will do so tomorrow, too: at that hour another one may be due than in the evening */ tomorrow(s, today, done && s.log.at(-1)?.am ? 8 : now.getHours())

export function briefOf({ state: s, plan, live, done, today, now }: Day): Brief {
  const { session, items } = plan, then = `Tomorrow: ${small(nextOf({ state: s, done, today, now }).title)}.`
  if (unread && !s.log.length) return { kind: 'unread', text: 'Your progress could not be read. Do you have a copy?', why: [], act: 'settings' }
  // of the session that waits: it may be the short one, or have been made shorter
  if (live) { const did = Math.round(live.run.total / 60), left = Math.max(1, Math.round(toGo(live.run) / 60)); return { kind: 'left', text: did ? `${did} of ${did + left} minutes are done.` : 'You have only just begun.', why: [] } }
  const over = askQuiet(s, today), all = pains(s), hurt = all[0], rests = hurt && `${restOf(hurt, today)}${all.length > 1 ? `, ${all.length - 1} more ${all.length > 2 ? 'places' : 'place'} too` : ''}.`
  if (over) return { kind: 'quiet', text: QUIET[over.spot], why: [], act: 'hurts' }
  if (!items.length) return { kind: 'none', text: rests ?? 'Too much hurts to stretch today.', why: [], act: 'hurts' }
  if (done) return { kind: 'done', text: then, why: [] }
  if (hurt) return { kind: 'hurt', text: rests!, why: [], act: 'hurts' }
  if (plan.light) return { kind: 'back', text: `${backOf(s, today) ?? 'One easy round of everything'}.`, why: [backWhy(s, today, now)] }
  if (plan.sore) return { kind: 'sore', text: softened(s, plan, now) ? 'Softer today where you are sore.' : 'Gentle enough today where you are sore.', why: [], act: 'hurts' }
  if (plan.early) return { kind: 'early', text: 'Just up: easy on your back.', why: ['Right after sleep the discs of your spine are fuller. What rounds your back far has something softer in its place.'] }
  // a step that has not been trained yet, and that is new: not one she was brought back to
  const fresh = items.find((i) => { const t = s.tracks[i.track]; return !!t && t.lv > 0 && !t.n && s.steps?.some((x) => x.t === i.track && x.ex === stepAt(i.track, t.lv) && x.d === t.since) && !i.standIn && !i.prep })
  if (fresh) return { kind: 'step', text: `New step today: ${small(stepTitle(fresh.track, stepAt(fresh.track, s.tracks[fresh.track].lv)))}.`, why: ['You reached it with what you said after your last sessions.'] }
  const extra = items.find((i) => i.stiff), stiff = stiffFor(s, today)
  if (extra && stiff) return { kind: 'stiff', text: `${LEG[stiff.side]} gets ${extra.seconds} seconds more.`, why: [stiffWhy(stiff, today)] }
  const stall = stallFor(s, today)
  if (stall && stall.track === session.hero) return { kind: 'stall', text: `More help for your ${SPLIT[stall.track]} these weeks.`, why: [stallWhy(stall, today)] }
  if (!s.log.length) return { kind: 'first', text: 'Your first session. Everything is shown and said.', why: [] }
  // what comes after today: as if today were done
  const after = tomorrow({ ...s, log: [...s.log, { d: today, s: session.id, m: plan.minutes, ...(plan.place === 'bed' ? { bed: true } : {}) }] }, today, now.getHours())
  return { kind: 'usual', text: after.id === session.id ? `${session.title} today, and again tomorrow.` : `${session.title} today, ${small(after.title)} tomorrow.`, why: [] }
}

/** What the session is made of: which stretches serve which goal, the split of the day first. The way into each position belongs to it, so that the minutes are together those of the session. */
export function goalsOf(plan: Plan): { goal: string; text: string; names: string[]; minutes: number }[] {
  const all = new Map<string, { names: string[]; seconds: number }>()
  for (const r of rowsOf(plan.items)) {
    const id = GOALS.find((g) => [...g.way, ...g.help].includes(r.track))?.id ?? 'back', x = all.get(id) ?? { names: [], seconds: 0 }
    if (!x.names.includes(r.ex.name)) x.names.push(r.ex.name)
    x.seconds += r.items.reduce((n, i) => n + i.seconds + i.ready, 0)
    all.set(id, x)
  }
  const hero = TRACKS[plan.session.hero].id, place = (id: string) => (id === hero ? -1 : GOALS.findIndex((g) => g.id === id) + (id === 'back' ? 99 : 0))
  const list = [...all].sort((a, b) => place(a[0]) - place(b[0])), sum = list.reduce((n, [, x]) => n + x.seconds, 0), whole = minutesOf(plan.items), share = list.map(([, x]) => (x.seconds / sum) * whole), min = share.map((x) => Math.max(1, Math.floor(x)))
  // what is left over goes where the most was cut off
  for (let left = whole - min.reduce((a, b) => a + b, 0); left > 0; left--) { const k = share.map((x, i) => x - min[i]).reduce((b, x, i, l) => (x > l[b] ? i : b), 0); min[k]++ }
  return list.map(([id, x], i) => ({ goal: id, text: `For ${id === 'back' ? 'backbends' : id === 'knot' ? 'the knot and the reach' : id === 'feet' ? 'point and arch' : `the ${SPLIT[id]}`}`, names: x.names, minutes: min[i] }))
}

/** The one thing worth knowing on the page of the progress: something the program does differently because of what was said, or a step that was just reached. */
export function insightOf(s: State, today: string): { kind: string; title: string; text: string } | undefined {
  const stiff = stiffFor(s, today), stall = stallFor(s, today), step = s.steps?.at(-1)
  if (stiff) return { kind: 'stiff', title: 'A little extra for one side', text: stiffWhy(stiff, today) }
  if (stall) return { kind: 'stall', title: `Help for your ${SPLIT[stall.track]}`, text: stallWhy(stall, today) }
  if (step && daysBetween(step.d, today) < 14 && s.tracks[step.t] && stepAt(step.t, s.tracks[step.t].lv) === step.ex) return { kind: 'step', title: capital(stepTitle(step.t, step.ex)), text: `Reached on ${dateName(step.d, today)}, for ${TRACKS[step.t].goal}.` }
  return undefined
}
