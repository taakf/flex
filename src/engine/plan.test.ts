import { describe, expect, it } from 'vitest'
import { addDays, dayKey, daysBetween, week } from '@/lib/day'
import { EX } from './exercises'
import { CALM, OUT, SPOTS, STRICT } from './hurt'
import {
  askQuiet, asksQuiet, asksLow, CLOSE, daysTrained, DEEPER, HOWLOW, LIGHTER, LOOKLOW, SQUARED, easier, exerciseOf, finish, higher, hurts, joins, levelOf, minutesOf, MOST, nextRung, nextSession, notHurt, open, pains, plan, practice, question, quiet, rebuilt,
  reply, rungOf, setLevel, settle, stalled, stalls, stiffer, takeOut, tooEasy, trains, wayOf, without, type Plan, type Question,
} from './plan'
import { GOALS, SESSIONS, TRACKS } from './program'
import { simulate, weekly, type Did } from './simulate'
import { fresh, parse } from './store'
import type { Muscle, Need, Pace, PlayItem, State } from './types'

const at = (key: string, hour = 20) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, hour) }
const START = '2027-01-04'
const day = (n: number) => addDays(START, n)
const never = () => false
/** what asks something in a hold: it comes on top of the usual rhythm */
const CHECKS = [HOWLOW, LOOKLOW, LIGHTER, SQUARED, CLOSE]
const ids = (p: { items: PlayItem[] }) => [...new Set(p.items.map((i) => i.ex.id))]
const of = (p: { items: PlayItem[] }, track: string) => p.items.filter((i) => i.track === track)
/** the main sets of a ladder, one side: nothing that prepares */
const sets = (p: { items: PlayItem[] }, track: string) => of(p, track).filter((i) => !i.prep && i.side !== 1).map((i) => i.seconds)
/** the presses of a stretch; the up and down of a bridge sounds the same and is none */
/** … and so does the lift of the arch */
/** … with the first one, that opens it */
const all_ = (p: { items: PlayItem[] }, track: string) => of(p, track).filter((i) => i.side !== 1 && !i.ex.why).map((i) => i.seconds)
const presses = (i: PlayItem) => i.beats.filter((b) => b.sound === 'press' && !i.ex.back && b.text !== i.ex.arch?.[0])
const lifts = (i: PlayItem) => i.beats.filter((b) => b.text === i.ex.arch?.[0])
const mine = (x: Did[], id: string) => x.filter((p) => p.plan.session.id === id)
const picture = (track: string, ex: string) => TRACKS[track].levels.findIndex((l) => l.ex === ex)
const about = (p: { asks: Question[] }, track: string) => p.asks.find((q) => q.track === track)
const askedIn = (p: Did, track: string) => p.answers.some((a) => a.q.track === track)

// people who use the app in different ways; the slow part is done once
// nothing at hand; the split machine has a block of its own below
const beginner = simulate({ count: 120, yes: never, place: 'anywhere' })
const climber = simulate({ count: 1100, place: 'anywhere' })
const mixed = simulate({ count: 900, yes: (_, i) => i % 3 === 0, place: 'anywhere' })
/** somebody who added every backbend by hand */
const EXTRA = Object.values(TRACKS).filter((t) => t.extra).map((t) => t.id)
const added = EXTRA.reduce((s, id) => setLevel(s, id, 0, START), fresh())
const bender = simulate({ count: 900, place: 'anywhere', start: added })

describe('the first days', () => {
  const [a, b] = beginner.plans.map((p) => p.plan)
  it('day 1: what opens the front split, the split itself, the round back sitting and lying, one leg, the feet', () => {
    expect(a.session.title).toBe('Front split')
    expect(ids(a)).toEqual(['jackknife', 'lungelong', 'halfsplit', 'splitfloor', 'roundsit', 'lyingcurl', 'pigeon', 'heelsit', 'airpoint'])
    expect(['fold', 'hipflex', 'half', 'front', 'round', 'lying', 'hips', 'instep'].map((x) => all_(a, x))).toEqual([[60], [60, 60], [45], [45, 45, 45], [60], [60], [60], [60, 60]])
    expect(a.minutes).toBeLessThanOrEqual(26)
  })
  it('day 2: what opens the middle split, the split itself, the round back twice, one leg, the feet', () => {
    expect(b.session.title).toBe('Middle split')
    expect(ids(b)).toEqual(['frog', 'widestand', 'middlefloor', 'lungelong', 'roundsit', 'garland', 'pigeon', 'heelsit', 'airpoint'])
    expect(['frog', 'straddle', 'middle', 'hipflex', 'round', 'lying', 'hips', 'instep'].map((x) => sets(b, x))).toEqual([[60, 60], [60], [60, 60, 60], [60], [60, 60], [60], [60], [60, 60]])
    expect(b.minutes).toBeLessThanOrEqual(22)
  })
  it('every goal has something on the first two days', () => {
    for (const g of GOALS) expect([a, b].some((p) => p.items.some((i) => g.way.includes(i.track))), g.id).toBe(true)
  })
  it('nothing but the floor, for as long as somebody likes', () => {
    for (const { plan: p } of beginner.plans) expect(p.needs).toEqual([])
  })
  it('nothing rests on the neck, and nothing is done for strength but three points in the pause of the feet, before the ladders ask for it', () => {
    for (const { plan: p } of beginner.plans) for (const i of p.items) { if (i.ex.id !== 'airpoint') expect(i.ex.why, i.ex.id).toBeUndefined(); expect(i.ex.care, i.ex.id).toBeFalsy() }
  })
})

describe('the order inside a session', () => {
  const all = [beginner, climber, mixed, bender].flatMap((x) => x.plans.map((p) => p.plan))
  const order: Record<string, string[]> = {
    A: ['fold', 'hipflex', 'half', 'front', 'round', 'lying', 'hips', 'knot', 'shoulders', 'back', 'stand', 'instep'],
    // bent knees, straight knees, the split; the front of the hips once more for the other one; then the round back, which every leg behind it hangs on, one leg, both legs. The feet close every day
    B: ['frog', 'straddle', 'middle', 'hipflex', 'round', 'lying', 'twist', 'hips', 'knot', 'instep'],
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
      for (const x of ['chinlift', 'wrists']) expect(p.items.filter((i) => i.ex.id === x).length).toBeLessThanOrEqual(1)
    }
    expect(met).toBeGreaterThan(400)
  })
  it('a raised split never comes cold: a long flat one first', () => {
    let met = 0
    for (const p of all) for (const [t, flats] of [['front', ['splitlow', 'split']], ['middle', ['middlelow', 'middle']]] as const) {
      const x = of(p, t)
      const raised = x.filter((i) => /over/.test(i.ex.id))
      if (!raised.length) continue
      met++
      expect(flats).toContain(x[0].ex.id)
      expect(x[0].seconds).toBeGreaterThanOrEqual(60)
      // no flat one to end with any more: the floor stops the stretch there, and no source asks for it. Its time went to what is still open
      expect(x.at(-1)!.ex.id).toMatch(/over/)
    }
    expect(met).toBeGreaterThan(100)
  })
  it('whoever adds backbends: shoulders open before the back bends, and the back bends before anything stands on it', () => {
    for (const { plan: p } of mine(bender.plans, 'A')) {
      const pos = (x: string) => p.items.findIndex((i) => i.track === x)
      expect(pos('shoulders')).toBeGreaterThan(0)
      expect(pos('back')).toBeGreaterThan(pos('shoulders'))
      if (pos('stand') >= 0) expect(pos('back')).toBeLessThan(pos('stand'))
    }
  })
})

describe('the dose', () => {
  const A = mine(beginner.plans, 'A').map((p) => p.plan), B = mine(beginner.plans, 'B').map((p) => p.plan)
  // seventh version: the old beginning was two goes at the split and one of everything for two weeks. Three goes from the first day on, and what grows is how long they
  // stay: 45, 60, 75, 90 seconds in the front split, 60, 75, 90 in the middle split. The blocks are shorter, too: three sessions of a kind and seven, before seven and seven
  it('sessions 1-3 of a kind: three goes at the split, two at what opens it, two of the feet, the rest once', () => {
    for (const p of A.slice(0, 3)) expect(['fold', 'hipflex', 'half', 'front', 'round', 'lying', 'hips', 'instep'].map((x) => all_(p, x))).toEqual([[60], [60, 60], [45], [45, 45, 45], [60], [60], [60], [60, 60]])
    for (const p of B.slice(0, 3)) expect(['frog', 'straddle', 'middle', 'round', 'lying', 'hips', 'instep'].map((x) => sets(p, x))).toEqual([[60, 60], [60], [60, 60, 60], [60, 60], [60], [60], [60, 60]])
  })
  it('sessions 4-10: longer splits, a third set for the front of the hips, a second one lying and for the leg', () => {
    for (const p of A.slice(3, 10)) expect(['fold', 'hipflex', 'half', 'front', 'round', 'lying', 'hips', 'instep'].map((x) => all_(p, x))).toEqual([[60], [60, 60, 60], [60], [60, 60, 60], [60], [60, 60], [60], [60, 60]])
    for (const p of B.slice(3, 10)) expect(['frog', 'straddle', 'middle', 'round', 'lying', 'hips', 'instep'].map((x) => sets(p, x))).toEqual([[60, 60], [60], [75, 75, 75], [60, 60], [60], [60, 60], [60, 60]])
  })
  it('from 11 on the middle split and the round back for 90 seconds, the front split for 75 and from 15 on for 90, three times', () => {
    // a hold of 90 seconds has a second press. In between there is one step with more time and still one press, and what opens the hip keeps its third set until then
    for (const p of A.slice(10, 14)) expect(['fold', 'hipflex', 'half', 'front', 'round'].map((x) => all_(p, x))).toEqual([[60], [60, 60, 60], [60], [75, 75, 75], [90]])
    for (const p of A.slice(14)) expect(['fold', 'hipflex', 'half', 'front', 'round'].map((x) => all_(p, x))).toEqual([[60], [60, 60], [60], [90, 90, 90], [90]])
    const pushes = A.map((p) => of(p, 'front').filter((i) => i.side !== 1).map((i) => presses(i).length))
    expect(pushes.slice(10, 14)).toEqual(pushes.slice(10, 14).map(() => [0, 1, 1]))
    expect(pushes.slice(14)).toEqual(pushes.slice(14).map(() => [0, 2, 2]))
    for (const p of B.slice(10)) expect(['frog', 'straddle', 'middle', 'round', 'hips'].map((x) => sets(p, x))).toEqual([[60, 60], [60], [90, 90, 90], [90, 90], [60, 60]])
  })
  it('the longest holds wait for four sessions that went well, and a sore one in between takes nothing back', () => {
    // the eleventh middle split day would bring them; one of the four before was too much, so it is the twelfth
    const bad = simulate({ count: 60, yes: never, sore: (i) => i === 17 })
    const days = mine(bad.plans, 'B').map((p) => sets(p.plan, 'middle')[0])
    expect(days[10]).toBe(75)
    expect(days.slice(11)).toEqual(days.slice(11).map(() => 90))
    const eased = simulate({ count: 60, yes: never, eased: (i) => (i === 19 ? ['frog'] : []) })
    expect(mine(eased.plans, 'B').map((p) => sets(p.plan, 'middle')[0]).slice(10, 15)).toEqual([75, 90, 90, 90, 90])
    // the front split has two steps left, and each of them waits for four good ones
    const front = mine(simulate({ count: 60, yes: never, sore: (i) => i === 16 }).plans, 'A').map((p) => sets(p.plan, 'front')[0])
    expect(front.slice(10, 19)).toEqual([60, 75, 75, 75, 75, 90, 90, 90, 90])
  })
  it('the feet come last on every single day, close to two minutes of pointing for each, whatever else gets longer', () => {
    for (const { plan: p } of [...beginner.plans, ...climber.plans, ...mixed.plans, ...bender.plans]) {
      const time = of(p, 'instep').filter((i) => i.ex.works.instep).reduce((s, i) => s + i.seconds, 0)
      expect(p.items.at(-1)!.track).toBe('instep')
      expect(time).toBeGreaterThanOrEqual(105)
      expect(time).toBeLessThanOrEqual(120)
    }
  })
  it('the arch lifts while a foot stands on the floor anyway: twice for ten seconds in the first hold, or once after the press', () => {
    let met = 0
    for (const { plan: p } of [...beginner.plans, ...climber.plans]) p.items.forEach((i, n) => {
      const first = !!i.ex.arch && !p.items.slice(0, n).some((x) => x.ex.id === i.ex.id && x.side === i.side)
      const pushed = presses(i).length > 0
      expect(lifts(i).map((b) => b.at), i.ex.id).toEqual(first ? (pushed ? [42] : [27, 42]) : [])
      if (first) { met++; expect(i.beats.filter((b) => b.text === i.ex.arch![1] && b.at > 30).map((b) => b.at)).toEqual(pushed ? [52] : [37, 52]) }
    })
    expect(met).toBeGreaterThan(200)
    // not with a foot that hurts
    const s = hurts(beginner.plans[39].state, 'foot', day(40))
    expect(plan(s, at(day(40))).items.some((i) => lifts(i).length)).toBe(false)
  })
  it('minutes a week and side: more than ten for everything the four goals hang on, from the first week on', () => {
    const enough = (w: ReturnType<typeof weekly>, when: string) => { for (const m of ['ham', 'add', 'hipflex', 'hip', 'round', 'instep'] as const) expect(w[m], `${m} ${when}`).toBeGreaterThanOrEqual(10) }
    enough(weekly(beginner.plans.filter((p) => p.day < 14).map((p) => p.plan), 2), 'weeks 1-2')
    enough(weekly(beginner.plans.filter((p) => p.day >= 21 && p.day < 35).map((p) => p.plan), 2), 'weeks 4-5')
    for (const x of [climber, mixed]) for (const from of [42, 84, 126, 182, 273, 364, 546, 728]) {
      const w = weekly(x.plans.filter((p) => p.day >= from && p.day < from + 42).map((p) => p.plan), 6)
      enough(w, `from day ${from}`)
      expect(w.round, `round from day ${from}`).toBeGreaterThanOrEqual(20)
    }
  })
  it('still works with five days a week', () => {
    const { plans } = simulate({ count: 84, place: 'anywhere', yes: never, days: (i) => i % 7 < 5 })
    const w = weekly(plans.filter((p) => p.day >= 63).map((p) => p.plan), 3)
    for (const m of ['ham', 'add', 'hipflex'] as const) expect(w[m], m).toBeGreaterThanOrEqual(9)
  })
})

describe('the length', () => {
  it('half an hour at most on the floor for a beginner, getting into position included, the first week shorter', () => {
    for (const p of beginner.plans.slice(0, 6)) expect(p.plan.minutes, `day ${p.day}`).toBeLessThanOrEqual(26)
    for (const p of beginner.plans) expect(p.plan.minutes, `day ${p.day}`).toBeLessThanOrEqual(p.plan.session.id === 'A' ? 33 : 27)
  })
  it('whoever trains, however the questions are answered', () => {
    const answers: ((q: Question, i: number) => boolean)[] = [(_, i) => i % 2 === 0, (_, i) => i % 5 === 0, (q) => !['front', 'middle'].includes(q.track), (q) => ['front', 'middle'].includes(q.track), (q) => q.kind !== 'choice']
    const all = [beginner, climber, mixed, ...answers.flatMap((yes) => [simulate({ count: 700, yes }), simulate({ count: 300, yes, place: 'anywhere' })])]
    for (const { plans } of all) {
      for (const p of plans) expect(p.plan.minutes, `day ${p.day}`).toBeLessThanOrEqual(MOST[p.plan.session.hero])
      expect(Math.min(...plans.map((p) => p.plan.minutes))).toBeGreaterThanOrEqual(15)
    }
    // who adds backbends pays for them: they come on top, and what helps gives way first
    expect(Math.max(...bender.plans.map((p) => p.plan.minutes))).toBeLessThanOrEqual(40)
  })
  it('the short version takes 4 to 7 minutes on every step, needs nothing, warms up first, and is never deeper than the floor', () => {
    for (const { state, day: d } of climber.plans.filter((_, i) => i % 3 === 0)) {
      const p = plan(state, at(day(d + 1)), true)
      const s = p.items.reduce((t, i) => t + i.ready + i.seconds, 0)
      expect(s, `${p.session.id} ${ids(p)}`).toBeLessThanOrEqual((p.session.id === 'A' ? 7 : 6) * 60)
      // both the back of the leg and the front of the hip before a front split, the inner thighs before a middle split
      expect(ids(p).slice(0, ids(p).findIndex((x) => /^(split|middle)/.test(x)))).toEqual(p.session.id === 'A' ? ['jackknife', 'lungelong'] : ['frog'])
      expect(s).toBeGreaterThanOrEqual(3.5 * 60)
      expect(p.needs).toEqual([])
      for (const i of p.items) {
        expect(['jackknife', 'lungelong', 'splitfloor', 'splitmid', 'splithalf', 'splitlow', 'frog', 'middlefloor', 'middlemid', 'middlehalf', 'middlelow', 'roundsit', 'tortoisebent']).toContain(i.ex.id)
        expect(presses(i)).toEqual([])
        if (i.set === 0 && !i.ex.tempo) expect(i.move).toBe(20)
      }
    }
  })
  it('no split comes first, on no day: what it pulls at had at least 45 seconds before, a leg behind the back at least 30', () => {
    const warm = (p: Plan, track: string, m: Muscle) => { const n = p.items.findIndex((i) => i.track === track); return n < 0 ? 99 : p.items.slice(0, n).filter((i) => i.side !== 1).reduce((s, i) => s + (i.ex.works[m] ?? 0) * i.seconds, 0) }
    for (const { state, day: d } of [...beginner.plans, ...climber.plans].filter((_, i) => i % 4 === 0)) for (const add of [1, 2]) for (const s of [state, { ...state, sore: day(d + add) }, ...SPOTS.map((x) => hurts(state, x.id, day(d + add)))]) {
      const p = plan(add === 1 ? s : { ...s, log: s.log.slice(0, -1) }, at(day(d + add))), say = `${p.session.id} day ${d} ${s.hurt?.spot ?? 'fine'}: ${ids(p)}`
      if (!s.hurt) { expect(warm(p, 'front', 'ham'), say).toBeGreaterThanOrEqual(45); expect(warm(p, 'front', 'hipflex'), say).toBeGreaterThanOrEqual(45); expect(warm(p, 'middle', 'add'), say).toBeGreaterThanOrEqual(45); expect(warm(p, 'knot', 'hip'), say).toBeGreaterThanOrEqual(30) }
      // something hurts: an easy stretch may stand in for the split, a split itself still never comes first
      else expect(p.items[0]?.ex.id ?? '', say).not.toMatch(/^(split|middle|machine|over)/)
    }
  })
  it('right after getting up, too: 45 seconds a leg before the front split', () => {
    for (const { plan: p } of simulate({ count: 500, hour: 7, yes: (_, i) => i % 3 === 2 }).plans) {
      const n = p.items.findIndex((i) => i.track === p.session.hero), m = p.session.id === 'A' ? 'ham' : 'add'
      expect(p.items.slice(0, n).filter((i) => i.side !== 1).reduce((s, i) => s + (i.ex.works[m] ?? 0) * i.seconds, 0), `${p.session.id}: ${ids(p)}`).toBeGreaterThanOrEqual(45)
    }
  })
  it('the short version shows the step before the current one, and has the round back in it', () => {
    const s = setLevel(beginner.plans[40].state, 'front', 2)
    const p = plan({ ...s, log: s.log.slice(0, -1) }, at(day(41)), true)
    expect(p.session.id).toBe('A')
    expect(ids(p)).toEqual(['jackknife', 'lungelong', 'splitmid', 'roundsit'])
    expect(sets(p, 'front')).toEqual([60])
    // the full session holds it for 45 in the first days
    expect(sets(plan(beginner.plans[1].state, at(day(2)), true), 'front')).toEqual([45])
  })
})

describe('inside a hold', () => {
  it('no presses in the first three sessions of a kind; then from the second set on, or in the only one there is, and never on the first day of a new picture', () => {
    // three in place of seven: they are at half strength, and the position is known by then
    for (const p of [...beginner.plans, ...climber.plans]) {
      const early = p.plan.items.some((i) => presses(i).length) && mine(beginner.plans.includes(p) ? beginner.plans : climber.plans, p.plan.session.id).indexOf(p) < 3
      expect(early, `day ${p.day}`).toBe(false)
      for (const i of p.plan.items) if (presses(i).length) {
        expect(i.set || (p.plan.items.filter((x) => x.track === i.track && x.side === i.side).length === 1 ? 1 : 0), i.ex.id).toBeGreaterThan(0)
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
    const no = new Set(['instep', 'back', 'stand', 'round', 'lying', 'knot'])
    for (const { plan: p } of [...climber.plans, ...mixed.plans]) for (const i of p.items) if (presses(i).length) {
      expect(no.has(i.track), i.ex.id).toBe(false)
      expect(TRACKS[i.track].levels.find((l) => l.ex === i.ex.id)?.rest, i.ex.id).toBeUndefined()
      expect(i.ex.care || i.ex.still || i.ex.tempo, i.ex.id).toBeFalsy()
    }
  })
  it('the long lunge, and the half split after it, come right before the split on every front split day, with a press once the presses are there', () => {
    const { plans } = simulate({ count: 60, yes: (q) => q.track === 'hipflex', place: 'anywhere' }), days = mine(plans, 'A').slice(1)
    for (const { plan: p } of days) { const n = p.items.findIndex((i) => i.track === 'front'); expect([p.items[n - 3], p.items[n - 1]].map((i) => i.ex.id)).toEqual(['lungelong', 'halfsplit']) }
    const pushed = days.filter(({ plan: p }) => p.items.some((i) => i.ex.id === 'lungelong' && presses(i).length))
    expect(pushed.length).toBeGreaterThan(15)
    for (const { plan: p } of pushed) expect(presses(p.items.find((i) => i.ex.id === 'lungelong' && presses(i).length)!)[0].text).toBe('Pull your back knee forward')
  })
  it('60 seconds: one press after 20. 90 seconds: two. Where more than half a minute is left after the last one, once more a little deeper', () => {
    let met = 0
    for (const { plan: p } of [...beginner.plans, ...climber.plans]) for (const i of p.items) if (presses(i).length) {
      met++
      const arch = i.beats.filter((b) => i.ex.arch?.includes(b.text) && b.at > 40)
      const own = i.beats.filter((b) => !arch.includes(b) && b.sound !== 'deeper'), square = i.beats.find((b) => b.text === SQUARED), times = own.map((b) => [b.sound, b.at]), last = own.at(-1)!.at, more = i.beats.filter((b) => b.sound === 'deeper' && !CHECKS.includes(b.text)), low = i.beats.find((b) => b.text === HOWLOW || b.text === CLOSE)
      // a fist off the floor is where the middle split gets its presses: at first one in a hold
      expect(times).toEqual(i.seconds >= 90 && !(i.ex.id === 'middlelow' && times.length === 2) ? [['press', 20], ['release', 30], ['press', 50], ['release', 60]] : [['press', 20], ['release', 30]])
      expect(i.seconds - last).toBeGreaterThanOrEqual(30)
      expect(more.map((b) => b.at), `${i.ex.id} ${i.seconds}`).toEqual(!arch.length && (!i.ex.still || i.ex.deeper) && last + 25 <= i.seconds - (low ? 30 : 20) && !(square && Math.abs(square.at - last - 25) <= 9) ? [last + 25] : [])
      expect(own[0].text).toBe(i.ex.press![0])
      expect(own[1].text).toBe(i.ex.press![1])
    }
    expect(met).toBeGreaterThan(300)
  })
  it('low down in the middle split the presses come one by one: none on the first day, one in a hold for four sessions, then two', () => {
    const low = simulate({ count: 90, yes: (q) => q.track === 'middle' && q.now !== 'middlelow', place: 'anywhere' })
    const days = mine(low.plans, 'B').map((p) => of(p.plan, 'middle')).filter((x) => x[0].ex.id === 'middlelow').map((x) => x.map((i) => presses(i).length))
    expect(days.length).toBeGreaterThan(8)
    expect(days.slice(0, 5)).toEqual([[0, 0, 0], [0, 1, 1], [0, 1, 1], [0, 1, 1], [0, 1, 1]])
    expect(days.slice(5)).toEqual(days.slice(5).map(() => [0, 2, 2]))
  })
  it('the closed bridge begins with one go, and never has more than two: the minutes belong to the four goals', () => {
    const { plans } = simulate({ count: 200, start: setLevel(fresh(), 'back', 0, START), yes: (q) => q.now !== 'bridgeclose' })
    const days = mine(plans, 'A').map((p) => of(p.plan, 'back').filter((i) => i.ex.id === 'bridgeclose' && !i.prep).length).filter(Boolean)
    expect(days.slice(0, 3)).toEqual([1, 1, 1])
    expect(Math.max(...days)).toBeLessThanOrEqual(2)
  })
  it('a plain hold goes a little deeper every half minute, but never where one has to be still', () => {
    for (const { plan: p } of [...beginner.plans, ...climber.plans]) for (const i of p.items) if (!presses(i).length) {
      // while the feet move nothing else does
      if (i.ex.back) { expect(i.beats.map((b) => b.sound).join(' ')).toMatch(/^(press release ?)+$/); continue }
      const all = i.ex.tempo || (i.ex.still && !i.ex.deeper) ? [] : [30, 60, 90].filter((x) => x <= i.seconds - (i.beats.some((b) => [HOWLOW, LOOKLOW, CLOSE].includes(b.text)) ? 30 : 20)).filter((x) => !i.beats.some((b) => b.text === SQUARED && Math.abs(b.at - x) <= 9))
      const plain = i.beats.filter((b) => !i.ex.arch?.includes(b.text) && !CHECKS.includes(b.text))
      expect(plain.map((b) => b.at), i.ex.id).toEqual(i.feet || lifts(i).length ? all.filter((x) => x > 32) : all)
      for (const b of plain) expect(b.text).toBe(i.ex.deeper ?? DEEPER)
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
    const early = simulate({ count: 70, yes: () => false, start: setLevel(fresh(), 'straddle', 1), place: 'anywhere' })
    for (const p of [...early.plans, ...climber.plans]) for (const i of wide(p.plan)) {
      expect(!!i.feet, `${i.ex.id} set ${i.set}`).toBe(i.set === 0)
      if (!i.feet) continue
      expect(i.feet).toEqual(p.day < 60 ? { tempo: 8, stay: 3 } : { tempo: 4, stay: 0 })
      expect(i.move).toBe(32)
      expect(i.seconds).toBe(60)
      pace.add(`${p.day < 60}`)
    }
    expect(pace.size).toBe(2)
    // and in the evening in bed
    const base = setLevel(beginner.plans[40].state, 'straddle', 1)
    const on = (s: State) => wide(plan(s, at(day(41))))
    expect(on({ ...base, bed: day(41) })).toMatchObject([{ ex: { id: 'straddle' }, move: 32, feet: { tempo: 8 } }])
  })
  it('not when a foot hurts: then it starts like everything else', () => {
    const s = hurts(setLevel(beginner.plans[40].state, 'straddle', 1), 'foot', day(40))
    const wide = plan(s, at(day(41))).items.filter((i) => i.ex.id === 'straddle')
    expect(wide).toMatchObject([{ move: 15 }])
    expect(wide.every((i) => !i.feet)).toBe(true)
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
  it('time to get into position before every clock: the most before what is risky or has to be fetched, and enough where one gets in slowly', () => {
    // nothing waits for a tap any more: whoever needs longer stops the clock
    const met = new Set<string>()
    for (const { plan: p } of climber.plans) p.items.forEach((i, n) => {
      const same = p.items[n - 1]?.ex.id === i.ex.id
      if (!met.has(i.ex.id)) expect(i.fresh, i.ex.id).toBe(true)
      const get = i.ex.care || i.ex.kit || (i.ex.need && i.ex.need !== 'wall')
      const slow = /^(split|oversplit|middle|lb|knot|plough|kneesears|tortoiseclasp|foottoface|legtoshoulder)/.test(i.ex.id), least = i.ex.id === 'airpoint' && !i.fresh ? 10 : same || p.items[n - 1]?.ex.id === 'airpoint' ? (slow ? 20 : 15) : i.fresh ? (get ? 45 : 30) : i.ex.care || !n || slow ? 30 : 20
      expect(i.ready, `${i.ex.id} ${n}`).toBeGreaterThanOrEqual(least)
      // off the machine onto the towels: they have to be laid under both legs first
      const lays = i.ex.need === 'lift' && !p.items.slice(0, n).some((x) => x.ex.need === 'lift' && x.slot === i.slot)
      if (lays) expect(i.ready, `${i.ex.id} ${n}`).toBe(75)
      else expect(i.ready, `${i.ex.id} ${n}`).toBeLessThanOrEqual(45)
      met.add(i.ex.id)
    })
  })
  it('more or less time to get into position: the longer one never makes a stretch give way, the shorter one leaves room for more', () => {
    const with_ = (pace: Pace) => simulate({ count: 260, place: 'anywhere', start: { ...fresh(), pace } }).plans
    const what = (p: Did) => p.plan.items.map((i) => `${i.ex.id} ${i.side} ${i.set} ${i.seconds}`), long = with_('long'), short = with_('short')
    climber.plans.slice(0, 260).forEach((p, n) => {
      expect(what(long[n]).length, `long ${n}`).toBeGreaterThanOrEqual(what(p).length)
      expect(what(short[n]).length, `short ${n}`).toBeGreaterThanOrEqual(what(p).length)
      expect(long[n].plan.minutes).toBeLessThanOrEqual(MOST[long[n].plan.session.hero] + 5)
    })
    expect(long[0].plan.items[0].ready).toBeGreaterThan(climber.plans[0].plan.items[0].ready)
    expect(short[0].plan.items[0].ready).toBeLessThan(climber.plans[0].plan.items[0].ready)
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
  /** the longest wait for a ladder, in sessions, from the first time it was there */
  const wait = (x: Did[], ...tracks: string[]) => { let last = -1, most = 0; x.forEach((p, k) => { if (tracks.some((t) => of(p.plan, t).length)) { if (last >= 0) most = Math.max(most, k - last); last = k } }); return last < 0 ? Infinity : Math.max(most, x.length - 1 - last) }
  const dice = (seed: number) => { let n = seed; return () => (n = (n * 16807) % 2147483647) / 2147483647 }
  // the frog, the fold and the single leg make room later on
  const ALL = [['front'], ['hipflex'], ['round', 'lying'], ['instep'], ['straddle'], ['middle'], ['knot']]
  it('every second session short: no goal is left out, and the deep ones come, too', () => {
    const { plans, state } = simulate({ count: 500, short: (i) => i % 2 === 1 })
    for (const t of ALL) expect(wait(plans.slice(20), ...t), t[0]).toBeLessThanOrEqual(4)
    expect(levelOf(state, 'hips')).toBe(TRACKS.hips.levels.length - 1)
    expect(plans.filter((p) => ids(p.plan).includes('lbback')).length).toBeGreaterThan(10)
  })
  it('every second evening in bed: the split days still take turns', () => {
    const { plans, state } = simulate({ count: 500, bed: (i) => i % 2 === 1 })
    for (const t of ALL) expect(wait(plans.slice(20), ...t), t[0]).toBeLessThanOrEqual(4)
    expect(levelOf(state, 'middle')).toBe(TRACKS.middle.levels.length - 1)
    // whenever it is not the bed, the legs go up
    const high = mine(plans.slice(-120), 'A').filter((p) => p.plan.place !== 'bed')
    expect(high.length).toBeGreaterThan(20)
    for (const p of high) expect(ids(p.plan)).toContain('oversplitboth')
  })
  it('mornings and evenings in turns: the legs behind the back come in the evenings', () => {
    const { plans } = simulate({ count: 400, hour: (i) => (i % 2 ? 7 : 20) })
    expect(wait(plans.slice(20), 'knot')).toBeLessThanOrEqual(4)
  })
  it.each([1, 2, 3, 4, 5])('short, in bed or early by chance (%i): nothing waits for weeks', (seed) => {
    const a = dice(seed * 7919), short = Array.from({ length: 400 }, () => a() < 0.4), bed = Array.from({ length: 400 }, () => a() < 0.25), hour = Array.from({ length: 400 }, () => (a() < 0.3 ? 7 : 20))
    const { plans } = simulate({ count: 400, short: (i) => short[i], bed: (i) => bed[i], hour: (i) => hour[i] })
    for (const t of ALL) expect(wait(plans.slice(20), ...t), t[0]).toBeLessThanOrEqual(21)
    expect(Math.abs(mine(plans, 'A').length - mine(plans, 'B').length)).toBeLessThan(60)
  })
  it.each([2, 3, 4, 5, 6, 7, 8, 9])('time for a whole one only every %i. day: both days come whole, about as often', (every) => {
    const whole = simulate({ count: 336, place: 'home', short: (i) => i % every !== 0 }).plans.filter((p) => !p.plan.short), n = (id: string) => mine(whole, id).length
    expect(n('A') + n('B')).toBeGreaterThan(30)
    expect(Math.abs(n('A') - n('B')), `${n('A')} ${n('B')}`).toBeLessThanOrEqual(6)
  })
  it('a short one comes again whole, once or twice in turns, but not for ever', () => {
    const log = (...x: [string, object?][]): State => ({ ...fresh(), log: x.map(([s, o], n) => ({ d: day(n), s, m: 20, ...o })) }), short = { short: true }
    expect(nextSession(log(['A'], ['B', short])).id).toBe('B')
    expect(nextSession(log(['A'], ['B', short], ['B', short])).id).toBe('B')
    expect(nextSession(log(['A'], ['B', short], ['B', short], ['B', short])).id).toBe('A')
    expect(nextSession(log(['B'], ['A'], ['B', short], ['B', short])).id).toBe('A')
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
  it('the split is asked about after its third session and then every second one, and one yes moves it on', () => {
    const asked = mine(beginner.plans, 'A').map((p, n) => (askedIn(p, 'front') ? n + 1 : 0)).filter(Boolean)
    expect(asked.slice(0, 5)).toEqual([3, 5, 7, 9, 11])
    const s = beginner.plans[3].state, p = plan(s, at(day(4))), q = about(p, 'front')!
    expect(q).toMatchObject({ kind: 'next', track: 'front', now: 'splitfloor', next: 'splitmid' })
    expect(finish(s, p, new Set(['front']), at(day(4)), { answers: [{ q, yes: true }] }).tracks.front).toEqual({ lv: 1, n: 0, since: day(4) })
    expect(finish(s, p, new Set(['front']), at(day(4)), { answers: [{ q, yes: false }] }).tracks.front).toMatchObject({ lv: 0, n: 3, no: 1, ask: 5 })
  })
  it('the other ladders are asked about from the third time on, the one that has waited longest first, and one yes is enough', () => {
    // the third time in place of the fourth: what is easy should be over within two weeks, and the sign decides, not the count
    const s = beginner.plans[13].state
    const q: Question = { kind: 'next', track: 'fold', now: 'jackknife', next: 'pikefold', ready: '' }
    expect(reply(s, q, true, day(14)).tracks.fold.lv).toBe(1)
    const first = (t: string) => beginner.plans.find((p) => askedIn(p, t))
    for (const t of ['fold', 'straddle', 'round', 'lying', 'hips', 'instep']) {
      expect(first(t)!.state.tracks[t].n, t).toBeGreaterThanOrEqual(3)
      // and nobody waits: every one of them was asked about in the first two weeks
      expect(first(t)!.day, t).toBeLessThan(14)
    }
  })
  it('"not yet" on some ladders does not keep the others waiting', () => {
    const stuck = ['front', 'middle', 'instep', 'straddle']
    const { state, plans } = simulate({ count: 365, place: 'anywhere', yes: (q) => !stuck.includes(q.track) })
    const asked = new Set(plans.flatMap((p) => p.answers.map((a) => a.q.track)))
    for (const t of stuck) { expect(asked, t).toContain(t); expect(state.tracks[t].lv, t).toBe(0) }
    expect(Object.values(TRACKS).filter((t) => t.levels.length > 1 && !stuck.includes(t.id) && joins(state, t.id) && open(state, t.id, 1) && levelOf(state, t.id) === 0).map((t) => t.id)).toEqual([])
  })
  it('someone who always says yes gets to the end of every ladder', () => {
    for (const t of Object.values(TRACKS)) expect(levelOf((t.extra ? bender : climber).state, t.id), t.id).toBe(t.levels.length - 1)
  })
  it('drop-backs come only for somebody who says yes to them; the way to the head stays open', () => {
    const { plans, state } = simulate({ count: 500, yes: (q) => q.kind !== 'choice', start: added })
    const met = new Set(plans.flatMap((p) => ids(p.plan)))
    expect(met.has('dropback') || met.has('standup')).toBe(false)
    expect(met).toContain('scorpion')
    expect(state.told).toEqual(['no:back'])
    // asked once, not every week
    expect(plans.flatMap((p) => p.answers).filter((a) => a.q.kind === 'choice').map((a) => a.q.track)).toEqual(['back'])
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
    const base = setLevel(beginner.plans[27].state, 'fold', 1)
    const { plans } = simulate({ count: 6, start: { ...base, log: base.log.map((e, n) => ({ ...e, d: addDays(START, n - base.log.length) })) }, eased: () => ['fold'], yes: () => true })
    expect(plans.flatMap((p) => p.answers).filter((a) => a.q.kind === 'back')).toHaveLength(0)
    const now = plans.at(-1)!.state
    const p = plan(now, at(day(6)))
    const x = p.session.id === 'A' ? p : plan(finish(now, p, new Set(['middle']), at(day(6))), at(day(7)))
    const q = about(x, 'fold')!
    expect(q).toMatchObject({ kind: 'back', track: 'fold', now: 'pikefold', next: 'jackknife' })
    expect(reply(now, q, true, day(7)).tracks.fold.lv).toBe(0)
    // who stays is left alone until it was made easier three times more
    const stay = reply(now, q, false, day(7))
    expect(stay.tracks.fold).toMatchObject({ lv: 1, kept: day(7) })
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
    for (const g of GOALS) expect(g.way.some((x) => trains(s, x)), g.id).toBe(true)
    // both legs wait until one goes down the back
    expect(trains(s, 'knot')).toBe(false)
    expect(TRACKS.knot.levels[0].needs).toEqual([['hips', picture('hips', 'lbback')]])
    for (const id of EXTRA) {
      expect(trains(s, id), id).toBe(false)
      const picked = setLevel(s, id, 0)
      expect(trains(picked, id), id).toBe(true)
      // it comes with the next session of its kind
      const due = SESSIONS.find((x) => x.slots.some((y) => y.track === id))!.id
      expect(of(plan({ ...picked, log: nextSession(s).id === due ? s.log : s.log.slice(0, -1) }, at(day(10))), id).filter((i) => !i.prep).length, id).toBeGreaterThan(0)
      expect(trains(takeOut(picked, id), id), id).toBe(false)
    }
    // one that is in by itself stays in
    expect(takeOut(s, 'front')).toBe(s)
  })
  it('backbends never come by themselves, and what serves a goal is never one of them', () => {
    for (const x of [beginner, climber, mixed]) for (const { plan: p, state } of x.plans) {
      for (const i of p.items) expect(EXTRA).not.toContain(i.track)
      for (const id of EXTRA) expect(state.tracks[id]).toBeUndefined()
    }
    for (const g of GOALS) for (const x of [...g.way, ...g.help]) expect(EXTRA).not.toContain(x)
    // the chest stand starts on the floor, chin and chest down, and the neck gets ready from the first day
    expect(TRACKS.stand.levels[0]).toMatchObject({ ex: 'puppychin', prep: 'chinlift' })
  })
  it('the forearm stand is no stretch: it comes only for the picture that needs it, and the chest stand stays in between', () => {
    expect(TRACKS.stand.levels.map((l) => l.ex)).toEqual(['puppychin', 'cheststandwall', 'cheststand', 'cheststandfloor', 'forearmstand', 'forearmscorpion'])
    const last = bender.plans.filter((p) => p.plan.session.id === 'A' && levelOf(p.state, 'stand') === 5).slice(-12).map((p) => ids(p.plan))
    expect(last).toHaveLength(12)
    // four days: on two of them the lying fold has the neck, on one the chest stand, on one the forearms
    for (let k = 0; k + 4 <= last.length; k++) for (const [id, n] of [['kneesears', 2], ['cheststandfloor', 1], ['forearmscorpion', 1]] as const) expect(last.slice(k, k + 4).filter((x) => x.includes(id)).length, id).toBe(n)
  })
  it('how far a goal is: pictures reached of all pictures', () => {
    expect(wayOf(fresh(), 'front')).toEqual([0, TRACKS.front.levels.length])
    expect(wayOf(beginner.plans[0].state, 'front')).toEqual([1, TRACKS.front.levels.length])
    expect(wayOf(climber.state, 'middle')).toEqual([TRACKS.middle.levels.length, TRACKS.middle.levels.length])
    for (const g of GOALS) { const [a, b] = wayOf(climber.state, g.id); expect(a, g.id).toBe(b) }
  })
})

describe('the deep end', () => {
  const all = climber.plans
  it('what rests on the neck never lasts long in one session, and the hips over the head never come with a chest stand', () => {
    const both = ['lbh2', 'knot'], ends = { legs: ['lbhlying', 'lbback', ...both], lying: ['ploughbed', 'kneesears'], stand: ['cheststandwall', 'cheststand', 'cheststandfloor'] }
    const has = (p: Did, list: string[]) => p.plan.items.some((i) => !i.prep && list.includes(i.ex.id))
    for (const [id, list] of Object.entries(ends)) expect(bender.plans.filter((p) => has(p, list)).length, id).toBeGreaterThan(5)
    for (const x of [climber, mixed, bender]) for (const p of x.plans) {
      expect(has(p, ends.lying) && has(p, ends.stand), `day ${p.day}`).toBe(false)
      expect(p.plan.items.filter((i) => ['lbhlying', 'lbh2', ...ends.lying, ...ends.stand].includes(i.ex.id)).reduce((s, i) => s + i.seconds, 0)).toBeLessThanOrEqual(270)
      // right before both legs each one goes alone, for seconds
      p.plan.items.forEach((i, n) => { if (i.prep && i.ex.id === 'lbback') { expect(i.seconds).toBeLessThanOrEqual(20); expect(p.plan.items.slice(n).some((k) => both.includes(k.ex.id))).toBe(true) } })
    }
  })
  it('once the knot closes it comes on both days, with the round back right before it', () => {
    const late = all.filter((p) => levelOf(p.state, 'knot') === 2).slice(2)
    expect(late.length).toBeGreaterThan(100)
    for (const { plan: p } of late) {
      expect(sets(p, 'knot').length, ids(p).join(' ')).toBeGreaterThanOrEqual(3)
      const n = p.items.findIndex((i) => i.track === 'knot')
      expect(p.items[n - 1].track).toBe('lying')
      // the arms under the knees open the hips, too: no leg goes behind cold
      expect(ids(p)).toContain(p.session.id === 'A' ? 'tortoisebent' : 'tortoiseclasp')
    }
  })
  it('before the knot half of it, both ways round, in the place of two holds behind the head: no more seconds behind the head than before', () => {
    const sec = (p: Did, ex: string) => p.plan.items.filter((i) => i.ex.id === ex && !i.prep).reduce((s, i) => s + i.seconds, 0)
    const on = (lv: number) => mine(all, 'B').filter((p, k, x) => k && levelOf(x[k - 1].state, 'knot') === lv && sec(p, lv ? 'halfknot' : 'lbh2'))
    const half = on(1); expect(half.length).toBeGreaterThanOrEqual(3)
    for (const p of half) {
      const x = p.plan.items.filter((i) => i.track === 'knot'); expect(x.map((i) => [i.ex.id, i.side]), `day ${p.day}`).toEqual([['lbh2', undefined], ['halfknot', 0], ['halfknot', 1], ['halfknot', 0], ['halfknot', 1]])
      for (const i of x.slice(1)) expect(i.seconds).toBeLessThanOrEqual(20)
      expect(sec(p, 'lbh2') + sec(p, 'halfknot')).toBeLessThanOrEqual(110)
      expect(p.plan.session.id).toBe('B')
    }
  })
  it('the legs go up before the split is quite flat, and from then on every time: first on top of two long flat holds, then in their place', () => {
    const A = mine(all, 'A'), B = mine(all, 'B'), step = (k: number, x: Did[], id: string) => (k ? rungOf(x[k - 1].state, id) : 0)
    for (const id of ['front', 'middle'] as const) { const n = picture(id, id === 'front' ? 'splitlow' : 'middlelow'); expect(TRACKS[id].levels[n].ready).toMatch(/pelvis three fingers off the floor/); expect(TRACKS[id].levels[n + 1].grow).toBeTruthy() }
    // one side: what is flat, what is up
    const seen = new Set<string>()
    A.forEach((p, k) => {
      const lv = step(k, A, 'front'); if (lv < 4) return
      seen.add(`A${Math.min(lv, 6)}`)
      const x = of(p.plan, 'front').filter((i) => i.side !== 1), of1 = (e: string) => x.filter((i) => i.ex.id === e).map((i) => i.seconds)
      const low = of1('splitlow'), long = low[0] ?? 0
      // as long as the split of the day is held anyway
      expect(low, `day ${p.day}`).toEqual(lv === 4 ? [long, long] : []); if (lv === 4) expect([75, 90]).toContain(long)
      expect(of1('split'), `day ${p.day}`).toEqual(lv === 4 ? [] : [60])
      // the split loses nothing for the raised ones: at most half a minute in the first three sessions, then not a second
      if (lv === 4) expect(x.reduce((s, i) => s + i.seconds, 0), `day ${p.day}`).toBeGreaterThanOrEqual(3 * long - (x.some((i) => i.seconds === 45) ? 0 : 30))
      expect([of1('oversplitback').length, of1('oversplit').length, of1('oversplitboth').length], `day ${p.day}`).toEqual(lv === 4 ? [2, 0, 0] : lv === 5 ? [2, 2, 0] : [1, 0, 4])
      for (const i of x) if (/over/.test(i.ex.id)) { expect(i.seconds).toBeGreaterThanOrEqual(20); expect(i.seconds).toBeLessThanOrEqual(45) }
    })
    B.forEach((p, k) => {
      const lv = step(k, B, 'middle'); if (lv < 4) return
      seen.add(`B${Math.min(lv, 5)}`)
      const x = of(p.plan, 'middle'), up = x.filter((i) => i.ex.id === 'middleover')
      expect(x.filter((i) => i.ex.id === (lv === 4 ? 'middlelow' : 'middle')).map((i) => i.seconds), `day ${p.day}`).toSatisfy((s: number[]) => (lv === 4 ? s.length === 2 && s.every((x) => x >= 75) : `${s}` === '60'))
      expect(up.length).toBe(lv === 4 ? 2 : 4)
      // the frog stays until the hips lie on the floor with both legs up
      expect(ids(p.plan).includes('frog'), `day ${p.day}`).toBe(lv === 4)
      for (const i of up) expect(i.side).toBeUndefined()
    })
    expect([...seen].sort()).toEqual(['A4', 'A5', 'A6', 'B4', 'B5'])
  })
  it('sore, or it hurts where a mistake costs months: no leg goes up, and the flat split comes twice', () => {
    const top = climber.state
    for (const cut of [0, 1, 2, 3]) {
      const s = { ...top, log: top.log.slice(0, top.log.length - cut) }
      for (const x of [{ ...s, sore: day(1101) }, hurts(s, 'neck', day(1101))]) {
        const p = plan(x, at(day(1101)))
        expect(p.items.some((i) => /over/.test(i.ex.id)), p.session.id).toBe(false)
        expect(sets(p, p.session.hero).length).toBeLessThanOrEqual(2)
      }
    }
  })
  it('a wrist, a shoulder or a foot takes nothing from the splits: legs up as ever, asked how low, and the day counts', () => {
    const { state } = climber
    for (const spot of ['wrist', 'shoulder', 'foot'] as const) for (const cut of [0, 1]) {
      const s = { ...state, log: state.log.slice(0, state.log.length - cut) }, d = day(1101), x = hurts(s, spot, d), usual = plan(s, at(d)), p = plan(x, at(d)), hero = p.session.hero
      expect(p.session.id).toBe(usual.session.id)
      expect(all_(p, hero), `${spot} ${hero}`).toEqual(all_(usual, hero))
      expect(p.items.filter(asksLow).length, `${spot} ${hero}`).toBe(usual.items.filter(asksLow).length)
      expect(p.items.some(asksLow)).toBe(true)
      expect(finish(x, p, new Set([hero]), at(d)).log.at(-1)!.hurt).toBeUndefined()
      // and what pulls there rests
      for (const i of p.items) expect(OUT[spot]).not.toContain(i.ex.id)
    }
  })
  it('what opens a leg behind the head is the step right before it, and it gets three rounds', () => {
    const deep = [...all, ...mixed.plans, ...bender.plans].filter((p) => p.plan.items.some((i) => ['lbhlying', 'lbback'].includes(i.ex.id) && !i.prep))
    expect(deep.length).toBeGreaterThan(20)
    for (const p of deep) {
      const x = of(p.plan, 'hips').filter((i) => i.side !== 1 && i.ex.id !== 'headpress')
      expect(x[0].ex.id).toBe('legtoshoulder')
      expect(x.slice(1).length, `day ${p.day}`).toBe(3)
    }
  })
  it('whoever adds backbends keeps a bridge to the end', () => {
    for (const p of mine(bender.plans, 'A').filter((x) => x.day > 250)) expect(ids(p.plan).some((x) => ['bridgelong', 'bridgeclose', 'bridge', 'wallwalk'].includes(x)), `day ${p.day}`).toBe(true)
  })
  it('the tortoise goes on, too: the heels come closer, one hand width at a time, down to three', () => {
    const end = TRACKS.round.levels.length - 1
    let s = setLevel(beginner.state, 'round', end)
    expect(exerciseOf(s, 'round')).toBe(EX.tortoiseclasp)
    const said: string[] = []
    for (let q = question(s, 'round'); q; q = question(s, 'round')) { expect(q).toMatchObject({ kind: 'higher', ready: 'Does your head touch the floor between your heels?' }); s = reply(s, q, true, day(130)); said.push(exerciseOf(s, 'round').how) }
    expect(said).toEqual([7, 6, 5, 4, 3].map((n) => `Heels ${n} hand widths away, head between them`))
    expect(levelOf(s, 'round')).toBe(end)
    // and nothing that waits for a ladder is led astray by it
    expect(nextRung(s, 'round')).toBeUndefined()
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
  const s = setLevel(beginner.plans[40].state, 'front', 3, day(40))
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
    expect(once.tracks.fold.lv).toBe(0)
  })
  it('four weeks: the dose climbs again as well, like for a beginner, and the splits are back at their long holds after three weeks', () => {
    const from = 121, away = 30, days = 60
    const { plans } = simulate({ count: from + away + days, yes: never, place: 'anywhere', days: (i) => i < from || i >= from + away })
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
    const less = simulate({ count: from + 21 + 4, yes: never, place: 'anywhere', days: (i) => i < from || i >= from + 21 }).plans.filter((p) => p.day > from + 21)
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
    const usual = plan(state, at(d)), p = plan({ ...all, soreAt: ['front'] }, at(d))
    expect(usual.session.id).toBe('A')
    expect(all_(usual, 'hipflex').length).toBe(2)
    expect(all_(p, 'hipflex').length).toBe(1)
    expect(sets(p, 'round')).toEqual(sets(usual, 'round'))
    const after = finish({ ...all, soreAt: ['front'] }, p, new Set(p.items.map((i) => i.track)), at(d))
    expect(after.tracks.round.n).toBe(state.tracks.round.n + 1)
    expect(after.tracks.hipflex.n).toBe(state.tracks.hipflex.n)
    // the arms or the chest: nothing here pulls at them, and the split itself was not on a soft day
    const arms = plan({ ...all, soreAt: ['upper'] }, at(d))
    expect(sets(arms, 'front')).toEqual(sets(usual, 'front'))
    expect(finish({ ...all, soreAt: ['upper'] }, arms, new Set(['front']), at(d)).log.at(-1)!.sore).toBeUndefined()
    const legs = plan({ ...all, soreAt: ['behind'] }, at(d))
    expect(sets(legs, 'front').length).toBe(1)
    expect(sets(legs, 'instep')).toEqual(sets(usual, 'instep'))
    expect(finish({ ...all, soreAt: ['behind'] }, legs, new Set(['front']), at(d)).log.at(-1)).toMatchObject({ sore: true })
  })
})

describe('something hurts', () => {
  it('low back, front of the hip or inner thigh: every way behind the head or the back rests, whichever leg', () => {
    // these places warn first, and going on anyway is how the long injuries begin
    const ways = ['hips', 'knot'].flatMap((t) => TRACKS[t].levels.filter((l) => l.rest).map((l) => l.ex)).concat('tortoisebent', 'tortoiseclasp', 'legtoshoulder')
    for (const spot of ['back', 'hip'] as const) for (const id of [...ways, 'foottoface']) expect(OUT[spot], `${spot} ${id}`).toContain(id)
    for (const id of ways.filter((x) => x !== 'legtoshoulder')) expect(OUT.groin, id).toContain(id)
    // and nobody gets a deep one without what opens it: where that rests, the deep one rests too
    for (const t of ['hips', 'knot']) for (const [lv, l] of TRACKS[t].levels.entries()) if (l.rest) for (const { id: spot } of SPOTS) for (const cut of [0, 1, 2, 3, 4, 5, 6, 7]) {
      const s = setLevel({ ...climber.state, log: climber.state.log.slice(0, climber.state.log.length - cut) }, t, lv, day(1100))
      const mine = of(plan(hurts(s, spot, day(1101)), at(day(1101))), t).map((i) => i.ex.id)
      if (mine.includes(l.ex)) expect(mine[0], `${spot} ${l.ex}`).toBe(l.first ?? l.ex)
    }
  })
  it('so much hurts that nothing is left: a minute each of what hurts nowhere, and an empty day only when there is nothing like that', () => {
    let calm = 0
    for (const { state, day: d } of climber.plans.filter((_, i) => i % 97 === 0)) for (const [a, b, c] of [['back', 'knee', 'groin'], ['hip', 'knee', 'back'], ['sitbone', 'back', 'knee'], ['hip', 'groin', 'back'], ['knee', 'foot', 'back']] as const) {
      const key = day(d + 1), s = hurts(hurts(hurts(state, a, key), b, key), c, key)
      for (const p of [plan(s, at(key)), plan({ ...s, bed: key }, at(key)), plan(s, at(key), true)]) {
        for (const x of [a, b, c]) for (const i of p.items) expect(OUT[x]).not.toContain(i.ex.id)
        const free = CALM.some(([id]) => ![a, b, c].some((x) => OUT[x].includes(id)))
        expect(p.items.length > 0, `${a} ${b} ${c}`).toBe(free || p.items.length > 0)
        if (p.items.length && p.items.every((i) => i.prep)) { calm++; expect(p.asks).toEqual([]) }
      }
    }
    expect(calm).toBeGreaterThan(0)
  })
  it('nothing that pulls there comes, on any step, in any version, and there is still a session', () => {
    for (const { state, day: d } of climber.plans.filter((_, i) => i % 11 === 0 || i < 4)) for (const { id } of SPOTS) for (const add of [1, 2]) {
      const key = day(d + add)
      const s = hurts({ ...state, log: add === 1 ? state.log : state.log.slice(0, -1) }, id, key)
      for (const p of [plan(s, at(key)), plan(s, at(key), true), plan({ ...s, bed: key }, at(key)), plan(s, at(key, 7))]) {
        for (const i of p.items) expect(OUT[id], `${id}: ${i.ex.id}`).not.toContain(i.ex.id)
        if (!p.short) expect(p.items.length, `${id} ${p.session.id} ${p.place}`).toBeGreaterThan(0)
        // where a mistake costs months nothing deep comes at all
        if (STRICT.includes(id)) expect(p.items.every((i) => !TRACKS[i.track].levels.find((l) => l.ex === i.ex.id)?.rest)).toBe(true)
      }
    }
  })
  it('is asked about after a week; quiet again means one picture lower and a week without presses', () => {
    // it tingled: with a dull ache in a muscle it is another thing
    const s = hurts(setLevel(beginner.plans[60].state, 'middle', 2), 'groin', day(61), 'tingles')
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
  it('a muscle that aches is asked about the next day, and goes on where it was', () => {
    const base = setLevel(beginner.plans[60].state, 'middle', 2)
    for (const spot of ['groin', 'thigh', 'quad', 'calf'] as const) {
      const s = hurts(base, spot, day(61))
      expect([asksQuiet(s, day(61)), asksQuiet(s, day(62))], spot).toEqual([false, true])
      const well = quiet(s, true, day(62))
      expect(well.hurt).toBeUndefined()
      expect(well.tracks).toEqual(base.tracks)
      expect(well.healed ?? []).toEqual(base.healed ?? [])
      // and only a few days without presses there
      expect(well.calm!.until).toBe(day(65))
      // not yet: day by day at first, then it is more than an ache and rests for a week like everything else
      const two = quiet(s, false, day(62)), three = quiet(two, false, day(63)), four = quiet(three, false, day(64))
      expect([two.hurt!.until, three.hurt!.until, four.hurt!.until]).toEqual([day(63), day(64), day(71)])
      const late = quiet(four, true, day(71))
      expect(late.calm!.until).toBe(day(78))
      expect(late.healed).toEqual([{ spot, d: day(71) }])
      expect(hurts(late, spot, day(80)).hurt).toMatchObject({ again: true, until: day(94) })
      // sharp stays what it was
      expect(hurts(base, spot, day(61), true).hurt!.until).toBe(day(89))
    }
    for (const spot of ['sitbone', 'hip', 'knee', 'back', 'neck', 'foot'] as const) expect(hurts(base, spot, day(61)).hurt!.until, spot).toBe(day(68))
  })
  it('the same place once more within weeks: a longer rest, and it is known that it came back', () => {
    const s = beginner.plans[60].state, one = hurts(s, 'knee', day(61)), well = quiet(one, true, day(68)), two = hurts(well, 'knee', day(75))
    expect(one.hurt!.again).toBeUndefined()
    expect(two.hurt).toMatchObject({ again: true, until: day(89) })
    expect(hurts(well, 'wrist', day(75)).hurt!.again).toBeUndefined()
  })
  it('a groin that hurts gets nothing that turns the hip out', () => {
    for (const x of [climber, beginner]) for (const n of [40, 41, 90, 91]) expect(plan(hurts(x.plans[n].state, 'groin', day(x.plans[n].day + 1)), at(day(x.plans[n].day + 1))).items.map((i) => i.ex.id)).not.toContain('figure4')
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
    const one = hurts(beginner.plans[60].state, 'foot', day(61)), two = hurts(hurts(one, 'hip', day(63)), 'neck', day(63))
    const goes = (s: State, d: number) => { const p = plan(s, at(day(d))); return sets(p, p.session.hero).length }
    expect(plan(one, at(day(62))).light).toBeUndefined()
    expect(goes(one, 62)).toBe(3)
    // a second one that says nothing about the legs changes nothing
    expect(plan(hurts(one, 'wrist', day(62)), at(day(62))).light).toBeUndefined()
    for (const d of [63, 66]) { expect(plan(two, at(day(d))).light).toBe(true); expect(goes(two, d)).toBe(1) }
    // only a week, however long the two rest
    const long = hurts(hurts(beginner.plans[60].state, 'hip', day(61), true), 'neck', day(63), true)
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
        expect(p.minutes).toBeLessThanOrEqual(MOST[p.session.hero])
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
    // nothing to put under the foot: the split on the floor, as low as one is, and as long as the flat ones
    const s = setLevel(beginner.plans[39].state, 'front', picture('front', 'oversplitback')), now = at(day(40)), p = plan(s, now)
    const n = p.items.findIndex((i) => i.ex.id === 'oversplitback')
    const items = rebuilt(without(s, 'lift', day(40)), p, n, now)
    expect(items.slice(0, n)).toEqual(p.items.slice(0, n))
    expect(items[n]).toMatchObject({ ex: { id: 'splitlow' }, seconds: p.items[n - 1].seconds, standIn: true })
    // what stands in does not move the ladder
    const all = new Set(items.map((i) => i.track))
    expect(finish(s, { ...p, items }, all, now).tracks.front.n).toBe(0)
    expect(finish(s, p, all, now).tracks.front.n).toBe(1)
  })
})

describe('places', () => {
  it('in bed: only what can be done lying or sitting on a mattress, and no ladder moves', () => {
    const fine = new Set(['roundsit', 'lungelong', 'sidequad', 'lyingcurl', 'heelsit', 'frog', 'straddle', 'pigeon', 'foottoface', 'legtoshoulder'])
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
  it('early in the morning the back never rounds deeply, and the ladders of the splits still move', () => {
    const { plans, state } = simulate({ count: 200, hour: 7, place: 'anywhere' })
    for (const { plan: p } of plans) for (const i of p.items) expect(i.ex.am, i.ex.id).toBeUndefined()
    for (const x of ['front', 'middle', 'fold', 'instep']) expect(state.tracks[x].lv, x).toBeGreaterThan(0)
    // the way behind the back needs another time of the day: there is no equal stretch without a round back
    for (const x of ['round', 'lying', 'knot']) expect(state.tracks[x]).toBeUndefined()
    // and what comes in place of a deep position in the morning is a whole one, not a few seconds of it
    for (const { state: s, day: d } of climber.plans.filter((_, i) => i % 9 === 0)) for (const i of of(plan(s, at(day(d + 1), 7)), 'hips')) expect(i.seconds, i.ex.id).toBeGreaterThanOrEqual(60)
  })
  it('the split machine takes the last hold of every middle split at home and the second frog; the floor keeps the rest, and the ladder goes on there', () => {
    const home = simulate({ count: 400 }), B = mine(home.plans, 'B')
    B.forEach((p, k) => {
      const x = of(p.plan, 'middle'), lv = k ? rungOf(B[k - 1].state, 'middle') : 0, machine = x.filter((i) => i.ex.id === 'machine')
      // past the first height the raised holds need the time: two flat ones are down to one, and that is the one on the machine
      expect(machine.map((i) => i.seconds), `day ${p.day}`).toEqual(k < 14 ? [120] : [120, 120])
      // one hold to sink, one with a press from its second time on, in the fifth week, however high one still is: but not on the first day of a new picture. Low down there are two, like on the floor
      expect(presses(machine[0]).length, `day ${p.day}`).toBe(0)
      if (k < 14) return
      const n = presses(machine[1]).length, same = lv === rungOf(B[k - 2].state, 'middle')
      if (k === 14) { expect(p.day).toBe(29); expect(n).toBe(0) } else if (!same) expect(n, `day ${p.day}`).toBe(0)
      else if (lv < 3) { expect(n, `day ${p.day}`).toBe(1); expect(machine[1].beats[0]).toMatchObject({ at: 20, text: 'Press your legs inward' }); expect(machine[1].beats[1].at).toBe(30) }
      else expect(n, `day ${p.day}`).toBeGreaterThan(0)
      expect(x.filter((i) => ['middlefloor', 'middlemid', 'middlehalf', 'middlelow', 'middle'].includes(i.ex.id)).length, `day ${p.day}`).toBe(lv < 4 ? 2 : lv === 4 ? 1 : 0)
      expect(of(p.plan, 'frog').length).toBeLessThanOrEqual(1)
      expect(p.plan.minutes).toBeLessThanOrEqual(MOST.middle)
    })
    expect(levelOf(home.state, 'middle')).toBe(TRACKS.middle.levels.length - 1)
    expect(mine(home.plans, 'A').some((p) => ids(p.plan).includes('machine'))).toBe(false)
    const s = home.plans[40].state, d = day(41), on = { ...s, log: nextSession(s).id === 'B' ? s.log : s.log.slice(0, -1) }
    expect(ids(plan(on, at(d)))).toContain('machine')
    for (const x of [{ ...on, place: 'anywhere' as const }, { ...on, kit: [] }, { ...on, way: { machine: 'none' as const } }, { ...on, bed: d }, { ...on, sore: d }, hurts(on, 'groin', d)]) expect(ids(plan(x, at(d)))).not.toContain('machine')
    expect(ids(plan(on, at(d), true))).not.toContain('machine')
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
    const s = setLevel(beginner.plans[41].state, 'fold', 1), now = at(day(42)), p = plan(s, now)
    const n = p.items.findIndex((i) => i.ex.id === 'pikefold')
    expect(easier(s, p, n, now)[n].ex.id).toBe('jackknife')
    const first = plan(fresh(), at(START))
    const soft = easier(fresh(), first, 0, at(START))[0]
    expect(soft).toMatchObject({ ex: { id: 'jackknife', how: EX.jackknife.ease }, soft: true })
    // and nothing sends one deeper again
    expect(soft.beats.some((b) => /deeper|further|more/.test(b.text))).toBe(false)
    // only for today: nothing is written down until the session is saved
    expect(plan(s, now)).toEqual(p)
  })
  it('a deep position goes back to the one of the other days, with its usual time', () => {
    for (const [id, to] of [['knot', 'tortoiseclasp'], ['lbback', 'pigeonfar'], ['oversplitboth', 'split'], ['kneesears', 'lyingcurl']] as const) {
      const { state, day: d } = climber.plans[climber.plans.findIndex((p) => p.plan.items.some((i) => !i.prep && i.ex.id === id)) - 1], now = at(day(d + 1)), p = plan(state, now)
      const n = p.items.findIndex((i) => !i.prep && i.ex.id === id), x = easier(state, p, n, now)[n]
      expect([x.ex.id, x.seconds >= 45], id).toEqual([to, true])
    }
  })
})

describe('the time in a week', () => {
  it('every goal gets at least ten minutes a week for each side from the second week on, the feet from the first, and no helper is there for less than three', () => {
    // stepping up as slowly as we expect it, not as fast as the app allows
    const at = (k: number) => (q: { track: string }, i: number) => i > 0 && i % k === 0 && !!q.track
    for (const every of [45, 75]) {
      const { plans } = simulate({ count: 420, place: 'home', yes: at(every) as never })
      for (let w = 1; w < 59; w += 2) {
        const mine = plans.filter((p) => p.day >= w * 7 && p.day < (w + 2) * 7), sum = (f: (i: PlayItem) => boolean) => mine.flatMap((p) => p.plan.items).filter((i) => i.side !== 1 && f(i)).reduce((s, i) => s + i.seconds, 0) / 120
        const say = `week ${w + 1}, a step every ${every} days`
        expect(sum((i) => i.track === 'front'), `front split, ${say}`).toBeGreaterThanOrEqual(8.9)
        expect(sum((i) => i.track === 'middle' || i.ex.id === 'machine'), `middle split, ${say}`).toBeGreaterThanOrEqual(13)
        expect(sum((i) => ['round', 'lying'].includes(i.track)), `round back, ${say}`).toBeGreaterThanOrEqual(15)
        expect(sum((i) => ['hips', 'knot'].includes(i.track)), `leg behind, ${say}`).toBeGreaterThanOrEqual(8)
        expect(sum((i) => ['heelsit', 'insteplift', 'instephigh'].includes(i.ex.id)), `feet, ${say}`).toBeGreaterThanOrEqual(12)
        expect(sum((i) => (i.ex.works.hipflex ?? 0) > 0), `front of the hip, ${say}`).toBeGreaterThanOrEqual(13)
      }
    }
  })
})

describe('too easy', () => {
  const top = climber.state, now = at(day(1101))
  /** the day on which this rung is trained */
  const on = (track: string, lv: number) => {
    // the frog and the single leg have made room by then: a step back where they lead to
    const base = track === 'frog' ? setLevel(top, 'middle', 0) : track === 'hips' ? setLevel(top, 'knot', 0) : track === 'fold' ? setLevel(top, 'front', 5) : track === 'half' ? { ...beginner.plans[60].state, log: top.log } : top
    // the days move up, or it would look like a break
    for (let cut = 0; cut < 12; cut++) {
      const s = setLevel({ ...base, log: top.log.slice(0, top.log.length - cut).map((e) => ({ ...e, d: addDays(e.d, cut) })) }, track, lv, day(1100)), p = plan(s, now)
      const n = p.items.findIndex((i) => i.track === track && !i.prep && !i.standIn)
      // a day that always keeps the same picture leaves the question to the other one
      if (n >= 0 && (p.session.slots[p.items[n].slot].most ?? 99) > lv) return { s, p, n }
    }
    throw new Error(`${track} ${lv} never comes`)
  }
  it('is there wherever there is a next picture: the sign decides, not the calendar', () => {
    const goals = Object.values(TRACKS).filter((x) => !x.extra)
    for (const x of goals) x.levels.forEach((l, lv) => {
      const { s, p, n } = on(x.id, lv), last = lv === x.levels.length - 1
      // on the easy day of one leg the same step has another picture: it is asked about on the other day
      expect(!!tooEasy(s, p, n, now), `${x.id} ${l.ex}`).toBe([l.easy, x.levels[lv + 1]?.easy].includes(p.items[n].ex.id) ? false : !last || !!l.higher)
    })
    // and never for what is strength more than stretching: that one is asked on its own day
    const s = setLevel(bender.state, 'back', picture('back', 'wallwalk'), day(1100))
    expect(question(s, 'back')).toMatchObject({ kind: 'choice' })
  })
  it('not on a quiet day, not when something hurts or was made easier, not for what prepares or stands in', () => {
    const { s, p, n } = on('straddle', 0), d = day(1101)
    expect(tooEasy(s, p, n, now)).toMatchObject({ kind: 'next', track: 'straddle', next: 'straddle' })
    for (const x of [{ ...s, bed: d }, { ...s, sore: d }, hurts(s, 'neck', d)]) { const q = plan(x, now), k = q.items.findIndex((i) => i.track === 'straddle'); if (k >= 0) expect(tooEasy(x, q, k, now)).toBeUndefined() }
    for (const o of [{ short: true }, { light: true }]) expect(tooEasy(s, { ...p, ...o }, n, now)).toBeUndefined()
    for (const o of [{ prep: true }, { standIn: true }, { soft: true }]) expect(tooEasy(s, { ...p, items: p.items.map((i, k) => (k === n ? { ...i, ...o } : i)) }, n, now)).toBeUndefined()
    expect(tooEasy({ ...s, calm: { until: day(1110), tracks: ['straddle'] } }, p, n, now)).toBeUndefined()
  })
  it('a yes brings the next picture at once and leaves the rest of the session as it is', () => {
    for (const [ex, next, k] of [['jackknife', 'pikefold', 1], ['splitfloor', 'splitmid', 1], ['heelsit', 'insteplift', 1], ['pigeon', 'foottoface', 2]] as const) {
      const s = beginner.plans[k].state, t = at(day(k + 1)), p = plan(s, t), n = p.items.findIndex((i) => i.ex.id === ex), { state, items } = higher(s, p, n, t), { slot, track } = p.items[n]
      expect(!!tooEasy(s, p, n, t), ex).toBe(true)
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
    expect(minutesOf(items)).toBeLessThanOrEqual(MOST.front)
  })
})

describe('a split that does not move', () => {
  it('asks what stops it after eight weeks of "not yet", and gives that part one more set for four weeks', () => {
    const when = beginner.plans.findIndex((p) => stalls(p.state, day(p.day)))
    expect(when).toBeGreaterThanOrEqual(55)
    expect(when).toBeLessThan(64)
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
    expect(back.minutes).toBeLessThanOrEqual(MOST.front + 4)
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
  it('with the legs up, too: one more round of what stops it on top of everything, also when its place was over', () => {
    const top = climber.state, d = day(1101)
    for (const [hero, what, ex] of [['front', 'front', 'lungelong'], ['front', 'back', 'halfsplit'], ['middle', 'inner', 'halffrog']] as const) {
      const s = [0, 1].map((cut) => ({ ...top, log: top.log.slice(0, top.log.length - cut) })).find((x) => plan(x, at(d)).session.hero === hero)!
      const usual = plan(s, at(d)), p = plan(stalled(s, hero, what, d), at(d)), time = (x: Plan, id: string) => x.items.filter((i) => i.ex.id === id && i.side !== 1).reduce((n, i) => n + i.seconds, 0)
      expect(usual.items.some((i) => /over/.test(i.ex.id))).toBe(true)
      expect(time(p, ex) - time(usual, ex), `${hero} ${what}`).toBe(60)
      // and nothing goes for it
      for (const id of new Set(usual.items.map((i) => i.ex.id))) expect(time(p, id), id).toBeGreaterThanOrEqual(time(usual, id))
      expect(p.minutes).toBeLessThanOrEqual(MOST[hero] + 4)
    }
  })
  it('while it stands still the legs hold more for the last seconds of one hold, not when it pinches, and only for four weeks', () => {
    const base = { ...beginner.plans[49].state }, legs = (s: State) => plan(s, at(day(50))).items.filter((i) => i.beats.some((b) => b.text === LIGHTER))
    expect(legs(base)).toEqual([])
    for (const what of ['front', 'back', 'unsure'] as const) {
      const x = legs(stalled(base, 'front', what, day(50)))
      expect(x.map((i) => [i.track, i.side, i.set]), what).toEqual([['front', 0, 1], ['front', 1, 1]])
      for (const i of x) expect(i.beats.at(-1)).toMatchObject({ at: i.seconds - 20, text: LIGHTER })
    }
    expect(legs(stalled(base, 'front', 'pinch', day(50)))).toEqual([])
    expect(legs(stalled(base, 'front', 'front', day(22)))).toEqual([])
  })
})

describe('the side that is behind', () => {
  const days = climber.plans.filter((_, i) => i % 41 === 0 || i < 40).map((p) => ({ s: p.state, d: day(p.day + 1) })).map((x) => ({ ...x, usual: plan(x.s, at(x.d)) })).filter((x) => x.usual.session.id === 'A')
  const front = (i: PlayItem) => i.ex.sides?.say[0] === 'Left foot in front'
  it('goes first in the lunge, the half split and the split, and comes once more for 45 seconds after them, and nothing else changes', () => {
    let more = 0
    for (const { s, d, usual } of days) for (const side of [0, 1] as const) {
      const p = plan(stiffer(s, side, d), at(d)), extra = p.items.filter((i) => i.stiff), rest = p.items.filter((i) => !i.stiff), say = `${d} ${side}`
      expect(extra.length, say).toBeLessThanOrEqual(1)
      more += extra.length
      for (const i of extra) {
        const n = p.items.indexOf(i), was = p.items[n - 1]
        expect(i, say).toMatchObject({ track: 'front', side, seconds: 45, move: 0 })
        expect([was.ex.id, was.side], say).toEqual([i.ex.id, 1 - side])
        expect(p.items.slice(n + 1).some((x) => x.track === 'front'), say).toBe(false)
        expect(presses(i), say).toEqual([])
      }
      // the same stretches for as long as ever, only the other side first where a leg is in front
      const key = (i: PlayItem) => `${i.ex.id} ${i.set} ${i.seconds} ${i.track}`
      // where the day was full, the room for it may bring back something that had given way
      let k = 0
      for (const i of rest) if (k < usual.items.length && key(i) === key(usual.items[k])) k++
      expect(k, say).toBe(usual.items.length)
      rest.forEach((i, n) => { if (i.side !== undefined && (!n || rest[n - 1].ex.id !== i.ex.id || rest[n - 1].set !== i.set)) expect(i.side, `${say} ${i.ex.id}`).toBe(front(i) ? side : 0) })
      expect(p.minutes - usual.minutes, say).toBeLessThanOrEqual(2)
      expect(p.minutes, say).toBeLessThanOrEqual(MOST.front + 2)
    }
    expect(more).toBeGreaterThan(40)
  })
  it('for four weeks; it stays first until something else is said, and where both are the same nothing changes', () => {
    for (const { s, d, usual } of days.slice(0, 12)) {
      expect(plan(stiffer(s, undefined, d), at(d)).items).toEqual(usual.items)
      expect(plan(stiffer(s, 0, addDays(d, -28)), at(d)).items).toEqual(usual.items)
      const later = plan(stiffer(s, 1, addDays(d, -28)), at(d))
      expect(later.items.some((i) => i.stiff)).toBe(false)
      expect(later.items.find(front)!.side).toBe(1)
    }
  })
  it('not on a gentle day, nor in the short version, in bed or where it hurts', () => {
    const { s, d } = days.at(-1)!, x = stiffer(s, 1, d)
    expect(plan(x, at(d)).items.some((i) => i.stiff)).toBe(true)
    for (const [y, short] of [[x, true], [{ ...x, sore: d }, false], [{ ...x, bed: d }, false], [hurts(x, 'thigh', d), false], [{ ...x, log: x.log.slice(0, -12) }, false]] as [State, boolean][]) expect(plan(y, at(d), short).items.some((i) => i.stiff)).toBe(false)
  })
  it('the depth is still felt for once on each side, at the end of its last hold', () => {
    for (const { s, d } of days) { const p = plan(stiffer(s, 1, d), at(d)), low = p.items.filter(asksLow); if (low.length) expect(low.map((i) => i.side)).toEqual(p.items.some((i) => i.stiff) ? [0, 1] : [1, 0]) }
  })
  it('is saved and read again', () => {
    for (const s of [stiffer(fresh(), 0, START), stiffer(fresh(), undefined, START)]) expect(parse(JSON.stringify(s))).toEqual(s)
    for (const stiff of [{ side: 2, from: START }, { side: 1, from: 'x' }, { side: 1 }]) expect(parse(JSON.stringify({ ...fresh(), stiff }))!.stiff).toBeUndefined()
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
    for (const s of [fresh(), beginner.state, climber.state, hurts(stalled({ ...climber.state, kit: ['machine'], place: 'home', way: { machine: 'none' } }, 'front', 'back', day(3)), 'knee', day(4))]) expect(parse(JSON.stringify(s))).toEqual(s)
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
