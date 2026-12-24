import { describe, expect, it } from 'vitest'
import { BREATH, breath, pace, wanted, type StageMode } from './move'

const modes: StageMode[] = ['show', 'reps', 'hold', 'press', 'dip', 'out']
const way = (m: StageMode, to = 12) => Array.from({ length: to * 60 }, (_, i) => wanted(m, i / 60))

describe('how the figure moves', () => {
  it('stays between start and end and never jumps', () => {
    for (const m of modes) {
      const w = way(m)
      expect(Math.min(...w)).toBeGreaterThanOrEqual(0)
      expect(Math.max(...w)).toBeLessThanOrEqual(1)
      // one jump would be more than the pace the body is allowed
      w.slice(1).forEach((x, i) => expect(Math.abs(x - w[i])).toBeLessThan(pace(m) / 60 + 0.02))
    }
  })
  it('explains: waits, goes in, stays, comes out', () => {
    expect([0.3, 3.5, 5.79].map((s) => Math.round(wanted('show', s)))).toEqual([0, 1, 0])
  })
  it('in a hold and in a press it stays in the position', () => {
    expect([...way('hold'), ...way('press')].every((x) => x === 1)).toBe(true)
  })
  it('a dip comes up a little and ends as deep as before', () => {
    const w = way('dip', 5)
    expect(Math.min(...w)).toBeGreaterThan(0.8)
    expect(Math.min(...w)).toBeLessThan(0.9)
    expect(w.at(-1)).toBeCloseTo(1)
  })
  it('breathes in, then out more slowly, and never jumps', () => {
    const w = Array.from({ length: BREATH * 120 }, (_, i) => breath(i / 60)), top = w.slice(0, BREATH * 60).indexOf(Math.max(...w.slice(0, BREATH * 60))) / 60
    expect([breath(-1), w[0]]).toEqual([0, 0])
    expect(Math.min(...w)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...w)).toBeCloseTo(1, 2)
    expect(top).toBeGreaterThan(1.8)
    expect(top).toBeLessThan(BREATH / 2)
    w.slice(1).forEach((x, i) => expect(Math.abs(x - w[i])).toBeLessThan(0.02))
  })
  it('getting out ends at the start and stays there', () => {
    expect(wanted('out', 0)).toBe(1)
    expect(wanted('out', 3.5)).toBeCloseTo(0)
    expect(wanted('out', 9)).toBe(0)
  })
})
