import { describe, expect, it } from 'vitest'
import { addDays, dayKey, daysBetween, week } from '@/lib/day'
import { EX } from './exercises'
import { OUT, SPOTS } from './hurt'
import {
  askQuiet, asksQuiet, daysTrained, DEEPER, easier, exerciseOf, finish, higher, HIGHEST, hurts, joins, levelOf, minutesOf, nextRung, nextSession, notHurt, open, pains, plan, practice, question, quiet, rebuilt,
  reply, rungOf, setLevel, settle, stalled, stalls, takeOut, tooEasy, trains, wayOf, without, type Plan, type Question,
} from './plan'
import { GOALS, SESSIONS, TRACKS } from './program'
import { simulate, weekly, type Did } from './simulate'
import { fresh, parse } from './store'
import type { Kit, Need, PlayItem, State } from './types'

const at = (key: string, hour = 20) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, hour) }
const START = '2027-01-04'
const day = (n: number) => addDays(START, n)
const never = () => false
const ids = (p: { items: PlayItem[] }) => [...new Set(p.items.map((i) => i.ex.id))]
const of = (p: { items: PlayItem[] }, track: string) => p.items.filter((i) => i.track === track)
/** the main sets of a ladder, one side: nothing that prepares */
const sets = (p: { items: PlayItem[] }, track: string) => of(p, track).filter((i) => !i.prep && i.side !== 1).map((i) => i.seconds)
/** the presses of a stretch; the up and down of a bridge sounds the same and is none */
const presses = (i: PlayItem) => i.beats.filter((b) => b.sound === 'press' && !i.ex.back)
const mine = (x: Did[], id: string) => x.filter((p) => p.plan.session.id === id)
const picture = (track: string, ex: string) => TRACKS[track].levels.findIndex((l) => l.ex === ex)
const about = (p: { asks: Question[] }, track: string) => p.asks.find((q) => q.track === track)
const askedIn = (p: Did, track: string) => p.answers.some((a) => a.q.track === track)

// people who use the app in different ways; the slow part is done once
const beginner = simulate({ count: 120, yes: never })
const climber = simulate({ count: 1100 })
const mixed = simulate({ count: 900, yes: (_, i) => i % 3 === 0 })

describe('the first days', () => {
  const [a, b] = beginner.plans.map((p) => p.plan)
  it('day 1: what opens the front split, the front split itself, then the rest of the body', () => {
    expect(a.session.title).toBe('Front split')
    // seventh version: no toe sit (it pulls the toes up, the opposite of a pointed foot), and the back joins in the second week with a stretch that has weight on it
    expect(ids(a)).toEqual(['jackknife', 'lungereach', 'splitfloor', 'heelsit', 'puppy'])
    // three goes at the split and two at the front of the hips from the first day on: no study found a gain in waiting. The holds are shorter for it
    // eighth version: the fold twice, because nothing else trains it in the first weeks, and the shoulders once for it
    expect([sets(a, 'fold'), sets(a, 'hipflex'), sets(a, 'front'), sets(a, 'shoulders')]).toEqual([[60, 60], [60, 60], [45, 45, 45], [60]])
    expect(a.minutes).toBeLessThanOrEqual(19)
  })
  it('day 2: what opens the middle split, the middle split itself, then the rest', () => {
    expect(b.session.title).toBe('Middle split')
    // both leg goals start here: the lizard, the shin in the arms and the arms under the knees, in place of the figure four, which reaches neither of them
    // eighth version: the wide fold before the split. Five coaches end with the split itself, two of them have the fold earlier; only the fold has straight knees
    expect(ids(b)).toEqual(['frog', 'widestand', 'middlefloor', 'lizard', 'cradlelying', 'tortoisebent', 'heelsit'])
    expect([sets(b, 'frog'), sets(b, 'middle'), sets(b, 'straddle')]).toEqual([[60, 60], [60, 60, 60], [60]])
    expect(b.minutes).toBeLessThanOrEqual(18)
  })
  it('no exercise needs anything but an edge to lie over, and that only from the second week on', () => {
    // the rolled towel is out: over the edge of a bed or sofa the same stretch has weight on it. Without one something else comes, see "not here today"
    beginner.plans.forEach(({ plan: p }, n) => expect(p.needs, `session ${n + 1}`).toEqual(p.session.id === 'A' && n >= 6 ? ['bed'] : []))
  })
  it('nothing is on the neck or the wrists, and nothing is done for strength, before the ladders ask for it', () => {
    // the hang over the edge is the one thing with a warning: the head is down and the clock waits for a tap
    for (const { plan: p } of beginner.plans) for (const i of p.items) { expect(i.ex.why, i.ex.id).toBeUndefined(); if (i.ex.id !== 'chestedge') expect(i.ex.care, i.ex.id).toBeFalsy() }
  })
})

describe('the order inside a session', () => {
  const all = [beginner, climber, mixed].flatMap((x) => x.plans.map((p) => p.plan))
  const order: Record<string, string[]> = {
    A: ['fold', 'hipflex', 'front', 'instep', 'shoulders', 'back', 'stand'],
    // bent knees, straight knees, the split; from the hands into the lizard; then on the back: the twist, the round fold, one leg, both legs. The feet close it
    B: ['frog', 'straddle', 'middle', 'lizard', 'twist', 'lying', 'hips', 'knot', 'instep'],
  }
  it('is always the same', () => {
    for (const p of all) {
      const tracks = [...new Set(p.items.map((i) => i.track))]
      expect(tracks, p.session.id).toEqual(order[p.session.id].filter((t) => tracks.includes(t)))
      // and nobody jumps back and forth between two ladders
      expect(p.items.every((i, n) => !n || i.slot >= p.items[n - 1].slot)).toBe(true)
    }
  })
  it('the split comes right after what opens it, in the first half of the session', () => {
    for (const p of all) {
      const first = p.items.findIndex((i) => i.track === p.session.hero)
      expect(first, p.session.id).toBeGreaterThanOrEqual(0)
      const before = p.items.slice(0, first).reduce((s, i) => s + i.ready + i.seconds, 0)
      expect(before / 60, `${p.session.id} ${ids(p)}`).toBeLessThanOrEqual(p.minutes / 2)
    }
  })
  it('neck and wrists get ready right before anything loads them, once', () => {
    let met = 0
    for (const p of all) {
      p.items.forEach((i, n) => {
        const need = TRACKS[i.track].levels.find((l) => l.ex === i.ex.id)?.prep
        if (!need || i.standIn || i.prep) return
        met++
        expect(p.items.slice(0, n).some((x) => x.ex.id === need), `${i.ex.id} needs ${need}`).toBe(true)
      })
      for (const x of ['headpress', 'chinlift', 'wrists']) expect(p.items.filter((i) => i.ex.id === x).length).toBeLessThanOrEqual(1)
    }
    expect(met).toBeGreaterThan(500)
  })
  it('a raised split never comes cold: a long flat one first', () => {
    let met = 0
    for (const p of all) for (const [t, flat] of [['front', 'split'], ['middle', 'middle']] as const) {
      const x = of(p, t)
      const raised = x.filter((i) => TRACKS[t].levels[picture(t, i.ex.id)]?.rest)
      if (!raised.length) continue
      met++
      expect(x[0].ex.id).toBe(flat)
      expect(x[0].seconds).toBeGreaterThanOrEqual(60)
      // no flat one to end with any more: the floor stops the stretch there, and no source asks for it. Its time went to what is still open
      expect(TRACKS[t].levels[picture(t, x.at(-1)!.ex.id)].rest).toBe(flat)
    }
    expect(met).toBeGreaterThan(100)
  })
  it('shoulders and upper back open before the back bends, and the back bends before anything stands on it', () => {
    for (const p of all) {
      const pos = (t: string) => p.items.findIndex((i) => i.track === t)
      if (pos('stand') >= 0) expect(pos('back')).toBeLessThan(pos('stand'))
      if (p.session.id === 'A' && !of(p, 'shoulders').length) throw new Error('shoulders are missing')
    }
  })
})

describe('the dose', () => {
  const A = mine(beginner.plans, 'A').map((p) => p.plan), B = mine(beginner.plans, 'B').map((p) => p.plan)
  // seventh version: the old beginning was two goes at the split and one of everything for two weeks. Three goes from the first day on, and what grows is how long they
  // stay: 45, 60, 75, 90 seconds in the front split, 60, 75, 90 in the middle split. The blocks are shorter, too: three sessions of a kind and seven, before seven and seven
  it('sessions 1-3 of a kind: three goes at the split, two at what opens it, the rest once', () => {
    for (const p of A.slice(0, 3)) expect([sets(p, 'fold'), sets(p, 'hipflex'), sets(p, 'front'), sets(p, 'shoulders'), sets(p, 'back')]).toEqual([[60, 60], [60, 60], [45, 45, 45], [60], []])
    for (const p of B.slice(0, 3)) expect([sets(p, 'frog'), sets(p, 'middle'), sets(p, 'straddle'), sets(p, 'lizard'), sets(p, 'hips'), sets(p, 'knot')]).toEqual([[60, 60], [60, 60, 60], [60], [60], [60], [60]])
  })
  it('sessions 4-10: longer splits, a third set for the front of the hips, a second one for both leg goals, and the back joins', () => {
    for (const p of A.slice(3, 10)) expect([sets(p, 'fold'), sets(p, 'hipflex'), sets(p, 'front'), sets(p, 'shoulders'), sets(p, 'back')]).toEqual([[60, 60], [60, 60, 60], [60, 60, 60], [60], [60]])
    for (const p of B.slice(3, 10)) expect([sets(p, 'frog'), sets(p, 'middle'), sets(p, 'straddle'), sets(p, 'lizard'), sets(p, 'hips'), sets(p, 'knot')]).toEqual([[60, 60], [75, 75, 75], [60], [60], [60, 60], [60, 60]])
  })
  it('from 11 on the middle split for 90 seconds, the front split for 75 and from 15 on for 90, three times', () => {
    // a hold of 90 seconds has a second press. In between there is one step with more time and still one press, and what opens the hip keeps its third set until then
    for (const p of A.slice(10, 14)) expect([sets(p, 'fold'), sets(p, 'hipflex'), sets(p, 'front'), sets(p, 'shoulders')]).toEqual([[60, 60], [60, 60, 60], [75, 75, 75], [60]])
    for (const p of A.slice(14)) expect([sets(p, 'fold'), sets(p, 'hipflex').length, sets(p, 'front'), sets(p, 'shoulders')]).toEqual([[60, 60], 2, [90, 90, 90], [60, 60]])
    const pushes = A.map((p) => of(p, 'front').filter((i) => i.side !== 1).map((i) => presses(i).length))
    expect(pushes.slice(10, 14)).toEqual(pushes.slice(10, 14).map(() => [0, 1, 1]))
    expect(pushes.slice(14)).toEqual(pushes.slice(14).map(() => [0, 2, 2]))
    // both frogs stay while there is room. The third tortoise, which opens both hips and the round back at once, waits for the 15th: on the 11th the legs over the head can join
    for (const p of B.slice(10)) expect([sets(p, 'frog'), sets(p, 'straddle'), sets(p, 'middle'), sets(p, 'hips')]).toEqual([[60, 60], [60], [90, 90, 90], [60, 60]])
    for (const p of B.slice(10, 14)) expect(sets(p, 'knot')).toEqual([60, 60])
    for (const p of B.slice(14)) expect(sets(p, 'knot')).toEqual([60, 60, 60])
    // the twist: half a minute on each side from the fourth middle split day on, as long as the day has room for it
    const turns = B.map((p) => p.items.filter((i) => i.track === 'twist').map((i) => [i.side, i.seconds]))
    expect(turns.slice(0, 3)).toEqual([[], [], []])
    expect(turns.slice(3, 14)).toEqual(turns.slice(3, 14).map(() => [[0, 30], [1, 30]]))
    expect(A.some((p) => p.items.some((i) => i.track === 'twist'))).toBe(false)
  })
  it('the longest holds wait while the four sessions before them were not good ones', () => {
    // the eleventh middle split day would bring them; one of the four before was too much, so the question comes four sessions later
    const bad = simulate({ count: 60, yes: never, sore: (i) => i === 17 })
    const days = mine(bad.plans, 'B').map((p) => sets(p.plan, 'middle')[0])
    expect(days.slice(10, 14)).toEqual([75, 75, 75, 75])
    expect(days.slice(14)).toEqual(days.slice(14).map(() => 90))
    const eased = simulate({ count: 60, yes: never, eased: (i) => (i === 19 ? ['frog'] : []) })
    expect(mine(eased.plans, 'B').map((p) => sets(p.plan, 'middle')[0]).slice(10, 15)).toEqual([75, 75, 75, 75, 90])
    // the front split has two steps left, and each of them waits for four good ones
    const front = mine(simulate({ count: 60, yes: never, sore: (i) => i === 16 }).plans, 'A').map((p) => sets(p.plan, 'front')[0])
    expect(front.slice(10, 19)).toEqual([60, 60, 60, 60, 75, 75, 75, 75, 90])
  })
  it('the feet come on every single day, up to two minutes of pointing', () => {
    // their second set gives way late now: they are the second goal, and had less than ten minutes a week for a year
    // (40 cm past flat on both legs the longest holds stay for good, and then it is every third day)
    const done = climber.plans.findIndex(({ state: x }) => ['front', 'middle'].some((t) => rungOf(x, t) === TRACKS[t].levels.length - 1 + HIGHEST)), before = done < 0 ? climber.plans : climber.plans.slice(0, done)
    const time = [...beginner.plans, ...before].map(({ plan: p }) => of(p, 'instep').filter((i) => i.side !== 1).reduce((s, i) => s + i.seconds, 0))
    expect(Math.min(...time)).toBeGreaterThanOrEqual(30)
    expect(Math.max(...time)).toBeLessThanOrEqual(120)
    expect(time.filter((x) => x < 90).length / time.length).toBeLessThan(0.45)
  })
  it('minutes a week: far above what the studies ask for in the splits, and enough for every other goal', () => {
    // more than 10 minutes a week and side for the splits from the first week on, and since two goals hang on them for the hips as well; more than 5 for the other goals.
    // the bottom of the foot is not in the list any more: nothing on the way to a pointed foot
    const enough = (w: ReturnType<typeof weekly>, when: string) => {
      for (const m of ['ham', 'add', 'hipflex', 'hip'] as const) expect(w[m], `${m} ${when}`).toBeGreaterThanOrEqual(10)
      for (const m of ['shoulder', 'upback', 'instep'] as const) expect(w[m], `${m} ${when}`).toBeGreaterThanOrEqual(5)
    }
    enough(weekly(beginner.plans.filter((p) => p.day < 14).map((p) => p.plan), 2), 'weeks 1-2')
    enough(weekly(beginner.plans.filter((p) => p.day >= 21 && p.day < 35).map((p) => p.plan), 2), 'weeks 4-5')
    for (const from of [42, 84, 126, 182, 273, 364, 546, 728, 910]) {
      const w = weekly(climber.plans.filter((p) => p.day >= from && p.day < from + 42).map((p) => p.plan), 6)
      enough(w, `from day ${from}`)
      expect(w.back, `back from day ${from}`).toBeGreaterThanOrEqual(3)
      expect(w.round, `round from day ${from}`).toBeGreaterThanOrEqual(5)
      // side bends and twists serve none of the seven goals: no exercise of their own any more, the side gets its share in the lunge
      if (from > 60) for (const m of ['neck', 'side'] as const) expect(w[m], `${m} from day ${from}`).toBeGreaterThanOrEqual(1)
    }
  })
  it('still works with five days a week', () => {
    const { plans } = simulate({ count: 84, yes: never, days: (i) => i % 7 < 5 })
    const w = weekly(plans.filter((p) => p.day >= 63).map((p) => p.plan), 3)
    for (const m of ['ham', 'add', 'hipflex'] as const) expect(w[m], m).toBeGreaterThanOrEqual(9)
  })
})

describe('the length', () => {
  it('eighteen minutes in the first week, about twenty in the weeks after, and never more than 26', () => {
    // from the seventh day on the third lunge: the front of the hip had the least time of all
    for (const p of beginner.plans.slice(0, 6)) expect(p.plan.minutes, `day ${p.day}`).toBeLessThanOrEqual(19)
    for (const p of beginner.plans.slice(6, 20)) expect(p.plan.minutes, `day ${p.day}`).toBeLessThanOrEqual(24)
    for (const p of beginner.plans.slice(20, 28)) expect(p.plan.minutes, `day ${p.day}`).toBeLessThanOrEqual(25)
  })
  it('whoever trains, however the questions are answered', () => {
    const answers: ((q: Question, i: number) => boolean)[] = [(_, i) => i % 2 === 0, (_, i) => i % 5 === 0, (q) => !['front', 'middle'].includes(q.track), (q) => ['front', 'middle'].includes(q.track), (q) => q.kind !== 'choice']
    const all = [beginner, climber, mixed, ...answers.map((yes) => simulate({ count: 700, yes }))]
    for (const { plans } of all) {
      expect(Math.max(...plans.map((p) => p.plan.minutes))).toBeLessThanOrEqual(26)
      expect(Math.min(...plans.map((p) => p.plan.minutes))).toBeGreaterThanOrEqual(10)
    }
  })
  it('the short version takes about 5 minutes on every step, needs nothing, and is never deeper than the floor', () => {
    for (const { state, day: d } of climber.plans.filter((_, i) => i % 3 === 0)) {
      const p = plan(state, at(day(d + 1)), true)
      const s = p.items.reduce((t, i) => t + i.ready + i.seconds, 0)
      expect(s, `${p.session.id} ${ids(p)}`).toBeLessThanOrEqual(6 * 60)
      expect(s).toBeGreaterThanOrEqual(3.5 * 60)
      expect(p.needs).toEqual([])
      for (const i of p.items) {
        expect(['lungereach', 'splitfloor', 'splitmid', 'splithalf', 'splitlow', 'split', 'frog', 'middlefloor', 'middlemid', 'middlehalf', 'middlelow', 'middle']).toContain(i.ex.id)
        expect(presses(i)).toEqual([])
        if (i.set === 0) expect(i.move).toBe(20)
      }
    }
  })
  it('the short version shows the step before the current one, for as long as the full session holds it', () => {
    const s = setLevel(beginner.plans[40].state, 'front', 2)
    const p = plan({ ...s, log: s.log.slice(0, -1) }, at(day(41)), true)
    expect(p.session.id).toBe('A')
    expect(ids(p)).toEqual(['lungereach', 'splitmid'])
    expect(sets(p, 'front')).toEqual([90])
    // the full session holds it for 45 in the first days
    expect(sets(plan(beginner.plans[1].state, at(day(2)), true), 'front')).toEqual([45])
  })
})

describe('inside a hold', () => {
  it('no presses in the first three sessions of a kind; then only from the second set on, and never on the first day of a new picture', () => {
    // three in place of seven: they are at half strength, and the position is known by then
    for (const p of [...beginner.plans, ...climber.plans]) {
      const early = p.plan.items.some((i) => presses(i).length) && mine(beginner.plans.includes(p) ? beginner.plans : climber.plans, p.plan.session.id).indexOf(p) < 3
      expect(early, `day ${p.day}`).toBe(false)
      for (const i of p.plan.items) if (presses(i).length) {
        expect(i.set, i.ex.id).toBeGreaterThan(0)
        // what stands in for a deep picture on the other day is an ordinary one, with the ordinary dose
        if (i.standIn) expect(TRACKS[i.track].levels.some((l) => l.rest === i.ex.id), i.ex.id).toBe(true)
      }
    }
    const s = setLevel(beginner.state, 'front', 1)
    const first = plan({ ...s, log: s.log.filter((_, n) => n < s.log.length - (nextSession(s).id === 'A' ? 0 : 1)) }, at(day(121)))
    expect(first.items.filter((i) => i.ex.id === 'splitmid').length).toBeGreaterThan(0)
    expect(first.items.filter((i) => i.ex.id === 'splitmid').every((i) => !presses(i).length)).toBe(true)
  })
  it('never in feet, neck, spine, knees or a raised position', () => {
    const no = new Set(['instep', 'back', 'stand', 'lying', 'knot'])
    for (const { plan: p } of [...climber.plans, ...mixed.plans]) for (const i of p.items) if (presses(i).length) {
      expect(no.has(i.track), i.ex.id).toBe(false)
      // reach back takes turns with the plain one, but there the thigh pushes and no joint is under more weight
      if (i.ex.id !== 'reachback') expect(TRACKS[i.track].levels.find((l) => l.ex === i.ex.id)?.rest, i.ex.id).toBeUndefined()
      expect(i.ex.care || i.ex.still || i.ex.tempo, i.ex.id).toBeFalsy()
    }
  })
  it('foot in the hand or up the wall: the foot pushes into it, and not when the foot hurts', () => {
    const met = climber.plans.filter(({ plan: p }) => p.items.some((i) => ['heelpull', 'reachback'].includes(i.ex.id) && presses(i).length))
    expect(met.length).toBeGreaterThan(50)
    for (const { plan: p } of met) for (const i of p.items) if (['heelpull', 'reachback'].includes(i.ex.id) && presses(i).length) expect(presses(i)[0].text).toBe(i.ex.id === 'reachback' ? 'Push foot into the wall' : 'Push foot into your hand')
    const { state } = climber.plans[met[0].day - 1], key = day(met[0].day)
    const p = plan(hurts(state, 'foot', key), at(key))
    expect(ids(p)).toContain('heelpull')
    expect(p.items.filter((i) => i.ex.id === 'heelpull').every((i) => !presses(i).length)).toBe(true)
  })
  it('60 seconds: one press after 20. 90 seconds: two, and always half a minute to sink at the end', () => {
    let met = 0
    for (const { plan: p } of [...beginner.plans, ...climber.plans]) for (const i of p.items) if (presses(i).length) {
      met++
      const times = i.beats.map((b) => [b.sound, b.at])
      // a fist off the floor is where the middle split gets its presses: at first one in a hold
      expect(times).toEqual(i.seconds >= 90 && !(i.ex.id === 'middlelow' && times.length === 2) ? [['press', 20], ['release', 30], ['press', 50], ['release', 60]] : [['press', 20], ['release', 30]])
      expect(i.seconds - i.beats.at(-1)!.at).toBeGreaterThanOrEqual(30)
      expect(i.beats[0].text).toBe(i.ex.press![0])
      expect(i.beats[1].text).toBe(i.ex.press![1])
    }
    expect(met).toBeGreaterThan(300)
  })
  it('low down in the middle split the presses come one by one: none on the first day, one in a hold for four sessions, then two', () => {
    const low = simulate({ count: 90, yes: (q) => q.track === 'middle' && q.now !== 'middlelow' })
    const days = mine(low.plans, 'B').map((p) => of(p.plan, 'middle')).filter((x) => x[0].ex.id === 'middlelow').map((x) => x.map((i) => presses(i).length))
    expect(days.length).toBeGreaterThan(8)
    expect(days.slice(0, 5)).toEqual([[0, 0, 0], [0, 1, 1], [0, 1, 1], [0, 1, 1], [0, 1, 1]])
    expect(days.slice(5)).toEqual(days.slice(5).map(() => [0, 2, 2]))
  })
  it('the closed bridge begins with one go, and gets its second one after three times', () => {
    const days = mine(climber.plans, 'A').map((p) => of(p.plan, 'back').filter((i) => i.ex.id === 'bridgeclose' && !i.prep).length).filter(Boolean)
    expect(days.slice(0, 4)).toEqual([1, 1, 1, 2])
  })
  it('a plain hold goes a little deeper every half minute, but never where one has to be still', () => {
    for (const { plan: p } of [...beginner.plans, ...climber.plans]) for (const i of p.items) if (!presses(i).length) {
      // while the feet move nothing else does
      if (i.ex.back) { expect(i.beats.map((b) => b.sound).join(' ')).toMatch(/^(press release ?)+$/); continue }
      const all = i.ex.still || i.ex.tempo ? [] : i.seconds >= 80 ? [30, 60] : i.seconds >= 50 ? [30] : []
      expect(i.beats.map((b) => b.at), i.ex.id).toEqual(i.feet ? all.filter((t) => t > i.move) : all)
      for (const b of i.beats) expect(b.text).toBe(i.ex.deeper ?? DEEPER)
    }
  })
  it('the first hold of everything starts with slow in-and-out and leaves time to stay', () => {
    for (const { plan: p } of climber.plans) for (const i of p.items) {
      if (i.ex.tempo) { expect(i.move).toBe(i.seconds); expect(i.seconds % i.ex.tempo, i.ex.id).toBe(0) }
      else if (i.feet) { expect(i.move % i.feet.tempo, i.ex.id).toBe(0); expect(i.seconds - i.move, i.ex.id).toBeGreaterThanOrEqual(28) }
      else if (i.set > 0 || i.ex.still) expect(i.move, i.ex.id).toBe(0)
      else { expect(i.move, i.ex.id).toBeGreaterThanOrEqual(10); expect(i.seconds - i.move, i.ex.id).toBeGreaterThanOrEqual(10) }
    }
  })
  it('the first hold of a wide sit begins with point and flex: slow with a stop for two months, then quick, and no second longer', () => {
    const wide = (p: Plan) => p.items.filter((i) => i.ex.feet)
    const pace = new Set<string>()
    // standing the feet carry her: it begins with the first sitting one
    const early = simulate({ count: 70, yes: () => false, start: setLevel(fresh(), 'straddle', 1) })
    for (const p of [...early.plans, ...climber.plans]) for (const i of wide(p.plan)) {
      expect(!!i.feet, `${i.ex.id} set ${i.set}`).toBe(i.set === 0)
      if (!i.feet) continue
      expect(i.feet).toEqual(p.day < 60 ? { tempo: 8, stay: 3 } : { tempo: 4, stay: 0 })
      expect(i.move).toBe(32)
      expect(i.seconds).toBe(60)
      pace.add(`${p.day < 60}`)
    }
    expect(pace.size).toBe(2)
    // at home on blocks or in the machine, and in the evening in bed
    const base = setLevel(beginner.plans[40].state, 'straddle', 1), kit: Kit[] = ['blocks', 'machine']
    const on = (s: State) => wide(plan(s, at(day(41))))
    expect(on({ ...base, kit, place: 'home', way: { machine: 'machine' } })).toMatchObject([{ ex: { id: 'machine' }, seconds: 120, move: 32, feet: { tempo: 8 } }])
    // one set of it now: frog and split do the rest
    expect(on({ ...base, kit: ['blocks'], place: 'home' })).toMatchObject([{ ex: { id: 'straddleblocks' }, move: 32, feet: { tempo: 8 } }])
    expect(on({ ...base, bed: day(41) })).toMatchObject([{ ex: { id: 'straddle' }, move: 32, feet: { tempo: 8 } }])
  })
  it('not when a foot hurts: then it starts like everything else', () => {
    const s = hurts(setLevel(beginner.plans[40].state, 'straddle', 1), 'foot', day(40))
    const wide = plan(s, at(day(41))).items.filter((i) => i.ex.id === 'straddle')
    expect(wide).toMatchObject([{ move: 15 }])
    expect(wide.every((i) => !i.feet)).toBe(true)
    expect(plan({ ...s, kit: ['machine'], place: 'home', way: { machine: 'machine' } }, at(day(41))).items.filter((i) => i.ex.id === 'machine')).toMatchObject([{ move: 0, seconds: 120 }])
  })
  it('made easier in the middle: the picture before has no moving feet', () => {
    const s = beginner.plans[1].state, now = at(day(3))
    const b = setLevel({ ...s, log: s.log.slice(0, -1) }, 'straddle', 1), p = plan(b, now), n = p.items.findIndex((i) => i.ex.id === 'straddle')
    expect(p.items[n]).toMatchObject({ move: 32, feet: { tempo: 8, stay: 3 } })
    // a back that rounds when sitting is straight when standing
    expect(easier(b, p, n, now)[n].ex.id).toBe('widestand')
    expect(easier(b, p, n, now)[n].feet).toBeUndefined()
    const flat = setLevel(b, 'straddle', 2), q = plan(flat, now), k = q.items.findIndex((i) => i.ex.id === 'pancake')
    const eased = easier(flat, q, k, now)[k]
    expect(eased.ex.id).toBe('straddle')
    expect(eased.feet).toBeUndefined()
  })
  it('time to get ready: the most before what is risky or has to be fetched, the least for the next set', () => {
    // nothing waits for a tap any more: whoever needs longer stops the clock
    const met = new Set<string>()
    for (const { plan: p } of climber.plans) p.items.forEach((i, n) => {
      const same = p.items[n - 1]?.ex.id === i.ex.id
      if (!met.has(i.ex.id)) expect(i.fresh, i.ex.id).toBe(true)
      const get = i.ex.care || i.ex.kit || (i.ex.need && i.ex.need !== 'wall')
      expect(i.ready, `${i.ex.id} ${n}`).toBe(same ? 15 : i.fresh ? (get ? 45 : 30) : i.ex.care || !n ? 30 : 20)
      met.add(i.ex.id)
    })
  })
  it('both sides get the same time, the same one first', () => {
    for (const { plan: p } of climber.plans) p.items.forEach((i, n) => {
      if (i.side === 0) expect(p.items[n + 1], i.ex.id).toMatchObject({ ex: { id: i.ex.id }, side: 1, seconds: i.seconds, set: i.set })
      if (i.side === 1) expect(p.items[n - 1].side).toBe(0)
      expect(i.side === undefined, i.ex.id).toBe(!i.ex.sides)
    })
  })
})

describe('taking turns', () => {
  it('A, B, A, B, whatever days are missed', () => {
    const { plans } = simulate({ count: 30, days: (i) => i % 3 !== 1 })
    expect(plans.map((p) => p.plan.session.id).join('')).toMatch(/^(AB)+A?$/)
  })
  it('the short version is the session of that day, but no step on a ladder', () => {
    const { state } = simulate({ count: 1, short: () => true })
    expect(nextSession(state).id).toBe('B')
    expect(state.log[0]).toMatchObject({ s: 'A', short: true })
    expect(Object.values(state.tracks).every((t) => t.n === 0)).toBe(true)
  })
  it('a session that was left before the split was done comes again', () => {
    const p = plan(fresh(), at(START))
    const s = finish(fresh(), p, new Set(['fold']), at(START), { part: true })
    expect(s.log).toHaveLength(1)
    expect(nextSession(s).id).toBe('A')
    expect(nextSession(finish(s, plan(s, at(day(1))), new Set(['front']), at(day(1)))).id).toBe('B')
  })
  it('what was skipped does not move', () => {
    const p = plan(fresh(), at(START))
    const s = finish(fresh(), p, new Set(['front']), at(START))
    expect(s.tracks.front.n).toBe(1)
    expect(s.tracks.hipflex).toBeUndefined()
  })
})

describe('whoever cannot do everything every day', () => {
  /** the longest wait for a ladder, in sessions */
  const wait = (x: Did[], track: string) => { let last = -1, most = 0; x.forEach((p, k) => { if (of(p.plan, track).length) { most = Math.max(most, k - last); last = k } }); return Math.max(most, x.length - 1 - last) }
  const dice = (seed: number) => { let n = seed; return () => (n = (n * 16807) % 2147483647) / 2147483647 }
  const ALL = ['front', 'hipflex', 'fold', 'shoulders', 'instep', 'frog', 'straddle', 'middle', 'hips', 'knot']
  it('every second session short: no goal is left out, and the deep ones come, too', () => {
    const { plans, state } = simulate({ count: 500, short: (i) => i % 2 === 1 })
    for (const t of ALL) expect(wait(plans.slice(20), t), t).toBeLessThanOrEqual(4)
    expect(levelOf(state, 'hips')).toBe(TRACKS.hips.levels.length - 1)
    expect(plans.filter((p) => ids(p.plan).includes('lbback')).length).toBeGreaterThan(10)
  })
  it('every second evening in bed: the split days still take turns', () => {
    const { plans, state } = simulate({ count: 500, bed: (i) => i % 2 === 1 })
    for (const t of ALL) expect(wait(plans.slice(20), t), t).toBeLessThanOrEqual(4)
    expect(levelOf(state, 'middle')).toBe(TRACKS.middle.levels.length - 1)
    // the raised splits come in turns with the flat ones, not always or never
    const high = mine(plans.slice(-120), 'A').filter((p) => p.plan.place !== 'bed'), n = high.filter((p) => sets(p.plan, 'front').some((x) => x <= 30) && !ids(p.plan).includes('oversplitback')).length
    expect(n / high.length).toBeGreaterThan(0.35); expect(n / high.length).toBeLessThan(0.65)
  })
  it('mornings and evenings in turns: the legs behind the back come in the evenings', () => {
    const { plans } = simulate({ count: 400, hour: (i) => (i % 2 ? 7 : 20) })
    expect(wait(plans.slice(20), 'knot')).toBeLessThanOrEqual(4)
  })
  it.each([1, 2, 3, 4, 5])('short, in bed or early by chance (%i): nothing waits for weeks', (seed) => {
    const a = dice(seed * 7919), short = Array.from({ length: 400 }, () => a() < 0.4), bed = Array.from({ length: 400 }, () => a() < 0.25), hour = Array.from({ length: 400 }, () => (a() < 0.3 ? 7 : 20))
    const { plans } = simulate({ count: 400, short: (i) => short[i], bed: (i) => bed[i], hour: (i) => hour[i] })
    for (const t of ALL) expect(wait(plans.slice(20), t), t).toBeLessThanOrEqual(21)
    expect(Math.abs(mine(plans, 'A').length - mine(plans, 'B').length)).toBeLessThan(60)
  })
  it('a short one comes again whole, but not a third time', () => {
    const log = (...x: [string, object?][]): State => ({ ...fresh(), log: x.map(([s, o], n) => ({ d: day(n), s, m: 20, ...o })) }), short = { short: true }
    expect(nextSession(log(['A'], ['B', short])).id).toBe('B')
    expect(nextSession(log(['A'], ['B', short], ['B', short])).id).toBe('A')
    expect(nextSession(log(['A'], ['B', short], ['B'])).id).toBe('A')
    // nobody was whole yet, or the other one has waited longer: in turns
    expect(nextSession(log(['A', short])).id).toBe('B')
    expect(nextSession(log(['A'], ['B'], ['A', short], ['B', short])).id).toBe('A')
    // what cannot be whole today does not take the turn of what is due
    expect(nextSession(log(['A'], ['B', { bed: true }]), false).id).toBe('A')
    expect(nextSession(log(['A'], ['B', { bed: true }])).id).toBe('B')
    // early in the morning a front split day loses nothing
    expect(nextSession(log(['B'], ['A', { am: true }])).id).toBe('B')
  })
  it('only short, only in bed, only right after waking up: both splits in turns', () => {
    for (const o of [{ short: () => true }, { place: 'bed' as const }, { hour: 7 }]) {
      const x = simulate({ count: 60, ...o }).plans.map((p) => p.plan.session.id)
      expect(x.every((id, n) => !n || id !== x[n - 1])).toBe(true)
    }
  })
})

describe('the question', () => {
  it('two at most, each about an exercise of that day, never on a quiet day', () => {
    // two in place of one: with one a day easy ladders waited for weeks behind the others
    const met = new Set<number>()
    for (const { plan: p } of [...climber.plans, ...mixed.plans]) {
      met.add(p.asks.length)
      expect(p.asks.length).toBeLessThanOrEqual(2)
      expect(new Set(p.asks.map((q) => q.track)).size).toBe(p.asks.length)
      // the split comes first and is never left out for another ladder
      if (p.asks.some((q) => q.track === p.session.hero)) expect(p.asks[0].track).toBe(p.session.hero)
      for (const q of p.asks) {
        expect(p.items.some((i) => i.track === q.track && !i.standIn && !i.prep), q.track).toBe(true)
        expect(q.ready).toMatch(/[.?]$/)
        expect(p.short || p.light || p.sore || p.hurt || p.place === 'bed').toBeFalsy()
      }
    }
    expect([...met].sort()).toEqual([0, 1, 2])
    const s = climber.plans[40].state, d = day(41)
    for (const x of [plan(s, at(d), true), plan({ ...s, bed: d }, at(d)), plan({ ...s, sore: d }, at(d)), plan(hurts(s, 'wrist', d), at(d)), plan(s, at(day(49)))]) expect(x.asks).toEqual([])
  })
  it('the split is asked about after its third session and then every second one; two yes in a row move it on', () => {
    const asked = mine(beginner.plans, 'A').map((p, n) => (askedIn(p, 'front') ? n + 1 : 0)).filter(Boolean)
    expect(asked.slice(0, 5)).toEqual([3, 5, 7, 9, 11])
    let s = beginner.plans[3].state
    const p = plan(s, at(day(4)))
    const q = about(p, 'front')!
    expect(q).toMatchObject({ kind: 'next', track: 'front', now: 'splitfloor', next: 'splitmid' })
    s = finish(s, p, new Set(['front']), at(day(4)), { answers: [{ q, yes: true }] })
    expect(s.tracks.front).toMatchObject({ lv: 0, n: 3, yes: 1, ask: 4 })
    s = finish(s, plan(s, at(day(5))), new Set(['middle']), at(day(5)))
    const again = plan(s, at(day(6))), q2 = about(again, 'front')!
    expect(q2).toBeDefined()
    const up = finish(s, again, new Set(['front']), at(day(6)), { answers: [{ q: q2, yes: true }] })
    expect(up.tracks.front).toMatchObject({ lv: 1, n: 0, since: day(6) })
    // a "not yet" in between starts over
    const no = finish(s, again, new Set(['front']), at(day(6)), { answers: [{ q: q2, yes: false }] })
    expect(no.tracks.front).toMatchObject({ lv: 0, yes: 0, no: 1, ask: 6 })
  })
  it('the other ladders are asked about from the third time on, the one that has waited longest first, and one yes is enough', () => {
    // the third time in place of the fourth: what is easy should be over within two weeks, and the sign decides, not the count
    const s = beginner.plans[13].state
    const q: Question = { kind: 'next', track: 'hipflex', now: 'lungereach', next: 'heelpull', ready: '' }
    expect(reply(s, q, true, day(14)).tracks.hipflex.lv).toBe(1)
    const first = (t: string) => beginner.plans.find((p) => askedIn(p, t))
    for (const t of ['fold', 'shoulders', 'straddle', 'lizard', 'hips', 'knot', 'instep']) {
      expect(first(t)!.state.tracks[t].n, t).toBeGreaterThanOrEqual(3)
      // and nobody waits: every one of them was asked about in the first two weeks
      expect(first(t)!.day, t).toBeLessThan(14)
    }
    // foot in hand joins after one day of the plain lunge: it is no deeper, it reaches the other half of the thigh
    expect(first('hipflex')!.day).toBe(0)
    // the spine keeps its time, and it only starts in the second week
    expect(first('back')!.state.tracks.back.n).toBeGreaterThanOrEqual(6)
  })
  it('"not yet" on some ladders does not keep the others waiting', () => {
    const stuck = ['front', 'hipflex', 'shoulders', 'middle', 'instep', 'straddle']
    const { state, plans } = simulate({ count: 365, yes: (q) => !stuck.includes(q.track) })
    const asked = new Set(plans.flatMap((p) => p.answers.map((a) => a.q.track)))
    for (const t of stuck) { expect(asked, t).toContain(t); expect(state.tracks[t].lv, t).toBe(0) }
    expect(Object.values(TRACKS).filter((t) => t.levels.length > 1 && !stuck.includes(t.id) && joins(state, t.id) && open(state, t.id, 1) && levelOf(state, t.id) === 0).map((t) => t.id)).toEqual([])
  })
  it('someone who always says yes gets to the end of every ladder', () => {
    for (const t of Object.values(TRACKS)) expect(levelOf(climber.state, t.id), t.id).toBe(t.levels.length - 1)
  })
  it('drop-backs come only for somebody who says yes to them; the way to the head stays open', () => {
    const { plans, state } = simulate({ count: 500, yes: (q) => q.kind !== 'choice' })
    const met = new Set(plans.flatMap((p) => ids(p.plan)))
    expect(met.has('dropback') || met.has('standup')).toBe(false)
    expect(met).toContain('scorpion')
    expect(state.told).toContain('no:back')
    // the same with the leg behind the head while sitting: more weight on the neck, and nothing on the way to the back needs it
    expect(met.has('lbh')).toBe(false)
    expect(state.told).toContain('no:hips')
    expect(met).toContain('lbback')
    // each asked once, not every week
    expect(plans.flatMap((p) => p.answers).filter((a) => a.q.kind === 'choice').map((a) => a.q.track).sort()).toEqual(['back', 'hips'])
    expect(EX[TRACKS.back.levels[nextRung(setLevel(state, 'back', picture('back', 'wallwalk')), 'back')!].ex].id).toBe('standscorpion')
  })
  it('feet to head, a stretch, comes right after the closed bridge and before everything that stands', () => {
    const order = TRACKS.back.levels.map((l) => l.ex)
    expect(order.slice(order.indexOf('bridgeclose'))).toEqual(['bridgeclose', 'scorpion', 'wallwalk', 'dropback', 'standup', 'standscorpion', 'needle'])
    for (const id of order.slice(order.indexOf('wallwalk'))) expect(TRACKS.back.levels.find((l) => l.ex === id)!.rest, id).toBe('scorpion')
  })
  it('who says "not yet" is asked less and less often, only the splits stay at every second time', () => {
    const wait = (track: string, times: number) => {
      let s: State = { ...fresh(), tracks: { ...fresh().tracks, [track]: { lv: 0, n: 3 } } }
      const waits: number[] = []
      for (let k = 0; k < times; k++) { const n = s.tracks[track].n; s = reply(s, question(s, track)!, false, day(14)); waits.push(s.tracks[track].ask! - n) }
      return waits
    }
    expect(wait('front', 4)).toEqual([2, 2, 2, 2])
    expect(wait('fold', 4)).toEqual([2, 3, 4, 4])
  })
  it('three times made easier: stay with the picture before?', () => {
    const base = setLevel(beginner.plans[27].state, 'hipflex', 1)
    const { plans } = simulate({ count: 6, start: { ...base, log: base.log.map((e, n) => ({ ...e, d: addDays(START, n - base.log.length) })) }, eased: () => ['hipflex'], yes: () => true })
    expect(plans.flatMap((p) => p.answers).filter((a) => a.q.kind === 'back')).toHaveLength(0)
    const now = plans.at(-1)!.state
    const p = plan(now, at(day(6)))
    const x = p.session.id === 'A' ? p : plan(finish(now, p, new Set(['middle']), at(day(6))), at(day(7)))
    const q = about(x, 'hipflex')!
    expect(q).toMatchObject({ kind: 'back', track: 'hipflex', now: 'heelpull', next: 'lungereach' })
    expect(reply(now, q, true, day(7)).tracks.hipflex.lv).toBe(0)
    // who stays is left alone until it was made easier three times more
    const stay = reply(now, q, false, day(7))
    expect(stay.tracks.hipflex).toMatchObject({ lv: 1, kept: day(7) })
    expect(plan(stay, at(day(8))).asks.map((a) => a.kind)).not.toContain('back')
  })
})

describe('ladders', () => {
  it('a new picture starts from zero; one that was there before is asked about sooner', () => {
    const s = setLevel(beginner.state, 'front', 1, day(200))
    expect(s.tracks.front).toEqual({ lv: 1, n: 0, since: day(200) })
    expect(setLevel(s, 'front', 0, day(201)).tracks.front).toEqual({ lv: 0, n: 0, ask: 2, best: 1, since: day(201) })
    expect(setLevel(s, 'front', 1)).toBe(s)
    expect(levelOf(setLevel(s, 'front', -5), 'front')).toBe(0)
  })
  it('one joins when it can, or when it is chosen by hand, and can be taken out again', () => {
    const s = beginner.plans[9].state
    for (const t of ['stand', 'lying']) expect(trains(s, t), t).toBe(false)
    for (const g of GOALS) expect(g.way.some((t) => trains(s, t)), g.id).toBe(true)
    const picked = setLevel(s, 'lying', 0)
    expect(trains(picked, 'lying')).toBe(true)
    // it comes with the next session of its kind, also in the weeks in which nobody gets it by itself
    expect(of(plan({ ...picked, log: s.log.slice(0, -1) }, at(day(10))), 'lying').filter((i) => !i.prep)).toHaveLength(1)
    expect(of(plan({ ...s, log: s.log.slice(0, -1) }, at(day(10))), 'lying')).toEqual([])
    expect(trains(takeOut(picked, 'lying'), 'lying')).toBe(false)
    // one that is in by itself stays in
    expect(takeOut(s, 'front')).toBe(s)
    const first = (t: string) => climber.plans.findIndex((p) => of(p.plan, t).length)
    // the chest stand comes after a bridge on straight arms, the fold on the back once the legs fold flat and the splits have their long holds
    expect(first('stand')).toBeGreaterThan(40)
    expect(first('lying')).toBeGreaterThanOrEqual(20)
  })
  it('the chest stand never comes by itself: it takes a yes, and the chest on the floor', () => {
    const { plans } = simulate({ count: 400, yes: (q) => q.track !== 'stand' })
    const met = new Set(plans.flatMap((p) => ids(p.plan)))
    expect(plans.some((p) => of(p.plan, 'stand').some((i) => i.ex.id === 'puppychin' && !i.prep))).toBe(true)
    for (const id of TRACKS.stand.levels.slice(1).map((l) => l.ex)) expect(met, id).not.toContain(id)
    // it starts on the floor, chin and chest down, once the closed bridge is there and both rest easily, and the neck gets ready from the first day
    expect(TRACKS.stand.levels[0]).toMatchObject({ ex: 'puppychin', prep: 'chinlift', needs: [['back', picture('back', 'bridgeclose')], ['shoulders', picture('shoulders', 'chesthang')]] })
    const without = simulate({ count: 400, yes: (q) => q.track !== 'stand' && !(q.track === 'shoulders' && q.now === 'puppychin') })
    expect(without.plans.flatMap((p) => of(p.plan, 'stand'))).toEqual([])
  })
  it('the forearm stand is no stretch: it comes only for the picture that needs it, and the chest stand stays every other time', () => {
    expect(TRACKS.stand.levels.map((l) => l.ex)).toEqual(['puppychin', 'cheststandwall', 'cheststand', 'cheststandfloor', 'forearmstand', 'forearmscorpion'])
    const { plans } = simulate({ count: 900 }), last = plans.filter((p) => p.plan.session.id === 'A' && !p.plan.short && levelOf(p.state, 'stand') === 5).slice(-12)
    expect(last).toHaveLength(12)
    last.forEach((p, k) => { if (k) expect(ids(p.plan).includes('cheststandfloor')).toBe(!ids(last[k - 1].plan).includes('cheststandfloor')) })
    for (const { plan: p } of last) for (const i of of(p, 'stand')) expect(i.seconds, i.ex.id).toBeLessThanOrEqual(i.prep ? 32 : 15)
  })
  it('how far a goal is: pictures reached of all pictures', () => {
    expect(wayOf(fresh(), 'front')).toEqual([0, TRACKS.front.levels.length])
    expect(wayOf(beginner.plans[0].state, 'front')).toEqual([1, TRACKS.front.levels.length])
    expect(wayOf(climber.state, 'middle')).toEqual([TRACKS.middle.levels.length, TRACKS.middle.levels.length])
    for (const g of GOALS) { const [a, b] = wayOf(climber.state, g.id); expect(a, g.id).toBe(b) }
  })
})

describe('the deep end', () => {
  const has = (p: Did, list: string[]) => p.plan.items.some((i) => list.includes(i.ex.id))
  const all = climber.plans
  it('one leg behind the head, both legs behind and the plough: never two of them in one session; only right before both legs each one comes alone, for seconds', () => {
    // once each leg alone lies behind the back, with the head free, both legs behind the head follow it on the same day: that is the one pair there is
    const pair = (p: Did) => p.plan.items.some((i) => i.ex.id === 'lbback' && !i.prep) && p.plan.items.some((i) => i.ex.id === 'lbh2')
    const has = (p: Did, list: string[]) => p.plan.items.some((i) => !i.prep && list.includes(i.ex.id) && !(pair(p) && i.ex.id === 'lbh2'))
    expect(all.filter(pair).length).toBeGreaterThan(50)
    for (const p of all.filter(pair)) { const x = ids(p.plan); expect(x.indexOf('lbh2')).toBe(x.indexOf('lbback') + 1); expect(p.plan.items.filter((i) => i.ex.id === 'lbh2').map((i) => i.seconds)).toEqual([30, 30]) }
    for (const { plan: p } of all) p.items.forEach((i, n) => { if (i.prep && ['lbhlying', 'lbback'].includes(i.ex.id)) { expect(i.seconds).toBeLessThanOrEqual(20); expect(p.items.slice(n).some((x) => ['lbh2', 'knottowel', 'knot'].includes(x.ex.id))).toBe(true) } })
    // three ladders end with weight on the neck now, before it were two
    const ends = { hips: ['lbhlying', 'lbh', 'lbback'], knot: ['lbh2', 'knottowel', 'knot'], lying: ['ploughbed', 'plough', 'kneesears', 'frontbend'] }
    for (const [id, list] of Object.entries(ends)) expect(all.filter((p) => has(p, list)).length, id).toBeGreaterThan(50)
    for (const x of [climber, mixed]) for (const p of x.plans) expect(Object.values(ends).filter((list) => has(p, list)).length, `day ${p.day}`).toBeLessThanOrEqual(1)
    // once all three are there both legs get every second turn, the other two share the rest, and no turn is lost
    const late = mine(all, 'B').filter((p) => p.day > 700).map((p) => Object.entries(ends).find(([, list]) => has(p, list))?.[0])
    for (let k = 0; k + 4 <= late.length; k++) expect(late.slice(k, k + 4).sort()).toEqual(['hips', 'knot', 'knot', 'lying'])
  })
  it('foot to head and the high split never meet either: on its day at most the back foot is up, on one folded towel', () => {
    const high = ['oversplit', 'oversplitboth'], heads = ['reachback', 'lungehead']
    expect(all.filter((p) => has(p, heads)).length).toBeGreaterThan(50)
    for (const x of [climber, mixed]) {
      expect(x.plans.filter((p) => has(p, high) && has(p, heads))).toEqual([])
      // while the back foot is the step itself, they take turns as well
      expect(x.plans.filter((p) => p.plan.items.some((i) => i.ex.id === 'oversplitback' && !i.standIn) && has(p, heads))).toEqual([])
    }
  })
  it('the high split comes every second time at most and never for longer than half a minute; once the flat one is reached, the other day has a low one in place of three flat holds', () => {
    for (const [id, list, low, normal] of [['A', ['oversplitback', 'oversplit', 'oversplitboth'], 'oversplitback', 'split'], ['B', ['middleoverhalf', 'middleover1', 'middleover'], 'middleoverhalf', 'middle']] as const) {
      const m = mine(all, id), own = (p: Did) => p.plan.items.some((i) => (list as readonly string[]).includes(i.ex.id) && !i.standIn), from = m.findIndex(own)
      expect(from).toBeGreaterThan(0)
      let quiet = 0
      m.slice(from).forEach((p, i, x) => {
        for (const k of p.plan.items) if ((list as readonly string[]).includes(k.ex.id)) expect(k.seconds, k.ex.id).toBeLessThanOrEqual(30)
        if (own(p)) { if (i) expect(own(x[i - 1]), `${id} ${p.day}`).toBe(false); return }
        // before the hips lie on the floor the flat split keeps the whole dose on the days between
        const before = levelOf(x[i - 1].state, p.plan.session.hero) === picture(p.plan.session.hero, low)
        if (before) { expect(sets(p.plan, p.plan.session.hero), `${id} ${p.day}`).toEqual([90, 90, 90]); return }
        const flat = p.plan.items.filter((k) => k.ex.id === normal && k.side !== 1), up = p.plan.items.filter((k) => k.ex.id === low && k.side !== 1)
        expect(flat.map((k) => k.seconds), `${id} ${p.day}`).toEqual([90])
        expect(up.map((k) => k.seconds), `${id} ${p.day}`).toEqual([30, 30, 30])
        quiet++
      })
      expect(quiet, id).toBeGreaterThan(100)
    }
  })
  it('sore, or something hurts: no leg goes up, and the flat split comes twice', () => {
    const top = { ...climber.state, log: climber.state.log }
    for (const cut of [0, 1, 2, 3]) {
      const s = { ...top, log: top.log.slice(0, top.log.length - cut) }
      for (const x of [{ ...s, sore: day(1101) }, hurts(s, 'wrist', day(1101))]) {
        const p = plan(x, at(day(1101)))
        expect(p.items.some((i) => /over/.test(i.ex.id)), p.session.id).toBe(false)
        expect(sets(p, p.session.hero).length).toBeLessThanOrEqual(2)
      }
    }
  })
  it('what opens a leg behind the head is the step right before it, and it gets three rounds', () => {
    const deep = all.filter((p) => p.plan.items.some((i) => ['lbhlying', 'lbback'].includes(i.ex.id) && !i.prep))
    expect(deep.length).toBeGreaterThan(50)
    for (const p of deep) {
      const x = of(p.plan, 'hips').filter((i) => i.side !== 1 && i.ex.id !== 'headpress')
      expect(x[0].ex.id).toBe('legtoshoulder')
      expect(x.slice(1).length, `day ${p.day}`).toBe(3)
    }
  })
  it('a bridge stays in the program to the end', () => {
    const late = mine(all, 'A').filter((p) => p.day > 250)
    for (const p of late) expect(ids(p.plan).some((x) => ['bridgelong', 'bridgeclose', 'bridge', 'elbowbridge', 'wallwalk'].includes(x)), `day ${p.day}`).toBe(true)
  })
  it('past the last picture both raised splits go on, a little higher each time, and end at 40 cm', () => {
    for (const id of ['front', 'middle'] as const) {
      const end = TRACKS[id].levels.length - 1
      let s = setLevel(beginner.state, id, end)
      expect(question(s, id)).toMatchObject({ kind: 'higher', track: id })
      for (let k = 1; k <= 5; k++) {
        s = reply(s, question(s, id)!, true, day(130))
        expect([levelOf(s, id), rungOf(s, id)]).toEqual([end, end + k])
        expect(exerciseOf(s, id).how).toBe(`${[5, 8, 10, 13, 15][k - 1]} cm under each leg, sink slowly`)
        // short holds again, and a while until the next question
        expect(s.tracks[id]).toMatchObject({ n: 0 })
      }
      expect(exerciseOf(setLevel(s, id, end), id)).toBe(EX[TRACKS[id].levels[end].ex])
      const top = setLevel(s, id, end + 99)
      expect([exerciseOf(top, id).how, question(top, id)]).toEqual(['40 cm under each leg, sink slowly', undefined])
      // two weeks away: a little lower
      expect(rungOf(settle(s, addDays(s.log.at(-1)!.d, 20)), id)).toBe(end + 4)
      // and the session says how many
      const said = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => { const x = { ...s, log: [...s.log, ...Array.from({ length: n }, (_, k) => ({ d: day(120 + k), s: k % 2 ? 'B' : 'A', m: 15 }))] }; return plan(x, at(day(121 + n))) })
        .flatMap((p) => p.items).find((i) => i.ex.id === TRACKS[id].levels[end].ex)
      expect(said?.ex.how).toBe('15 cm under each leg, sink slowly')
    }
  })
})

describe('after a break', () => {
  const s = setLevel(setLevel(beginner.plans[40].state, 'front', 3, day(40)), 'back', 1, day(40))
  const last = s.log.at(-1)!.d
  it('a week or more: one light day, one set of everything, no question, nothing lost', () => {
    const p = plan(s, at(addDays(last, 8)))
    expect(p.light).toBe(true)
    expect(p.asks).toEqual([])
    expect(p.items.every((i) => i.set === 0 && !presses(i).length)).toBe(true)
    expect(plan(s, at(addDays(last, 7))).light).toBeUndefined()
    expect(settle(s, addDays(last, 14))).toBe(s)
    const back = finish(s, p, new Set(p.items.map((i) => i.track)), at(addDays(last, 8)))
    expect(back.tracks.front.n).toBe(s.tracks.front.n)
    expect(plan(back, at(addDays(last, 9))).light).toBeUndefined()
  })
  it('two weeks: one picture easier. Four weeks: two. And the way back is short', () => {
    expect(settle(s, addDays(last, 15)).tracks.front).toEqual({ lv: 2, n: 0, ask: 2, best: 3, since: addDays(last, 15) })
    expect(settle(s, addDays(last, 29)).tracks.front).toEqual({ lv: 1, n: 0, ask: 2, best: 3, since: addDays(last, 29) })
    expect(settle(s, addDays(last, 90)).tracks.front.lv).toBe(1)
    // lowered once, also when that day is opened again and again
    const once = settle(s, addDays(last, 15))
    expect(settle(once, addDays(last, 15))).toBe(once)
    expect(settle(once, addDays(last, 17))).toBe(once)
    expect(once.tracks.shoulders.lv).toBe(0)
  })
  it('four weeks: the dose climbs again as well, like for a beginner, and the splits are back at their long holds after three weeks', () => {
    const from = 121, away = 30, days = 60
    const { plans } = simulate({ count: from + away + days, yes: never, days: (i) => i < from || i >= from + away })
    const after = plans.filter((p) => p.day >= from + away)
    expect(after[0].plan.light).toBe(true)
    const A = mine(after, 'A').map((p) => sets(p.plan, 'front')), B = mine(after, 'B').map((p) => sets(p.plan, 'middle'))
    expect(plans.filter((p) => p.day < from).slice(-2).map((p) => sets(p.plan, p.plan.session.hero))).toEqual([[90, 90, 90], [90, 90, 90]])
    // the light day, one set, counts too. Three goes from the second day on: what grows is how long they stay
    for (const [X, first, then] of [[A, 45, 60], [B, 60, 75]] as const) {
      expect(X[0].every((x) => x === first)).toBe(true)
      expect(X.slice(1, 3)).toEqual([[first, first, first], [first, first, first]])
      expect(X.slice(3, 10)).toEqual(X.slice(3, 10).map(() => [then, then, then]))
      expect(X.slice(10)).toEqual(X.slice(10).map(() => [90, 90, 90]))
    }
    // and no presses in the first seven sessions of each: they come after the longer holds, not with them
    for (const id of ['A', 'B'] as const) {
      for (const p of mine(after, id).slice(0, 7)) expect(p.plan.items.some((i) => presses(i).length), `day ${p.day}`).toBe(false)
      expect(mine(after, id)[7].plan.items.some((i) => presses(i).length)).toBe(true)
    }
    // the pull starts at medium again, too: "strong" comes back after seven sessions (at ten, see view.ts)
    const s = plans.filter((p) => p.day < from).at(-1)!.state
    expect(practice(s, day(from))).toBe(from)
    expect(practice(s, day(from + away))).toBe(3)
    expect([0, 5, 6, 12].map((k) => practice(after[k].state, day(from + away + k + 1)))).toEqual([4, 9, 10, from + 13])
    // three weeks away change nothing here
    const less = simulate({ count: from + 21 + 4, yes: never, days: (i) => i < from || i >= from + 21 }).plans.filter((p) => p.day > from + 21)
    for (const p of less) expect(sets(p.plan, p.plan.session.hero)).toEqual([90, 90, 90])
  })
  it('no ladder then stands higher than what it needs from the others', () => {
    for (const count of [100, 200, 300, 420, 540, 780, 1100]) for (const gap of [15, 22, 30, 90]) {
      const { state } = climber.plans[count - 1]
      const x = settle(state, addDays(state.log.at(-1)!.d, gap))
      for (const id of Object.keys(x.tracks)) expect(open(x, id, levelOf(x, id)), `${id} after ${count} days and ${gap} away`).toBe(true)
    }
  })
  it('nothing deep on the first day back', () => {
    for (const x of climber.plans.filter((_, i) => i % 7 === 0)) for (const off of [9, 10]) {
      for (const i of plan(x.state, at(addDays(x.state.log.at(-1)!.d, off))).items) expect(TRACKS[i.track].levels.find((l) => l.ex === i.ex.id)?.rest, i.ex.id).toBeUndefined()
    }
  })
})

describe('sore', () => {
  it('half the sets, no presses, no question, and no step', () => {
    const s = beginner.plans[45].state, d = day(46)
    const usual = plan(s, at(d)), p = plan({ ...s, sore: d }, at(d))
    expect(p.sore).toBe(true)
    expect(p.minutes).toBeLessThan(usual.minutes * 0.7)
    expect(p.items.every((i) => !presses(i).length)).toBe(true)
    // the same places in the session, and no question
    expect([...new Set(p.items.map((i) => i.track))]).toEqual([...new Set(usual.items.map((i) => i.track))])
    expect(p.asks).toEqual([])
    const after = finish({ ...s, sore: d }, p, new Set(p.items.map((i) => i.track)), at(d))
    expect(after.log.at(-1)).toMatchObject({ sore: true })
    for (const t of Object.keys(after.tracks)) expect(after.tracks[t].n, t).toBe(s.tracks[t]?.n ?? 0)
    // only that day
    expect(plan({ ...s, sore: d }, at(addDays(d, 1))).sore).toBeUndefined()
  })
  it('only in one place: the rest of the day stays as it is, and counts', () => {
    const { state, day: n } = beginner.plans[45], d = day(n + 1), all = { ...state, sore: d }
    const usual = plan(state, at(d)), p = plan({ ...all, soreAt: ['upper'] }, at(d))
    expect(usual.session.id).toBe('A')
    expect(sets(p, 'front')).toEqual(sets(usual, 'front'))
    expect(sets(p, 'shoulders').length).toBe(1)
    const after = finish({ ...all, soreAt: ['upper'] }, p, new Set(p.items.map((i) => i.track)), at(d))
    expect(after.tracks.front.n).toBe(state.tracks.front.n + 1)
    expect(after.tracks.shoulders.n).toBe(state.tracks.shoulders.n)
    // the split itself was not on a soft day
    expect(after.log.at(-1)!.sore).toBeUndefined()
    const legs = plan({ ...all, soreAt: ['behind'] }, at(d))
    expect(sets(legs, 'front').length).toBe(1)
    expect(sets(legs, 'shoulders')).toEqual(sets(usual, 'shoulders'))
    expect(finish({ ...all, soreAt: ['behind'] }, legs, new Set(['front']), at(d)).log.at(-1)).toMatchObject({ sore: true })
  })
})

describe('something hurts', () => {
  it('low back, front of the hip or inner thigh: every way behind the head or the back rests, whichever leg', () => {
    // these places warn first, and going on anyway is how the long injuries begin
    const ways = ['hips', 'knot'].flatMap((t) => TRACKS[t].levels.filter((l) => l.rest).map((l) => l.ex)).concat('tortoisebent', 'tortoise', 'tortoiseclasp', 'legtoshoulder')
    for (const spot of ['back', 'hip'] as const) for (const id of [...ways, 'foottoface']) expect(OUT[spot], `${spot} ${id}`).toContain(id)
    for (const id of ways.filter((x) => x !== 'legtoshoulder')) expect(OUT.groin, id).toContain(id)
    // and nobody gets a deep one without what opens it: where that rests, the deep one rests too
    for (const t of ['hips', 'knot']) for (const [lv, l] of TRACKS[t].levels.entries()) if (l.rest) for (const { id: spot } of SPOTS) for (const cut of [0, 1, 2, 3, 4, 5, 6, 7]) {
      const s = setLevel({ ...climber.state, log: climber.state.log.slice(0, climber.state.log.length - cut) }, t, lv, day(1100))
      const mine = of(plan(hurts(s, spot, day(1101)), at(day(1101))), t).map((i) => i.ex.id)
      if (mine.includes(l.ex)) expect(mine[0], `${spot} ${l.ex}`).toBe(l.prep)
    }
  })
  it('nothing that pulls there comes, on any step, in any version, and there is still a session', () => {
    for (const { state, day: d } of climber.plans.filter((_, i) => i % 11 === 0 || i < 4)) for (const { id } of SPOTS) for (const add of [1, 2]) {
      const key = day(d + add)
      const s = hurts({ ...state, log: add === 1 ? state.log : state.log.slice(0, -1) }, id, key)
      for (const p of [plan(s, at(key)), plan(s, at(key), true), plan({ ...s, bed: key }, at(key)), plan(s, at(key, 7))]) {
        for (const i of p.items) expect(OUT[id], `${id}: ${i.ex.id}`).not.toContain(i.ex.id)
        if (!p.short) expect(p.items.length, `${id} ${p.session.id} ${p.place}`).toBeGreaterThan(0)
        expect(p.items.every((i) => !TRACKS[i.track].levels.find((l) => l.ex === i.ex.id)?.rest)).toBe(true)
      }
    }
  })
  it('is asked about after a week; quiet again means one picture lower and a week without presses', () => {
    const s = hurts(setLevel(beginner.plans[60].state, 'middle', 2), 'groin', day(61))
    expect([asksQuiet(s, day(67)), asksQuiet(s, day(68))]).toEqual([false, true])
    const more = quiet(s, false, day(68))
    expect(more.hurt).toMatchObject({ spot: 'groin', until: day(75) })
    const well = quiet(s, true, day(68))
    expect(well.hurt).toBeUndefined()
    expect(well.tracks.middle.lv).toBe(1)
    expect(well.tracks.front.lv).toBe(s.tracks.front.lv)
    expect(well.calm).toMatchObject({ until: day(75) })
    expect(well.calm!.tracks).toContain('frog')
    for (const n of [68, 69]) expect(plan(well, at(day(n))).items.filter((i) => ['frog', 'middle', 'straddle'].includes(i.track)).every((i) => !presses(i).length)).toBe(true)
  })
  it('a sit bone needs two quiet weeks, starts two lower and has two weeks without presses', () => {
    const s = hurts(setLevel(beginner.plans[60].state, 'front', 3), 'sitbone', day(61))
    const once = quiet(s, true, day(68))
    expect(once.hurt).toMatchObject({ until: day(75), yes: 1 })
    const twice = quiet(once, true, day(75))
    expect(twice.hurt).toBeUndefined()
    expect(twice.tracks.front.lv).toBe(1)
    expect(twice.calm!.until).toBe(day(89))
    // one bad week in between and it starts over
    expect(quiet(once, false, day(75)).hurt).toMatchObject({ yes: 0 })
    // a pop or something sudden: four weeks before the first question
    expect(hurts(s, 'sitbone', day(61), true).hurt!.until).toBe(day(89))
  })
  it('two places: each keeps its own rest, and nothing that pulls at either of them comes', () => {
    for (const n of [20, 21, 60, 61]) for (const [a, b] of [['sitbone', 'knee'], ['back', 'hip'], ['groin', 'wrist'], ['shoulder', 'neck'], ['knee', 'foot']] as const) {
      const s = hurts(hurts(beginner.plans[n].state, a, day(n + 1)), b, day(n + 3))
      expect(pains(s).map((x) => x.spot)).toEqual([b, a])
      const p = plan(s, at(day(n + 3)))
      expect(p.items.length).toBeGreaterThan(0)
      for (const i of p.items) for (const x of [a, b]) expect(OUT[x], `${x}: ${i.ex.id}`).not.toContain(i.ex.id)
    }
    const s = hurts(hurts(beginner.plans[60].state, 'knee', day(61)), 'wrist', day(64))
    expect(askQuiet(s, day(67))).toBeUndefined()
    expect(askQuiet(s, day(68))!.spot).toBe('knee')
    const one = quiet(s, true, day(68))
    expect(pains(one).map((x) => x.spot)).toEqual(['wrist'])
    expect(pains(notHurt(s)).map((x) => x.spot)).toEqual(['knee'])
    // the same place once more within eight weeks: a longer rest than the first time
    expect(hurts(one, 'knee', day(90)).hurt!.until).toBe(day(104))
    expect(hurts(one, 'knee', day(130)).hurt!.until).toBe(day(137))
    // the same place again never makes its rest shorter
    expect(hurts(hurts(s, 'knee', day(65), true), 'knee', day(66)).hurt!.until).toBe(day(93))
  })
  it('two places at once: a week with one easy round of everything, and the splits stay in it', () => {
    const one = hurts(beginner.plans[60].state, 'wrist', day(61)), two = hurts(one, 'neck', day(63))
    const goes = (s: State, d: number) => { const p = plan(s, at(day(d))); return sets(p, p.session.hero).length }
    expect(plan(one, at(day(62))).light).toBeUndefined()
    expect(goes(one, 62)).toBe(3)
    for (const d of [63, 66]) { expect(plan(two, at(day(d))).light).toBe(true); expect(goes(two, d)).toBe(1) }
    // only a week, however long the two rest
    const long = hurts(hurts(beginner.plans[60].state, 'wrist', day(61), true), 'neck', day(63), true)
    const came = (d: number) => ({ ...long, log: [...long.log, { d: day(d), s: 'A' as const, m: 20 }] })
    expect(plan(came(68), at(day(69))).light).toBe(true)
    expect(plan(came(69), at(day(70))).light).toBeUndefined()
  })
  it('after something hurt no question about a higher picture before the calm weeks are over, and never back past flat after a sit bone', () => {
    const top = { ...climber.state }
    const back = quiet(quiet(hurts(top, 'sitbone', day(1200)), true, day(1207)), true, day(1214))
    expect(back.tracks.front.lv).toBeLessThanOrEqual(4)
    for (let n = 1214; n < 1228; n++) for (const cut of [0, 1]) {
      const p = plan({ ...back, log: [...back.log.slice(0, back.log.length - cut), { d: day(n - 1), s: cut ? 'A' : 'B', m: 20 }], tracks: Object.fromEntries(Object.entries(back.tracks).map(([k, t]) => [k, { ...t, n: 30 }])) }, at(day(n)))
      for (const q of p.asks) if (q.kind !== 'back') expect(back.calm!.tracks).not.toContain(q.track)
    }
  })
  it('a wrong tap changes nothing', () => {
    const s = beginner.plans[20].state
    expect(notHurt(hurts(s, 'knee', day(21)))).toEqual(s)
  })
})

describe('what stands in for something', () => {
  it('nothing comes again for a few seconds right after it was held long', () => {
    for (const p of climber.plans.filter((_, k) => k > 60 && k % 25 < 2)) for (const { id: spot } of SPOTS) {
      const now = at(day(p.day + 1)), { items } = plan(hurts(p.state, spot, day(p.day + 1)), now)
      items.forEach((i, k) => { const b = items[k - 1]; if (b?.slot === i.slot && b.ex.id === i.ex.id && b.prep && !i.prep) expect(i.seconds, `${spot} ${i.ex.id}`).toBeGreaterThanOrEqual(b.seconds) })
    }
  })
})

describe('not here today', () => {
  const NEEDS: Need[] = ['roll', 'towel', 'towels', 'bed', 'lift']
  it('what needs it is swapped or left out, only for today', () => {
    for (const { state, day: d } of climber.plans.filter((_, i) => i % 7 === 0 || i < 3)) for (const add of [1, 2]) {
      const key = day(d + add), s0 = add === 1 ? state : { ...state, log: state.log.slice(0, -1) }
      const usual = plan(s0, at(key))
      for (const need of NEEDS) {
        const s = without(s0, need, key), p = plan(s, at(key))
        expect(p.needs).not.toContain(need)
        expect(p.items.some((i) => i.ex.need === need)).toBe(false)
        expect(p.minutes).toBeLessThanOrEqual(26)
        // the split stays
        expect(of(p, p.session.hero).length).toBeGreaterThan(0)
        if (!usual.needs.includes(need)) expect(ids(p)).toEqual(ids(usual))
        expect(plan(s, at(addDays(key, 1))).needs).toEqual(plan(s0, at(addDays(key, 1))).needs)
      }
      // nothing at all is here
      const bare = NEEDS.reduce((x, n) => without(x, n, key), s0)
      expect(plan(bare, at(key)).needs).toEqual([])
    }
  })
  it('in the middle of a session: from here on', () => {
    // the first thing that needs something now: the hang over the edge, in the fourth front split session
    const s = beginner.plans[5].state, now = at(day(6)), p = plan(s, now)
    const n = p.items.findIndex((i) => i.ex.id === 'chestedge')
    const items = rebuilt(without(s, 'bed', day(6)), p, n, now)
    expect(items.slice(0, n)).toEqual(p.items.slice(0, n))
    expect(items[n].ex.id).toBe('puppy')
    // what stands in does not move the ladder
    const after = finish(s, { ...p, items }, new Set(items.map((i) => i.track)), now)
    expect(after.tracks.back.n).toBe(0)
    expect(finish(s, p, new Set(items.map((i) => i.track)), now).tracks.back.n).toBe(1)
  })
})

describe('places', () => {
  it('in bed: only what can be done lying or sitting on a mattress, and no ladder moves', () => {
    // the first two steps of the way behind the back too: sitting with the arms under the knees nobody falls asleep in anything
    const fine = new Set(['roundfold', 'lungereach', 'sidequad', 'heelsit', 'puppy', 'chestpillow', 'frog', 'straddle', 'twist', 'cradlelying', 'cradle', 'foottoface', 'legtoshoulder', 'tortoisebent', 'tortoise'])
    for (const { state, day: d } of climber.plans.filter((_, i) => i % 5 === 0)) for (const add of [1, 2]) for (const short of [false, true]) {
      const key = day(d + add), s = { ...state, bed: key, log: add === 1 ? state.log : state.log.slice(0, -1) }
      const p = plan(s, at(key), short)
      expect(p.place).toBe('bed')
      for (const i of p.items) { expect(fine.has(i.ex.id), i.ex.id).toBe(true); expect(presses(i)).toEqual([]) }
      expect(p.items.length).toBeGreaterThan(0)
      expect(p.minutes).toBeLessThanOrEqual(short ? 6 : 20)
      const after = finish(s, p, new Set(p.items.map((i) => i.track)), at(key))
      expect(after.log.at(-1)).toMatchObject({ bed: true })
      for (const t of Object.keys(s.tracks)) expect(after.tracks[t], t).toEqual(s.tracks[t])
    }
  })
  it('"in bed" is only for the day it was chosen', () => {
    const s = { ...beginner.plans[20].state, bed: day(21) }
    expect(plan(s, at(day(21))).place).toBe('bed')
    expect(plan(s, at(day(22))).place).toBe('anywhere')
  })
  it('early in the morning the back never rounds deeply, and the ladders still move', () => {
    const { plans, state } = simulate({ count: 200, hour: 7 })
    const deep = ['jackknife', 'roundfold', 'pikefold', 'foldthrough', 'lyingpike', 'ploughbed', 'plough', 'kneesears', 'frontbend', 'tortoisebent', 'tortoise', 'tortoiseclasp', ...['hips', 'knot'].flatMap((t) => TRACKS[t].levels.filter((l) => l.rest).map((l) => l.ex))]
    for (const { plan: p } of plans) for (const i of p.items) expect(deep).not.toContain(i.ex.id)
    for (const t of ['front', 'middle', 'fold', 'hipflex', 'back', 'lizard']) expect(state.tracks[t].lv, t).toBeGreaterThan(0)
    // the way behind the back is the one that needs another time of the day: there is no equal stretch without a round back
    expect(state.tracks.knot).toBeUndefined()
    // and what comes in place of a deep position in the morning is a whole one, not a few seconds of it
    for (const { state: s, day: d } of climber.plans.filter((_, i) => i % 9 === 0)) for (const i of of(plan(s, at(day(d + 1), 7)), 'hips')) expect(i.seconds, i.ex.id).toBeGreaterThanOrEqual(60)
  })
  it('blocks and the machine come only at home, only for somebody who has them, and can be put away', () => {
    const own = ['splitblocks', 'straddleblocks', 'machine']
    const kit: Kit[] = ['blocks', 'machine']
    const base = beginner.plans[20].state
    for (const d of [21, 22]) {
      const s = d === 21 ? base : { ...base, log: base.log.slice(0, -1) }
      expect(ids(plan({ ...s, kit }, at(day(d)))).some((x) => own.includes(x))).toBe(false)
      expect(ids(plan({ ...s, place: 'home' }, at(day(d)))).some((x) => own.includes(x))).toBe(false)
      const p = plan({ ...s, kit, place: 'home' }, at(day(d)))
      expect(ids(p).filter((x) => own.includes(x))).toEqual([p.session.id === 'A' ? 'splitblocks' : 'straddleblocks'])
      if (p.session.id === 'B') {
        // the machine only when it is asked for: two minutes, once, and it does not count for the wide fold. Never on a soft day
        expect(ids(plan({ ...s, kit: ['machine'], place: 'home' }, at(day(d))))).not.toContain('machine')
        const asked = { ...s, kit, place: 'home' as const, way: { machine: 'machine' as const } }
        expect(ids(plan({ ...asked, sore: day(d) }, at(day(d))))).not.toContain('machine')
        const m = plan(asked, at(day(d)))
        expect(finish(asked, m, new Set(['straddle']), at(day(d))).way).toEqual({})
        expect(m.items.filter((i) => i.ex.id === 'machine')).toMatchObject([{ seconds: 120, standIn: true }])
        for (const [lv, own] of [[0, 'widestand'], [1, 'straddle']] as const) {
          // one choice for both pictures, and what an older version wrote down still counts
          const y = setLevel(s, 'straddle', lv)
          for (const key of ['machine', own]) {
            expect(ids(plan({ ...y, kit, place: 'home', way: { [key]: 'blocks' } }, at(day(d))))).toContain('straddleblocks')
            expect(ids(plan({ ...y, kit, place: 'home', way: { [key]: 'none' } }, at(day(d))))).toContain(own)
          }
        }
      } else {
        // blocks are the same step of the split: it counts
        expect(p.items.filter((i) => i.ex.id === 'splitblocks').every((i) => !i.standIn)).toBe(true)
        expect(sets(p, 'front')).toEqual(sets(plan(s, at(day(d))), 'front'))
      }
    }
  })
})

describe('easier, in the middle of a session', () => {
  const try_ = (state: State, p: Plan, now: Date) => p.items.forEach((here, n) => {
    const items = easier(state, p, n, now)
    expect(items.slice(0, n)).toEqual(p.items.slice(0, n))
    expect(items.length, here.ex.id).toBeGreaterThan(n)
    // the other exercises are untouched
    expect(items.filter((i) => i.slot !== here.slot)).toEqual(p.items.filter((i) => i.slot !== here.slot))
    const changed = items.slice(n).filter((i) => i.slot === here.slot)
    for (const i of changed) { expect(presses(i)).toEqual([]); expect(i.seconds).toBeGreaterThan(0); if (i.ex.tempo) expect(i.seconds % i.ex.tempo).toBe(0) }
    // really something else: another picture, or the same one softer
    expect(changed[0].ex.id !== here.ex.id || !!changed[0].soft, here.ex.id).toBe(true)
    // the time stays about the same; only a hold with a time of its own keeps that, never longer
    const time = (x: PlayItem[]) => x.reduce((s, i) => s + i.seconds, 0), other = changed.find((i) => i.standIn && !p.items.includes(i) && i.ex.id !== here.ex.id), own = other && TRACKS[here.track].levels.find((l) => l.ex === other.ex.id)?.grow
    if (own) for (const i of changed.filter((x) => x.ex.id === other.ex.id)) expect(i.seconds, i.ex.id).toBe(own.at(-1))
    else expect(time(changed), here.ex.id).toBeGreaterThanOrEqual(time(p.items.slice(n).filter((i) => i.slot === here.slot)) * 0.6)
    // and it does not count as a step
    const after = finish(state, { ...p, items }, new Set(items.map((i) => i.track)), now, { eased: [here.track] })
    expect(after.tracks[here.track].n, here.ex.id).toBe(state.tracks[here.track]?.n ?? 0)
  })
  it('works at every exercise of every step, in every version', () => {
    for (const { state, day: d } of climber.plans.filter((_, i) => i % 13 === 0 || i < 3)) {
      const key = day(d + 1), now = at(key)
      try_(state, plan(state, now), now)
      try_(state, plan(state, now, true), now)
      try_({ ...state, bed: key }, plan({ ...state, bed: key }, now), now)
    }
  })
  it('shows the picture before; on the first one it stays and gets softer', () => {
    const s = setLevel(beginner.plans[41].state, 'hipflex', 1), now = at(day(42)), p = plan(s, now)
    const n = p.items.findIndex((i) => i.ex.id === 'heelpull')
    expect(easier(s, p, n, now)[n].ex.id).toBe('lungereach')
    const first = plan(fresh(), at(START))
    const soft = easier(fresh(), first, 0, at(START))[0]
    expect(soft).toMatchObject({ ex: { id: 'jackknife', how: EX.jackknife.ease }, soft: true })
    // and nothing sends one deeper again
    expect(soft.beats.some((b) => /deeper|further|more/.test(b.text))).toBe(false)
    // only for today: nothing is written down until the session is saved
    expect(plan(s, now)).toEqual(p)
  })
  it('a deep position goes back to the one of the other days, with its usual time', () => {
    // in place of the toe sit with arms, which is gone
    for (const [id, to] of [['knot', 'tortoiseclasp'], ['lbback', 'foottoface'], ['oversplitboth', 'split'], ['frontbend', 'lyingpike']] as const) {
      const { state, day: d } = climber.plans[climber.plans.findIndex((p) => p.day > 700 && p.plan.items.some((i) => !i.prep && i.ex.id === id)) - 1], now = at(day(d + 1)), p = plan(state, now)
      const n = p.items.findIndex((i) => !i.prep && i.ex.id === id), x = easier(state, p, n, now)[n]
      expect([x.ex.id, x.seconds >= 45], id).toEqual([to, true])
    }
  })
})

describe('too easy', () => {
  const top = climber.state, now = at(day(1101))
  /** the day on which this rung is trained */
  const on = (track: string, lv: number) => {
    // frog and lizard have made room by then: a step back where they lead to
    const base = track === 'frog' ? setLevel(top, 'middle', 0) : track === 'lizard' ? setLevel(top, 'hips', 0) : top
    for (const cut of [0, 1, 2, 3, 4, 5, 6, 7]) {
      const s = setLevel({ ...base, log: top.log.slice(0, top.log.length - cut) }, track, lv, day(1100)), p = plan(s, now)
      const n = p.items.findIndex((i) => i.track === track && !i.prep && !i.standIn)
      if (n >= 0) return { s, p, n }
    }
    throw new Error(`${track} ${lv} never comes`)
  }
  it('is there wherever the next picture is an ordinary stretch, and nowhere else', () => {
    // joints, neck and spine need their weeks, however easy it feels: every rung with a longer waiting time of its own, and every step into a deep or risky position, has no such button
    const yes = Object.values(TRACKS).flatMap((t) => t.levels.flatMap((l, lv) => { const { s, p, n } = on(t.id, lv); return tooEasy(s, p, n, now) ? [l.ex] : [] }))
    expect(yes).toEqual([
      'jackknife', 'lungereach', 'splitfloor', 'splitmid', 'splithalf', 'splitlow', 'puppy', 'puppychin',
      'middlefloor', 'middlemid', 'middlehalf', 'middlelow', 'widestand', 'straddle', 'pancake',
      'lizard', 'lizardlow', 'cradlelying', 'cradle', 'foottoface', 'tortoisebent', 'tortoise', 'heelsit',
    ])
  })
  it('not on a quiet day, not when something hurts or was made easier, not for what prepares or stands in', () => {
    const { s, p, n } = on('lizard', 0), d = day(1101)
    expect(tooEasy(s, p, n, now)).toMatchObject({ kind: 'next', track: 'lizard', next: 'lizardlow' })
    for (const x of [{ ...s, bed: d }, { ...s, sore: d }, hurts(s, 'wrist', d)]) { const q = plan(x, now), k = q.items.findIndex((i) => i.track === 'lizard'); if (k >= 0) expect(tooEasy(x, q, k, now)).toBeUndefined() }
    for (const o of [{ short: true }, { light: true }]) expect(tooEasy(s, { ...p, ...o }, n, now)).toBeUndefined()
    for (const o of [{ prep: true }, { standIn: true }, { soft: true }]) expect(tooEasy(s, { ...p, items: p.items.map((i, k) => (k === n ? { ...i, ...o } : i)) }, n, now)).toBeUndefined()
    expect(tooEasy({ ...s, calm: { until: day(1110), tracks: ['lizard'] } }, p, n, now)).toBeUndefined()
  })
  it('a yes brings the next picture at once and leaves the rest of the session as it is', () => {
    const s = beginner.plans[1].state, t = at(day(2)), p = plan(s, t)
    for (const [ex, next] of [['jackknife', 'pikefold'], ['lungereach', 'heelpull'], ['splitfloor', 'splitmid'], ['heelsit', 'insteplift'], ['puppy', 'puppychin']] as const) {
      const n = p.items.findIndex((i) => i.ex.id === ex), { state, items } = higher(s, p, n, t), { slot, track } = p.items[n]
      expect(items.slice(0, n)).toEqual(p.items.slice(0, n))
      expect(items[n].ex.id, ex).toBe(next)
      // what was just too easy does not come again to get ready for it, and nobody goes into the new one cold
      expect(items.slice(n).filter((i) => i.slot === slot).map((i) => i.ex.id)).not.toContain(ex)
      if (!items[n].ex.still) expect(items[n].move, next).toBeGreaterThan(0)
      // only the seconds for getting out of it can differ
      const rest = (x: PlayItem[]) => x.filter((i) => i.slot !== slot).map((i) => ({ ...i, ready: 0 }))
      expect(rest(items)).toEqual(rest(p.items))
      expect(state.tracks[track]).toMatchObject({ lv: 1, n: 0 })
      expect(finish(state, { ...p, items }, new Set(items.map((i) => i.track)), t).tracks[track]).toMatchObject({ lv: 1, n: 1 })
    }
  })
  it('in the second set only what is left changes', () => {
    const s = beginner.plans[1].state, t = at(day(2)), p = plan(s, t), n = p.items.findIndex((i) => i.ex.id === 'splitfloor' && i.set === 1)
    const { items } = higher(s, p, n, t)
    expect(items.filter((i) => i.track === 'front').map((i) => i.ex.id)).toEqual(['splitfloor', 'splitfloor', 'splitmid', 'splitmid', 'splitmid', 'splitmid'])
    expect(minutesOf(items)).toBeLessThanOrEqual(26)
  })
})

describe('a split that does not move', () => {
  it('asks what stops it after four weeks of "not yet", and gives that part one more set for four weeks', () => {
    const when = beginner.plans.findIndex((p) => stalls(p.state, day(p.day)))
    expect(when).toBeGreaterThanOrEqual(27)
    expect(when).toBeLessThan(36)
    const { state } = beginner.plans[when]
    const id = stalls(state, day(when))!
    expect(['front', 'middle']).toContain(id)
    const base = { ...beginner.plans[49].state }
    const A = plan(base, at(day(50)))
    expect(A.session.id).toBe('A')
    const count = (p: Plan, t: string) => sets(p, t).length
    const front = plan(stalled(base, 'front', 'front', day(50)), at(day(50)))
    expect(count(front, 'hipflex')).toBe(count(A, 'hipflex') + 1)
    // what helps comes on top: the split keeps its time
    expect(count(front, 'front')).toBe(3)
    const back = plan(stalled(base, 'front', 'back', day(50)), at(day(50)))
    expect(ids(back)).toContain('halfsplit')
    expect(count(back, 'front')).toBe(3)
    expect(back.minutes).toBeLessThanOrEqual(26)
    const B = { ...base, log: base.log.slice(0, -1) }
    const inner = plan(stalled(B, 'middle', 'inner', day(50)), at(day(50)))
    expect(ids(inner).slice(0, 2)).toEqual(['frog', 'halffrog'])
    expect(ids(plan(B, at(day(50))))).not.toContain('halffrog')
    expect(count(inner, 'middle')).toBe(3)
    // after four weeks it is as before and is asked again, after a pinch only in eight
    expect(plan(stalled(base, 'front', 'front', day(10)), at(day(50))).items).toEqual(A.items)
    expect(stalls(stalled(base, 'front', 'front', day(50)), day(77))).toBeUndefined()
    expect(stalls(stalled(base, 'front', 'front', day(50)), day(78))).toBeDefined()
    expect(stalls(stalled(base, 'front', 'pinch', day(50)), day(105))).toBeUndefined()
    // a pinch is no muscle: nothing is added
    expect(plan(stalled(base, 'front', 'pinch', day(50)), at(day(50))).items).toEqual(A.items)
  })
})

describe('days and storage', () => {
  it('counts calendar days in local time, also over the clock change', () => {
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2)
    expect(addDays('2027-03-27', 2)).toBe('2027-03-29')
    expect(dayKey(new Date(2027, 0, 5, 1, 30))).toBe('2027-01-04')
    expect(week('2027-01-06')).toEqual([0, 1, 2, 3, 4, 5, 6].map((n) => addDays('2027-01-04', n)))
    expect(daysTrained({ ...fresh(), log: [{ d: START, s: 'A', m: 11 }, { d: START, s: 'B', m: 11 }] })).toBe(1)
  })
  it('what is saved is what comes back', () => {
    for (const s of [fresh(), beginner.state, climber.state, hurts(stalled({ ...climber.state, kit: ['blocks'], place: 'home', way: { straddle: 'none' } }, 'front', 'back', day(3)), 'knee', day(4))]) expect(parse(JSON.stringify(s))).toEqual(s)
  })
  it('survives broken or strange data: a part that cannot be read costs only that part', () => {
    for (const x of [null, '', '{', '[]', 'null', '5', JSON.stringify({ v: 2 })]) expect(parse(x)).toBeNull()
    const ok = simulate({ count: 9 }).state
    const { tracks: _, ...rest } = ok
    expect(parse(JSON.stringify(rest))!.log).toHaveLength(9)
    const odd = parse(JSON.stringify({ ...ok, seen: null, kit: 'x', way: 4, place: 'moon', sound: 7, hurt: { spot: 'hair' }, missing: { d: 1 }, calm: {}, stall: { track: 'x' }, tracks: { ...ok.tracks, front: { lv: null, n: 'x' }, middle: 3, ghost: { lv: 1 } } }))!
    expect(odd).toMatchObject({ tracks: { front: { lv: 0, n: 0 } }, kit: [], way: {}, place: 'anywhere', sound: 'on' })
    expect([odd.tracks.middle, odd.tracks.ghost, odd.hurt, odd.missing, odd.calm, odd.stall]).toEqual([undefined, undefined, undefined, undefined, undefined, undefined])
    // a ladder that got shorter in an update
    expect(() => plan({ ...ok, tracks: { ...ok.tracks, front: { lv: 99, n: 3 } } }, at(day(20)))).not.toThrow()
    for (const s of [odd, ok]) for (const short of [true, false]) expect(minutesOf(plan(s, at(day(20)), short).items)).toBeGreaterThan(3)
  })
  it('somebody who trained with an older program keeps the days and starts the new ladders at their first picture', () => {
    const old = parse(JSON.stringify({ v: 1, program: 3, log: [{ d: START, s: 'A', m: 12 }], tracks: { front: { lv: 2, n: 5 } }, seen: ['splithands'], sound: 'off', voice: true }))!
    expect(old).toMatchObject({ log: [{ d: START, s: 'A', m: 12 }], tracks: {}, seen: [], sound: 'off', voice: true })
    expect(nextSession(old).id).toBe('B')
    expect(SESSIONS.map((s) => s.id)).toContain(old.log[0].s)
  })
})
