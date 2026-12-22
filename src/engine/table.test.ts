import { it } from 'vitest'
import { simulate, weekly } from './simulate'
import { TRACKS } from './program'

/* Prints the numbers for a look with human eyes: npx vitest run table */
it('prints the program', () => {
  const show = (title: string, o: Parameters<typeof simulate>[0], from: number, to: number) => {
    const { plans } = simulate(o)
    const mine = plans.filter((p) => p.day >= from && p.day < to)
    const w = weekly(mine.map((p) => p.plan), (to - from) / 7)
    console.log(`${title}\n  minutes: ${mine.map((p) => p.plan.minutes).join(' ')}\n  ` + Object.entries(w).sort((a, b) => b[1]! - a[1]!).map(([m, v]) => `${m} ${v!.toFixed(1)}`).join(' | '))
  }
  const no = () => false
  show('week 1', { count: 60, yes: no }, 0, 7)
  show('week 3', { count: 60, yes: no }, 14, 21)
  show('weeks 4-5 (full, first pictures)', { count: 60, yes: no }, 21, 35)
  show('5 days a week, weeks 5-7', { count: 60, yes: no, days: (i) => i % 7 < 5 }, 28, 49)
  show('weeks 7-12, always yes', { count: 200 }, 42, 84)
  show('months 4-6, always yes', { count: 200 }, 90, 180)
  show('week 80, always yes', { count: 760 }, 560, 574)
  const { plans } = simulate({ count: 30, yes: no })
  for (const d of [0, 1, 10, 11, 22, 23]) {
    const p = plans[d].plan
    console.log(`day ${d + 1} ${p.session.title} ${p.minutes} min\n` + p.items.map((i) => `   ${i.group + 1} ${i.ex.name}${i.side ? ` ${i.side}` : ''} ${i.seconds}s${i.beats.some((b) => b.sound === 'press') ? ', 2 presses' : i.beats.length ? ', deeper' : ''}`).join('\n'))
  }
  const long = simulate({ count: 900 })
  const when: Record<string, string[]> = {}
  for (const p of long.plans) if (p.offered) (when[p.offered] ??= []).push(`${Math.round(p.day / 7)}w`)
  console.log('fastest possible climb: ' + Object.entries(when).map(([t, x]) => `${TRACKS[t].title}: ${x.join(' ')}`).join('\n  '))
})