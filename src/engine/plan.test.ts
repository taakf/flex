import { describe, expect, it } from 'vitest'
import { ALL, EX } from './exercises'
import { SESSIONS, TRACKS, GOALS } from './program'
import { daysTrained, finish, levelOf, nextSession, notYet, offer, open, placesDiffer, plan, setLevel, settle } from './plan'
import { fresh, parse } from './store'
import { simulate, weekly } from './simulate'
import { addDays, dayKey, daysBetween, week } from '@/lib/day'
import type { State } from './types'

const evening = (key: string, hour = 20) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, hour) }
const stay = () => false

describe('the words', () => {
  it('every name has at most 4 words and every cue at most 8', () => {
    for (const e of ALL) {
      expect(e.name.split(/\s+/).length, e.name).toBeLessThanOrEqual(4)
      expect(e.cue.split(/\s+/).length, e.cue).toBeLessThanOrEqual(8)
      if (e.risk) expect(e.risk.split(/\s+/).length, e.risk).toBeLessThanOrEqual(12)
      for (const p of e.press ?? []) expect(p.split(/\s+/).length, p).toBeLessThanOrEqual(8)
    }
  })
  it('names are different from each other', () => {
    expect(new Set(ALL.map((e) => e.name)).size).toBe(ALL.length)
  })
  it('every rung but the last says when to move on, in one short sentence', () => {
    for (const t of Object.values(TRACKS)) t.levels.slice(0, -1).forEach((l) => {
      expect(l.ready, `${t.id} ${l.ex}`).not.toBe('')
      expect(l.ready.split(/\s+/).length, l.ready).toBeLessThanOrEqual(12)
    })
  })
})

describe('the program holds together', () => {
  it('all pictures, stand-ins, preparations and gates exist', () => {
    for (const e of ALL) for (const x of [e.bed, e.am]) if (x && x !== '-') expect(EX[x], x).toBeDefined()
    for (const t of Object.values(TRACKS)) for (const l of t.levels) {
      expect(EX[l.ex], l.ex).toBeDefined()
      for (const x of [l.prep, l.first, l.rest]) if (x) expect(EX[x], x).toBeDefined()
      for (const [tr, n] of l.needs ?? []) expect(TRACKS[tr].levels[n], `${tr} ${n}`).toBeDefined()
    }
    for (const s of SESSIONS) for (const x of s.slots) for (const t of x.tracks) expect(TRACKS[t], t).toBeDefined()
    for (const g of GOALS) expect(TRACKS[g]).toBeDefined()
  })
  it('stand-ins never need another stand-in', () => {
    for (const e of ALL) if (e.bed && e.bed !== '-') expect(EX[e.bed].bed, e.id).toBeUndefined()
    for (const e of ALL) if (e.am) expect(EX[e.am].am, e.id).toBeUndefined()
  })
  it('no exercise is left without a place', () => {
    const used = new Set<string>()
    for (const t of Object.values(TRACKS)) for (const l of t.levels) for (const x of [l.ex, l.prep, l.first]) if (x) used.add(x)
    for (const e of ALL) for (const x of [e.bed, e.am]) if (x) used.add(x)
    expect(ALL.map((e) => e.id).filter((id) => !used.has(id))).toEqual([])
  })
  it('gates can all be reached: someone who always says yes gets to the end of every ladder', () => {
    const { state } = simulate({ count: 900 })
    for (const t of Object.values(TRACKS)) expect(state.tracks[t.id]?.lv ?? 0, t.id).toBe(t.levels.length - 1)
  })
})

describe('session length', () => {
  it('starts at about 10 to 13 minutes and never passes 22', () => {
    const { plans } = simulate({ count: 400 })
    for (const p of plans.slice(0, 6)) expect(p.plan.minutes, `day ${p.day}`).toBeLessThanOrEqual(14)
    for (const p of plans) expect(p.plan.minutes, `day ${p.day} ${p.plan.session.id}`).toBeLessThanOrEqual(22)
    for (const p of plans) expect(p.plan.minutes).toBeGreaterThanOrEqual(8)
  })
  it('the short version takes about 5 minutes on every rung', () => {
    const { plans } = simulate({ count: 400 })
    for (const { state, day } of plans) {
      const p = plan(state, evening(addDays('2027-01-04', day + 1)), true)
      const s = p.items.reduce((t, i) => t + i.ready + i.seconds, 0)
      expect(s, `${p.session.id} ${p.items.map((i) => i.ex.id)}`).toBeLessThanOrEqual(6 * 60)
      expect(s).toBeGreaterThanOrEqual(3.5 * 60)
    }
  })
})

describe('dose per part of the body', () => {
  it('reaches the minutes the research asks for, daily, once the holds have grown', () => {
    const { plans } = simulate({ count: 70, yes: stay })
    const w = weekly(plans.filter((p) => p.day >= 21 && p.day < 35).map((p) => p.plan), 2)
    for (const m of ['ham', 'add', 'hipflex', 'hip'] as const) expect(w[m], m).toBeGreaterThanOrEqual(7)
    for (const m of ['round', 'shoulder'] as const) expect(w[m], m).toBeGreaterThanOrEqual(5)
    // the hip lift counts as half a backbend; hips, upper back and shoulders make the rest of the arch
    expect(w.back).toBeGreaterThanOrEqual(4.5)
    for (const m of ['instep', 'toes', 'ankle', 'upback'] as const) expect(w[m], m).toBeGreaterThanOrEqual(2.5)
    for (const m of ['neck', 'side', 'twist'] as const) expect(w[m], m).toBeGreaterThanOrEqual(0.7)
  })
  it('keeps the splits above 5 minutes with only 5 days a week', () => {
    const { plans } = simulate({ count: 70, yes: stay, days: (i) => i % 7 < 5 })
    const w = weekly(plans.filter((p) => p.day >= 28 && p.day < 49).map((p) => p.plan), 3)
    for (const m of ['ham', 'add', 'hipflex'] as const) expect(w[m], m).toBeGreaterThanOrEqual(5)
  })
})

describe('taking turns', () => {
  it('goes A, B, A, B whatever days are missed', () => {
    const { plans } = simulate({ count: 30, days: (i) => i % 3 !== 1 })
    expect(plans.map((p) => p.plan.session.id).join('')).toMatch(/^(AB)+A?$/)
  })
  it('the short version counts as the session', () => {
    const a = simulate({ count: 1, short: () => true })
    expect(nextSession(a.state).id).toBe('B')
    expect(a.state.log[0].short).toBe(true)
    expect(a.state.tracks.front?.n ?? 0).toBe(0)
  })
  it('both sides always get the same time, and the first side changes', () => {
    const { plans } = simulate({ count: 300 })
    for (const { plan: p } of plans) {
      const sum = { left: 0, right: 0 }
      for (const i of p.items) if (i.side) sum[i.side] += i.seconds
      expect(sum.left).toBe(sum.right)
    }
    // the first side gets the colder stretch: it changes every time an exercise comes back
    const firsts: Record<string, string[]> = {}
    for (const { plan: p } of plans) for (const t of new Set(p.items.filter((i) => i.side).map((i) => i.track))) {
      const i = p.items.find((x) => x.track === t && x.side)!
      ;(firsts[i.ex.id] ??= []).push(i.side!)
    }
    for (const [id, x] of Object.entries(firsts)) {
      expect(Math.abs(x.filter((s) => s === 'left').length - x.length / 2), `${id} ${x.join(' ')}`).toBeLessThanOrEqual(1.5)
    }
  })
})

describe('moving on', () => {
  it('holds grow from 30 to 45 to 60 seconds', () => {
    const { plans } = simulate({ count: 30, yes: stay })
    const times = plans.filter((p) => p.plan.session.id === 'A').map((p) => p.plan.items.find((i) => i.track === 'front')!.seconds)
    expect(times.slice(0, 5)).toEqual([30, 30, 30, 30, 30])
    expect(times.slice(5, 10)).toEqual([45, 45, 45, 45, 45])
    expect(times.slice(10)).toEqual(times.slice(10).map(() => 60))
  })
  it('asks one question at most, never in the first three weeks, and "not yet" keeps quiet for a while', () => {
    const { plans } = simulate({ count: 60, yes: stay })
    expect(plans.slice(0, 21).every((p) => !p.offered)).toBe(true)
    let s: State = plans.find((p) => p.offered)!.state
    const id = plans.find((p) => p.offered)!.offered!
    s = notYet(s, id)
    const p = plan(s, evening('2027-03-10'))
    expect(offer(s, p, new Set(p.items.map((i) => i.track)))).not.toBe(id)
  })
  it('a new picture starts at 30 seconds, an easier one at 45', () => {
    let s = simulate({ count: 30, yes: stay }).state
    s = setLevel(s, 'front', 1)
    expect(s.tracks.front).toEqual({ lv: 1, n: 0 })
    s = setLevel(s, 'front', 0)
    expect(s.tracks.front).toEqual({ lv: 0, n: 5 })
    expect(setLevel(s, 'front', -1)).toBe(s)
  })
  it('presses come only in the last set, from 45 seconds on, never on a short day', () => {
    const { plans, state } = simulate({ count: 30, yes: stay })
    for (const { plan: p } of plans) for (const i of p.items) if (i.beats.length) {
      expect(i.seconds).toBeGreaterThanOrEqual(45)
      expect(i.beats.every((b) => b.at >= 0 && b.at < i.seconds)).toBe(true)
      expect(p.items.filter((x) => x.track === i.track && x.side === i.side).at(-1)).toBe(i)
    }
    expect(plans.some((p) => p.plan.items.some((i) => i.beats.length))).toBe(true)
    expect(plan(state, evening('2027-02-04'), true).items.every((i) => !i.beats.length)).toBe(true)
  })
  it('the first hold of every new area starts with slow in-and-out, and leaves time to stay', () => {
    const { plans } = simulate({ count: 200 })
    for (const { plan: p } of plans) for (const i of p.items) {
      if (i.ex.tempo) expect(i.move).toBe(i.seconds)
      else if (i.set > 0 || i.ex.still) expect(i.move, i.ex.id).toBe(0)
      else { expect(i.move, i.ex.id).toBeGreaterThanOrEqual(10); expect(i.seconds - i.move, i.ex.id).toBeGreaterThanOrEqual(10) }
    }
  })
  it('stuck on the main stretch: after two "not yet" it gets one more set until the user moves on', () => {
    let s = simulate({ count: 14 }).state
    const count = (x: State) => { const p = plan(x, evening('2027-01-18')); return { p, n: p.items.filter((i) => i.track === p.session.hero && i.side !== 'right').length } }
    const hero = count(s).p.session.hero
    const before = count(s).n
    s = notYet(s, hero)
    expect(count(s).n).toBe(before)
    s = notYet(s, hero)
    expect(count(s).n).toBe(before + 1)
    expect(count(s).p.minutes).toBeLessThanOrEqual(25)
    expect(count(setLevel(s, hero, 1)).n).toBe(before)
  })
  it('skipped exercises do not move up', () => {
    let s = fresh()
    const p = plan(s, evening('2027-01-04'))
    s = finish(s, p, new Set(['open', 'front']), evening('2027-01-04'))
    expect(s.tracks.front.n).toBe(1)
    expect(s.tracks.hipflex).toBeUndefined()
  })
})

describe('the deep end', () => {
  const all = simulate({ count: 1100 }).plans
  const has = (p: (typeof all)[number], ids: string[]) => p.plan.items.some((i) => ids.includes(i.ex.id))
  it('a leg behind the head and the plough never meet in one session', () => {
    const legs = ['lbhlying', 'lbh', 'bothshoulders', 'lbh2'], folds = ['ploughbed', 'plough', 'kneesears', 'frontbend']
    expect(all.filter((p) => has(p, legs)).length).toBeGreaterThan(50)
    expect(all.filter((p) => has(p, folds)).length).toBeGreaterThan(50)
    expect(all.filter((p) => has(p, legs) && has(p, folds))).toEqual([])
  })
  it('oversplits come every second time, with short holds', () => {
    for (const [id, ids, normal] of [['A', ['oversplitback', 'oversplit', 'oversplitboth'], 'split'], ['B', ['middleover1', 'middleover'], 'middle']] as const) {
      const mine = all.filter((p) => p.plan.session.id === id)
      const from = mine.findIndex((p) => has(p, [...ids]))
      expect(from).toBeGreaterThan(0)
      const late = mine.slice(from)
      late.forEach((p, i) => { if (i && has(p, [...ids])) expect(has(late[i - 1], [normal]), `${id} ${p.day}`).toBe(true) })
      for (const p of late) for (const i of p.plan.items) if ((ids as readonly string[]).includes(i.ex.id)) expect(i.seconds).toBeLessThanOrEqual(30)
    }
  })
  it('the 5-minute version is cold: no plough, no oversplit, no stand, no leg behind the head, and never much longer holds than usual', () => {
    const deep = ['ploughbed', 'plough', 'kneesears', 'frontbend', 'split', 'splitup', 'oversplitback', 'oversplit', 'oversplitboth', 'middle', 'middleover1', 'middleover', 'foottoface', 'legtoshoulder', 'lbhlying', 'lbh', 'bothshoulders', 'lbh2', 'reachback', 'lungehead', 'cheststand', 'cheststandwall', 'bridge']
    for (const { state, day } of all.filter((_, i) => i % 3 === 0)) {
      for (const i of plan(state, evening(addDays('2027-01-04', day + 1)), true).items) expect(deep).not.toContain(i.ex.id)
    }
    const p = plan(simulate({ count: 1 }).state, evening('2027-01-05'), true)
    expect(p.items.find((i) => i.ex.id === 'frog')!.seconds).toBe(45)
  })
  it('the first meeting with every exercise leaves time to read, and says what can go wrong', () => {
    const met = new Set<string>()
    for (const { plan: p } of all) for (const i of p.items) {
      if (!met.has(i.ex.id)) { expect(i.fresh, i.ex.id).toBe(true); expect(i.ready).toBeGreaterThanOrEqual(30) }
      met.add(i.ex.id)
    }
  })
})

describe('easier times', () => {
  it('every sixth week is easy: one set, nothing new', () => {
    const { plans } = simulate({ count: 84, yes: stay })
    const easy = plans.filter((p) => p.plan.easy === 'week').map((p) => p.day)
    expect(easy).toEqual([35, 36, 37, 38, 39, 40, 41, 77, 78, 79, 80, 81, 82, 83])
    expect(plans[36].plan.minutes).toBeLessThan(plans[34].plan.minutes)
    expect(plans[36].offered).toBeUndefined()
  })
  it('after a break it starts lower, and says so', () => {
    const base = setLevel(simulate({ count: 34, yes: stay }).state, 'front', 3)
    const s = { ...base, tracks: { ...base.tracks, front: { lv: 3, n: 11 } } }
    const last = s.log.at(-1)!.d
    expect(settle(s, addDays(last, 7))).toBe(s)
    expect(settle(s, addDays(last, 8)).tracks.front).toEqual({ lv: 3, n: 5 })
    expect(settle(s, addDays(last, 14)).tracks.front).toEqual({ lv: 3, n: 5 })
    expect(settle(s, addDays(last, 15)).tracks.front).toEqual({ lv: 2, n: 5 })
    expect(settle(s, addDays(last, 28)).tracks.front).toEqual({ lv: 2, n: 5 })
    expect(settle(s, addDays(last, 29)).tracks.front).toEqual({ lv: 1, n: 0 })
    expect(settle(s, addDays(last, 60)).tracks.front).toEqual({ lv: 1, n: 0 })
    expect(plan(s, evening(addDays(last, 9))).easy).toBe('back')
    // lowered once only, also when the session is started, left and finished later
    const once = settle(s, addDays(last, 14))
    expect(settle(once, addDays(last, 14))).toBe(once)
    expect(settle(once, addDays(last, 16))).toBe(once)
    expect(plan(s, evening(addDays(last, 1))).easy).not.toBe('back')
  })
  it('asks "floor or bed?" only when it changes something', () => {
    expect(placesDiffer(fresh(), evening('2027-01-04'))).toBe(false)
    expect(placesDiffer(simulate({ count: 12 }).state, evening('2027-01-16'))).toBe(true)
  })
  it('in bed there is no split, bridge, squat or neck-loaded exercise; in the morning no deep rounding', () => {
    const floorOnly = ALL.filter((e) => e.bed).map((e) => e.id)
    for (const id of ['split', 'bridge', 'squat', 'plough', 'lbh', 'cheststand', 'forearmstand']) expect(floorOnly).toContain(id)
    const rounding = ALL.filter((e) => e.am).map((e) => e.id)
    const { plans } = simulate({ count: 400 })
    for (const { state, day } of plans) for (const add of [1, 2]) {
      const key = addDays('2027-01-04', day + add)
      for (const short of [false, true]) {
        const bed = plan({ ...state, bed: key }, evening(key), short)
        for (const i of bed.items) expect(floorOnly).not.toContain(i.ex.id)
        // no holes in the bar at the top when something is left out
        expect([...new Set(bed.items.map((i) => i.group))]).toEqual(Array.from({ length: bed.items.at(-1)!.group + 1 }, (_, g) => g))
        for (const i of plan(state, evening(key, 7), short).items) expect(rounding).not.toContain(i.ex.id)
        for (const i of plan({ ...state, bed: key }, evening(key, 7), short).items) expect([...floorOnly, ...rounding]).not.toContain(i.ex.id)
      }
    }
  })
  it('"in bed" is only for the day it was chosen', () => {
    const s = { ...setLevel(simulate({ count: 30, yes: stay }).state, 'middle', 4), bed: '2027-02-04' }
    const picture = (key: string) => plan(s, evening(key)).items.find((i) => i.track === 'middle')?.ex.id ?? plan(s, evening(key)).items.find((i) => i.track === 'front')!.ex.id
    expect(picture('2027-02-04')).toBe('halfsplit')
    const b = finish(s, plan(s, evening('2027-02-04')), new Set(['front']), evening('2027-02-04'))
    const at = (key: string) => plan(b, evening(key)).items.find((i) => i.track === 'middle')!.ex.id
    expect(at('2027-02-04')).toBe('frog')
    expect(at('2027-02-05')).toBe('middle')
  })
  it('stand-ins count half', () => {
    const s0: State = { ...fresh(), log: [{ d: '2027-01-04', s: 'A', m: 11 }] }
    const p = plan(s0, evening('2027-01-05', 7))
    expect(p.items.some((i) => i.track === 'fold' && i.ex.id === 'halfsplit' && i.standIn)).toBe(true)
    const s = finish(s0, p, new Set(p.items.map((i) => i.track)), evening('2027-01-05', 7))
    expect(s.tracks.fold.n).toBe(0.5)
    expect(s.tracks.middle.n).toBe(1)
  })
})

describe('the question after a session', () => {
  it('"not yet" on some ladders does not keep the others waiting', () => {
    const stuck = ['front', 'hipflex', 'shoulders', 'back', 'middle', 'instep', 'toes', 'straddle']
    const { state, plans } = simulate({ count: 365, yes: (t) => !stuck.includes(t) })
    const asked = new Set(plans.map((p) => p.offered))
    for (const t of stuck) { expect(asked, t).toContain(t); expect(state.tracks[t].lv, t).toBe(0) }
    // everything else that could move did
    expect(Object.values(TRACKS).filter((t) => t.levels.length > 1 && !stuck.includes(t.id) && open(state, t.id, 1) && levelOf(state, t.id) === 0).map((t) => t.id)).toEqual([])
  })
})

describe('days and storage', () => {
  it('after a long break no ladder stands higher than what it needs from the others', () => {
    const { plans } = simulate({ count: 1100 })
    for (const count of [300, 420, 540, 660, 780, 900, 1100]) for (const gap of [15, 22, 30, 90]) {
      const { state } = plans[count - 1]
      const s = settle(state, addDays(state.log.at(-1)!.d, gap))
      for (const id of Object.keys(s.tracks)) expect(open(s, id, levelOf(s, id)), `${id} after ${count} days and ${gap} away`).toBe(true)
    }
  })
  it('counts calendar days in local time, also over the clock change', () => {
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2)
    expect(addDays('2027-03-27', 2)).toBe('2027-03-29')
    expect(dayKey(new Date(2027, 0, 5, 1, 30))).toBe('2027-01-04')
    expect(week('2027-01-06')).toEqual(['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09', '2027-01-10'])
    const twice = { ...fresh(), log: [{ d: '2027-01-04', s: 'A', m: 11 }, { d: '2027-01-04', s: 'B', m: 11 }] }
    expect(daysTrained(twice)).toBe(1)
  })
  it('survives broken or strange saved data', () => {
    expect(parse(null)).toBeNull()
    expect(parse('{')).toBeNull()
    expect(parse('[]')).toBeNull()
    expect(parse(JSON.stringify({ v: 2 }))).toBeNull()
    const ok = simulate({ count: 9 }).state
    expect(parse(JSON.stringify(ok))).toEqual(ok)
    // a part that is missing or strange costs only that part
    const { tracks: _, ...rest } = ok
    expect(parse(JSON.stringify(rest))!.log.length).toBe(9)
    expect(parse(JSON.stringify({ ...ok, seen: null, tracks: { ...ok.tracks, front: { lv: null, n: 'x' }, middle: 3 } }))!.tracks).toMatchObject({ front: { lv: 0, n: 0 } })
    // a ladder that got shorter in an update must not break the plan
    const odd = { ...ok, tracks: { ...ok.tracks, front: { lv: 99, n: 3 } } }
    expect(() => plan(odd, evening('2027-02-01'))).not.toThrow()
  })
})