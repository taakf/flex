import { beforeEach, describe, expect, it, vi } from 'vitest'
import { addDays } from '@/lib/day'
import { OUT } from './hurt'
import { nextSession, setLevel } from './plan'
import { advance, answered, go, share, skip, type Run } from './run'
import { answer, goBack, chooseWay, copied, end, itHurts, makeEasier, notHere, onceLine, sits, smallQuestion, start, takeBack, tell, type Now } from './session'
import { simulate } from './simulate'
import { fresh } from './store'
import type { State } from './types'

const box = new Map<string, string>()
vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v), removeItem: (k: string) => box.delete(k) })
beforeEach(() => box.clear())

const START = '2027-01-04'
const at = (n: number, hour = 20) => { const [y, m, d] = addDays(START, n).split('-').map(Number); return new Date(y, m - 1, d, hour) }
const trained = simulate({ count: 60, yes: () => false })

/** Go on until this is true, tapping whenever the clock waits. */
function until(x: Now, stop: (r: Run) => boolean): Now {
  let r = x.live.run
  for (let k = 0; k < 1e5 && !r.over && !stop(r); k++) r = r.phase === 'wait' ? go(r) : r.phase === 'ask' ? answered(r) : advance(r, 0.25).run
  return { ...x, live: { ...x.live, run: r } }
}
const over = (x: Now) => until(x, () => false)
const working = (track: string) => (r: Run) => r.items[r.n].track === track && r.phase === 'work' && r.t > 5
const on = (state: State, n: number, short = false) => start(state, at(n), short)

describe('from the first tap to the last', () => {
  it('a whole session: the day counts, the ladders move, tomorrow is known', () => {
    const e = end(over(on(fresh(), 0)))
    expect(e.saved).toBe(true)
    expect(e.state.log).toMatchObject([{ d: START, s: 'A' }])
    expect(e.state.log[0].part).toBeUndefined()
    expect(e.minutes).toBeGreaterThan(10)
    expect(e.state.tracks.front.n).toBe(1)
    expect([e.next.id, e.picture.id]).toEqual(['B', 'middlefloor'])
  })
  it('left after one exercise: the day counts, the split comes again. Left before that: nothing happened', () => {
    const one = until(on(fresh(), 0), (r) => r.items[r.n].track !== 'fold')
    const e = end(one)
    expect(e.state.log).toMatchObject([{ part: true }])
    expect(e.next.id).toBe('A')
    const none = end(until(on(fresh(), 0), (r) => r.t > 20 && r.phase === 'work'))
    expect(none.saved).toBe(false)
    expect(none.state).toEqual(fresh())
  })
  it('everything skipped: nothing happened', () => {
    let x = on(fresh(), 0)
    while (!x.live.run.over) x = { ...x, live: { ...x.live, run: skip(x.live.run) } }
    expect(end(x).saved).toBe(false)
  })
})

describe('the question', () => {
  const { state } = trained.plans[3]
  const asked = until(on(state, 4), (r) => r.phase === 'ask')
  it('a yes is saved, and can be taken back afterwards', () => {
    expect(asked.live.plan.ask?.track).toBe('front')
    const e = end(over({ ...asked, live: answer(asked.live, true) }))
    expect(e.state.tracks.front).toMatchObject({ yes: 1 })
    const back = takeBack(e, addDays(START, 4))
    expect(back.tracks.front).toMatchObject({ yes: 0, no: 1, n: e.state.tracks.front.n })
    expect(back.log).toEqual(e.state.log)
  })
  it('without an answer nothing changes and it comes again', () => {
    const e = end(over(asked))
    expect(e.answer).toBeUndefined()
    expect(e.state.tracks.front.yes).toBeUndefined()
    const next = simulate({ count: 2, start: e.state, yes: () => false })
    expect(next.plans.some((p) => p.asked?.track === 'front')).toBe(true)
  })
  it('whoever makes that exercise easier is not asked for more on the same day', () => {
    const x = until(on(state, 4), working('front'))
    const y = makeEasier(x)
    expect(y.live.plan.ask).toBeUndefined()
    expect(y.live.eased).toEqual(['front'])
    const z = until(y, (r) => r.phase === 'ask')
    expect(z.live.run.over).toBe(true)
    expect(end(z).state.tracks.front.n).toBe(state.tracks.front.n)
    // another exercise made easier: the question still comes
    const other = makeEasier(until(on(state, 4), working('hipflex')))
    expect(until(other, (r) => r.phase === 'ask').live.run.phase).toBe('ask')
  })
  it('is not asked twice when something changes after it', () => {
    const x = { ...asked, live: answer(asked.live, false) }
    const y = makeEasier(until(x, working('instep')))
    expect(until(y, (r) => r.phase === 'ask').live.run.over).toBe(true)
    expect(end(over(y)).state.tracks.front).toMatchObject({ no: 1 })
  })
})

describe('changes on the way', () => {
  it('not here: something else comes, today only', () => {
    const x = until(on(fresh(), 0), (r) => r.items[r.n].ex.need === 'roll')
    const y = notHere(x, 'roll')
    expect(y.live.run.items[y.live.run.n].ex.id).toBe('puppy')
    expect(y.live.run.items.some((i) => i.ex.need === 'roll')).toBe(false)
    const e = end(over(y))
    // what stood in does not move the ladder
    expect(e.state.tracks.back.n).toBe(0)
    expect(e.state.tracks.front.n).toBe(1)
    expect(on(e.state, 1).state.missing?.needs ?? []).toEqual(['roll'])
    expect(on(e.state, 1).live.plan.needs).toEqual([])
  })
  it('at home: blocks, machine or nothing, and it is remembered', () => {
    const s: State = { ...setLevel(trained.plans[20].state, 'straddle', 1), kit: ['blocks', 'machine'], place: 'home' }
    let x = until(on(s, 22), (r) => r.items[r.n].track === 'straddle')
    expect(x.live.run.items[x.live.run.n].ex.id).toBe('straddleblocks')
    x = chooseWay(x, 'straddle', 'none')
    expect(x.live.run.items[x.live.run.n].ex.id).toBe('straddle')
    x = chooseWay(x, 'straddle', 'machine')
    expect(x.live.run.items[x.live.run.n].ex.id).toBe('machine')
    expect(x.state.way).toEqual({ machine: 'machine' })
    expect(x.live.run.items.filter((i) => i.track === 'straddle')).toHaveLength(1)
    const e = end(over(x)).state
    expect(e.log.at(-1)!.d).toBe(addDays(START, 22))
    // the machine is for that day only
    expect(e.way).toEqual({})
  })
  it('it hurts: nothing that pulls there comes any more, today and the week after', () => {
    const x = until(on(trained.plans[20].state, 21), working('hipflex'))
    const y = itHurts(x, 'hip', false)
    const rest = y.live.run.items.slice(y.live.run.n)
    expect(rest.length).toBeGreaterThan(0)
    for (const i of rest) expect(OUT.hip).not.toContain(i.ex.id)
    expect(y.live.plan.ask).toBeUndefined()
    const e = end(over(y))
    expect(e.state.hurt).toMatchObject({ spot: 'hip', until: addDays(START, 28) })
    expect(e.state.log.at(-1)).toMatchObject({ hurt: true })
    expect(itHurts(x, 'hip', true).state.hurt!.until).toBe(addDays(START, 49))
  })
  it('back: this hold again, or the one before, but never one that hurts or needs what is not here', () => {
    const x = until(on(fresh(), 0), working('hipflex'))
    expect(goBack(x).live.run).toMatchObject({ n: x.live.run.n, phase: 'ready', t: 0 })
    const early: Now = { ...x, live: { ...x.live, run: { ...x.live.run, t: 2 } } }
    expect(goBack(early).live.run.n).toBe(x.live.run.n - 1)
    // the fold before it pulls at the sit bone
    const hurt = itHurts(early, 'sitbone', false)
    expect(goBack({ ...hurt, live: { ...hurt.live, run: { ...hurt.live.run, phase: 'work', t: 2 } } }).live.run.n).toBe(hurt.live.run.n)
    expect(goBack(on(fresh(), 0)).live.run.n).toBe(0)
  })
  it('it hurts in the last exercise: the session is over, and what was done counts', () => {
    let x = until(on(trained.plans[20].state, 21), (r) => r.n === r.items.length - 1 && r.phase === 'work')
    expect(x.live.run.items[x.live.run.n].track).toBe('hips')
    x = itHurts(x, 'knee', false)
    expect(x.live.run.over || OUT.knee.every((id) => id !== x.live.run.items[x.live.run.n].ex.id)).toBe(true)
    const last = until(on(fresh(), 0), (r) => r.items[r.n].track === 'back' && r.phase === 'work')
    const y = itHurts(last, 'back', false)
    expect(y.live.run.over).toBe(true)
    expect(end(y).saved).toBe(true)
    expect(share(y.live.run)).toBeGreaterThan(0.5)
  })
})

describe('small questions on the first screen', () => {
  const today = addDays(START, 60)
  it('one at a time: what hurts comes first', () => {
    const s = sits(trained.state)
    expect(smallQuestion(trained.state, today)).toEqual({ kind: 'sit' })
    expect(smallQuestion(fresh(), START)).toBeUndefined()
    const sore: State = { ...s, hurt: { spot: 'knee', from: addDays(START, 50), until: addDays(START, 57) } }
    expect(smallQuestion(sore, today)).toEqual({ kind: 'quiet', spot: 'knee' })
    expect(smallQuestion({ ...sore, hurt: { ...sore.hurt!, until: addDays(START, 63) } }, today)).toBeUndefined()
    // about a split that stands still, on a day when that split is on the page
    const both = (['A', 'B'] as const).map((last) => smallQuestion({ ...s, log: [...s.log, { d: today, s: last, m: 20 }] }, today))
    expect(both).toEqual([{ kind: 'stall', track: 'middle' }, { kind: 'stall', track: 'front' }])
    const one = setLevel(s, 'middle', 1, addDays(START, 59))
    expect((['A', 'B'] as const).map((last) => smallQuestion({ ...one, log: [...s.log, { d: today, s: last, m: 20 }] }, today)?.kind)).toEqual(['copy', 'stall'])
  })
  it('a copy of the progress once a month, not before', () => {
    const s = setLevel(setLevel(sits(trained.state), 'front', 1, addDays(START, 59)), 'middle', 1, addDays(START, 59))
    expect(smallQuestion({ ...s, log: s.log.slice(0, 14) }, addDays(START, 29))).toBeUndefined()
    expect(smallQuestion(s, today)).toEqual({ kind: 'copy' })
    const c = copied(s, today)
    expect(smallQuestion(c, addDays(today, 29))).toBeUndefined()
    expect(smallQuestion(c, addDays(today, 30))).toEqual({ kind: 'copy' })
    expect(copied(c, addDays(today, 30)).told.filter((x) => x.startsWith('copy:'))).toHaveLength(1)
  })
  it('things that are said once', () => {
    const s = tell(tell(fresh(), 'intro'), 'intro')
    expect(s.told).toEqual(['intro'])
    expect(nextSession(s).id).toBe('A')
  })
  it('after the first session the daily call, after three evenings in bed what the bed can do, then nothing more', () => {
    expect(onceLine(fresh())).toBeUndefined()
    const one = { ...trained.state, log: trained.state.log.slice(0, 1), told: ['intro'] }
    expect(onceLine(one)?.id).toBe('call')
    const called = tell(one, 'call')
    expect(onceLine(called)).toBeUndefined()
    const beds = { ...called, log: trained.state.log.slice(0, 3).map((e) => ({ ...e, bed: true })) } as State
    expect(onceLine(beds)?.id).toBe('bedline')
    expect(onceLine(tell(beds, 'bedline'))).toBeUndefined()
    expect(onceLine({ ...beds, log: beds.log.map((e, i) => (i === 1 ? { ...e, bed: undefined } : e)) })).toBeUndefined()
  })
})
