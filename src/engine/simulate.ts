import { addDays, dayKey } from '@/lib/day'
import { finish, plan, type Plan, type Question } from './plan'
import { fresh } from './store'
import type { Muscle, State } from './types'

export interface Did { day: number; plan: Plan; state: State; asked?: Question; yes?: boolean }

/** Train for some days and look at what happened. `days(i)` says whether there is training that day, `yes` how the question is answered. */
export function simulate(o: {
  count: number
  days?: (i: number) => boolean
  short?: (i: number) => boolean
  yes?: (q: Question, i: number) => boolean
  /** ladders made easier that day */
  eased?: (i: number) => string[]
  sore?: (i: number) => boolean
  hour?: number
  place?: 'home' | 'bed'
  start?: State
}) {
  let s = o.start ?? fresh()
  const plans: Did[] = []
  for (let i = 0; i < o.count; i++) {
    if (o.days && !o.days(i)) continue
    const [y, m, d] = addDays('2027-01-04', i).split('-').map(Number)
    const now = new Date(y, m - 1, d, o.hour ?? 20)
    if (o.place === 'bed') s = { ...s, bed: dayKey(now) }
    if (o.place === 'home') s = { ...s, place: 'home' }
    if (o.sore?.(i)) s = { ...s, sore: dayKey(now) }
    const p = plan(s, now, o.short?.(i) ?? false)
    const yes = p.ask ? o.yes?.(p.ask, i) ?? true : undefined
    s = finish(s, p, new Set(p.items.map((x) => x.track)), now, { answers: p.ask ? [{ q: p.ask, yes: yes! }] : [], eased: o.eased?.(i) })
    plans.push({ day: i, plan: p, state: s, asked: p.ask, yes })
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
