import { describe, expect, it } from 'vitest'
import { after, partOf, poseOf, total, turnTo, type Parts } from './score'

const f: Parts = { in: 80, hold: 64, out: 64, toIn: Array.from({ length: 32 }, (_, i) => Math.round(79 - i * 2.5)), toOut: Array.from({ length: 40 }, (_, i) => Math.round(63 - i * 1.6)), sways: 0.001 }
const run = (i: number, mode: Parameters<typeof after>[2], n: number) => Array.from({ length: n }, () => { const at = i; i = after(f, i, mode); return at })

describe('the order of the pictures', () => {
  it('a hold goes in once and then comes round for ever', () => {
    const w = run(0, 'hold', 2000)
    expect(w.slice(0, 80)).toEqual(Array.from({ length: 80 }, (_, i) => i))
    expect(w.slice(80).every((i) => partOf(f, i) === 'hold')).toBe(true)
    expect(w[80 + 64]).toBe(80)
  })
  it('the showing goes in, stays, comes out, and begins again', () => {
    expect(run(0, 'show', total(f) + 1)).toEqual([...Array.from({ length: total(f) }, (_, i) => i), 0])
  })
  it('out ends on its last picture and stays there', () => {
    const w = run(100, 'out', 300)
    expect(w.at(-1)).toBe(total(f) - 1)
    expect(new Set(w).has(0)).toBe(false)
  })
  it('repetitions only touch the position', () => expect(run(79, 'reps', 3)).toEqual([79, 80, 144]))
  it('never leaves the film, whatever is asked for at any moment', () => {
    for (const g of [f, { ...f, sways: 0.3 }]) for (const m of ['show', 'reps', 'hold', 'press', 'dip', 'out'] as const) for (let i = 0; i < total(f); i++) {
      const { to = i, rate = 1 } = turnTo(g, i, m, 32)
      expect(to).toBeGreaterThanOrEqual(0)
      expect(to).toBeLessThan(total(f))
      expect(rate).toBeGreaterThanOrEqual(1)
      expect(after(g, to, m)).toBeLessThan(total(f))
    }
  })
  it('turns round where she is, and leaves a calm hold at once', () => {
    expect(turnTo(f, 144 + 8, 'hold', 32).to).toBe(69)
    expect(Math.abs(poseOf(f, 69) - poseOf(f, 152))).toBeLessThan(0.05)
    expect(turnTo(f, 90, 'out', 32)).toEqual({ to: 144 })
    expect(turnTo({ ...f, sways: 0.2 }, 90, 'out', 32).rate).toBeGreaterThan(1)
  })
})
