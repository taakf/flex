import { describe, expect, it } from 'vitest'
import { EX } from '@/engine/exercises'
import { depths } from '@/engine/depth'
import { PARTS } from '@/engine/hurt'
import { finish, hurts, plan, rungOf, setLevel, settle } from '@/engine/plan'
import { fresh } from '@/engine/store'
import { noted, stepAt } from '@/engine/steps'
import { simulate } from '@/engine/simulate'
import { TRACKS } from '@/engine/program'
import type { LogEntry, State } from '@/engine/types'
import { asking } from '@/engine/view'
import { addDays, dayKey } from '@/lib/day'
import { briefOf, goalsOf, insightOf, stiffFor } from './brief'
import { agoOf, allOf, calendarOf, lengthOf, marksOf, monthFrom, restNoted, stepTitle, streakOf, sumOf, weekOf, begunOn } from './journal'

const day = (d: string, more: Partial<LogEntry> = {}): LogEntry => ({ d, s: 'A', m: 20, ...more })
const on = (log: LogEntry[], more: Partial<State> = {}): State => ({ ...fresh(), log, ...more })
const row = (from: string, n: number) => Array.from({ length: n }, (_, i) => day(addDays(from, i), { s: i % 2 ? 'B' : 'A' }))

describe('days in a row', () => {
  it('today counts once it is done, and is not missing before', () => {
    const s = on(row('2027-01-04', 5))
    expect(streakOf(s, '2027-01-08')).toBe(5)
    expect(streakOf(s, '2027-01-09')).toBe(5)
    expect(streakOf(s, '2027-01-10')).toBe(0)
    expect(streakOf(fresh(), '2027-01-10')).toBe(0)
  })
  it('two sessions on one day are one day, and a short one counts, too', () => { expect(streakOf(on([day('2027-01-04'), day('2027-01-04', { m: 5 }), day('2027-01-05', { short: true, m: 6 })]), '2027-01-05')).toBe(2) })
  it('a day on which nothing could be trained because of pain is stepped over, a forgotten one is not', () => {
    const log = [day('2027-01-04'), day('2027-01-05'), day('2027-01-07')]
    expect(streakOf(on(log), '2027-01-07')).toBe(1)
    expect(streakOf(on(log, { rested: ['2027-01-06'] }), '2027-01-07')).toBe(3)
  })
  it('only days on which the plan is really empty are noted as rest', () => {
    expect(restNoted(on([day('2027-01-04')]), '2027-01-09').rested).toBeUndefined()
    const sore = on([day('2027-01-04')], { hurt: { spot: 'knee', from: '2027-01-05', until: '2027-01-12' } }), noted = restNoted(sore, '2027-01-08')
    for (const d of noted.rested ?? []) expect(plan(noted, new Date(`${d}T18:00:00`)).items).toEqual([])
    // everything hurts: every day of it is a rest, and noting it twice changes nothing
    const all = on([day('2027-01-04')], { hurt: { spot: 'knee', from: '2027-01-05', until: '2027-01-12', not: Object.keys(EX) } }), once = restNoted(all, '2027-01-08')
    if (!plan(all, new Date('2027-01-06T18:00:00')).items.length) expect(once.rested).toEqual(['2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08'])
    expect(restNoted(once, '2027-01-08')).toBe(once)
  })
  it('over a change of the clock and over New Year', () => { expect(streakOf(on(row('2027-03-20', 15)), '2027-04-03')).toBe(15); expect(streakOf(on(row('2026-12-28', 10)), '2027-01-06')).toBe(10); expect(streakOf(on(row('2027-10-25', 12)), '2027-11-05')).toBe(12) })
})

describe('weeks and months', () => {
  const s = on([day('2027-01-04', { m: 26 }), day('2027-01-05', { m: 20 }), day('2027-01-05', { m: 5 }), day('2027-01-11', { m: 30 })])
  it('a week begins on Monday and says what each day was', () => {
    const w = weekOf(s, '2027-01-07', '2027-01-06')
    expect(w.map((x) => x.d)).toEqual(['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09', '2027-01-10'])
    expect(w.map((x) => x.is)).toEqual(['done', 'done', 'today', 'ahead', 'ahead', 'ahead', 'ahead'])
    expect(w[1].minutes).toBe(25)
  })
  it('sums are exactly what is in the log', () => { expect(sumOf(s, '2027-01-04', '2027-01-10')).toEqual({ sessions: 3, days: 2, minutes: 51 }); expect(allOf(s)).toEqual({ sessions: 4, days: 3, minutes: 81 }) })
  it('every day of a month stands once in its calendar', () => {
    for (let m = '2026-11', n = 0; n < 30; n++, m = monthFrom(m, 1)) { const all = calendarOf(m).flat().filter(Boolean) as string[]; expect(new Set(all).size).toBe(all.length); expect(all[0]).toBe(`${m}-01`); expect(all.length).toBe(new Date(+m.slice(0, 4), +m.slice(5), 0).getDate()); expect(calendarOf(m).every((w) => w.length === 7)).toBe(true) }
    expect(monthFrom('2027-01', -1)).toBe('2026-12')
  })
  it('lengths and days ago in words', () => { expect([lengthOf(5), lengthOf(119), lengthOf(120), lengthOf(161)]).toEqual(['5 min', '1 h 59 min', '2 h', '2 h 41 min']); expect([agoOf('2027-01-10', '2027-01-10'), agoOf('2027-01-09', '2027-01-10'), agoOf('2026-12-28', '2027-01-10'), agoOf('2026-12-06', '2027-01-10')]).toEqual(['today', 'yesterday', '13 days ago', '5 weeks ago']) })
})

describe('milestones', () => {
  it('come on the day they were reached, and the next one says how far it is', () => {
    const m = marksOf(on(row('2027-01-04', 8)))
    expect(m.all.map((x) => [x.id, x.d])).toEqual([['days7', '2027-01-10'], ['first', '2027-01-04']])
    expect(m.next).toMatchObject({ id: 'days30', left: 22 })
    expect(marksOf(fresh())).toMatchObject({ all: [], next: { left: 7 } })
  })
  it('a flat split counts only when it was said, square and on the floor', () => {
    const flat = (more: Partial<LogEntry>) => marksOf(on([day('2027-01-04', { low: 'flat', ...more })])).all.some((x) => x.id === 'flatfront')
    expect([flat({}), flat({ turned: true }), flat({ low: 'fist' }), flat({ s: 'B' })]).toEqual([true, false, false, false])
  })
})

it('a wrong date on the very first day breaks no row of days', () => {
  const days = Array.from({ length: 12 }, (_, i) => ({ d: addDays('2027-01-04', i), s: 'A' as const, m: 20 }))
  expect(streakOf({ ...fresh(), log: days }, '2027-01-15')).toBe(12)
  expect(streakOf({ ...fresh(), log: [{ d: '2027-06-01', s: 'A', m: 20 }, ...days] }, '2027-01-15')).toBe(12)
  expect(begunOn({ ...fresh(), log: [{ d: '2027-06-01', s: 'A', m: 20 }, ...days] })).toBe('2027-01-04')
  expect(begunOn(fresh())).toBeUndefined()
  expect(marksOf({ ...fresh(), log: [{ d: '2027-06-01', s: 'A', m: 20 }, ...days] }).all.find((m) => m.id === 'first')!.d).toBe('2027-01-04')
})

describe('the day a step was reached', () => {
  const at = (lv: number): State => ({ ...fresh(), tracks: { ...fresh().tracks, front: { ...fresh().tracks.front, lv } } })
  it('is noted once, taken back on the same day, and stays afterwards', () => {
    const one = noted(at(0), at(1), '2027-01-10')
    expect(one.steps).toEqual([{ t: 'front', ex: stepAt('front', 1), d: '2027-01-10' }])
    expect(noted({ ...at(1), steps: one.steps }, { ...at(0), steps: one.steps }, '2027-01-10').steps).toEqual([])
    expect(noted({ ...at(1), steps: one.steps }, { ...at(0), steps: one.steps }, '2027-01-12').steps).toEqual(one.steps)
    expect(noted({ ...at(0), steps: one.steps }, { ...at(1), steps: one.steps }, '2027-01-20').steps).toEqual(one.steps)
  })
  it('belongs to the day of its session, also when it is answered after four in the morning', () => {
    const on = (lv: number, since: string): State => { const s = at(lv); return { ...s, tracks: { ...s.tracks, front: { ...s.tracks.front, since } } } }
    const was = on(0, '2026-12-20'), one = noted(was, on(1, '2027-01-10'), '2027-01-11')
    expect(one.steps).toEqual([{ t: 'front', ex: stepAt('front', 1), d: '2027-01-10' }])
    // taken back after four: the ladder is as old as it was
    expect(noted(one, { ...was, steps: one.steps }, '2027-01-11').steps).toEqual([])
    // one step back by hand, weeks later: what was reached stays
    expect(noted(one, { ...on(0, '2027-02-01'), steps: one.steps }, '2027-02-01').steps).toEqual(one.steps)
  })
  it('every step of every ladder has a name, also past the last picture', () => { for (const [t, x] of Object.entries(TRACKS)) for (let lv = 0; lv < x.levels.length + (x.levels.at(-1)!.higher ? 6 : 0); lv++) expect(stepTitle(t, stepAt(t, lv)), `${t} ${lv}`).toMatch(/^[A-Z0-9].+/) })
})

it('through two years of training every number fits the log, and every milestone has its day', () => {
  let s = fresh(), last = s
  for (const { state, day: n } of simulate({ count: 730, days: (i) => i % 9 !== 4 }).plans) {
    const today = addDays('2027-01-04', n)
    s = noted(last, { ...state, steps: s.steps, rested: s.rested }, today)
    last = s
    if (n % 31) continue
    const m = marksOf(s), days = new Set(s.log.map((e) => e.d))
    for (const x of m.all) { expect(x.d! <= today, x.id).toBe(true); expect(x.title, x.id).not.toMatch(/undefined|NaN/); expect(days.has(x.d!), x.id).toBe(true) }
    expect(new Set(m.all.map((x) => x.id)).size).toBe(m.all.length)
    expect(streakOf(s, today)).toBeLessThanOrEqual(8)
    expect(allOf(s).minutes).toBe(s.log.reduce((q, e) => q + e.m, 0))
    const b = briefOf({ state: s, plan: plan(s, new Date(`${addDays(today, 1)}T19:00:00`)), live: null, done: false, today: addDays(today, 1), now: new Date(`${addDays(today, 1)}T19:00:00`) })
    expect(b.text, b.kind).toMatch(/^[A-Z0-9][^]*[.?]$/)
    expect(`${b.text}${b.why.join('')}`).not.toMatch(/undefined|NaN/)
    expect(b.text.split(' ').length, b.text).toBeLessThanOrEqual(13)
  }
  expect(s.steps!.length).toBeGreaterThan(10)
  // the list says of every ladder the step it is on
  for (const [t, x] of Object.entries(s.tracks)) if (TRACKS[t] && x.lv > 0) expect(s.steps!.some((y) => y.t === t && y.ex === stepAt(t, x.lv)), t).toBe(true)
}, 60_000)

describe('the sentence of the day', () => {
  const now = new Date('2027-01-20T19:00:00'), today = '2027-01-20', say = (s: State, more: object = {}) => briefOf({ state: s, plan: plan(s, now), live: null, done: false, today, now, ...more }), base = simulate({ count: 16 }).state
  it('says what comes tomorrow as if today were done', () => { const s = { ...base, steps: [] }, hero = plan(s, now).session.id, b = say(s); if (b.kind === 'usual') expect(b.text).toBe(hero === 'A' ? 'Front split today, middle split tomorrow.' : 'Middle split today, front split tomorrow.'); expect(say(fresh()).kind).toBe('first') })
  it('pain comes before everything else, and leads to its page', () => { const b = say({ ...base, hurt: { spot: 'knee', from: today, until: '2027-01-27' } }); expect(b).toMatchObject({ kind: 'hurt', act: 'hurts' }) })
  it('the stiffer side is said only while it gets more', () => {
    expect(stiffFor({ ...base, stiff: { side: 0, from: '2027-01-10' } }, today)).toMatchObject({ side: 0 })
    expect(stiffFor({ ...base, stiff: { side: 0, from: '2026-12-01' } }, today)).toBeUndefined()
    expect(stiffFor({ ...base, stiff: { from: '2027-01-10' } }, today)).toBeUndefined()
    expect(insightOf({ ...base, steps: [] }, '2028-01-20')).toBeUndefined()
  })
  it('why the session is as it is: every stretch of it once, and its minutes', () => {
    for (const s of [fresh(), base, simulate({ count: 300 }).state]) for (const h of ['2027-01-20T19:00:00', '2027-01-21T19:00:00']) {
      const p = plan(s, new Date(h)), g = goalsOf(p), names = g.flatMap((x) => x.names)
      expect(new Set(names)).toEqual(new Set(p.items.map((i) => i.ex.name)))
      expect(g.reduce((n, x) => n + x.minutes, 0)).toBe(p.minutes)
      expect(g.every((x) => x.minutes > 0)).toBe(true)
    }
  })
})

describe('what a page says is so', () => {
  const at = (d: string, h = 19) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`)
  const brief = (s: State, now: Date, done = false) => briefOf({ state: s, plan: plan(s, now), live: null, done, today: dayKey(now), now })
  it('tomorrow is what it says, also in bed, in the morning and in the short version', () => {
    for (const h of [8, 19, 23]) for (const place of ['floor', 'bed'] as const) {
      let s = simulate({ count: 21 }).state, d = addDays(s.log.at(-1)!.d, 1)
      for (let i = 0; i < 8; i++, d = addDays(d, 1)) {
        if (place === 'bed' && i % 2) s = { ...s, bed: d }
        const now = at(d, h), p = plan(s, now), b = brief(s, now), after = finish(s, p, new Set(p.items.map((x) => x.track)), now), next = plan(after, at(addDays(d, 1), h)).session.title.toLowerCase()
        if (b.kind === 'usual') expect(b.text, `${d} ${h} ${place}`).toMatch(new RegExp(`^(Front|Middle) split today, (${next}|and again) tomorrow\\.$`))
        // and it still says so in the evening
        expect(brief(after, now, true).text, `${d} ${h} ${place}`).toBe(`Tomorrow: ${next}.`)
        if (h === 8) expect(brief(after, at(d, 20), true).text, `${d} evening ${place}`).toBe(`Tomorrow: ${next}.`)
        s = after
      }
    }
  })
  it('a step one was brought back to is no new step', () => {
    const s = simulate({ count: 40 }).state, last = s.log.at(-1)!.d, day = addDays(last, 16), now = at(day), p = plan(s, now), one = finish(s, p, new Set(p.items.map((x) => x.track)), now), next = at(addDays(day, 1))
    expect(settle(s, day).tracks.front.lv).toBeLessThan(s.tracks.front.lv)
    expect(brief(one, next).kind).not.toBe('step')
    const up = noted(one, setLevel(one, 'front', rungOf(one, 'front') + 1, day), day), front = [next, at(addDays(day, 2))].map((x) => brief(up, x)).filter((b) => b.kind === 'step')
    expect(front.length).toBeLessThanOrEqual(2)
  })
  it('after a break it says how it goes on', () => {
    const s = simulate({ count: 60 }).state, last = s.log.at(-1)!.d, why = (n: number) => brief(s, at(addDays(last, n + 1))).why[0]
    expect(why(8)).toMatch(/goes on as before/)
    expect(why(16)).toMatch(/a little lower, and get back up/)
    expect(why(30)).toMatch(/shorter holds/)
  })
  it('sore where the session does not work: nothing is said to be softer', () => {
    // a front split day
    const s = simulate({ count: 22 }).state, d = addDays(s.log.at(-1)!.d, 1), now = at(d)
    for (const x of PARTS) {
      const sore: State = { ...s, sore: d, soreAt: [x.id] }, same = plan(sore, now).items.reduce((n, i) => n + i.seconds, 0) === plan(s, now).items.reduce((n, i) => n + i.seconds, 0)
      if (!same) expect(brief(sore, now).text, x.id).toBe('Softer today where you are sore.')
    }
    expect(brief({ ...s, sore: d }, now).text).toBe('Softer today where you are sore.')
    expect(brief({ ...s, sore: d, soreAt: ['inner'] }, now).text).toBe('Gentle enough today where you are sore.')
  })
  it('the first flat split stands among the milestones on the day it was said', () => {
    const s = simulate({ count: 200 }).state
    for (const g of ['front', 'middle']) { const first = depths(s, g).find((x) => x.cm <= 0 && !x.turned); expect(first, g).toBeDefined(); expect(marksOf(s).all.find((x) => x.id === `flat${g}`)?.d).toBe(first!.d) }
  })
  it('past flat a step back is a lower height, and is called so', () => {
    const s: State = { ...fresh(), tracks: { ...fresh().tracks, front: { ...fresh().tracks.front, lv: TRACKS.front.levels.length + 1 } } }
    expect(asking(s, { kind: 'back', track: 'front', now: 'oversplitboth', next: 'oversplit', ready: '' }).text).toBe('Back to 5 cm under each leg?')
    expect(asking(setLevel(s, 'front', TRACKS.front.levels.length - 1), { kind: 'back', track: 'front', now: 'oversplitboth', next: 'oversplit', ready: '' }).text).toBe('Back to front foot up?')
  })
})

it('of a session that waits the first page says what was done of that one, also of the short one', () => {
  const now = new Date('2027-01-20T19:00:00'), today = '2027-01-20', s = simulate({ count: 16 }).state, p = plan(s, now), short = plan(s, now, true)
  const text = (x: typeof p, total: number, n: number) => briefOf({ state: s, plan: p, live: { plan: x, run: { items: x.items, n, phase: 'work', t: 0, lead: 0, work: {}, total, over: false }, start: +now, at: +now } as never, done: false, today, now }).text
  const [did, all] = text(short, 120, 1).match(/\d+/g)!.map(Number)
  expect(did).toBe(2)
  expect(all).toBeLessThanOrEqual(short.minutes + 2)
  expect(text(p, 180, 1)).toMatch(/^3 of \d+ minutes are done\.$/)
})
it('a rest that is over is asked about, and never said to go on until tomorrow', () => {
  const s = hurts(simulate({ count: 16 }).state, 'knee', '2027-01-10'), day = (d: string) => { const now = new Date(`${d}T19:00:00`); return briefOf({ state: s, plan: plan(s, now), live: null, done: false, today: d, now }) }
  const until = s.hurt!.until
  expect(day(until).kind).toBe('quiet')
  expect(day(addDays(until, 3)).text).toBe('Is your knee OK again?')
})
