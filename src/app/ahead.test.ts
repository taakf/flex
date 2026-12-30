import { expect, it } from 'vitest'
import { finish, plan } from '@/engine/plan'
import { nextOf } from './brief'
import { simulate } from '@/engine/simulate'
import { fresh } from '@/engine/store'
import type { State } from '@/engine/types'
import { addDays, dayKey } from '@/lib/day'
import { ahead, FAR, wordsOf, type Coming } from './ahead'

const comingOf = ahead

const at = (day: string, hour = 19) => new Date(`${day}T${String(hour).padStart(2, '0')}:00`)
const now = (state: State, day: string, hour = 19): Coming => ({ state, live: null, done: state.log.some((e) => e.d === day), today: day, now: at(day, hour) })
const what = (p: ReturnType<typeof plan>) => `${p.session.id} ${p.minutes} ${p.items.map((i) => `${i.ex.id}${i.side ?? ''} ${i.seconds} ${i.ready}`).join(', ')}`

it('a coming day shows exactly what is there on that day, when every session was done and no step has changed', () => {
  for (const [start, count] of [[undefined, 1], [undefined, 20], [undefined, 75]] as const) {
    // some weeks of training first, with steps up on the way
    let s = start ?? (count > 1 ? simulate({ count, yes: () => true }).state : fresh())
    const first = addDays('2027-01-04', count), list = comingOf(now(s, first))
    expect(list.length).toBe(FAR)
    s = finish(s, plan(s, at(first)), new Set(plan(s, at(first)).items.map((i) => i.track)), at(first))
    for (const { d, plan: p } of list) {
      const real = plan(s, at(d))
      expect(what(p), `${count} ${d}`).toBe(what(real))
      s = finish(s, real, new Set(real.items.map((i) => i.track)), at(d))
    }
  }
})
it('tomorrow is the same one that the first page names, before a session and after it, at every hour', () => {
  for (const count of [0, 1, 2, 9, 30]) for (const hour of [1, 7, 12, 19, 23]) for (const done of [false, true]) {
    const s = count ? simulate({ count }).state : fresh(), day = dayKey(at(addDays('2027-01-04', count), hour)), due = plan(s, at(addDays('2027-01-04', count), hour))
    const after = done ? finish(s, due, new Set(due.items.map((i) => i.track)), at(addDays('2027-01-04', count), hour)) : s, x = { ...now(after, day), now: at(addDays('2027-01-04', count), hour), done }
    const [t] = comingOf(x, 1)
    expect(t.d).toBe(addDays(day, 1))
    if (done) expect(t.plan.session.id, `${count} ${hour}`).toBe(nextOf(x).id)
  }
})
it('front split and middle split take turns, and every day has something to do', () => {
  const list = comingOf(now(fresh(), '2027-01-04')), ids = list.map((x) => x.plan.session.id)
  for (let i = 1; i < ids.length; i++) expect(ids[i]).not.toBe(ids[i - 1])
  for (const { plan: p } of list) { expect(p.items.length).toBeGreaterThan(3); expect(p.minutes).toBeGreaterThan(9) }
})
it('nothing is changed by looking ahead, and it is worked out only once', () => {
  const s = simulate({ count: 12 }).state, was = JSON.stringify(s), x = now(s, '2027-01-16')
  const [a] = ahead(x, 3)
  expect(ahead({ ...x })[0]).toBe(a)
  expect(ahead(x, 3)).toEqual(ahead(x).slice(0, 3))
  expect(ahead({ ...x, state: { ...s } })[0]).not.toBe(a)
  expect(JSON.stringify(s)).toBe(was)
})
it('where everything hurts there is nothing to show', () => {
  const s = { ...fresh(), hurt: { spot: 'hip', kind: 'sharp', from: '2027-01-04', until: '2027-03-30' } } as unknown as State
  const list = comingOf(now(s, '2027-01-04'), 5), words = wordsOf(now(s, '2027-01-04'), undefined)
  for (const { d, plan: p } of list) expect(!!words[d]).toBe(p.items.length > 0)
})
it('each day has its word: what was done, what is due today, and what comes', () => {
  const s = simulate({ count: 3 }).state, x = now(s, '2027-01-07'), words = wordsOf(x, plan(s, x.now).session.id)
  expect(['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08'].map((d) => words[d])).toEqual(['Front', 'Middle', 'Front', 'Middle', 'Front'])
})