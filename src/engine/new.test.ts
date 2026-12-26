import { describe, expect, it } from 'vitest'
import { addDays, dayKey } from '@/lib/day'
import { finish, levelOf, plan, setLevel, stalled, stalls, type Question } from './plan'
import { TRACKS } from './program'
import { begin, leaving, skip } from './run'
import { simulate, weekly } from './simulate'
import { fresh } from './store'
import type { PlayItem, State } from './types'

const START = '2027-01-04'
const at = (i: number, hour = 20) => { const [y, m, d] = addDays(START, i).split('-').map(Number); return new Date(y, m - 1, d, hour) }
const never = () => false
const hero = (i: PlayItem[], t: string) => new Set(i.filter((x) => x.track === t && !x.prep).map((x) => x.set)).size

/** three years with an answer whenever a split stands still */
function years(yes: (q: Question, i: number) => boolean, what: { front: 'front' | 'back'; middle: 'inner' }, days = 1095, start?: State) {
  let s = start ?? fresh()
  const out = []
  for (let i = 0; i < days; i++) {
    const now = at(i), p = plan(s, now)
    s = finish(s, p, new Set(p.items.map((x) => x.track)), now, { answers: p.asks.map((q) => ({ q, yes: yes(q, i) })) })
    out.push({ i, p, s })
    const st = stalls(s, dayKey(now)) as 'front' | 'middle' | undefined
    if (st) s = stalled(s, st, what[st], dayKey(now))
  }
  return out
}

describe('new rules', () => {
  it('feet keep at least five minutes a week on every step', () => {
    const base = simulate({ count: 60, yes: never }).state
    for (const lv of [0, 1, 2]) {
      const s = setLevel(base, 'instep', lv, addDays(START, 60))
      const { plans } = simulate({ count: 42, yes: never, start: { ...s, log: s.log.map((e, n) => ({ ...e, d: addDays(START, n - s.log.length) })) } })
      const w = weekly(plans.slice(14).map((x) => x.plan), 4)
      expect(w.instep, TRACKS.instep.levels[lv].ex).toBeGreaterThanOrEqual(5)
    }
  })
  it('never longer than 26 minutes in three years, also when a split stands still, and the split keeps its three sets', () => {
    const answers: [string, (q: Question, i: number) => boolean][] = [['always', () => true], ['never', never], ['every third', (_, i) => i % 3 === 0], ['every ninth', (_, i) => i % 9 === 0], ['no splits', (q) => !['front', 'middle'].includes(q.track)]]
    for (const [name, yes] of answers) for (const front of ['front', 'back'] as const) {
      const all = years(yes, { front, middle: 'inner' })
      expect(Math.max(...all.map((x) => x.p.minutes)), name).toBeLessThanOrEqual(26)
      for (const { p, s, i } of all) {
        const t = p.session.hero, x = p.items.filter((k) => k.track === t && !k.prep)
        if (i < 60 || x[0].seconds !== 90 || s.stall && s.stall.track === t) continue
        expect(hero(p.items, t), `${name} day ${i}`).toBe(3)
      }
    }
  })
  it('my inner thighs: the frog is there, also on the last steps of the middle split', () => {
    const base = simulate({ count: 121 }).state
    const s = stalled(setLevel(base, 'middle', 4, addDays(START, 121)), 'middle', 'inner', addDays(START, 121))
    const p = plan(s, at(121))
    expect(p.session.id).toBe('B')
    // two of the half frog, and the plain one that opens it
    expect(new Set(p.items.filter((x) => x.track === 'frog').map((x) => x.set)).size).toBe(3)
    expect(p.items.filter((x) => x.track === 'frog').map((x) => x.ex.id)).toEqual(['frog', ...Array(4).fill('halffrog')])
    expect(p.minutes).toBeLessThanOrEqual(26)
  })
  it('after "not yet" for three weeks every ladder that can go on was asked about, and none is asked about in every session', () => {
    const all = years(never, { front: 'front', middle: 'inner' }, 22), n: Record<string, number> = {}
    for (const { p } of all) for (const q of p.asks) n[q.track] = (n[q.track] ?? 0) + 1
    for (const t of ['front', 'middle', 'fold', 'hipflex', 'shoulders', 'frog', 'straddle', 'lizard', 'hips', 'knot', 'instep', 'back']) expect(n[t], t).toBeGreaterThan(0)
    for (const [t, k] of Object.entries(n)) expect(k, t).toBeLessThanOrEqual(7)
  })
  it('rocking the baby in the morning is no step toward a leg behind the head', () => {
    const { state, plans } = simulate({ count: 500, hour: 7 })
    expect(levelOf(state, 'hips')).toBe(TRACKS.hips.levels.findIndex((l) => l.ex === 'foottoface'))
    expect(plans.some((x) => x.plan.items.some((i) => i.ex.id === 'cradle'))).toBe(true)
  })
  it('butt back is not said while the sit bone hurts', () => {
    const base = simulate({ count: 21, yes: never }).state
    const s: State = { ...base, hurt: { spot: 'sitbone', from: addDays(START, 21), until: addDays(START, 28) } }
    const line = (x: State) => plan(x, at(21)).items.find((i) => i.track === 'middle')!.ex
    expect(line(base).how).toMatch(/Butt back/)
    expect(line(s).how).not.toMatch(/Butt back/)
    expect(line(s).hold).not.toMatch(/Butt back/)
  })
  it('from the edge straight into the first bridge: no way out in between', () => {
    // the ladder starts with the edge now, so the first bridge is its second picture
    const s = setLevel(fresh(), 'back', 1)
    const p = plan({ ...s, seen: ['wrists'] }, at(0))
    const n = p.items.findIndex((i) => i.ex.id === 'bridgeup')
    expect(p.items[n - 1].ex.id).toBe('chestedge')
    let r = { ...begin(p.items), n: n - 1, phase: 'work' as const, t: 59 }
    expect(leaving(skip(r))).toBe(false)
  })
})
