import { describe, expect, it } from 'vitest'
import { nextSession, plan, question } from './plan'
import { begin } from './run'
import { end, mayStep, rate, say, start, takeBack, type Ended } from './session'
import { simulate } from './simulate'
import { fresh } from './store'
import type { State } from './types'
import { addDays } from '@/lib/day'

/* "How was the front split?" The answer changes what the app asks for, and when. */

const when = (day: string) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d, 20) }
/** A whole session on that day; the questions about the ladders are asked only where the test is about them. */
function did(s: State, day: string, asks = false): Ended {
  const n = start(s, when(day), false), { items } = n.live.plan
  if (!asks) n.live.plan.asks = []
  const work: Record<string, number> = {}
  for (const i of items) { const key = i.prep ? `${i.track}+` : i.track; work[key] = (work[key] ?? 0) + i.seconds }
  return end({ state: n.state, live: { ...n.live, run: { ...begin(items), n: items.length - 1, over: true, phase: 'work', t: items.at(-1)!.seconds, work, total: items.reduce((t, i) => t + i.ready + i.seconds, 0) } as typeof n.live.run } })
}
const base = simulate({ count: 2, yes: () => false }).state, day = '2027-01-06'

describe('how the split felt', () => {
  it('is asked after a real session, not after a short one', () => {
    expect(did(base, day).hero).toBe('front')
    expect(did(fresh(), day).hero).toBe('front')
    // one thing at a time: not where a ladder has a question
    const e = did(base, day, true)
    expect([e.asks.length > 0, e.hero]).toEqual([true, undefined])
  })
  it('just right: nothing changes but the note', () => {
    const e = did(base, day), r = rate(e, 'right', day)
    expect(r.state.log.at(-1)).toMatchObject({ felt: 'right' })
    expect(r.state.tracks).toEqual(e.state.tracks)
  })
  it('too easy: the next step may come right away, and otherwise the question comes next time', () => {
    const e = rate(did(base, day), 'easy', day), q = mayStep(e)
    expect(q).toMatchObject({ track: 'front', kind: 'next' })
    const yes = say(e, q!, true, day, true)
    expect(yes.state.tracks.front.lv).toBe(e.state.tracks.front.lv + 1)
    expect(yes.state.log.at(-1)).toMatchObject({ felt: 'easy' })
    expect(mayStep(yes)).toBeUndefined()
    // and it can be taken back
    expect(takeBack(yes, 'front', day).state.tracks.front.lv).toBe(e.state.tracks.front.lv)
    // no answer, just closed: the next front split day asks
    let s = e.state, d = day
    do { d = addDays(d, 1); if (nextSession(s).id === 'A') break; s = did(s, d).state } while (d < '2027-01-20')
    expect(plan(s, when(d)).asks.map((a) => a.track)).toContain('front')
  })
  it('too hard: counts as made easier, and nobody asks for more the next time', () => {
    const e = rate(did(base, day), 'hard', day)
    expect(e.state.log.at(-1)).toMatchObject({ felt: 'hard', eased: ['front'] })
    expect(e.state.tracks.front.ask).toBeGreaterThanOrEqual(e.state.tracks.front.n + 2)
    expect(e.hero).toBe('front')
  })
  it('three times too hard: the app offers the step before', () => {
    let s = simulate({ count: 24 }).state, d = '2027-01-28', n = 0
    expect(s.tracks.front.lv).toBeGreaterThan(0)
    for (; n < 12; n++, d = addDays(d, 1)) {
      if (plan(s, when(d)).asks.some((a) => a.kind === 'back' && a.track === 'front')) break
      const e = did(s, d)
      s = e.hero === 'front' ? rate(e, 'hard', d).state : e.state
    }
    expect(plan(s, when(d)).asks.some((a) => a.kind === 'back' && a.track === 'front'), `after ${n} days`).toBe(true)
    expect(question(s, 'front')).toBeDefined()
  })
})
