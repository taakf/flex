import { addDays, dayKey } from '@/lib/day'
import { finish, HOWLOW, levelOf, lowered, plan, question, rungOf, type Answer, type Plan, type Question } from './plan'
import { LOWS, STEP, TRACKS } from './program'
import { fresh } from './store'
import type { Low, Muscle, State } from './types'

export interface Did { day: number; plan: Plan; state: State; answers: Answer[] }

/** Train for some days and look at what happened. `days(i)` says whether there is training that day, `yes` how a question is answered. */
export function simulate(o: {
  count: number
  days?: (i: number) => boolean
  short?: (i: number) => boolean
  yes?: (q: Question, i: number) => boolean
  /** how low a split gets. Without it: as low as its step asks for, and to the next one every third time, if that is a yes */
  low?: (track: string, i: number) => Low
  /** ladders made easier that day */
  eased?: (i: number) => string[]
  sore?: (i: number) => boolean
  hour?: number | ((i: number) => number)
  place?: 'home' | 'anywhere' | 'bed'
  /** evenings in bed, some of them */
  bed?: (i: number) => boolean
  start?: State
}) {
  let s = o.start ?? fresh()
  const plans: Did[] = []
  for (let i = 0; i < o.count; i++) {
    if (o.days && !o.days(i)) continue
    const [y, m, d] = addDays('2027-01-04', i).split('-').map(Number)
    const now = new Date(y, m - 1, d, (typeof o.hour === 'function' ? o.hour(i) : o.hour) ?? 20)
    if (o.place === 'bed' || o.bed?.(i)) s = { ...s, bed: dayKey(now) }
    if (o.place === 'home' || o.place === 'anywhere') s = { ...s, place: o.place }
    if (o.sore?.(i)) s = { ...s, sore: dayKey(now) }
    const p = plan(s, now, o.short?.(i) ?? false)
    const answers = p.asks.map((q) => ({ q, yes: o.yes?.(q, i) ?? true }))
    const eased = o.eased?.(i), hero = p.session.hero, on = levelOf(s, hero) > 0 && !eased?.includes(hero) && p.items.some((x) => x.track === hero && x.beats.some((b) => b.text === HOWLOW))
    s = finish(s, p, new Set(p.items.map((x) => x.track)), now, { answers, eased })
    if (on || (o.low && p.items.some((x) => x.beats.some((b) => b.text === HOWLOW)))) {
      const at = rungOf(s, hero), q = question(s, hero), t = s.tracks[hero], due = t.n >= (t.ask ?? TRACKS[hero].levels[levelOf(s, hero)].ask ?? 3), looks = (n: number) => LOWS.find((l) => STEP[l] === n)!, here: Low = at < STEP.flat ? looks(at) : 'fingers'
      s = lowered(s, hero, o.low?.(hero, i) ?? (q && due && (o.yes?.(q, i) ?? true) ? (at < STEP.flat ? looks(at + 1) : 'flat') : here), dayKey(now))
    }
    plans.push({ day: i, plan: p, state: s, answers })
  }
  return { state: s, plans }
}

/** Minutes of work per side and week for each part of the body. */
export function weekly(plans: Plan[], weeks: number): Partial<Record<Muscle, number>> {
  const sum: Partial<Record<Muscle, number>> = {}
  for (const p of plans) for (const i of p.items) {
    for (const [m, share] of Object.entries(i.ex.works) as [Muscle, number][]) {
      sum[m] = (sum[m] ?? 0) + (i.seconds * share) / (i.side === undefined ? 1 : 2) / 60 / weeks
    }
  }
  return sum
}
