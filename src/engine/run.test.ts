import { describe, expect, it } from 'vitest'
import { addDays } from '@/lib/day'
import { easier, finish, plan, setLevel } from './plan'
import { advance, again, begin, beatNow, didOf, go, left, share, skip, type Run, type Sound } from './run'
import { simulate } from './simulate'
import { fresh } from './store'

const evening = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 20) }

function through(r: Run, dt = 0.1, limit = 1e6) {
  const sounds: Sound[] = []
  let guard = 0
  while (!r.over && guard++ < limit) { const x = advance(r, dt); r = x.run; if (x.sound) sounds.push(x.sound) }
  return { run: r, sounds }
}

describe('the clock', () => {
  it('runs a whole first session: a start, a stay and an end per hold, in the planned time', () => {
    const p = plan(fresh(), evening('2027-01-04'))
    const { run, sounds } = through(begin(p.items))
    expect(run.over).toBe(true)
    expect(sounds.filter((x) => x === 'start')).toHaveLength(p.items.length + p.items.filter((i) => i.move && !i.ex.tempo).length)
    expect(sounds.filter((x) => x === 'change' || x === 'switch')).toHaveLength(p.items.length - 1)
    // another sound for a new exercise than for the other side
    expect(sounds.filter((x) => x === 'change')).toHaveLength(new Set(p.items.map((i) => i.ex.id)).size - 1)
    expect(sounds.at(-1)).toBe('done')
    const planned = p.items.reduce((s, i) => s + i.ready + i.seconds, 0)
    expect(Math.abs(run.total - planned)).toBeLessThan(p.items.length * 0.25)
    expect(didOf(run)).toEqual(new Set(p.items.map((i) => i.track)))
    expect(share(run)).toBeCloseTo(1)
  })
  it('plays every press and release, also when the phone is slow', () => {
    const s = simulate({ count: 24, yes: () => false }).state
    const p = plan(s, evening('2027-01-28'))
    const beats = p.items.flatMap((i) => i.beats)
    expect(beats.length).toBeGreaterThan(3)
    for (const dt of [0.016, 0.1, 0.9]) {
      const { sounds } = through(begin(p.items), dt)
      expect(sounds.filter((x) => x === 'press' || x === 'release')).toHaveLength(beats.length)
    }
  })
  it('shows the right text while pressing', () => {
    const s = simulate({ count: 24, yes: () => false }).state
    const p = plan(s, evening('2027-01-28'))
    const n = p.items.findIndex((i) => i.beats.length)
    const b = p.items[n].beats
    const r: Run = { ...begin(p.items), n, phase: 'work' }
    expect(beatNow(r)).toBeUndefined()
    expect(beatNow({ ...r, t: b[0].at + 1 })?.text).toBe(b[0].text)
    expect(beatNow({ ...r, t: b[1].at + 1 })?.text).toBe(b[1].text)
  })
  it('counts in after a pause without losing time', () => {
    const p = plan(fresh(), evening('2027-01-04'))
    let r = go(begin(p.items))
    for (let i = 0; i < 100; i++) r = advance(r, 0.1).run
    const before = left(r)
    r = { ...r, lead: 3 }
    const x = through(r, 0.1, 30)
    expect(x.sounds).toEqual(['start'])
    expect(left(x.run)).toBe(before)
  })
  it('skip leaves out the whole exercise, again repeats one hold', () => {
    const p = plan(fresh(), evening('2027-01-04'))
    const n = p.items.findIndex((i) => i.track === 'front')
    let r: Run = { ...begin(p.items), n, phase: 'work', t: 5 }
    expect(again(r)).toMatchObject({ n, phase: 'ready', t: 0 })
    r = skip(r)
    expect(r.items[r.n]).toBe(p.items.slice(n).find((i) => i.track !== 'front'))
    expect(r.work.front).toBe(5)
    expect(didOf(r).has('front')).toBe(false)
    const last: Run = { ...begin(p.items), n: p.items.length - 1 }
    expect(skip(last).over).toBe(true)
  })
  it('skipping the preparation goes on to the exercise itself, and only that one counts for the ladder', () => {
    const p = plan(setLevel(fresh(), 'back', 2), evening('2027-01-04'))
    const n = p.items.findIndex((i) => i.ex.id === 'wrists')
    expect(p.items[n]).toMatchObject({ track: 'back', prep: true })
    const start: Run = { ...begin(p.items), n }
    const after = skip(start)
    expect(after.items[after.n].ex.id).toBe('halfbridge')
    expect(didOf(through(after).run).has('back')).toBe(true)
    // the other way round: wrists done, half bridge skipped
    let r = start
    while (r.n === n) r = advance(r, 0.5).run
    r = skip(r)
    expect(didOf(r).has('back')).toBe(false)
    expect(share(r)).toBeGreaterThan(0)
  })
})

describe('the easier picture in the middle of a session', () => {
  it('goes on with the picture before, same set, same side', () => {
    const state = setLevel(simulate({ count: 24, yes: () => false }).state, 'front', 2)
    const now = evening('2027-01-28')
    const p = plan(state, now)
    const n = p.items.findIndex((i) => i.track === 'front' && i.set === 1) + 1
    expect(p.items[n]).toMatchObject({ track: 'front', set: 1 })
    const x = easier(state, p, n, now)!
    expect(x.state.tracks.front.lv).toBe(1)
    expect(x.items[n].ex.id).toBe('splithands')
    expect(x.items[n].side).toBe(p.items[n].side)
    expect(x.items.filter((i) => i.track === 'front' && i.set === 1 && i.ex.id === 'splithands')).toHaveLength(1)
    expect(x.items.slice(0, n)).toEqual(p.items.slice(0, n))
    expect(x.items.at(-1)!.track).toBe(p.items.at(-1)!.track)
  })
  it('is not offered on the first picture', () => {
    const p = plan(fresh(), evening('2027-01-04'))
    expect(easier(fresh(), p, 4, evening('2027-01-04'))).toBeNull()
  })
  it('always leaves a session that can be finished and saved', () => {
    const { plans } = simulate({ count: 300 })
    for (const { state, day } of plans.filter((_, i) => i % 9 === 0)) {
      const now = evening(addDays('2027-01-04', day + 1))
      const p = plan(state, now)
      for (let n = 0; n < p.items.length; n++) {
        const x = easier(state, p, n, now)
        if (!x) continue
        expect(x.items.length).toBeGreaterThan(n)
        const { run } = through({ ...begin(x.items), n }, 0.5)
        expect(run.over).toBe(true)
        expect(() => finish(x.state, { ...p, items: x.items }, didOf(run), now)).not.toThrow()
      }
    }
  })
})