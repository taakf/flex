import { describe, expect, it } from 'vitest'
import { addDays } from '@/lib/day'
import { easier, finish, hurts, plan, rebuilt, setLevel, without } from './plan'
import { EX } from './exercises'
import { advance, again, back, begin, beatNow, comesOut, didOf, FAR, go, helped, LEAD, leaving, left, OUT, pressLeft, roomy, secondsOf, share, skip, toGo, waiting, withItems, type Run, type Sound } from './run'
import { simulate } from './simulate'
import { fresh } from './store'
import type { PlayItem } from './types'
import { viewOf } from './view'

const evening = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 20) }
const START = '2027-01-04'
const never = () => false
const trained = simulate({ count: 50, yes: never })
const long = simulate({ count: 700 })

/** The phone lies on the floor and nobody touches it. */
function through(r: Run, dt = 0.1, limit = 1e6) {
  const sounds: Sound[] = []
  for (let k = 0; !r.over && k < limit; k++) { if (waiting(r)) r = helped(r); const x = advance(r, dt); r = x.run; if (x.sound) sounds.push(x.sound) }
  return { run: r, sounds }
}
const pass = (r: Run, seconds: number, dt = 0.1) => through(r, dt, Math.round(seconds / dt)).run

describe('the clock', () => {
  it('runs a whole session without a single tap: a start, a "hold still" and an end for every hold', () => {
    for (const p of [plan(fresh(), evening(START)), plan(trained.plans[5].state, evening(addDays(START, 6))), plan(long.plans[600].state, evening(addDays(START, 601)))]) {
      const { items } = p, { run, sounds } = through(begin(items))
      expect(run.over).toBe(true)
      expect(sounds.filter((x) => x === 'start')).toHaveLength(items.length)
      expect(sounds.filter((x) => x === 'still')).toHaveLength(items.filter((i) => i.move && !i.ex.tempo).length)
      expect(sounds.filter((x) => x === 'change' || x === 'side')).toHaveLength(items.length - 1)
      expect(sounds.at(-1)).toBe('done')
      expect(Math.abs(run.total - secondsOf(items))).toBeLessThan(items.length * 0.25)
      expect(didOf(run)).toEqual(new Set(items.filter((i) => !i.prep).map((i) => i.track)))
      expect(share(run)).toBeCloseTo(1)
      expect(toGo(run)).toBe(0)
    }
  })
  it('starts, too, when the first picture is older than the clock', () => {
    const r = begin(plan(fresh(), evening(START)).items)
    for (const dt of [-0.02, 0, Number.NaN]) expect(advance(r, dt)).toEqual({ run: r })
    // and whatever comes, nobody gets out of an exercise that was never there
    expect(leaving({ ...r, t: -0.01 })).toBe(false)
    expect(viewOf({ ...r, t: -0.01 }).doing).toBe('get')
  })
  it('a new exercise sounds different from the other side', () => {
    const { items } = plan(fresh(), evening(START)), { sounds } = through(begin(items))
    expect(sounds.filter((x) => x === 'change')).toHaveLength(items.filter((i, n) => n && items[n - 1].ex.id !== i.ex.id).length)
  })
  it('plays everything that happens inside a hold, also when the phone is slow', () => {
    const p = plan(trained.state, evening(addDays(START, 50)))
    // the one at the very beginning is the start itself
    const beats = p.items.flatMap((i) => i.beats.filter((b) => b.at > 0))
    expect(beats.filter((b) => b.sound === 'press').length).toBeGreaterThan(3)
    for (const dt of [0.016, 0.1, 0.9]) {
      const { sounds } = through(begin(p.items), dt)
      for (const s of ['press', 'release', 'deeper'] as const) expect(sounds.filter((x) => x === s), `${s} ${dt}`).toHaveLength(beats.filter((b) => b.sound === s).length)
    }
  })
  it('says what to do during a press, and counts it down', () => {
    const p = plan(trained.state, evening(addDays(START, 50)))
    const n = p.items.findIndex((i) => !i.ex.back && i.beats[0]?.sound === 'press'), [press, release] = p.items[n].beats
    const r: Run = { ...begin(p.items), n, phase: 'work' }
    expect(beatNow(r)).toBeUndefined()
    expect(pressLeft(r)).toBeUndefined()
    expect(beatNow({ ...r, t: press.at })?.text).toBe(press.text)
    expect(pressLeft({ ...r, t: press.at })).toBe(10)
    expect(pressLeft({ ...r, t: release.at - 0.5 })).toBe(1)
    expect(beatNow({ ...r, t: release.at + 1 })?.text).toBe(release.text)
    expect(pressLeft({ ...r, t: release.at + 1 })).toBeUndefined()
  })
  it('up and down in one\'s own rhythm: each way has its words, and the seconds up there count down', () => {
    const p = plan(setLevel(setLevel(fresh(), 'back', 2), 'shoulders', 1), evening(START)), n = p.items.findIndex((i) => i.ex.id === 'bridge'), item = p.items[n]
    expect(n).toBeGreaterThan(0)
    const r: Run = { ...begin(p.items), n, phase: 'work' }, see = (t: number) => { const v = viewOf({ ...r, t }); return [v.doing, v.line, v.press, v.more] }
    const times = item.seconds / 15
    expect(see(0)).toEqual(['press', 'Push up and stay', 12, undefined])
    expect(see(11)).toEqual(['press', 'Push up and stay', 1, undefined])
    expect(see(12)).toEqual(['reps', 'Slowly down', undefined, times - 1])
    expect(see(15)).toEqual(['press', 'Push up and stay', 12, undefined])
    // after the last one comes what is next, not one more
    expect(see(item.seconds - 2)[1]).toMatch(/^(Next|Almost)/)
    expect(item.beats.filter((b) => b.sound === 'press')).toHaveLength(times)
  })
  it('waits for a helper, and "next" leaves that one out, also when the clock brought it there by itself', () => {
    const one = plan(fresh(), evening(START)).items[0], items: PlayItem[] = [{ ...one, move: 0, ready: 5, seconds: 20 }, { ...one, ex: EX.cheststand, move: 0, ready: 30, helper: true }, { ...one, ex: EX.heelsit, move: 0, ready: 5 }]
    let r = begin(items); for (let k = 0; k < 400 && !waiting(r); k++) r = advance(r, 0.25).run
    expect(waiting(r)).toBe(true); expect(r.n).toBe(1)
    expect(skip(r).n).toBe(2)
    expect(waiting(back(skip(r)))).toBe(true)
  })
  it('stands still before a risky one until a helper is there, and asks only the first times', () => {
    const items: PlayItem[] = [{ ...plan(fresh(), evening(START)).items[0], ex: EX.cheststand, move: 0, ready: 30, helper: true }]
    let r = begin(items)
    for (let k = 0; k < 600; k++) r = advance(r, 0.1).run
    expect([waiting(r), r.t, r.total]).toEqual([true, 0, 0])
    // nobody comes: then it is left out, and with it the way back stands still again
    expect(skip(r).over).toBe(true)
    const two = skip({ ...r, items: [...items, { ...items[0], ex: EX.heelsit, helper: undefined }] })
    expect([two.n, waiting(two), waiting(back(two))]).toEqual([1, false, true])
    expect(pass(helped(r), 31)).toMatchObject({ phase: 'work' })
    for (const { state, day } of long.plans.filter((_, k) => k % 3 === 0)) for (const i of plan(state, evening(addDays(START, day + 1))).items) if (i.helper) { expect(i.ex.helper).toBe(true); expect(state.tracks[i.track]?.n ?? 0).toBeLessThan(8) }
  })
  it('counts in after a pause without losing time', () => {
    let r = go(begin(plan(fresh(), evening(START)).items))
    for (let i = 0; i < 100; i++) r = advance(r, 0.1).run
    const before = left(r), x = through({ ...r, lead: LEAD }, 0.125, LEAD * 8)
    expect(x.sounds).toEqual(['start'])
    expect(left(x.run)).toBe(before)
    expect(x.run.total).toBe(r.total)
  })
  it('knows how long it still takes, at every moment', () => {
    const { items } = plan(trained.state, evening(addDays(START, 50)))
    let r = begin(items), before = toGo(r)
    expect(before).toBeCloseTo(secondsOf(items))
    while (!r.over) {
      r = advance(waiting(r) ? helped(r) : r, 0.5).run
      expect(toGo(r)).toBeLessThanOrEqual(before + 1e-6)
      expect(before - toGo(r)).toBeLessThan(1.01)
      before = toGo(r)
    }
  })
})

describe('out of the one before', () => {
  const [i] = plan(fresh(), evening(START)).items
  const items: PlayItem[] = [{ ...i, ex: EX.ploughbed, move: 0 }, { ...i, ex: EX.lbh2, move: 0, slot: 1 }]
  it('comes first, and the time for it is on top of the time to get ready', () => {
    expect([comesOut(items, 0), comesOut(items, 1)]).toEqual([false, true])
    expect(secondsOf(items)).toBe(items[0].ready + items[1].ready + items[0].seconds + items[1].seconds + OUT)
    let r: Run = { ...begin(items), phase: 'work', t: items[0].seconds - 0.05 }
    r = advance(r, 0.1).run
    expect([r.n, r.phase, leaving(r), left(r)]).toEqual([1, 'ready', true, items[1].ready])
    r = pass(r, OUT - 0.5)
    expect(leaving(r)).toBe(true)
    r = pass(r, 1)
    expect([r.phase, leaving(r)]).toEqual(['ready', false])
  })
  it('is not said again after "back", "too hard" or a pause', () => {
    const r: Run = { ...begin(items), n: 1, phase: 'work', t: 3 }
    expect(leaving(again(r))).toBe(false)
    expect(leaving(withItems(r, items.map((x) => ({ ...x }))))).toBe(false)
  })
  it('only after a new exercise and after every risky one', () => {
    for (const { state, day } of long.plans.filter((_, n) => n % 29 === 0)) {
      const p = plan(state, evening(addDays(START, day + 1)))
      p.items.forEach((x, n) => {
        const b = p.items[n - 1]
        expect(comesOut(p.items, n), `${b?.ex.id} ${x.ex.id}`).toBe(!!b?.ex.out && x.ex.from !== b.ex.id && (!!b.ex.care || p.items.some((k) => k.fresh && k.ex.id === b.ex.id)))
      })
    }
  })
})

describe('next and back', () => {
  const { items } = plan(fresh(), evening(START)), n = items.findIndex((i) => i.track === 'front')
  it('"start now" begins the hold at once, and goes on without the count-in', () => {
    expect(go(begin(items))).toMatchObject({ phase: 'work', t: 0 })
    expect(go({ ...begin(items), phase: 'work', t: 9, lead: 3 })).toMatchObject({ phase: 'work', t: 9, lead: 0 })
  })
  it('a stop on the way into position: afterwards there is always enough time left to get there', () => {
    const r = begin(items), { ready } = r.items[0]
    expect(left(roomy({ ...r, t: ready - 2 }))).toBe(LEAD)
    expect(left(roomy({ ...r, t: ready - 2 }, true))).toBe(FAR)
    expect(roomy({ ...r, t: 3 }).t).toBe(3)
    const w: Run = { ...r, phase: 'work', t: 5 }
    expect(roomy(w)).toBe(w)
  })
  it('"next" while getting ready leaves the exercise out, too, and "back" brings it back', () => {
    const r = pass(begin(items), 3), x = skip(r)
    expect(x.items[x.n]).toBe(items.find((i) => i.ex.id !== items[0].ex.id))
    expect(x).toMatchObject({ phase: 'ready', t: 0, work: {} })
    expect(back(pass(x, 2))).toMatchObject({ n: 0, phase: 'ready', t: r.t, lead: 0 })
  })
  it('"next" while coming out goes on to the next one', () => {
    const r: Run = { ...begin(items), n: 1, phase: 'ready', t: -4 }
    expect(skip(r)).toMatchObject({ n: 1, phase: 'ready', t: 0 })
  })
  it('"next" in a hold leaves out the rest of that exercise', () => {
    const r: Run = { ...begin(items), n, phase: 'work', t: 5 }, x = skip(r)
    expect(x.items[x.n]).toBe(items.slice(n).find((i) => i.track !== 'front'))
    expect(x.work.front).toBe(5)
    expect(didOf(x).has('front')).toBe(false)
    expect(skip({ ...begin(items), n: items.length - 1, phase: 'work', t: 9 }).over).toBe(true)
  })
  it('tapped by mistake: "back" leads exactly to where one was, also when it was tapped twice', () => {
    const r: Run = { ...begin(items), n, phase: 'work', t: 31, work: { fold: 60 } }, x = back(pass(skip(r), 2))
    expect(x).toMatchObject({ n, phase: 'work', t: 31, lead: LEAD, work: { fold: 60 } })
    // once the next one has begun, it is over with that
    const later = go(skip(r))
    expect(back(later)).toMatchObject({ n: later.n - 1, phase: 'ready', t: 0 })
  })
  it('a finger that comes down just after the clock has gone on means what was there before', () => {
    let r: Run = { ...begin(items), n: 0, phase: 'work', t: items[0].seconds - 0.05 }
    r = advance(r, 0.1).run
    expect(r).toMatchObject({ n: 1, phase: 'ready' })
    expect(skip(r)).toBe(r)
    expect(skip(pass(r, 1.2))).not.toBe(r)
    // what came with a tap can be tapped on at once
    const x = skip({ ...begin(items), n, phase: 'work', t: 5 })
    expect(skip(x)).not.toBe(x)
  })
  it('again repeats one hold; one back: the hold before, and at the beginning the first one again', () => {
    expect(again({ ...begin(items), n, phase: 'work', t: 5 })).toMatchObject({ n, phase: 'ready', t: 0 })
    expect(back({ ...begin(items), n: 3, phase: 'work', t: 2 })).toMatchObject({ n: 2, phase: 'ready', t: 0, clear: true })
    expect(back(begin(items))).toMatchObject({ n: 0, phase: 'ready' })
  })
  it('only the exercise itself counts for its ladder, not what prepares it', () => {
    const p = plan(setLevel(fresh(), 'back', 2), evening(START))
    const w = p.items.findIndex((i) => i.ex.id === 'wrists'), hold = (r: Run, k = 1): Run => ({ ...r, phase: 'work', t: k, hand: true })
    expect(p.items[w]).toMatchObject({ track: 'back', prep: true })
    const start: Run = { ...begin(p.items), n: w }
    const after = skip(hold(start))
    expect(after.items[after.n].ex.id).toBe('chestedge')
    const last = skip(hold(after))
    expect(last.items[last.n].ex.id).toBe('bridge')
    expect(didOf(through(after).run).has('back')).toBe(true)
    // the other way round: wrists done, bridge left out
    let r = start
    while (r.n === w) r = advance(r, 0.5).run
    r = skip(hold(skip(hold(r))))
    expect(didOf(r).has('back')).toBe(false)
    expect(share(r)).toBeGreaterThan(0)
  })
})

describe('changes in the middle', () => {
  it('easier, not here and "it hurts" keep what was done, and always leave a session that can be finished and saved', () => {
    for (const { state, day } of [...trained.plans, ...long.plans].filter((_, i) => i % 23 === 0)) {
      const key = addDays(START, day + 1), now = evening(key), p = plan(state, now)
      for (let k = 0; k < p.items.length; k += 2) {
        const here: Run = { ...begin(p.items), n: k, phase: 'work', t: 12 }
        const ways: PlayItem[][] = [easier(state, p, k, now), ...(p.items[k].ex.need ? [rebuilt(without(state, p.items[k].ex.need!, key), p, k, now)] : []), rebuilt(hurts(state, 'back', key), p, k, now)]
        for (const x of ways) {
          const r = withItems(here, x)
          expect(r.work[p.items[k].prep ? `${p.items[k].track}+` : p.items[k].track]).toBe(12)
          const { run } = through(r, 0.7)
          expect(run.over).toBe(true)
          expect(() => finish(state, { ...p, items: x }, didOf(run), now)).not.toThrow()
        }
      }
    }
  })
  it('when nothing is left after the change, the session is over', () => {
    const k = items_().length - 1
    expect(withItems({ ...begin(items_()), n: k }, items_().slice(0, k)).over).toBe(true)
  })
})
const items_ = () => plan(fresh(), evening(START)).items
