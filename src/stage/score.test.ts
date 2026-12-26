import { describe, expect, it } from 'vitest'
import { leave, poseOf, ready, reps, rock, total, tour, type Act, type Parts } from './score'

const F: Parts[] = [{ in: 153, hold: 0, out: 153, fps: 32 }, { in: 153, hold: 154, out: 153, fps: 32 }]
/** Where she is at this moment: 1 = in the position. The photograph is the position itself. */
const pose = (f: Parts, a: Act) => (a.at === undefined ? 1 : poseOf(f, a.at))
const DT = 1 / 60

describe('which picture is seen when', () => {
  it('she arrives in the second the hold begins, however long one has to get ready', () => {
    for (const f of F) for (const T of [6, 8, 12, 15, 25, 30, 45]) for (const again of [false, true]) {
      expect(pose(f, ready(f, T - 0.02, T, again))).toBeGreaterThan(0.98)
      // she is on her way right before that, never there too early and waiting
      expect(pose(f, ready(f, T - 2.5, T, again))).toBeLessThan(0.7)
    }
  })
  it('first the finished position is shown, then she waits at the start', () => {
    for (const f of F) for (const T of [15, 25, 30, 45]) {
      expect(ready(f, 0.5, T)).toEqual({})
      const go = T - (f.in - 1) / f.fps
      expect(pose(f, ready(f, go - 0.7, T))).toBe(0)
    }
  })
  it('for the other side she comes out of the first one: still the old side until she is at the start', () => {
    for (const f of F) {
      const first = ready(f, 0.05, 15, true)
      expect(first.old).toBe(true)
      expect(pose(f, first)).toBeGreaterThan(0.95)
      const w = Array.from({ length: 15 / DT }, (_, i) => ready(f, i * DT, 15, true)), turn = w.findIndex((a) => !a.old)
      expect(turn).toBeGreaterThan(0)
      // the picture turns over only where she is the same on both sides: at the start
      expect(pose(f, w[turn - 1])).toBeLessThan(0.05)
      expect(pose(f, w[turn])).toBeLessThan(0.05)
      expect(w.slice(turn).every((a) => !a.old)).toBe(true)
    }
  })
  it('the page of a stretch shows the position first, then all of the way, without a jump, again and again', () => {
    for (const f of F) {
      const w = Array.from({ length: 60 / DT }, (_, i) => pose(f, tour(f, i * DT)))
      expect(w.slice(0, 2.4 / DT).every((p) => p === 1)).toBe(true)
      expect(Math.min(...w)).toBeLessThan(0.02)
      expect(Math.max(...w.slice(1).map((p, i) => Math.abs(p - w[i])))).toBeLessThan(0.03)
      expect(w.at(-1)).toBeDefined()
    }
    expect(tour(undefined, 5)).toEqual({})
  })
  it('what begins from the start is shown there', () => {
    for (const f of F) { expect(pose(f, ready(f, 20, 25, false, true))).toBe(0); expect(pose(f, ready(f, 3, 15, true, true))).toBe(0) }
  })
  it('in and out begins and ends in the position, and she goes only as far out as said', () => {
    for (const f of F) for (const [pace, far] of [[7.5, 0.42], [6, 0.2], [15, 1]]) {
      const w = Array.from({ length: Math.round(pace / DT) }, (_, i) => pose(f, rock(f, i * DT, pace, far)))
      expect(w[0]).toBe(1)
      expect(w.at(-1)).toBeGreaterThan(0.99)
      expect(Math.min(...w)).toBeCloseTo(1 - far, 1)
    }
  })
  it('repetitions begin at the start, stay in the position, and come back', () => {
    for (const f of F) {
      const w = Array.from({ length: Math.round(8 / DT) }, (_, i) => pose(f, reps(f, i * DT, 8, 3)))
      expect([w[0], Math.max(...w)]).toEqual([0, 1])
      expect(w.filter((x) => x === 1).length * DT).toBeGreaterThan(3)
      expect(w.at(-1)).toBeLessThan(0.02)
    }
  })
  it('never jumps on the way, and never leaves the film', () => {
    for (const f of F) {
      const ways: [string, (t: number) => Act, number][] = [['ready', (t) => ready(f, t, 30), 30], ['again', (t) => ready(f, t, 15, true), 15], ['rock', (t) => rock(f, t, 7.5, 0.42), 15], ['reps', (t) => reps(f, t, 8, 3), 16], ['leave', (t) => leave(f, t), 6]]
      for (const [name, way, T] of ways) for (let t = 0, last: Act | undefined; t < T; t += DT) {
        const a = way(t)
        if (a.at !== undefined) { expect(Number.isInteger(a.at), name).toBe(true); expect(a.at, name).toBeGreaterThanOrEqual(0); expect(a.at, name).toBeLessThan(total(f)) }
        // from one picture to the next she moves only a little: a jump is allowed only between "shown" and "at the start"
        if (last && last.at !== undefined && a.at !== undefined && !!last.old === !!a.old) expect(Math.abs(pose(f, a) - pose(f, last)), `${name} ${t}`).toBeLessThan(0.05)
        last = a
      }
    }
  })
  it('without a film there is only the photograph', () => {
    expect([ready(undefined, 3, 15), rock(undefined, 1, 6), reps(undefined, 1, 8, 3), leave(undefined, 1)]).toEqual([{}, {}, {}, {}])
  })
})
