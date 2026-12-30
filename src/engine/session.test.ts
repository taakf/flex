import { beforeEach, describe, expect, it, vi } from 'vitest'
import { addDays } from '@/lib/day'
import { EX } from './exercises'
import { OUT, SPOTS } from './hurt'
import { hurts, lowered, nextSession, plan, practice, reachDue, setLevel, stiffer } from './plan'
import { TRACKS } from './program'
import { advance, go, helped, LEAD, share, skip, type Run } from './run'
import { answer, asked, canHarder, goBack, chooseWay, copied, end, harder, itHurts, makeEasier, notHere, onceLine, say, sits, smallQuestion, start, takeBack, tell, type Ended, type Now } from './session'
import { simulate } from './simulate'
import { fresh } from './store'
import type { State } from './types'

const box = new Map<string, string>()
vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v), removeItem: (k: string) => box.delete(k) })
beforeEach(() => box.clear())

const START = '2027-01-04'
const at = (n: number, hour = 20) => { const [y, m, d] = addDays(START, n).split('-').map(Number); return new Date(y, m - 1, d, hour) }
const trained = simulate({ count: 60, yes: () => false })
/** somebody who added the backbends */
const ADDED = Object.values(TRACKS).filter((t) => t.extra).reduce((s, t) => setLevel(s, t.id, 0, START), fresh())

/** Go on until this is true, without touching the phone. */
function until(x: Now, stop: (r: Run) => boolean): Now {
  let r = x.live.run
  for (let k = 0; k < 1e5 && !r.over && !stop(r); k++) r = advance(r, 0.25).run
  return { ...x, live: { ...x.live, run: r } }
}
const over = (x: Now) => until(x, () => false)
const working = (track: string) => (r: Run) => r.items[r.n].track === track && r.phase === 'work' && r.t > 5
const on = (state: State, n: number, short = false) => start(state, at(n), short)

/** what comes later on that ladder: it is deeper */
const above = (track: string, id: string) => { const l = TRACKS[track].levels.map((x) => x.ex); return l.includes(id) ? l.slice(l.indexOf(id) + 1) : [] }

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

describe('the questions at the end', () => {
  const { state } = trained.plans[3], day = addDays(START, 4)
  const tracks = (e: Ended) => e.asks.map((q) => q.track)
  const about = (e: Ended, track: string) => e.asks.find((q) => q.track === track)!
  it('nothing interrupts the session; the split is asked about first', () => {
    const x = over(on(state, 4)), e = end(x)
    expect(x.live.run.phase).not.toBe('ask')
    expect(tracks(e)).toEqual(['front', 'fold'])
    // how low it got is asked every time
    expect(e.hero).toBe('front')
  })
  it('each answer is kept apart and can be taken back on its own', () => {
    const e = end(over(on(state, 4))), a = say(e, about(e, 'front'), true, day)
    expect(tracks(a)).toEqual(['fold'])
    const b = say(a, about(a, 'fold'), true, day)
    expect(tracks(b)).toEqual([])
    expect(b.answers.map((k) => [k.q.track, k.yes])).toEqual([['front', true], ['fold', true]])
    expect([b.state.tracks.fold.lv, b.state.tracks.front.lv]).toEqual([1, 1])
    // only one of them is taken back
    const x = takeBack(b, 'front', day)
    expect([x.state.tracks.fold.lv, x.state.tracks.front.lv, x.state.tracks.front.no]).toEqual([1, 0, 1])
    const y = takeBack(x, 'fold', day)
    expect([y.state.tracks.fold.lv, y.state.tracks.fold.no, y.state.tracks.front.no]).toEqual([0, 1, 1])
    expect(y.answers.map((k) => k.yes)).toEqual([false, false])
    // the day itself is the same whatever was answered
    expect(y.state.log).toEqual(e.state.log)
    expect(y.state.tracks.front.n).toBe(e.state.tracks.front.n)
  })
  it('without an answer nothing changes and it comes again', () => {
    const e = end(over(on(state, 4)))
    expect(e.answers).toEqual([])
    expect(e.state.tracks.front.lv).toBe(0)
    const next = simulate({ count: 2, start: e.state, yes: () => false })
    expect(next.plans.some((p) => p.answers.some((a) => a.q.track === 'front'))).toBe(true)
  })
  it('whoever makes that exercise easier is not asked for more on the same day', () => {
    const y = makeEasier(until(on(state, 4), working('front')))
    expect(y.live.eased).toEqual(['front'])
    const e = end(over(y))
    expect(tracks(e)).not.toContain('front')
    expect(tracks(e)[0]).toBe('fold')
    expect(e.state.tracks.front.n).toBe(state.tracks.front.n)
    // another exercise made easier: the question still comes
    const f = tracks(end(over(makeEasier(until(on(state, 4), working('fold'))))))
    expect(f[0]).toBe('front')
    expect(f).not.toContain('fold')
  })
  it('where a helper is asked for and nobody is there, "Easier one" leads to an exercise that needs nobody; with a helper it asks no second time', () => {
    const met = new Set<string>()
    for (const { state, day } of simulate({ count: 420, yes: () => true, start: ADDED }).plans) {
      const x = start(state, at(day + 1), false)
      x.live.run.items.forEach((i, n) => {
        if (!i.helper || met.has(i.ex.id)) return
        met.add(i.ex.id)
        const asks: Now = { ...x, live: { ...x.live, run: { ...x.live.run, n, phase: 'ready', t: 0, waits: true } } }
        const alone = makeEasier(asks).live, there = makeEasier({ ...asks, live: { ...asks.live, run: helped(asks.live.run) } }).live
        expect(alone.run.items.slice(n).filter((k) => k.slot === i.slot && k.ex.helper).map((k) => k.ex.id), i.ex.id).toEqual([])
        expect(alone.run.items.slice(n).some((k) => k.slot === i.slot && k.track === i.track), i.ex.id).toBe(true)
        expect([alone.run.waits, there.run.waits], i.ex.id).toEqual([undefined, undefined])
        expect(there.run.items[n].ex.id === i.ex.id && !there.run.items[n].soft, i.ex.id).toBe(false)
        // the weeks with a helper are not counted while nobody is there
        const e = end(over({ ...asks, live: alone }))
        expect(e.state.tracks[i.track]?.n ?? 0, i.ex.id).toBe(x.state.tracks[i.track]?.n ?? 0)
      })
    }
    expect([...met].sort()).toContain('cheststandfloor')
    expect(met.size).toBeGreaterThanOrEqual(3)
    // nothing on the way to the four goals asks for somebody else
    for (const t of Object.values(TRACKS)) if (!t.extra) for (const l of t.levels) expect(EX[l.ex].helper, l.ex).toBeUndefined()
  })
  it('"Too hard" never leads to one that is as deep itself, nor from an exercise without a helper to one that needs one', () => {
    for (const [track, { levels }] of Object.entries(TRACKS)) levels.forEach((l, lv) => {
      const s: State = { ...fresh(), tracks: { ...Object.fromEntries(Object.keys(TRACKS).map((t) => [t, { lv: 0, n: 9, since: START }])), [track]: { lv, n: 9, since: START } } }
      for (const day of [0, 1, 2, 3]) {
        const x = start({ ...s, log: Array.from({ length: day + 30 }, (_, k) => ({ d: addDays(START, k - 40), s: k % 2 ? 'A' : 'B', m: 20 })) }, at(0), false), n = x.live.run.items.findIndex((i) => i.ex.id === l.ex && !i.prep && !i.standIn)
        if (n < 0) continue
        const y = makeEasier({ ...x, live: { ...x.live, run: { ...x.live.run, n, phase: 'work', t: 5 } } }).live.run.items[n]
        if (y.ex.id === l.ex) { expect(y.soft, l.ex).toBe(true); continue }
        expect(levels.find((k) => k.ex === y.ex.id)?.rest, `${l.ex} to ${y.ex.id}`).toBeUndefined()
        if (!EX[l.ex].helper) expect(y.ex.helper, `${l.ex} to ${y.ex.id}`).toBeUndefined()
      }
    })
  })
  it('an exercise that was left out is not asked about', () => {
    const x = until(on(state, 4), working('front'))
    let r = x.live.run
    while (r.items[r.n].track === 'front') r = skip({ ...r, hand: true })
    const e = end(over({ ...x, live: { ...x.live, run: r } }))
    expect(tracks(e)).not.toContain('front')
    expect(tracks(e)[0]).toBe('fold')
    // the whole split done, but not the end of the session: it is asked about all the same
    expect(tracks(end(until(on(state, 4), working('instep'))))).toContain('front')
  })
  it('when something hurts nothing is asked', () => {
    expect(tracks(end(over(itHurts(until(on(state, 4), working('instep')), 'wrist', false))))).toEqual([])
  })
})

describe('too easy', () => {
  const x = until(on(trained.plans[1].state, 2), working('fold')), q = harder(x)
  it('asks about the sign first: the clock stands, and nothing has changed yet', () => {
    expect(canHarder(x)).toBe(true)
    expect(q.live.run.phase).toBe('ask')
    expect(asked(q.live)).toMatchObject({ kind: 'next', track: 'fold', now: 'jackknife', next: 'pikefold' })
    expect(q.state).toBe(x.state)
    // it cannot be tapped twice
    expect(canHarder(q)).toBe(false)
    expect(harder(q)).toBe(q)
  })
  it('not yet: this hold goes on where it was, after a short count', () => {
    const y = answer(q, false)
    expect(y.state).toBe(x.state)
    expect(y.live.early).toBeUndefined()
    expect(y.live.run).toEqual({ ...x.live.run, lead: LEAD })
    // it is no answer about the ladder: the usual question comes on its day, but not at the end of this session
    expect(end(over(y)).answers).toEqual([])
    expect(end(over(y)).asks.map((a) => a.track)).not.toContain('fold')
  })
  it('yes: the next picture at once, it stays, and what was done before counts', () => {
    const y = answer(q, true), { run } = y.live
    expect([run.items[run.n].ex.id, run.phase]).toEqual(['pikefold', 'ready'])
    expect(y.state.tracks.fold).toMatchObject({ lv: 1, n: 0 })
    expect(run.work.fold).toBe(x.live.run.t)
    const e = end(over(y))
    expect(e.state.tracks.fold).toMatchObject({ lv: 1, n: 1 })
    expect(e.state.log.at(-1)!.eased).toBeUndefined()
    expect(e.state.tracks.front.n).toBe(x.state.tracks.front.n + 1)
  })
  it('is not offered where the same stretch stands in for the next one, too', () => {
    for (let n = 1; n < 40; n++) for (const hour of [8, 20]) {
      let x = on(trained.plans[n].state, n + 1); x = start(trained.plans[n].state, at(n + 1, hour), false)
      for (let k = 0; k < x.live.run.items.length; k++) {
        const here = { ...x, live: { ...x.live, run: { ...x.live.run, n: k, phase: 'work' as const, t: 10 } } }
        if (!canHarder(here) || asked(harder(here).live)!.kind !== 'next') continue
        const y = answer(harder(here), true), i = y.live.run.items[k]
        expect(`${i?.ex.id} ${i?.ex.how}`, `${n} ${hour} ${here.live.run.items[k].ex.id}`).not.toBe(`${here.live.run.items[k].ex.id} ${here.live.run.items[k].ex.how}`)
      }
    }
  })
  it('with a leg up one towel a day: "too easy", and then flat, is one step', () => {
    const up = setLevel(fresh(), 'front', TRACKS.front.levels.findIndex((l) => l.grow), START), s = { ...up, log: trained.state.log.slice(0, 20) }
    const once = setLevel(s, 'front', s.tracks.front.lv + 1, addDays(START, 30))
    const e = { ...once, log: [...once.log, { d: addDays(START, 30), s: 'A', m: 25 }] }
    expect(lowered(e, 'front', 'flat', addDays(START, 30)).tracks.front.lv).toBe(once.tracks.front.lv)
    expect(lowered({ ...e, tracks: { ...e.tracks, front: { ...e.tracks.front, since: addDays(START, 28) } } }, 'front', 'flat', addDays(START, 30)).tracks.front.lv).toBe(once.tracks.front.lv + 1)
  })
  it('the usual question about it does not come on the same day, the others do', () => {
    // the third split day: the split is asked about, and what opens it
    const y = answer(harder(until(on(trained.plans[3].state, 4), working('front'))), true)
    expect(y.live.run.items[y.live.run.n].ex.id).toBe('splitmid')
    const e = end(over(y))
    expect(e.asks.map((a) => a.track)).not.toContain('front')
    expect(e.asks.length).toBeGreaterThan(0)
    expect(e.state.tracks.front).toMatchObject({ lv: 1, n: 1 })
    const z = answer(harder(until(on(trained.plans[3].state, 4), working('fold'))), true), left = end(over(z)).asks.map((a) => a.track)
    expect(left[0]).toBe('front')
    expect(left).not.toContain('fold')
  })
  it('it hurts, or the app is closed, while that question is on the screen', () => {
    const y = itHurts(q, 'hip', false)
    expect(y.live.early).toBeUndefined()
    expect(asked(y.live)).toBeUndefined()
    const again = JSON.parse(JSON.stringify(q)) as Now
    expect(answer(again, true).live.run.items[q.live.run.n].ex.id).toBe('pikefold')
    // left right there: nothing was answered, and only what was done counts
    expect(end(q).state.tracks.fold?.lv ?? 0).toBe(0)
  })
})

describe('changes on the way', () => {
  it('not here: something else comes, today only', () => {
    // nothing to put under the foot: the split on the floor
    const x = until(on(setLevel(trained.plans[5].state, 'front', 5), 6), (r) => r.items[r.n].ex.need === 'lift')
    const y = notHere(x, 'lift')
    expect(y.live.run.items[y.live.run.n].ex.id).toMatch(/^split/)
    expect(y.live.run.items.slice(y.live.run.n).some((i) => i.ex.need === 'lift')).toBe(false)
    const e = end(over(y))
    // what stood in does not move the ladder
    expect(e.state.tracks.front.n).toBe(0)
    expect(e.state.tracks.fold.n).toBe(4)
    expect(on(e.state, 7).state.missing?.needs ?? []).toEqual(['lift'])
    expect(on(e.state, 8).live.plan.needs).toEqual([])
  })
  it('at home: the machine or nothing, and it is remembered', () => {
    const s: State = { ...setLevel(trained.plans[20].state, 'straddle', 1), kit: ['machine'], place: 'home' }, here = (x: Now) => x.live.run.items[x.live.run.n]
    let x = until(on(s, 21), (r) => r.items[r.n].ex.id === 'machine')
    expect(here(x)).toMatchObject({ track: 'middle', seconds: 120 })
    // put away: the floor takes its place
    x = chooseWay(x, 'machine', 'none')
    expect(here(x)).toMatchObject({ track: 'middle', ex: { id: 'middlefloor' }, seconds: 90 })
    const e = end(over(x)).state
    expect(e.log.at(-1)!.d).toBe(addDays(START, 21))
    expect(e.way).toEqual({ machine: 'none' })
    const next = on({ ...e, log: [...e.log, { d: addDays(START, 22), s: 'A', m: 25 }] }, 23)
    expect(next.live.plan.session.id).toBe('B')
    expect(next.live.plan.items.some((i) => i.ex.id === 'machine')).toBe(false)
    expect(chooseWay(next, 'machine', 'machine').live.run.items.some((i) => i.ex.id === 'machine')).toBe(true)
  })
  it('it hurts: nothing that pulls there comes any more, today and the week after', () => {
    const x = until(on(trained.plans[21].state, 22), working('hipflex'))
    expect(x.live.run.over).toBe(false)
    const y = itHurts(x, 'hip', false)
    // and the one on the screen goes in any case, whatever it pulls at
    for (const { id } of SPOTS) { const z = itHurts(x, id, false), here = x.live.run.items[x.live.run.n].ex.id; expect(z.live.run.items.slice(z.live.run.n).map((i) => i.ex.id), id).not.toContain(here); expect(z.state.hurt!.not).toEqual([here, ...above('hipflex', here)]); expect(plan(z.state, new Date(2027, 1, 1, 20)).items.map((i) => i.ex.id)).not.toContain(here) }
    const rest = y.live.run.items.slice(y.live.run.n)
    expect(rest.length).toBeGreaterThan(0)
    for (const i of rest) expect(OUT.hip).not.toContain(i.ex.id)
    expect(y.live.plan.asks).toEqual([])
    const e = end(over(y))
    expect(e.state.hurt).toMatchObject({ spot: 'hip', until: addDays(START, 29) })
    expect(e.state.log.at(-1)).toMatchObject({ hurt: true })
    expect(itHurts(x, 'hip', true).state.hurt!.until).toBe(addDays(START, 50))
  })
  it('it hurts right after a change: it was the one before. Later it may be the way into the new one: then both go', () => {
    const next = until(on(fresh(), 0), (r) => r.items[r.n].track === 'front' && r.phase === 'ready' && r.t >= 0), prior = next.live.run.items[next.live.run.n - 1].ex.id, here = next.live.run.items[next.live.run.n].ex.id
    expect(prior).not.toBe(here)
    const was = next.live.run.items[next.live.run.n - 1].track
    expect(itHurts(next, 'wrist', false).state.hurt!.not).toEqual([prior, ...above(was, prior)])
    expect(itHurts(until(next, (r) => r.t >= 6), 'wrist', false).state.hurt!.not).toEqual([prior, ...above(was, prior), here, ...above('front', here)])
    // at the very beginning there is none before
    expect(itHurts(on(fresh(), 0), 'wrist', false).state.hurt!.not).toEqual(['jackknife', ...above('fold', 'jackknife')])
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
  it('back right after "next": exactly to where one was, with what was done', () => {
    const x = until(on(fresh(), 0), working('front')), { run } = x.live
    const y = goBack({ ...x, live: { ...x.live, run: skip(run) } })
    expect(y.live.run).toMatchObject({ n: run.n, t: run.t, phase: 'work', lead: LEAD, work: run.work })
    // not to one that hurts since then
    const hurt = itHurts({ ...x, live: { ...x.live, run: skip(run) } }, 'sitbone', false), there = goBack(hurt).live.run
    expect(OUT.sitbone).toContain(run.items[run.n].ex.id)
    expect(OUT.sitbone).not.toContain(there.items[there.n].ex.id)
    // once the next one has begun, back is the one before
    const later = go(skip(run))
    expect(goBack({ ...x, live: { ...x.live, run: later } }).live.run).toMatchObject({ n: later.n - 1, phase: 'ready' })
  })
  it('it hurts in the last exercise: the session is over, and what was done counts', () => {
    // the feet are the last thing on that day
    const x = until(on(trained.plans[20].state, 21), (r) => r.n === r.items.length - 1 && r.phase === 'work')
    expect(x.live.run.items[x.live.run.n].track).toBe('instep')
    const y = itHurts(x, 'foot', false)
    expect(y.live.run.over).toBe(true)
    expect(end(y).saved).toBe(true)
    expect(share(y.live.run)).toBeGreaterThan(0.5)
  })
})

describe('small questions on the first screen', () => {
  const today = addDays(START, 60)
  it('one at a time: what hurts comes first', () => {
    const s: State = { ...sits(trained.state), photo: { feet: today, knot: today } }
    expect(smallQuestion(trained.state, today)).toEqual({ kind: 'sit' })
    expect(smallQuestion(fresh(), START)).toBeUndefined()
    const sore: State = { ...s, hurt: { spot: 'knee', from: addDays(START, 50), until: addDays(START, 57) } }
    expect(smallQuestion(sore, today)).toEqual({ kind: 'quiet', spot: 'knee' })
    expect(smallQuestion({ ...sore, hurt: { ...sore.hurt!, until: addDays(START, 63) } }, today)).toBeUndefined()
    // about a split that stands still, on a day when that split is on the page
    const both = (['A', 'B'] as const).map((last) => smallQuestion({ ...s, log: [...s.log, { d: today, s: last, m: 20 }] }, today))
    expect(both).toEqual([{ kind: 'stall', track: 'middle' }, { kind: 'stall', track: 'front' }])
    const one: State = { ...setLevel(s, 'middle', 1, addDays(START, 59)), stiff: { from: addDays(START, 50) } }
    expect((['A', 'B'] as const).map((last) => smallQuestion({ ...one, log: [...s.log, { d: today, s: last, m: 20 }] }, today)?.kind)).toEqual(['copy', 'stall'])
  })
  it('which side is behind: after the sixth front split day, then every four weeks while one is, every eight while none is', () => {
    const usual = { ...trained.state, told: ['intro', 'up', ...Array.from({ length: 9 }, (_, n) => `sit:${n}`), `copy:${addDays(START, 59)}`], photo: { feet: addDays(START, 59), knot: addDays(START, 59) } }
    const after = (n: number, x: Partial<State> = {}, last: Partial<State['log'][number]> = {}): State => ({ ...usual, tracks: { ...usual.tracks, front: { lv: 1, n: 1 }, middle: { lv: 1, n: 1 } }, log: Array.from({ length: n * 2 - 1 }, (_, i) => ({ d: addDays(START, i), s: i % 2 ? 'B' : 'A', m: 25, ...(i === n * 2 - 2 ? last : {}) })), ...x }), on = (s: State) => smallQuestion(s, s.log.at(-1)!.d)?.kind
    expect([4, 5, 6, 7].map((n) => on(after(n)))).toEqual([undefined, undefined, 'side', 'side'])
    // not after the other split, nor after a day that says little about it
    expect(on({ ...after(6), log: after(6).log.slice(0, -1).concat({ d: addDays(START, 10), s: 'B', m: 25 }) })).toBeUndefined()
    for (const x of [{ bed: true as const }, { short: true as const }, { part: true as const }]) expect(on(after(8, {}, x)), JSON.stringify(x)).not.toBe('side')
    const said = (side: 0 | 1 | undefined, days: number) => { const s = after(30), d = s.log.at(-1)!.d; return on(stiffer(s, side, addDays(d, -days))) }
    expect([said(1, 27), said(1, 28), said(0, 28), said(undefined, 28), said(undefined, 55), said(undefined, 56)]).toEqual([undefined, 'side', 'side', undefined, undefined, 'side'])
  })
  it('a copy of the progress once a month, not before', () => {
    const s: State = { ...setLevel(setLevel(sits(trained.state), 'front', 1, addDays(START, 59)), 'middle', 1, addDays(START, 59)), photo: { feet: addDays(today, 10), knot: addDays(today, 10) } }
    expect(smallQuestion({ ...s, log: s.log.slice(0, 14) }, addDays(START, 29))).toBeUndefined()
    expect(smallQuestion(s, today)).toEqual({ kind: 'copy' })
    const c = copied(s, today)
    expect(smallQuestion(c, addDays(today, 29))).toBeUndefined()
    expect(smallQuestion(c, addDays(today, 30))).toEqual({ kind: 'copy' })
    expect(copied(c, addDays(today, 30)).told.filter((x) => x.startsWith('copy:'))).toHaveLength(1)
  })
  it('while a wrist rests the other small questions still come, while a knee rests they do not', () => {
    const c = { ...trained.state, told: ['intro', ...Array.from({ length: 9 }, (_, n) => `sit:${n}`)] }, day = addDays(c.log.at(-1)!.d, 1), usual = smallQuestion(c, day)
    expect(usual).toBeDefined()
    expect(smallQuestion(hurts(c, 'wrist', day), day)).toEqual(usual)
    expect(smallQuestion(hurts(c, 'knee', day), day)).toBeUndefined()
  })
  it('things that are said once', () => {
    const s = tell(tell(fresh(), 'intro'), 'intro')
    expect(s.told).toEqual(['intro'])
    expect(nextSession(s).id).toBe('A')
  })
  it('after three evenings in bed what the bed can do, and nothing before; no reminder ever', () => {
    expect(onceLine(fresh())).toBeUndefined()
    const one = { ...trained.state, log: trained.state.log.slice(0, 1), told: ['intro'] }
    expect(onceLine(one)).toBeUndefined()
    const beds = { ...one, log: trained.state.log.slice(0, 3).map((e) => ({ ...e, bed: true })) } as State
    expect(onceLine(beds)?.id).toBe('bedline')
    expect(onceLine(tell(beds, 'bedline'))).toBeUndefined()
    expect(onceLine({ ...beds, log: beds.log.map((e, i) => (i === 1 ? { ...e, bed: undefined } : e)) })).toBeUndefined()
    const four = { ...one, log: trained.state.log.slice(0, 4) } as State, shorts = { ...four, log: four.log.map((e) => ({ ...e, short: true })) } as State
    expect(onceLine(four)).toBeUndefined()
    expect(onceLine(shorts)?.id).toBe('shortline')
    expect(onceLine(tell(shorts, 'shortline'))).toBeUndefined()
    // said yes to "Do you train right after waking up?"
    const early = { ...tell(four, 'up'), log: four.log.map((e) => ({ ...e, am: true })) } as State
    expect(onceLine(early)?.id).toBe('upline')
    expect(onceLine({ ...early, up: 'always' })).toBeUndefined()
  })
})

describe('nothing is left', () => {
  it('too hard, not here or painful in the last exercise ends the session, and what stands there is still an exercise', () => {
    for (const days of [8, 40, 60, 120]) {
      const { state } = simulate({ count: days, yes: () => true })
      for (let d = 0; d < 4; d++) {
        const x = on(state, days + d), n = x.live.run.items.length - 1, here: Now = { ...x, live: { ...x.live, run: { ...x.live.run, n, phase: 'work', t: 5 } } }
        let e = here
        for (let k = 0; k < 6 && !e.live.run.over; k++) e = makeEasier({ ...e, live: { ...e.live, run: { ...e.live.run, n: e.live.run.items.length - 1 } } })
        for (const y of [e, notHere(here, here.live.run.items[n].ex.need ?? 'bed'), ...SPOTS.map((s) => itHurts(here, s.id, true))]) expect(y.live.run.items[y.live.run.n], `${days}+${d}`).toBeTruthy()
      }
    }
  })
})

describe('what was only passed over', () => {
  const state = (o: Partial<State> = {}): State => ({ ...fresh(), log: [{ d: '2027-03-01', s: 'A', m: 25 }], place: 'home', kit: ['machine'], ...o })
  /** the whole session by the clock, without the exercises that `out` names */
  const through = (now: Now, out: (id: string, track: string) => boolean): Now => {
    let run = now.live.run
    for (let k = 0; k < 9999 && !run.over; k++) {
      const i = run.items[run.n]
      run = out(i.ex.id, i.track) ? skip({ ...run, hand: true }) : run.waits ? helped(run) : advance(run, 5).run
    }
    return { ...now, live: { ...now.live, run } }
  }
  it('the machine alone says nothing about the step of the split on the floor', () => {
    const now = start(state(), new Date('2027-03-02T20:00'), false), hero = now.live.plan.session.hero
    expect(hero).toBe('middle'); expect(now.live.run.items.some((i) => i.ex.id === 'machine' && i.standIn)).toBe(true)
    const all = end(through(now, () => false)), only = end(through(now, (id, track) => track === 'middle' && id !== 'machine')), items = now.live.run.items
    expect(all.state.tracks.middle!.n).toBe(1); expect(all.hero).toBe('middle')
    expect(items.some((i) => i.track === 'middle' && !i.prep && !i.standIn)).toBe(true)
    expect(only.saved).toBe(true); expect(only.state.log).toHaveLength(2)
    expect(only.state.tracks.middle?.n ?? 0).toBe(0); expect(only.hero).toBeUndefined()
  })
  it('an exercise nobody was in is still new the next time', () => {
    const now = start(state({ log: [] }), new Date('2027-03-01T20:00'), false), last = 'airpoint'
    expect(now.live.run.items.some((i) => i.ex.id === last && i.track === 'instep')).toBe(true)
    const some = end(through(now, (id) => id === last)).state, every = end(through(now, () => false)).state
    expect(every.seen).toContain(last)
    expect(some.seen).toContain('heelsit'); expect(some.seen).not.toContain(last)
    expect(some.tracks.instep?.n).toBe(1)
  })
  it('one that was begun before this was counted ends as it did then', () => {
    const now = start(state(), new Date('2027-03-02T20:00'), false), old = { ...now, live: { ...now.live, run: { ...now.live.run, by: undefined } } }
    expect(end(through(old, () => false)).state).toEqual(end(through(now, () => false)).state)
  })
  it('a day that was written down with a wrong clock does not stop the copy from being offered', () => {
    const { state: s } = simulate({ count: 60 }), day = s.log.at(-1)!.d, told = ['intro', 'up', ...Array.from({ length: 19 }, (_, n) => `sit:${n}`)], x: State = { ...s, tracks: { ...s.tracks, front: { lv: 1, n: 1 }, middle: { lv: 1, n: 1 } }, photo: { feet: day, knot: day }, told }, on = (y: State) => smallQuestion(y, day)?.kind
    expect(on(x)).toBe('copy')
    expect(on({ ...x, log: [{ ...x.log[0], d: '2031-05-01' }, ...x.log.slice(1)], told: [...told, 'copy:2031-05-01'] })).toBe('copy')
    expect(on(copied(x, day))).not.toBe('copy')
  })
})

it('one evening with a wrong date is no break of four weeks', () => {
  const { state: s } = simulate({ count: 60 }), day = addDays(s.log.at(-1)!.d, 1), size = (x: State) => practice(x, day)
  expect(size(s)).toBe(60)
  for (const [k, d] of [[30, addDays(day, 365)], [59, addDays(day, 365)], [45, addDays(day, 61)], [20, addDays(day, -365)]] as const) expect(size({ ...s, log: s.log.map((e, i) => (i === k ? { ...e, d } : e)) }), `${k} ${d}`).toBe(60)
  // a real one still is
  expect(practice(s, addDays(day, 40))).toBeLessThan(60)
  const near = (d: string): State => ({ ...s, log: [...s.log.map(({ reach: _, ...e }) => e), { d, s: 'A', m: 20, reach: 'hand' }] as State['log'] })
  expect(reachDue(near(addDays(day, -1)), day)).toBe(false)
  expect(reachDue(near(addDays(day, 365)), day)).toBe(true)
})
