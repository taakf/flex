import { describe, expect, it } from 'vitest'
import { settle } from '@/engine/plan'
import { simulate } from '@/engine/simulate'
import { fresh, parse } from '@/engine/store'
import { addDays } from '@/lib/day'
import { backOf } from './words'

describe('the first day after a longer break', () => {
  const { state } = simulate({ count: 60 }), last = state.log.at(-1)!.d
  it('says what has changed by itself, and only then', () => {
    expect(backOf(state, addDays(last, 14))).toBeUndefined()
    expect(backOf(state, addDays(last, 15))).toBe('Welcome back: one easy round, one step lower')
    expect(backOf(state, addDays(last, 29))).toBe('Welcome back: one easy round, two steps lower')
    // also when only one stretch on its own was done meanwhile, and no longer once a session is written down
    const on = settle(state, addDays(last, 15))
    expect(backOf(on, addDays(last, 16))).toBe('Welcome back: one easy round, one step lower')
    expect(backOf({ ...on, log: [...on.log, { ...on.log.at(-1)!, d: addDays(last, 15) }] }, addDays(last, 16))).toBeUndefined()
  })
  it('nothing was lowered where one still stood on the first steps', () => {
    const one = simulate({ count: 2, yes: () => false }).state
    expect(backOf(one, addDays(one.log.at(-1)!.d, 20))).toBe('Welcome back: one easy round')
  })
})

describe('own music', () => {
  const read = (x: object) => parse(JSON.stringify({ ...fresh(), ...x }))!
  it('is remembered on its own, also from the time before that', () => {
    expect(read({ sound: 'music' }).music).toBe(true)
    expect(read({ sound: 'off', music: true })).toMatchObject({ sound: 'off', music: true })
    expect(read({ sound: 'on' }).music).toBeUndefined()
  })
})
