import { describe, expect, it } from 'vitest'
import { ALL } from '@/engine/exercises'
import { drawn, everything, feetOf, framesAt, metaOf } from './figure'

describe('the pictures with moving feet', () => {
  const sit = { id: 'straddle', feet: 'straddlefeet' }, only = (...ids: string[]) => (id: string) => ids.includes(id)
  it('are shown when they are drawn', () => {
    expect(feetOf(sit, false, only('straddle', 'straddlefeet'))).toBe('straddlefeet')
    // on the mattress the ones on a mattress; where the exercise has no picture in bed, the usual ones
    expect(feetOf(sit, true, only('straddle', 'straddle_bed', 'straddlefeet', 'straddlefeet_bed'))).toBe('straddlefeet_bed')
    expect(feetOf(sit, true, only('straddle', 'straddlefeet'))).toBe('straddlefeet')
  })
  it('and otherwise the usual picture stays: nothing is asked for that is not there', () => {
    expect(feetOf(sit, false, only('straddle'))).toBeUndefined()
    // a bed that turns into a floor for half a minute would be worse than feet that stand still
    expect(feetOf(sit, true, only('straddle', 'straddle_bed', 'straddlefeet'))).toBeUndefined()
    expect(feetOf({ id: 'frog' }, false, () => true)).toBeUndefined()
    for (const e of ALL) for (const bed of [false, true]) { const id = feetOf(e, bed); if (id) expect(drawn(id), id).toBe(true) }
  })
  it('belong to the wide sit, on the floor, on blocks and in the machine', () => {
    expect(ALL.filter((e) => e.feet).map((e) => [e.id, e.feet])).toEqual([['straddle', 'straddlefeet'], ['straddleblocks', 'straddleblocksfeet'], ['machine', 'machinefeet']])
  })
})

describe('the frames of a movement', () => {
  it('finds the two frames around every moment, and how far it is between them', () => {
    // 60 drawn, 31 kept: 0, 2, 4 … and at the end 57 or 59
    const m = { n: 31, of: 60 }, at = (k: number) => Math.floor((k * 59) / 30 + 0.5)
    for (let x = 0; x <= 59; x += 0.25) {
      const [i, mix] = framesAt(m, x / 59)
      expect(at(i)).toBeLessThanOrEqual(x + 1e-6)
      expect(at(i + 1)).toBeGreaterThanOrEqual(x - 1e-6)
      expect(at(i) + mix * (at(i + 1) - at(i))).toBeCloseTo(x, 5)
    }
    expect(framesAt(m, 1)).toEqual([29, 1])
    expect(framesAt({ n: 1 }, 0.4)).toEqual([0, 0])
    expect(framesAt({ n: 2 }, 0.5)).toEqual([0, 0.5])
  })
  it('has a way for every step', () => {
    for (const id of everything) {
      const m = metaOf(id)!
      expect(m.n, id).toBeGreaterThan(1)
      if (m.move) expect(m.move.length, id).toBe(5)
      // the breath is the last cell of the move map: no breath without a map
      if (m.air) expect([m.air.length, m.move?.length], id).toEqual([2, 5])
    }
  })
})
