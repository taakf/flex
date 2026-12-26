import { describe, expect, it } from 'vitest'
import { plan } from './plan'
import { simulate } from './simulate'
import { smallQuestion } from './session'
import { fresh } from './store'
import type { State } from './types'

/* Early in the morning the back is stiff: what bends it far has something softer in its place, until one has been up for an hour. */

const at = (d: number, h: number) => new Date(2027, 0, d, h)
const ids = (s: State, t: Date) => plan(s, t).items.map((i) => i.ex.id)

describe('just up', () => {
  const evening = simulate({ count: 60 }).state

  it('says so only when something is really swapped', () => {
    expect(plan(evening, new Date(2027, 2, 5, 8)).early).toBe(true)
    expect(plan(evening, new Date(2027, 2, 5, 11)).early).toBeUndefined()
  })
  it('up for an hour: the same session as in the evening, for that day only', () => {
    const t = new Date(2027, 2, 5, 8), s = { ...evening, up: '2027-03-05' }
    expect(ids(s, t)).toEqual(ids(evening, new Date(2027, 2, 5, 20)))
    expect(plan(s, t).early).toBeUndefined()
    expect(plan({ ...evening, up: '2027-03-04' }, t).early).toBe(true)
    expect(plan({ ...evening, up: 'always' }, t).early).toBeUndefined()
  })
  it('who only trains right after getting up is asked once, and then gets as far as everybody else', () => {
    const half = simulate({ count: 12, hour: 7 })
    expect(half.state.log.every((e) => e.am)).toBe(true)
    expect(smallQuestion(half.state, '2027-01-16')).toEqual({ kind: 'up' })
    expect(smallQuestion({ ...half.state, told: [...half.state.told, 'up'] }, '2027-01-16')?.kind).not.toBe('up')
    const legs = (s: State) => ['hips', 'knot'].map((k) => s.tracks[k]?.lv ?? 0)
    const with_ = simulate({ count: 200, hour: 7, start: { ...fresh(), up: 'always' } }).state, evenings = simulate({ count: 200 }).state
    expect(legs(with_)).toEqual(legs(evenings))
    expect(Math.min(...legs(with_))).toBeGreaterThan(1)
  })
  it('one evening among the mornings: no question', () => {
    const s = simulate({ count: 5, hour: 7 }).state, more = simulate({ count: 1, start: s }).state
    expect(smallQuestion(more, '2027-01-12')?.kind).not.toBe('up')
    expect(ids(fresh(), at(4, 20)).length).toBeGreaterThan(3)
  })
})
