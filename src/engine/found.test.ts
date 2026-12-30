import { beforeEach, describe, expect, it, vi } from 'vitest'
import { addDays } from '@/lib/day'
import { KEEP, warmed, type Live } from './live'
import { hurts, lastDay, notHurt, pains, plan, settle, stalls } from './plan'
import { TRACKS } from './program'
import { advance, type Run } from './run'
import { end, resume, start, type Now } from './session'
import { simulate } from './simulate'
import { fresh, parse } from './store'
import type { State } from './types'

/* What two readers found by trying to break it. */

const box = new Map<string, string>()
vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v), removeItem: (k: string) => box.delete(k) })
beforeEach(() => box.clear())

const START = '2027-01-04', day = (n: number) => addDays(START, n)
const at = (n: number, hour = 20) => new Date(`${day(n)}T${String(hour).padStart(2, '0')}:00:00`)
const trained: State = simulate({ count: 60, yes: () => false }).state, last = trained.log.at(-1)!.d
const next = (n = 1, hour = 20) => new Date(`${addDays(last, n)}T${String(hour).padStart(2, '0')}:00:00`), today = (n = 1) => addDays(last, n)
function until(x: Now, stop: (r: Run) => boolean): Now {
  let r = x.live.run
  for (let k = 0; k < 1e5 && !r.over && !stop(r); k++) r = advance(r, 0.25).run
  return { ...x, live: { ...x.live, run: r } }
}
const seconds = (l: Live) => l.run.items.reduce((n, i) => n + i.seconds, 0)
/** one stretch, and then it waits */
const waits = (s: State) => until(start(s, next(), false), (r) => r.phase === 'work' && r.t > 15)

describe('a session that began with something that is over, or was a slip', () => {
  const whole = seconds(waits(trained).live)
  it('pain, said before it began: a wrong tap makes the rest whole, and the day is a day like any other', () => {
    const x = waits(hurts(trained, 'knee', today(), false))
    expect(seconds(x.live)).toBeLessThan(whole)
    const s = notHurt(x.state, 'knee'), l = resume({ state: s, live: x.live }, x.live.at)
    expect(seconds(l)).toBe(whole)
    expect(l.plan.hurt).toBeUndefined()
    const e = end(until({ state: s, live: l }, () => false)), usual = end(until(waits(trained), () => false))
    expect(e.state.log).toEqual(usual.state.log)
    expect(e.next.id).toBe(usual.next.id)
    expect(e.asks).toEqual(usual.asks)
    expect(e.hero).toBe(usual.hero)
  })
  it('sore, and then not: the same', () => {
    const x = waits({ ...trained, sore: today() })
    expect(seconds(x.live)).toBeLessThan(whole)
    const s = { ...x.state, sore: undefined }, l = resume({ state: s, live: x.live }, x.live.at)
    expect(seconds(l)).toBe(whole)
    expect([l.plan.sore, l.plan.soreAt]).toEqual([undefined, undefined])
    expect(l.run.items.slice(l.run.n).some((i) => i.soft)).toBe(false)
    expect(end(until({ state: s, live: l }, () => false)).hero).toBe(end(until(waits(trained), () => false)).hero)
  })
  it('sore and in pain, and only one of them over: the other one stays', () => {
    const x = waits(hurts({ ...trained, sore: today() }, 'wrist', today(), false)), l = resume({ state: { ...x.state, sore: undefined }, live: x.live }, x.live.at)
    expect(l.plan.sore).toBeUndefined()
    expect(l.plan.hurt).toBe('wrist')
    const m = resume({ state: notHurt(x.state, 'wrist'), live: x.live }, x.live.at)
    expect(m.plan.sore).toBe(true)
    expect(m.plan.hurt).toBeUndefined()
  })
  it('nothing has changed: nothing changes', () => {
    for (const s of [trained, { ...trained, sore: today() }, hurts(trained, 'knee', today(), false)]) { const x = waits(s); expect(resume(x, x.live.at).plan).toEqual(x.live.plan) }
  })
})

describe('a wrong tap', () => {
  it('takes back what was said today, and not the rest that was there before', () => {
    const old = hurts(fresh(), 'knee', day(0), true), [was] = pains(old), more = hurts(old, 'knee', day(1), false)
    expect(pains(notHurt(more, 'knee'))).toEqual([was])
    // twice on one day is still one day
    expect(pains(notHurt(hurts(more, 'knee', day(1), true), 'knee'))).toEqual([was])
    // and where nothing was, nothing is
    expect(pains(notHurt(hurts(fresh(), 'knee', day(1), true), 'knee'))).toEqual([])
    // two places: only this one
    const two = hurts(hurts(old, 'neck', day(1), false), 'knee', day(1), false)
    expect(pains(notHurt(two, 'knee')).map((x) => [x.spot, x.from])).toEqual([['knee', day(0)], ['neck', day(1)]])
  })
  it('works after the app was closed, and does not trip over a damaged file', () => {
    const s = hurts(hurts(fresh(), 'knee', day(0), true), 'knee', day(1), false), x = parse(JSON.stringify(s))!
    expect(pains(notHurt(x, 'knee'))).toEqual(pains(hurts(fresh(), 'knee', day(0), true)))
    const bad = parse(JSON.stringify({ ...s, hurt: { ...s.hurt!, before: { spot: 'nose' } } }))!
    expect(pains(notHurt(bad, 'knee'))).toEqual([])
  })
})

it('the warm-up after a long break comes once, however often one goes away in it', () => {
  let l = until(start(trained, next(1, 12), false), (r) => r.n > 5 && r.phase === 'work' && r.t > 5).live
  const n = l.run.items.length
  l = warmed(l)
  const more = l.run.items.length
  expect(more).toBeGreaterThan(n)
  for (let k = 0; k < 3; k++) { l = resume({ state: trained, live: { ...l, at: l.at } }, l.at + KEEP + 1); expect(l.run.items.length).toBe(more) }
})

it('an evening on which the date of the phone was wrong lowers nothing', () => {
  const s: State = { ...trained, tracks: { ...trained.tracks, front: { ...trained.tracks.front, lv: 4 }, middle: { ...trained.tracks.middle, lv: 3 } } }
  for (const wrong of [addDays(last, -40), addDays(last, 200)]) {
    const x = { ...s, log: [...s.log, { d: wrong, s: 'A', m: 25 }] }
    expect(lastDay(x, today())).toBe(last)
    expect(settle(x, today()).tracks).toEqual(s.tracks)
    expect(plan(x, next()).light).toBeUndefined()
  }
  // and a real break still does
  expect(settle(s, today(40)).tracks.front.lv).toBeLessThan(4)
})

it('at the very end of a split nobody is asked what stops it: there is nothing after it', () => {
  for (const id of ['front', 'middle']) {
    const { levels } = TRACKS[id], top = levels.length - 1 + levels.at(-1)!.higher!.marks.length - 1, hero = id === 'front' ? 'B' : 'A'
    const s = (lv: number): State => ({ ...fresh(), log: [{ d: day(99), s: hero, m: 25 }], tracks: { [id]: { lv, n: 9, no: 4, since: day(0) } } })
    expect(stalls(s(top - 1), day(100))).toBe(id)
    expect(stalls(s(top), day(100))).toBeUndefined()
  }
})

it('a second session of one day that was left early takes nothing from the first', () => {
  const one = end(until(start(trained, next(1, 10), false), () => false)).state, two = end(until(start(one, next(1, 20), false), (r) => r.n > 3))
  expect(two.saved).toBe(true)
  expect(two.share).toBeUndefined()
  expect(end(until(start(trained, next(1, 20), false), (r) => r.n > 3)).share).toBeGreaterThan(0)
  expect(at(0).getHours()).toBe(20)
})
