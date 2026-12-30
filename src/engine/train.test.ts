import { describe, expect, it } from 'vitest'
import { depths, depthSaid, reaches, settled, square } from './depth'
import { CLOSE, plan, reachDue, rungOf, SQUARED } from './plan'
import { STEP } from './program'
import { begin, didOf, secondsOf, toGo, type Run } from './run'
import { end, itHurts, makeEasier, near, notHere, resume, sank, shorter, start, type Ended, type Now } from './session'
import { simulate } from './simulate'
import { fresh, parse } from './store'
import type { PlayItem, State } from './types'
import { HALF, TEN, timesOf } from './view'
import { addDays } from '@/lib/day'
import { news } from '@/lib/voice'

/* What helps somebody who trains alone: the time said aloud, square hips, how close the reach is, and a session that can get shorter on the way. */

const when = (day: string) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d, 20) }
const START = '2027-01-04'
const long = simulate({ count: 160 }).plans, slow = simulate({ count: 60, yes: () => false }).plans
const items = [...long, ...slow].flatMap((p) => p.plan.items)
/** Done up to item n, at so many seconds of it. */
function at(now: Now, n: number, phase: Run['phase'] = 'ready', t = 0): Now {
  const { items: all } = now.live.run, work: Record<string, number> = {}
  for (const i of all.slice(0, n)) { const key = i.prep ? `${i.track}+` : i.track; work[key] = (work[key] ?? 0) + i.seconds }
  return { ...now, live: { ...now.live, run: { ...begin(all), n, phase, t, work, by: undefined, total: secondsOf(all.slice(0, n)) } } }
}
const all = (now: Now): Now => { const { items: x } = now.live.run, last = at(now, x.length - 1), i = x.at(-1)!, key = i.prep ? `${i.track}+` : i.track; return { ...last, live: { ...last.live, run: { ...last.live.run, over: true, phase: 'work', t: i.seconds, work: { ...last.live.run.work, [key]: (last.live.run.work[key] ?? 0) + i.seconds } } } } }

describe('the time, said aloud', () => {
  it('ten seconds before the end of a long hold, the half only in the longest', () => {
    let ten = 0, half = 0
    for (const i of items) {
      const said = timesOf(i)
      if (i.ex.tempo || i.seconds < 45) { expect(said, i.ex.id).toEqual([]); continue }
      for (const x of said) {
        expect(x.at).toBe(x.text === TEN ? i.seconds - 10 : x.at)
        if (x.text === HALF) { expect(i.seconds).toBeGreaterThanOrEqual(75); expect(Math.abs(x.at - i.seconds / 2)).toBeLessThan(1) }
      }
      ten += +said.some((x) => x.text === TEN); half += +said.some((x) => x.text === HALF)
    }
    expect(ten).toBeGreaterThan(items.filter((i) => i.seconds >= 45 && !i.ex.tempo).length * 0.8)
    expect(half).toBeGreaterThan(200)
  })
  it('never while something is pressed, and never into another word', () => {
    for (const i of items) for (const x of timesOf(i)) {
      expect(i.beats.findLast((b) => b.at <= x.at)?.sound, `${i.ex.id} ${x.at}`).not.toBe('press')
      for (const b of i.beats) if (b.at !== x.at) expect(Math.abs(b.at - x.at), `${i.ex.id}: ${x.text} at ${x.at}, ${b.text} at ${b.at}`).toBeGreaterThanOrEqual(3)
    }
  })
  it('both splits say the last ten seconds in every hold', () => {
    for (const i of items) if (['front', 'middle'].includes(i.track) && !i.prep && i.seconds >= 45 && !i.ex.tempo && !i.standIn) expect(timesOf(i).map((x) => x.text), `${i.ex.id} ${i.seconds}`).toContain(TEN)
  })
  it('is heard once, at its second', () => {
    const i = items.find((x) => x.seconds === 90 && timesOf(x).length === 2)!, r = { ...begin([i]), phase: 'work' as const }, heard: string[] = []
    for (let t = 0; t < 89; t += 0.5) { const x = news({ ...r, t }, { ...r, t: t + 0.5 }); if (x?.includes(TEN) || x?.includes(HALF)) heard.push(`${t + 0.5} ${x}`) }
    expect(heard).toHaveLength(2)
    expect(heard[0]).toContain(HALF); expect(heard[1]).toBe(`80 ${TEN}.`)
  })
})

describe('square hips', () => {
  const of = (p: { items: PlayItem[] }) => p.items.filter((i) => i.beats.some((b) => b.text === SQUARED))
  it('are felt for in the front split: every time at first, later every third time, on both sides', () => {
    const days = slow.filter((p) => p.plan.session.id === 'A').map((p) => of(p.plan).map((i) => i.side))
    expect(days.slice(0, 5).every((x) => String(x) === '0,1')).toBe(true)
    expect(days.slice(6).filter((x) => x.length).length).toBeGreaterThan(5)
    expect(days.slice(6).filter((x) => !x.length).length).toBeGreaterThan(12)
    // with a leg up both hands carry
    for (const p of long) for (const i of of(p.plan)) { expect(i.track).toBe('front'); expect(i.ex.id).not.toMatch(/^oversplit/) }
  })
  it('one hold before the depth is felt for, so that there is one left to do it better', () => {
    for (const p of [...long, ...slow]) for (const i of of(p.plan)) {
      const side = p.plan.items.filter((x) => x.track === 'front' && !x.prep && !x.standIn && x.side === i.side)
      expect(side.indexOf(i)).toBe(Math.max(side.length - 2, 0))
      const b = i.beats, k = b.findIndex((x) => x.text === SQUARED)
      if (b[k + 1]) expect(b[k + 1].at - b[k].at).toBeGreaterThanOrEqual(8)
      expect(b[k - 1]?.sound).not.toBe('press')
    }
  })
  it('turned ones are noted, but move neither the step nor the line', () => {
    const s = simulate({ count: 2, yes: () => false }).state, e = end(all(start(s, when('2027-01-06'), false))), turned = sank(e, 'fist', '2027-01-06', true), good = sank(turned, 'fist', '2027-01-06')
    expect(e.hero).toBe('front')
    expect(rungOf(turned.state, 'front')).toBe(rungOf(e.before, 'front'))
    expect(rungOf(good.state, 'front')).toBe(STEP.fist)
    expect(turned.state.log.at(-1)).toMatchObject({ low: 'fist', turned: true })
    expect(good.state.log.at(-1)!.turned).toBeUndefined()
    expect(parse(JSON.stringify(turned.state))!.log.at(-1)).toMatchObject({ low: 'fist', turned: true })
    const d = depths(turned.state, 'front')
    expect(square(d)).toEqual([]); expect(settled(d)).toEqual([]); expect(depthSaid(d)).toBe('Noted. First square, then low.')
  })
})

describe('the reach', () => {
  const asks = (p: { items: PlayItem[] }) => p.items.some((i) => i.beats.some((b) => b.text === CLOSE))
  it('is felt for once a week, sitting, near the end of the round back', () => {
    let s: State = fresh(), last = -99
    for (let n = 0; n < 60; n++) {
      const d = addDays(START, n), now = start(s, when(d), false), { plan: p } = now.live, e = end(all(now))
      if (asks(p)) {
        expect(n - last).toBeGreaterThanOrEqual(7); last = n
        const i = p.items.find((x) => x.beats.some((b) => b.text === CLOSE))!, b = i.beats.at(-1)!
        expect([i.ex.id, i.seconds - b.at]).toEqual(['roundsit', 20])
        expect(e.reach).toBe(true)
        s = near(e, n < 30 ? 'hand' : 'fist', d).state
      } else { expect(e.reach).toBeUndefined(); s = e.state }
    }
    const r = reaches(s)
    expect(r.length).toBeGreaterThanOrEqual(6)
    expect(r[0].cm).toBe(18); expect(r.at(-1)!.cm).toBe(10)
    expect(depthSaid(r.slice(0, 1), true)).toBe('Saved. This is where you start.')
    expect(parse(JSON.stringify(s))!.log.filter((e) => e.reach)).toHaveLength(r.length)
    expect(reachDue(s, addDays(r.at(-1)!.d, 6))).toBe(false)
    expect(reachDue(s, addDays(r.at(-1)!.d, 7))).toBe(true)
  })
  it('changes no step, and not in the short version', () => {
    const d = START, now = start(fresh(), when(d), false), e = end(all(now))
    expect(e.reach).toBe(true)
    expect(near(e, 'flat', d).state.tracks).toEqual(e.state.tracks)
    expect(asks(plan(fresh(), when(d), true))).toBe(false)
  })
})

describe('shorter from here', () => {
  const hero = (now: Now) => now.live.run.items.slice(now.live.run.n).filter((i) => i.track === now.live.plan.session.hero && !i.prep)
  const on = (n: number) => addDays(START, n + 1), days = [...long.flatMap((p, n) => (n % 7 === 0 ? [{ state: p.state, day: on(n) }] : [])), ...slow.flatMap((p, n) => (n % 9 === 0 ? [{ state: p.state, day: on(n) }] : []))]
  const each = (f: (now: Now, short: Now, n: number) => void) => {
    let met = 0
    for (const { state, day } of days) { const now = start(state, when(day), false), count = now.live.run.items.length; for (let n = 0; n < count; n += 2) for (const [phase, t] of [['ready', 2], ['work', 9]] as const) { const x = at(now, n, phase, t), s = shorter(x); if (s) { met++; f(x, s, n) } } }
    expect(met).toBeGreaterThan(200)
  }
  it('about five minutes are left, the split among them on both sides', () => each((x, s) => {
    expect(toGo(s.live.run)).toBeLessThanOrEqual(toGo(x.live.run) - 150)
    expect(toGo(s.live.run), x.live.run.items[x.live.run.n].ex.id).toBeLessThan(9.5 * 60)
    if (hero(x).length) { expect(hero(s).length).toBeGreaterThan(0); expect(new Set(hero(s).map((i) => i.side))).toEqual(new Set(hero(x).slice(-2).map((i) => i.side))) }
  }))
  it('nobody goes into the split cold', () => each((x, s) => {
    const { items: l } = s.live.run, first = l.findIndex((i) => i.track === s.live.plan.session.hero && !i.prep), had = x.live.run.items.findIndex((i) => i.track === s.live.plan.session.hero && !i.prep)
    if (had < x.live.run.n || first < 0) return
    expect(l.slice(0, first).reduce((a, i) => a + i.seconds, 0)).toBeGreaterThanOrEqual(Math.min(110, x.live.run.items.slice(0, had).reduce((a, i) => a + i.seconds, 0)))
  }))
  it('what was done stays, what one is in goes on, and nothing comes twice', () => each((x, s, n) => {
    const was = x.live.run.items, l = s.live.run.items
    expect(l.slice(0, n)).toEqual(was.slice(0, n))
    if (x.live.run.phase === 'work') { expect(l[n]).toBe(was[n]); expect(s.live.run).toMatchObject({ n, phase: 'work', t: 9 }) }
    expect(new Set(l.map((i) => `${i.slot} ${i.ex.id} ${i.set} ${i.side} ${i.prep}`)).size).toBe(l.length)
    const order = l.slice(n).map((i) => was.findIndex((y) => y.slot === i.slot && y.ex.id === i.ex.id && y.set === i.set && y.side === i.side && y.prep === i.prep))
    expect(order).toEqual([...order].sort((a, b) => a - b))
  }))
  it('stays short, whatever happens after it, and is offered only once', () => {
    const now = shorter(at(start(slow[40].state, when(on(40)), false), 3))!, much = toGo(now.live.run)
    expect(shorter(now)).toBeUndefined()
    expect(toGo(makeEasier(now).live.run)).toBeLessThanOrEqual(much + 90)
    expect(toGo(itHurts(now, 'wrist', false).live.run)).toBeLessThanOrEqual(much + 90)
    expect(toGo(notHere(now, 'towels').live.run)).toBeLessThanOrEqual(much + 90)
    expect(resume(now, now.live.at + 1000).run.items).toHaveLength(now.live.run.items.length)
    expect(shorter(start(fresh(), when(START), true))).toBeUndefined()
  })
  it('counts: the depth is asked, and cut at the very beginning it is a short one', () => {
    const s = slow[41].state, first = start(s, when(on(41)), false), cut = (n: number): Ended => end(all(shorter(at(first, n))!)), early = cut(0), late = cut(Math.round(first.live.run.items.length * 0.6))
    expect(early.hero).toBe(first.live.plan.session.hero)
    expect(early.state.log.at(-1)).toMatchObject({ short: true })
    expect(late.state.log.at(-1)!.short).toBeFalsy()
    expect(didOf(all(shorter(at(first, 0))!).live.run).has(first.live.plan.session.hero)).toBe(true)
    expect(sank(early, 'fist', on(41)).state.log.at(-1)).toMatchObject({ low: 'fist' })
  })
})
