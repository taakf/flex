import { describe, expect, it } from 'vitest'
import { ALL, EX } from '@/engine/exercises'
import { MISSING, WRONG } from '@/engine/missing'
import { drawn, metaOf } from './figure'
import { arrows, pushes, spot } from './marks'

const ready = ALL.filter((e) => metaOf(e.id)?.p)

describe('what is drawn over the picture', () => {
  it('every press says what pushes, and nothing else does', () => {
    expect(ALL.filter((e) => !!e.press !== !!pushes(e.id)).map((e) => e.id)).toEqual([])
  })
  it('the arrows have a place in every picture with a press', () => {
    for (const e of ready.filter((x) => x.press)) {
      const a = arrows(e.id)
      expect(a.length, e.id).toBe(pushes(e.id).at.length)
      for (const x of a) expect(x.x > 0 && x.x < 1 && x.y > 0 && x.y < 1 && Math.abs(Math.hypot(x.dx, x.dy) - 1) < 1e-6, e.id).toBe(true)
    }
  })
  it('mirrored: her left is on the other side', () => {
    for (const e of ready.filter((x) => x.sides)) {
      const [a, b] = [spot(e.id, 'toesR', 1), spot(e.id, 'toesL', 1, true)]
      expect(b![0]).toBeCloseTo(1 - a![0], 6)
      expect(b![1]).toBeCloseTo(a![1], 6)
    }
  })
  it('there is a picture of everything that can come', () => {
    // the list says which ones are still to be made, and nothing stays on it once it is there
    if (ready.length) expect(ALL.filter((e) => !drawn(e.id)).map((e) => e.id).sort()).toEqual([...MISSING].sort())
    for (const id of [...MISSING, ...WRONG]) expect(EX[id], id).toBeDefined()
  })
})
