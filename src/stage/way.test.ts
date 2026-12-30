import { describe, expect, it } from 'vitest'
import { walkOf } from './moment'
import { arrives, begins, comesOutAt, eased, flips, leave, onFrom, onlyStep, poseOf, ready, reps, rock, total, tour, type Act, type Parts } from './score'

/* Films that begin with how one gets there: sitting down first, then the legs, then the stretch itself. */

const F = 32, bare: Parts = { in: 153, hold: 0, out: 153, fps: F }, film: Parts = { ...bare, pre: 220, steps: [0, 70, 150, 150, 220, 300, 372] }
const place = (f: Parts, a: Act) => a.at ?? arrives(f), T = 1 / 60
const run = <A extends Act>(_: Parts, T0: number, how: (t: number) => A) => Array.from({ length: Math.round(T0 / T) + 1 }, (_, i) => how(i * T))

describe('a film that begins with how one gets there', () => {
  it('its parts lie one after the other', () => {
    expect([begins(film), arrives(film), comesOutAt(film), total(film)]).toEqual([220, 372, 373, 526])
    expect([begins(bare), arrives(bare), comesOutAt(bare), total(bare)]).toEqual([0, 152, 153, 306])
  })

  it('how far she is: below nothing until the stretch itself begins, and it never jumps on the way', () => {
    const p = Array.from({ length: arrives(film) + 1 }, (_, i) => poseOf(film, i))
    expect(p[0]).toBeLessThan(-0.9)
    expect(p[219]).toBeLessThan(0)
    expect(p[220]).toBe(0)
    expect(p.at(-1)).toBe(1)
    for (let i = 1; i < p.length; i++) { expect(p[i]).toBeGreaterThan(p[i - 1]); expect(p[i] - p[i - 1]).toBeLessThan(0.03) }
  })

  it('getting ready: the position, then from the very beginning step by step, and there in the second the hold begins', () => {
    for (const all of [20, 22.5, 25, 30, 38, 45, 60]) {
      const a = run(film, all, (t) => ready(film, t, all)), goes = a.findIndex((x) => x.at !== undefined), look = goes * T
      expect(a[0], `${all}`).toMatchObject({ goal: true, next: 0 })
      expect(look).toBeGreaterThan(2.3)
      expect(look).toBeLessThan(5.1)
      expect(a[goes].at).toBe(0)
      for (let i = goes + 1; i < a.length; i++) {
        const d = place(film, a[i]) - place(film, a[i - 1])
        expect(d, `${all} s, at ${i * T}`).toBeGreaterThanOrEqual(-1e-9)
        expect(d).toBeLessThan(F * T * 1.02)
        expect(a[i].step!).toBeGreaterThanOrEqual(a[i - 1].step!)
      }
      expect(place(film, a.at(-1)!), `${all}`).toBeCloseTo(arrives(film), 5)
      expect(place(film, ready(film, all - 0.3, all)), `${all}`).toBeLessThan(arrives(film))
      // she waits where a step ends, the same time after each one, and never longer than one needs
      const waits = (at: number) => a.filter((x) => x.at === at).length * T, one = waits(70)
      expect(one).toBeLessThan(4.1)
      expect(waits(150)).toBeCloseTo(2 * one, 0)
      expect(waits(300)).toBeCloseTo(one, 0)
      if (all >= 45) expect(one).toBeGreaterThan(3.8)
    }
  })

  it('with too little time she begins after the first steps, and with even less exactly as without that film', () => {
    const from = (all: number) => ready(film, 0, all).next
    expect(from(25)).toBe(0)
    expect(new Set([10, 11, 12, 13, 14, 15, 16, 17, 18].map(from)).size).toBeGreaterThan(2)
    let before = 1e9
    for (let all = 9; all < 25; all += 0.25) { const x = ready(film, 0, all); if (!x.goal) continue; expect(x.next!).toBeLessThanOrEqual(before); before = x.next! }
    for (const all of [1, 3, 5, 6, 7, 8]) for (let t = 0; t <= all; t += 0.1) {
      const a = ready(film, t, all), b = ready(bare, t, all)
      if (a.goal) break
      expect(a.at, `${all} ${t}`).toBe(b.at === undefined ? undefined : b.at + 220)
      expect(a.next).toBe(b.next === undefined ? undefined : b.next + 220)
    }
  })

  it('the second time, on the other side, in and out, and out of it: as without that film', () => {
    const same = (a: Act, b: Act) => { expect(a.at).toBe(b.at === undefined ? undefined : b.at + 220); expect(a.old).toBe(b.old); expect(a.next).toBe(b.next === undefined ? undefined : b.next + 220) }
    for (const all of [4, 8, 12, 20, 40]) for (let t = 0; t <= all; t += 0.13) for (const low of [false, true]) { same(ready(film, t, all, true, low), ready(bare, t, all, true, low)); same(ready(film, t, all, false, low, false), ready(bare, t, all, false, low, false)) }
    for (let t = 0; t < 30; t += 0.17) {
      const at = (f: Parts, x: Act) => (x.at === undefined ? undefined : x.at - begins(f))
      for (const how of [(f: Parts) => rock(f, t, 7.5, 0.42), (f: Parts) => reps(f, t, 8, 2), (f: Parts) => leave(f, t), (f: Parts) => eased(f, rock(f, t, 7.5)), (f: Parts) => eased(f, {})]) expect(at(film, how(film)) ?? -1, `${t}`).toBeCloseTo(at(bare, how(bare)) ?? -1, 9)
    }
    expect(flips(film, 20)).toBe(flips(bare, 20))
  })

  it('a stretch in and out begins at the start: she is there in time, and does not go in', () => {
    const a = run(film, 25, (t) => ready(film, t, 25, false, true)), goes = a.findIndex((x) => x.at !== undefined)
    expect(a[goes].at).toBe(0)
    expect(a.at(-1)!.at).toBe(220)
    for (const x of a.slice(goes)) expect(x.at!).toBeLessThanOrEqual(220)
  })

  it('it says of no step where it ends: then she only goes', () => {
    const f = { ...bare, pre: 100 }, a = run(f, 25, (t) => ready(f, t, 25)), goes = a.findIndex((x) => x.at !== undefined)
    expect(a[goes].at).toBe(0)
    expect(a.at(-1)!.at).toBeCloseTo(arrives(f), 5)
    expect(place(f, tour(f, 9))).toBeGreaterThanOrEqual(0)
  })
})

describe('step by step', () => {
  it('the page of a stretch: the position, then every step in its order, then the position, over and over', () => {
    const a = run(film, 60, (t) => tour(film, t)), goes = a.findIndex((x) => x.at !== undefined), back = a.findIndex((x, i) => i > goes && x.goal), once = a.slice(goes, back)
    expect(a.slice(0, goes).every((x) => x.goal)).toBe(true)
    expect(once[0].at).toBe(0)
    expect([...new Set(once.map((x) => x.step))]).toEqual([0, 1, 2, 3, 4, 5, 6])
    for (let i = 1; i < once.length; i++) { const d = place(film, once[i]) - place(film, once[i - 1]); expect(d).toBeGreaterThanOrEqual(-1e-9); expect(d).toBeLessThan(F * T * 1.02) }
    expect(once.at(-1)!.at).toBeUndefined()
    // every step is marked long enough to be read
    for (let k = 0; k < 7; k++) expect(once.filter((x) => x.step === k).length * T, `${k}`).toBeGreaterThan(1)
    expect(a[back + goes].at).toBe(0)
  })

  it('several steps end in the position: each has its time there', () => {
    const f = { ...film, steps: [100, 372, 372, 372] }, a = run(f, 40, (t) => tour(f, t))
    for (let k = 1; k < 4; k++) expect(a.filter((x) => x.step === k).length * T, `${k}`).toBeGreaterThan(1.4)
  })

  it('only one step: from the end of the one before to its own end, and there she stays', () => {
    for (let k = 0; k < 7; k++) {
      const a = run(film, 12, (t) => onlyStep(film, k, t))
      expect(place(film, a[0]), `${k}`).toBe(k ? film.steps![k - 1] : 0)
      expect(place(film, a.at(-1)!)).toBe(film.steps![k])
      expect(new Set(a.map((x) => x.step))).toEqual(new Set([k]))
    }
  })

  it('and on from there: the steps after it, and then it is over', () => {
    for (let k = 0; k < 7; k++) {
      const a = run(film, 40, (t) => onFrom(film, k, t)), end = a.findIndex((x) => x.over)
      expect(place(film, a[0]), `${k}`).toBe(film.steps![k])
      expect(end).toBeGreaterThan(0)
      expect([...new Set(a.slice(0, end).map((x) => x.step))]).toEqual(k < 6 ? Array.from({ length: 6 - k }, (_, i) => k + 1 + i) : [6])
      expect(a[end].at).toBeUndefined()
    }
  })

  it('a tap on a step, one more on it, and one on another', () => {
    let t = 0
    const news: string[] = [], w = walkOf('x', true, (k, stays) => news.push(`${k ?? '-'}${stays ? '!' : ''}`), () => t * 1000, () => ({ ...film, v: 'x', size: [720, 1088] }))
    const go = (s: number) => { const all = []; for (const end = t + s; t < end; t += T) all.push(w.run()); return all }
    expect(go(1)[0]).toMatchObject({ id: 'x', mirror: true, film: undefined, leap: 0 })
    w.tap(4)
    const four = go(10)
    expect(four[0]).toMatchObject({ film: 150, leap: 1 })
    expect(four.at(-1)!.film).toBe(220)
    w.tap(4)
    const on = go(30)
    expect(on[0].film).toBe(220)
    w.tap(1)
    expect(go(1)[0].film).toBe(0)
    w.tap(6)
    expect(go(10).at(-1)!.film).toBeUndefined()
    // on from the last one: the position for a while, then all of it from the beginning, without the position once more
    w.tap(6)
    const all = go(12), first = all.findIndex((x) => x.film !== undefined)
    expect(first * T).toBeLessThan(3.3)
    expect(all[first].film).toBe(0)
    expect(news.slice(0, 4)).toEqual(['-', '4!', '5', '6'])
    expect(news).toContain('1!')
  })
})
