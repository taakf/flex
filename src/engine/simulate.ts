import { addDays, dayKey } from '@/lib/day'
import { finish, notYet, offer, plan, setLevel, type Plan } from './plan'
import { fresh } from './store'
import type { Muscle, State } from './types'

/** Train for some days and look at what happened. `days(i)` says whether there is training that day, `yes` how the question is answered. */
export function simulate(o: {
  count: number
  days?: (i: number) => boolean
  short?: (i: number) => boolean
  yes?: (track: string, i: number) => boolean
  hour?: number
  /** every session in bed */
  bed?: boolean
  start?: State
}) {
  let s = o.start ?? fresh()
  const plans: { day: number; plan: Plan; state: State; offered?: string }[] = []
  for (let i = 0; i < o.count; i++) {
    if (o.days && !o.days(i)) continue
    const [y, m, d] = addDays('2027-01-04', i).split('-').map(Number)
    const now = new Date(y, m - 1, d, o.hour ?? 20)
    if (o.bed) s = { ...s, bed: dayKey(now) }
    const p = plan(s, now, o.short?.(i) ?? false)
    const did = new Set(p.items.map((x) => x.track))
    s = finish(s, p, did, now)
    const q = offer(s, p, did)
    if (q) s = o.yes?.(q, i) ?? true ? setLevel(s, q, (s.tracks[q]?.lv ?? 0) + 1) : notYet(s, q)
    plans.push({ day: i, plan: p, state: s, offered: q })
  }
  return { state: s, plans }
}

/** Minutes of work per side and week for each part of the body. */
export function weekly(plans: Plan[], weeks: number): Partial<Record<Muscle, number>> {
  const sum: Partial<Record<Muscle, number>> = {}
  for (const p of plans) for (const i of p.items) {
    for (const [m, share] of Object.entries(i.ex.works) as [Muscle, number][]) {
      sum[m] = (sum[m] ?? 0) + (i.seconds * share) / (i.side ? 2 : 1) / 60 / weeks
    }
  }
  return sum
}