import { it } from 'vitest'
import { simulate, weekly } from './simulate'
import { TRACKS } from './program'
import type { Plan } from './plan'

/* Prints the numbers for a look with human eyes: npx vitest run table */
const line = (p: Plan) => {
  const out: string[] = []
  for (const i of p.items) {
    const press = i.beats.filter((b) => b.sound === 'press').length
    const text = `${i.seconds}s${press ? ` p${press}` : ''}${i.prep ? ' (opens)' : ''}${i.standIn ? ' *' : ''}`
    const last = out.at(-1)
    if (i.side === 1) continue
    if (last?.startsWith(`${i.ex.id}:`)) out[out.length - 1] = `${last} + ${text}`
    else out.push(`${i.ex.id}: ${text}${i.side === 0 ? '/side' : ''}`)
  }
  return out.join(' | ')
}

it('prints the program', () => {
  const show = (title: string, o: Parameters<typeof simulate>[0], from: number, to: number) => {
    const { plans } = simulate(o)
    const mine = plans.filter((p) => p.day >= from && p.day < to)
    const w = weekly(mine.map((p) => p.plan), (to - from) / 7)
    console.log(`${title}\n  minutes: ${mine.map((p) => `${p.plan.session.id}${p.plan.minutes}`).join(' ')}\n  ` + Object.entries(w).sort((a, b) => b[1]! - a[1]!).map(([m, v]) => `${m} ${v!.toFixed(1)}`).join(' | '))
  }
  const no = () => false
  show('week 1', { count: 60, yes: no }, 0, 7)
  show('week 3', { count: 60, yes: no }, 14, 21)
  show('week 5', { count: 90, yes: no }, 28, 35)
  show('weeks 7-8 (full, first pictures)', { count: 90, yes: no }, 42, 56)
  show('5 days a week, weeks 9-12', { count: 90, yes: no, days: (i) => i % 7 < 5 }, 63, 84)
  show('weeks 7-12, always yes', { count: 200 }, 42, 84)
  show('months 4-6, always yes', { count: 200 }, 90, 180)
  show('week 80, always yes', { count: 760 }, 560, 574)
  const { plans } = simulate({ count: 60, yes: no })
  for (const d of [0, 1, 8, 9, 14, 15, 28, 29, 44, 45]) {
    const p = plans[d].plan
    console.log(`day ${d + 1} ${p.session.title} ${p.minutes} min\n   ${line(p)}`)
  }
  const long = simulate({ count: 1100 })
  for (const d of [60, 61, 120, 121, 200, 201, 202, 203, 300, 301, 302, 303, 500, 501, 502, 503, 800, 801, 802, 803, 1090, 1091, 1092, 1093]) {
    const p = long.plans[d].plan
    console.log(`always yes, day ${d + 1} ${p.session.title} ${p.minutes} min\n   ${line(p)}`)
  }
  const when: Record<string, string[]> = {}
  for (const p of long.plans) if (p.asked) (when[p.asked.track] ??= []).push(`${Math.round(p.day / 7)}w${p.asked.kind === 'next' ? '' : p.asked.kind[0]}`)
  console.log('fastest possible climb:\n  ' + Object.entries(when).map(([t, x]) => `${TRACKS[t].title}: ${x.slice(0, 40).join(' ')}`).join('\n  '))
})
