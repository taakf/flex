import { describe, expect, it } from 'vitest'
import { addDays } from '@/lib/day'
import { easier, finish, hurts, plan, rebuilt, setLevel, without, type Question } from './plan'
import { EX } from './exercises'
import { advance, again, answered, back, begin, beatNow, didOf, go, leaving, left, pressLeft, share, skip, stay, toGo, withItems, type Run, type Sound } from './run'
import { simulate } from './simulate'
import { fresh } from './store'
import type { PlayItem } from './types'

const evening = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 20) }
const START = '2027-01-04'
const never = () => false
const trained = simulate({ count: 50, yes: never })
const long = simulate({ count: 700 })

/** Somebody who taps whenever the clock waits, and answers every question. */
function through(r: Run, dt = 0.1, limit = 1e6) {
  const sounds: Sound[] = []
  let taps = 0, guard = 0
  while (!r.over && guard++ < limit) {
    if (r.phase === 'wait') { r = go(r); taps++; continue }
    if (r.phase === 'ask') { r = answered(r); taps++; continue }
    const x = advance(r, dt)
    r = x.run
    if (x.sound) sounds.push(x.sound)
  }
  return { run: r, sounds, taps }
}
const planned = (items: PlayItem[]) => items.reduce((s, i) => s + i.ready + i.seconds, 0)

describe('the clock', () => {
  it('runs a whole first session: a start, a stay and an end for every hold', () => {
    const p = plan(fresh(), evening(START))
    // nothing waits when nothing has to be fetched
    const items = p.items.map((i) => ({ ...i, wait: undefined }))
    const { run, sounds } = through(begin(items))
    expect(run.over).toBe(true)
    expect(sounds.filter((x) => x === 'start')).toHaveLength(items.length + items.filter((i) => i.move && !i.ex.tempo).length)
    expect(sounds.filter((x) => x === 'change' || x === 'side')).toHaveLength(items.length - 1)
    // a new exercise sounds different from the other side
    expect(sounds.filter((x) => x === 'change')).toHaveLength(new Set(items.map((i) => i.ex.id)).size - 1)
    expect(sounds.at(-1)).toBe('done')
    expect(Math.abs(run.total - planned(items))).toBeLessThan(items.length * 0.25)
    expect(didOf(run)).toEqual(new Set(items.map((i) => i.track)))
    expect(share(run)).toBeCloseTo(1)
    expect(toGo(run)).toBe(0)
  })
  it('plays everything that happens inside a hold, also when the phone is slow', () => {
    const p = plan(trained.state, evening(addDays(START, 50)))
    const beats = p.items.flatMap((i) => i.beats)
    expect(beats.filter((b) => b.sound === 'press').length).toBeGreaterThan(3)
    for (const dt of [0.016, 0.1, 0.9]) {
      const { sounds } = through(begin(p.items, p.asks), dt)
      for (const s of ['press', 'release', 'deeper'] as const) expect(sounds.filter((x) => x === s), `${s} ${dt}`).toHaveLength(beats.filter((b) => b.sound === s).length)
    }
  })
  it('says what to do during a press, and counts it down', () => {
    const p = plan(trained.state, evening(addDays(START, 50)))
    const n = p.items.findIndex((i) => i.beats[0]?.sound === 'press'), [press, release] = p.items[n].beats
    const r: Run = { ...begin(p.items), n, phase: 'work' }
    expect(beatNow(r)).toBeUndefined()
    expect(pressLeft(r)).toBeUndefined()
    expect(beatNow({ ...r, t: press.at })?.text).toBe(press.text)
    expect(pressLeft({ ...r, t: press.at })).toBe(10)
    expect(pressLeft({ ...r, t: release.at - 0.5 })).toBe(1)
    expect(beatNow({ ...r, t: release.at + 1 })?.text).toBe(release.text)
    expect(pressLeft({ ...r, t: release.at + 1 })).toBeUndefined()
  })
  it('counts in after a pause without losing time', () => {
    const p = plan(fresh(), evening(START))
    let r = go(begin(p.items))
    for (let i = 0; i < 100; i++) r = advance(r, 0.1).run
    const before = left(r)
    const x = through({ ...r, lead: 3 }, 0.1, 30)
    expect(x.sounds).toEqual(['start'])
    expect(left(x.run)).toBe(before)
  })
  it('knows how long it still takes, at every moment', () => {
    const p = plan(trained.state, evening(addDays(START, 50)))
    const items = p.items.map((i) => ({ ...i, wait: undefined }))
    let r = begin(items), before = toGo(r)
    expect(before).toBeCloseTo(planned(items))
    while (!r.over) {
      r = advance(r, 0.5).run
      expect(toGo(r)).toBeLessThanOrEqual(before + 1e-6)
      expect(before - toGo(r)).toBeLessThan(1.01)
      before = toGo(r)
    }
  })
})

describe('waiting', () => {
  it('the clock stands before what has to be fetched or is risky, and goes on with a tap and a short count', () => {
    // nothing waits on the first day any more; the first one that does is the hang over the edge in the second week
    expect(plan(fresh(), evening(START)).items.some((i) => i.wait)).toBe(false)
    const p = plan(trained.plans[5].state, evening(addDays(START, 6)))
    const n = p.items.findIndex((i) => i.wait)
    expect(p.items[n].ex.id).toBe('chestedge')
    let r: Run = { ...begin(p.items), n: n - 1, phase: 'work', t: p.items[n - 1].seconds - 0.05 }
    const x = advance(r, 0.1)
    expect(x.sound).toBe('change')
    r = x.run
    expect(r).toMatchObject({ n, phase: 'wait' })
    expect(advance(r, 60).run).toBe(r)
    r = go(r)
    expect(r.phase).toBe('ready')
    expect(left(r)).toBe(8)
  })
  it('out of a risky one first, and only then the clock waits for the next', () => {
    const [i] = plan(fresh(), evening(START)).items
    const items: PlayItem[] = [{ ...i, ex: EX.ploughbed, move: 0, wait: true }, { ...i, ex: EX.lbh2, move: 0, wait: true, slot: 1 }]
    let r: Run = { ...begin(items), phase: 'work', t: 59.95 }
    r = advance(r, 0.1).run
    expect([r.n, r.phase, leaving(r)]).toEqual([1, 'ready', true])
    for (let k = 0; k < 59; k++) r = advance(r, 0.1).run
    expect(leaving(r)).toBe(true)
    for (let k = 0; k < 3; k++) r = advance(r, 0.1).run
    expect([r.phase, leaving(r)]).toEqual(['wait', false])
    r = go(r)
    for (let k = 0; k < 70; k++) r = advance(r, 0.1).run
    expect(r.phase).toBe('ready')
    // "again" and "easier" are about this one: nobody has to get out of the one before twice
    expect(leaving(again({ ...r, phase: 'work' }))).toBe(false)
    expect(leaving(withItems({ ...r, phase: 'work' }, items.map((x) => ({ ...x, wait: undefined }))))).toBe(false)
  })
  it('"wait for me" stops the count before any exercise', () => {
    let r = begin(plan(fresh(), evening(START)).items)
    r = stay(advance(r, 5).run)
    expect(r.phase).toBe('wait')
    expect(advance(r, 100).run.phase).toBe('wait')
    expect(go(r).phase).toBe('ready')
    // in the middle of a hold there is nothing to wait for: that is what the pause is for
    const work: Run = { ...r, phase: 'work', t: 3 }
    expect(stay(work)).toBe(work)
  })
  it('a tap on "ready" goes straight into the hold', () => {
    const r = go(begin(plan(fresh(), evening(START)).items))
    expect(r).toMatchObject({ phase: 'work', t: 0 })
  })
})

describe('the question', () => {
  it('comes right after its exercise, with the clock standing, and goes on after the answer', () => {
    const { state } = trained.plans[3]
    const p = plan(state, evening(addDays(START, 4)))
    // two on that day: about the front of the hips, and about the split
    expect(p.asks.map((q) => q.track)).toEqual(['hipflex', 'front'])
    let r = begin(p.items, p.asks)
    const sounds: Sound[] = []
    const ask = () => { while (r.phase !== 'ask') { if (r.phase === 'wait') { r = go(r); continue } const x = advance(r, 0.2); r = x.run; if (x.sound) sounds.push(x.sound) } }
    ask()
    expect([r.items[r.n].track, r.items[r.n + 1].track, sounds.at(-1)]).toEqual(['hipflex', 'front', 'ask'])
    r = answered(r)
    ask()
    expect(sounds.at(-1)).toBe('ask')
    expect(r.items[r.n].track).toBe('front')
    expect(r.items[r.n + 1].track).not.toBe('front')
    expect(advance(r, 100).run).toBe(r)
    const rest = toGo(r)
    r = answered(r)
    expect(r.phase === 'ready' || r.phase === 'wait').toBe(true)
    // the feet come right after the split
    expect(r.items[r.n].track).toBe('instep')
    expect(toGo(r)).toBeCloseTo(rest)
    // once
    expect(through(r).sounds).not.toContain('ask')
  })
  it('also when it is the last exercise of the session', () => {
    const p = plan(fresh(), evening(START)), last = p.items.at(-1)!
    const q: Question = { kind: 'next', track: last.track, now: last.ex.id, ready: '' }
    const { run, sounds } = through(begin(p.items, [q]))
    expect(sounds.at(-1)).toBe('ask')
    expect(run.over).toBe(true)
  })
  it('does not come when its exercise was skipped', () => {
    const { state } = trained.plans[3]
    const p = plan(state, evening(addDays(START, 4)))
    const n = p.items.findIndex((i) => i.track === 'front')
    const r = skip({ ...begin(p.items, p.asks), n })
    expect(r.asks).toEqual([])
    expect(through(r).sounds).not.toContain('ask')
    // and the one about the exercise before is not touched by it
    expect(skip({ ...begin(p.items, p.asks), n: p.items.findIndex((i) => i.track === 'hipflex') }).asks.map((k) => p.items[k].track)).toEqual(['front'])
  })
})

describe('leaving something out', () => {
  it('skip leaves out the whole exercise, again repeats one hold', () => {
    const p = plan(fresh(), evening(START))
    const n = p.items.findIndex((i) => i.track === 'front')
    let r: Run = { ...begin(p.items), n, phase: 'work', t: 5 }
    expect(again(r)).toMatchObject({ n, phase: 'ready', t: 0 })
    r = skip(r)
    expect(r.items[r.n]).toBe(p.items.slice(n).find((i) => i.track !== 'front'))
    expect(r.work.front).toBe(5)
    expect(didOf(r).has('front')).toBe(false)
    expect(skip({ ...begin(p.items), n: p.items.length - 1 }).over).toBe(true)
  })
  it('one back: the hold before, and at the beginning the first one again', () => {
    const p = plan(fresh(), evening(START))
    expect(back({ ...begin(p.items), n: 3, phase: 'work', t: 2 })).toMatchObject({ n: 2, phase: 'ready', t: 0, clear: true })
    expect(back(begin(p.items))).toMatchObject({ n: 0, phase: 'ready' })
  })
  it('only the exercise itself counts for its ladder, not what prepares it', () => {
    const p = plan(setLevel(fresh(), 'back', 2), evening(START))
    const n = p.items.findIndex((i) => i.ex.id === 'wrists')
    expect(p.items[n]).toMatchObject({ track: 'back', prep: true })
    const start: Run = { ...begin(p.items), n }
    const after = skip(start)
    expect(after.items[after.n].ex.id).toBe('chestedge')
    expect(skip(after).items[skip(after).n].ex.id).toBe('bridge')
    expect(didOf(through(after).run).has('back')).toBe(true)
    // the other way round: wrists done, bridge skipped
    let r = start
    while (r.n === n) r = r.phase === 'wait' ? go(r) : advance(r, 0.5).run
    r = skip(skip(r))
    expect(didOf(r).has('back')).toBe(false)
    expect(share(r)).toBeGreaterThan(0)
  })
})

describe('changes in the middle', () => {
  it('easier, not here and "it hurts" keep what was done, and always leave a session that can be finished and saved', () => {
    for (const { state, day } of [...trained.plans, ...long.plans].filter((_, i) => i % 23 === 0)) {
      const key = addDays(START, day + 1), now = evening(key), p = plan(state, now)
      for (let n = 0; n < p.items.length; n += 2) {
        const here: Run = { ...begin(p.items, p.asks), n, phase: 'work', t: 12 }
        const ways: PlayItem[][] = [easier(state, p, n, now), ...(p.items[n].ex.need ? [rebuilt(without(state, p.items[n].ex.need!, key), p, n, now)] : []), rebuilt(hurts(state, 'back', key), p, n, now)]
        for (const items of ways) {
          const r = withItems(here, items, p.asks)
          expect(r.work[p.items[n].prep ? `${p.items[n].track}+` : p.items[n].track]).toBe(12)
          const { run } = through(r, 0.7)
          expect(run.over).toBe(true)
          expect(() => finish(state, { ...p, items }, didOf(run), now)).not.toThrow()
        }
      }
    }
  })
  it('when nothing is left after the change, the session is over', () => {
    const p = plan(fresh(), evening(START)), n = p.items.length - 1
    expect(withItems({ ...begin(p.items), n }, p.items.slice(0, n)).over).toBe(true)
  })
})
