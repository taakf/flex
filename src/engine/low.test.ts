import { describe, expect, it } from 'vitest'
import { depthName, depths, depthSaid, place, settled } from './depth'
import { exerciseOf, HOWLOW, nextSession, plan, rungOf, setLevel } from './plan'
import { liftOn, LOWS, STEP, TRACKS } from './program'
import { begin } from './run'
import { end, sank, say, start, takeBack, type Ended } from './session'
import { simulate } from './simulate'
import { fresh, parse } from './store'
import type { Low, State } from './types'
import { addDays } from '@/lib/day'

/* "How low did you get?" The answer decides the step of the split, and draws its way to the floor. */

const when = (day: string) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d, 20) }
/** A whole session on that day. */
function did(s: State, day: string, short = false): Ended {
  const n = start(s, when(day), short), { items } = n.live.plan
  const work: Record<string, number> = {}
  for (const i of items) { const key = i.prep ? `${i.track}+` : i.track; work[key] = (work[key] ?? 0) + i.seconds }
  return end({ state: n.state, live: { ...n.live, run: { ...begin(items), n: items.length - 1, over: true, phase: 'work', t: items.at(-1)!.seconds, work, by: undefined, total: items.reduce((t, i) => t + i.ready + i.seconds, 0) } as typeof n.live.run } })
}
const base = simulate({ count: 2, yes: () => false }).state, day = '2027-01-06', about = (e: Ended, track: string) => e.asks.filter((q) => q.track === track)
/** Every day from there on, each split as low as `low` says. */
function train(s: State, from: string, count: number, low: (track: string, n: number) => Low): State {
  const n: Record<string, number> = {}
  for (let i = 0; i < count; i++) { const d = addDays(from, i), e = did(s, d); s = e.hero ? sank(e, low(e.hero, n[e.hero] = (n[e.hero] ?? 0) + 1), d).state : e.state }
  return s
}

describe('how low the split got', () => {
  it('is asked after a real session, not after a short one', () => {
    expect(did(base, day).hero).toBe('front')
    expect(did(fresh(), day).hero).toBe('front')
    expect(did(base, day, true).hero).toBeUndefined()
  })
  it('leads straight to the step that looks like it, and never back', () => {
    for (const low of LOWS) {
      const e = sank(did(base, day), low, day)
      expect(rungOf(e.state, 'front'), low).toBe(STEP[low])
      expect(e.state.log.at(-1)).toMatchObject({ low })
      expect(e.state.log.at(-1)!.up).toBeUndefined()
    }
    const far = setLevel(base, 'front', 3, '2027-01-05')
    for (const low of LOWS) expect(rungOf(sank(did(far, day), low, day).state, 'front'), low).toBe(Math.max(3, STEP[low]))
  })
  it('with a leg up only a flat one goes on, one towel each time', () => {
    for (const track of ['front', 'middle'] as const) for (const lv of [4, 5, 6, 7, 9]) {
      let s = setLevel(base, track, lv, '2027-01-05'), from = day, e = did(s, from)
      while (e.hero !== track) { s = e.state; from = addDays(from, 1); e = did(s, from) }
      const now = rungOf(e.before, track)
      expect(rungOf(sank(e, 'fingers', from).state, track)).toBe(now)
      expect(rungOf(sank(e, 'flat', from).state, track)).toBe(now + 1)
      expect(sank(e, 'flat', from).state.log.at(-1)).toMatchObject({ up: liftOn(track, now) })
    }
    expect([liftOn('front', 3), liftOn('front', 4), liftOn('front', 6), liftOn('front', 8), liftOn('middle', 4), liftOn('middle', 5)]).toEqual([0, 1.25, 2.5, 7.5, 2.5, 5])
  })
  it('answers the question about the next step; only higher than a forearm says too little', () => {
    // the first step asks for its own sign after a while
    let s = base, d = day, e = did(s, d)
    for (let i = 0; i < 20 && !about(e, 'front').length; i++) { s = e.state; d = addDays(d, 1); e = did(s, d) }
    expect(about(e, 'front')).toHaveLength(1)
    expect(about(sank(e, 'higher', d), 'front')).toHaveLength(1)
    expect(about(sank(e, 'hand', d), 'front')).toHaveLength(0)
    const yes = say(sank(e, 'higher', d), about(e, 'front')[0], true, d)
    expect(rungOf(yes.state, 'front')).toBe(1)
    expect(yes.state.log.at(-1)).toMatchObject({ low: 'higher' })
    // further on, nobody asks for a sign at all
    let t = setLevel(base, 'front', 2, '2027-01-05')
    for (let i = 0; i < 21; i++) { const x = did(t, addDays(day, i)); expect(about(x, 'front')).toEqual([]); t = x.state }
  })
  it('can be taken back: the reading stays, the step too', () => {
    const e = did(base, day), up = sank(e, 'fist', day), back = takeBack(up, 'front', day)
    expect([rungOf(up.state, 'front'), rungOf(back.state, 'front')]).toEqual([3, 0])
    expect(back.state.log.at(-1)).toMatchObject({ low: 'fist' })
    // and no other answer brings it back
    const q = up.asks[0]
    if (q) expect(rungOf(say(back, q, false, day).state, 'front')).toBe(0)
  })
  it('three times higher than the step: the one before is offered, and a low one takes the offer away', () => {
    let s = setLevel(base, 'front', 3, '2027-01-05'), d = day, e = did(s, d), n = 0
    for (; n < 21 && !about(e, 'front').some((q) => q.kind === 'back'); n++) { s = e.hero === 'front' ? sank(e, 'hand', d).state : e.state; d = addDays(d, 1); e = did(s, d) }
    expect(about(e, 'front')[0]).toMatchObject({ kind: 'back', next: TRACKS.front.levels[2].ex })
    expect(s.log.filter((x) => x.low === 'hand')).toHaveLength(3)
    expect(about(sank(e, 'fist', d), 'front')).toEqual([])
    expect(rungOf(say(sank(e, 'hand', d), about(e, 'front')[0], true, d).state, 'front')).toBe(2)
  })
  it('a split that stands still for eight weeks is noticed, one that sinks is not', () => {
    const s = train(base, day, 70, () => 'forearm')
    expect(s.tracks.front.no).toBeGreaterThan(5)
    expect(rungOf(s, 'front')).toBe(1)
  })
  it('the last hold says when to feel for it, on every side, and only on a day that asks', () => {
    const of = (s: State, d: string, short = false) => plan(s, when(d), short).items.filter((i) => i.beats.some((b) => b.text === HOWLOW))
    const front = of(base, day)
    expect(front.map((i) => [i.track, i.side])).toEqual([['front', 0], ['front', 1]])
    for (const i of front) { const b = i.beats.at(-1)!; expect(b.text).toBe(HOWLOW); expect(i.seconds - b.at).toBe(20) }
    expect(of(base, day, true)).toEqual([])
    const middle = of(simulate({ count: 3 }).state, '2027-01-07')
    expect(middle.map((i) => i.track)).toEqual(['middle'])
    expect(nextSession(base).hero).toBe('front')
  })
  it('is kept, and what cannot be read is left out', () => {
    const s = sank(did(setLevel(base, 'front', 5, '2027-01-05'), day), 'flat', day).state, read = parse(JSON.stringify(s))!
    expect(read.log.at(-1)).toMatchObject({ low: 'flat', up: 1.25 })
    const odd = parse(JSON.stringify({ ...s, log: [{ ...s.log[0], low: 'deep', up: 3 }, { ...s.log[0], low: 'fist', up: 'x', felt: 'easy' }] }))!
    expect(odd.log.map((e) => [e.low, e.up, 'felt' in e])).toEqual([[undefined, undefined, false], ['fist', undefined, false]])
    expect(exerciseOf(read, 'front').id).toBe(TRACKS.front.levels[6].ex)
  })
})

describe('the way to the floor', () => {
  const s = train(base, day, 60, (_, n) => (n < 5 ? 'forearm' : n < 10 ? 'hand' : n < 14 ? 'fist' : 'flat'))
  it('has every reading of its own split, and goes on past flat', () => {
    const front = depths(s, 'front'), middle = depths(s, 'middle')
    expect(front.length).toBeGreaterThan(12)
    expect(middle.length).toBeGreaterThan(12)
    expect(front[0].cm).toBe(40)
    expect(front.at(-1)!.cm).toBeLessThan(-2)
    expect(depths(s, 'knot')).toEqual([])
  })
  it('one evening alone moves nothing', () => {
    const at = (...l: number[]) => settled(l.map((cm, i) => ({ d: addDays(day, i), cm }))).map((x) => x.cm)
    expect(at(18, 18, 40, 18, 18)).toEqual([18, 18, 18, 18, 18])
    expect(at(18, 18, 0, 18, 18)).toEqual([18, 18, 18, 18, 18])
    expect(at(40, 18)).toEqual([40, 29])
    // lower for good: it follows over the next evenings, a little each time
    expect(at(18, 18, 18, 18, 18, 9, 9, 9, 9, 9)).toEqual([18, 18, 18, 18, 18, 18, 15, 12, 9, 9])
  })
  it('stands between the marks where it belongs, and is said in words', () => {
    expect([55, 40, 18, 10, 5, 0, -10, -40].map(place)).toEqual([0, 1, 2, 3, 4, 5, 6, 9])
    expect([place(60), place(29), place(-5), place(-60)]).toEqual([0, 1.5, 5.5, 9])
    expect([55, 40, 28, 18, 10, 5, 0, -1.25, -2.5, -10].map((x) => depthName(x))).toEqual(['more than a forearm to go', 'a forearm to go', 'a hand and a fist to go', 'a hand to go', 'a fist to go', 'three fingers to go', 'flat', '1.5 cm past flat', '2.5 cm past flat', '10 cm past flat'])
    const said = (...l: number[]) => depthSaid(l.map((cm, i) => ({ d: addDays(day, i), cm })))
    expect([said(18), said(18, 10), said(18, 18), said(10, 18), said(10, 40, 18)]).toEqual(['Saved. This is where you start.', 'Your lowest so far.', 'Noted. The line counts, not the day.', 'Less deep some days is normal.', 'Noted. The line counts, not the day.'])
    // the day it is flat for the first time, also when it skipped a mark; after that it is only the lowest
    expect([said(18, 0), said(5, -1.25), said(5, 0, -1.25), said(5, 0, 5, 0)]).toEqual(['Flat. Your first full split.', 'Flat. Your first full split.', 'Your lowest so far.', 'Noted. The line counts, not the day.'])
  })
})
