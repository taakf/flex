import { describe, expect, it } from 'vitest'
import { addDays, dayKey } from '@/lib/day'
import { easier, finish, hurts, levelOf, MOST, plan, setLevel, stalled, stalls, type Question } from './plan'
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
  it('never longer than it may be in three years, four minutes more while a split stands still, and the split keeps its three sets', () => {
    const answers: [string, (q: Question, i: number) => boolean][] = [['always', () => true], ['never', never], ['every third', (_, i) => i % 3 === 0], ['every ninth', (_, i) => i % 9 === 0], ['no splits', (q) => !['front', 'middle'].includes(q.track)]]
    for (const [name, yes] of answers) for (const front of ['front', 'back'] as const) {
      const all = years(yes, { front, middle: 'inner' })
      for (const { p, i } of all) expect(p.minutes, `${name} day ${i}`).toBeLessThanOrEqual(MOST[p.session.hero] + 4)
      for (const { p, s, i } of all) {
        const t = p.session.hero, x = p.items.filter((k) => k.track === t && !k.prep)
        if (i < 60 || x[0].seconds !== 90 || s.stall && s.stall.track === t) continue
        // at home the machine has two holds in the place of the last one on the floor
        expect(hero(p.items, t), `${name} day ${i}`).toBe(t === 'middle' ? 4 : 3)
      }
    }
  })
  it('my inner thighs: the half frog comes right after the frog, also on the last step before the legs go up', () => {
    const base = simulate({ count: 121 }).state
    const s = stalled(setLevel(base, 'middle', 3, addDays(START, 121)), 'middle', 'inner', addDays(START, 121))
    const p = plan(s, at(121))
    expect(p.session.id).toBe('B')
    expect(p.items.filter((x) => x.track === 'frog').map((x) => [x.ex.id, x.seconds])).toEqual([['frog', 60], ['halffrog', 60], ['halffrog', 60]])
    // and what helps comes on top: the split keeps its time
    expect(hero(p.items, 'middle')).toBe(4)
    expect(p.minutes).toBeLessThanOrEqual(MOST.middle + 4)
  })
  it('after "not yet" for three weeks every ladder that can go on was asked about, and none is asked about in every session', () => {
    const all = years(never, { front: 'front', middle: 'inner' }, 22), n: Record<string, number> = {}
    for (const { p } of all) for (const q of p.asks) n[q.track] = (n[q.track] ?? 0) + 1
    for (const t of ['front', 'middle', 'fold', 'straddle', 'round', 'lying', 'hips', 'instep']) expect(n[t], t).toBeGreaterThan(0)
    for (const [t, k] of Object.entries(n)) expect(k, t).toBeLessThanOrEqual(7)
  })
  it('once the first pigeon is easy the foot goes further forward, on both days, and the first one is still there on a sore day', () => {
    const { plans } = simulate({ count: 60 }), from = plans.findIndex((x) => levelOf(x.state, 'hips') > 0)
    expect(from).toBeLessThan(12)
    const had = (k: typeof plans) => new Set(k.flatMap((x) => x.plan.items.filter((i) => i.ex.id.startsWith('pigeon')).map((i) => `${x.plan.session.id} ${i.ex.id}`)))
    expect([...had(plans.slice(0, from + 1))].sort()).toEqual(['A pigeon', 'B pigeon'])
    expect([...had(plans.slice(from + 1))].sort()).toEqual(['A pigeonfar', 'B pigeonfar'])
  })
  it('the pigeon in the morning is no step toward a leg behind the head', () => {
    const { state, plans } = simulate({ count: 500, hour: 7 })
    expect(levelOf(state, 'hips')).toBe(TRACKS.hips.levels.findIndex((l) => l.ex === 'foottoface'))
    expect(plans.some((x) => x.plan.items.some((i) => i.ex.id === 'pigeon'))).toBe(true)
  })
  it('butt back is not said while the sit bone hurts', () => {
    const base = simulate({ count: 21, yes: never }).state
    const s: State = { ...base, hurt: { spot: 'sitbone', from: addDays(START, 21), until: addDays(START, 28) } }
    const line = (x: State) => plan(x, at(21)).items.find((i) => i.track === 'middle')!.ex
    expect(line(base).tip).toBe('Back flat like a table')
    expect(line(s).tip).toBeUndefined()
    for (const x of [line(s).how, line(s).hold]) expect(x).not.toMatch(/back/i)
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

describe('the deep ones', () => {
  const top = simulate({ count: 500, place: 'anywhere' })
  /** the last day on which this one is what its ladder shows */
  const last = (ex: string) => { const d = top.plans.findLast((p) => p.plan.items.some((i) => i.ex.id === ex && !i.standIn && !i.prep))!; expect(d, ex).toBeDefined(); return { s: top.plans[top.plans.indexOf(d) - 1].state, now: at(d.day), n: d.plan.items.findIndex((i) => i.ex.id === ex && !i.prep) } }
  it('"Too hard" leads down to the floor, off the neck, or to the round fold', () => {
    for (const [ex, flat] of [['oversplitback', 'splitlow'], ['oversplit', 'split'], ['oversplitboth', 'split'], ['middleover', 'middle'], ['ploughbed', 'lyingcurl'], ['kneesears', 'lyingcurl'], ['lbh2', 'tortoiseclasp'], ['halfknot', 'tortoiseclasp'], ['knot', 'tortoiseclasp']]) {
      const { s, now, n } = last(ex), p = plan(s, now)
      expect(p.items[n].ex.id).toBe(ex)
      expect(easier(s, p, n, now)[n].ex.id, ex).toBe(flat)
    }
  })
  it('nothing raised or behind the head when it is sore, hurts, in bed or in the short version', () => {
    for (const ex of ['oversplitboth', 'middleover', 'kneesears', 'knot']) {
      const { s, now } = last(ex), d = dayKey(now), ids = (x: State, short = false) => plan(x, now, short).items.map((i) => i.ex.id)
      for (const x of [ids({ ...s, sore: d }), ids(hurts(s, 'hip', d)), ids(hurts(s, 'sitbone', d)), ids(hurts(s, 'neck', d)), ids(s, true), ids({ ...s, bed: d })]) expect(x, ex).not.toContain(ex)
    }
  })
  it('both legs behind the head or the back only right after each leg alone', () => {
    for (const { plan: p } of top.plans) {
      const x = p.items.map((i) => i.ex.id), k = x.findIndex((i) => ['lbh2', 'halfknot', 'knot'].includes(i))
      if (k < 0) continue
      expect(x[k - 1]).toBe('lbback')
    }
  })
  it('the chest hangs from a bed, and without one it lies on the floor', () => {
    const s = setLevel(top.state, 'shoulders', 2, addDays(START, 499)), s0 = s.log.at(-1)!.s === 'B' ? s : { ...s, log: s.log.slice(0, -1) }, now = at(500)
    const ids = (x: State) => plan(x, now).items.filter((i) => i.track === 'shoulders').map((i) => i.ex.id)
    expect(ids(s0)).toContain('chesthang')
    const p = ids({ ...s0, missing: { d: dayKey(now), needs: ['bed'] } })
    expect(p).not.toContain('chesthang')
    expect(p).toContain('puppychin')
  })
})
