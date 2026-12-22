import { describe, expect, it } from 'vitest'
import { ALL, EX } from './exercises'
import { SESSIONS, TRACKS, GOALS } from './program'
import { PROOF, SOURCES } from './proof'
import { daysTrained, easier, exerciseOf, finish, joins, levelOf, nextSession, notYet, offer, open, placesDiffer, plan, question, reply, rungOf, setLevel, settle, trains } from './plan'
import { fresh, parse } from './store'
import { simulate, weekly } from './simulate'
import { addDays, dayKey, daysBetween, week } from '@/lib/day'
import type { State } from './types'

const evening = (key: string, hour = 20) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, hour) }
const stay = () => false
/** past flat, weight on the neck, a leg behind the head: short holds, and only every second time */
const isDeep = (track: string, ex: string) => { const l = TRACKS[track].levels.find((x) => x.ex === ex); return !!l?.rest && !!l.grow }

describe('the words', () => {
  it('every name has at most 4 words and every cue at most 8', () => {
    for (const e of ALL) {
      expect(e.name.split(/\s+/).length, e.name).toBeLessThanOrEqual(4)
      expect(e.cue.split(/\s+/).length, e.cue).toBeLessThanOrEqual(8)
      expect((e.mind ?? '').split(/\s+/).length, e.mind).toBeLessThanOrEqual(8)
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
      // the app says "Yes, if ..." and "Next step when ...": a whole sentence has to follow
      expect(l.ready, l.ex).toMatch(/^(You|Your|The|A|It) .+\.$/)
    })
  })
})

describe('the program holds together', () => {
  it('all pictures, stand-ins, preparations and gates exist', () => {
    for (const e of ALL) for (const x of [e.bed, e.am]) if (x && x !== '-') expect(EX[x], x).toBeDefined()
    for (const t of Object.values(TRACKS)) for (const l of t.levels) {
      expect(EX[l.ex], l.ex).toBeDefined()
      for (const x of [l.prep, l.rest]) if (x) expect(EX[x], x).toBeDefined()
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
    for (const t of Object.values(TRACKS)) for (const l of t.levels) for (const x of [l.ex, l.prep, l.rest]) if (x) used.add(x)
    for (const e of ALL) for (const x of [e.bed, e.am]) if (x) used.add(x)
    expect(ALL.map((e) => e.id).filter((id) => !used.has(id))).toEqual([])
  })
  it('there are only stretches: every exercise adds range somewhere', () => {
    // the only exceptions: what makes neck and wrists ready before they carry weight, and the forearm stand, a goal itself
    const ready = ['headpress', 'chinlift', 'wrists'], stand = ['forearmstand', 'forearmscorpion']
    for (const e of ALL) if (![...ready, ...stand].includes(e.id)) {
      const range = Object.entries(e.works).filter(([m]) => !['strong', 'wrist', 'neck'].includes(m)).reduce((s, [, v]) => s + v, 0)
      expect(range, e.id).toBeGreaterThanOrEqual(0.9)
      expect(e.why, e.id).toBeUndefined()
    } else {
      // whatever is no stretch says why it is there
      expect(e.why, e.id).toBeTruthy()
      expect(e.why!.split(/\s+/).length, e.why).toBeLessThanOrEqual(5)
    }
    // and nobody meets those before the ladders ask for them
    const { plans } = simulate({ count: 60, yes: stay })
    for (const { plan: p } of plans) for (const i of p.items) expect([...ready, ...stand]).not.toContain(i.ex.id)
  })
  it('nothing is in here because somebody thought it up: a study, or at least two coaches who work independently', () => {
    expect(Object.keys(PROOF).sort()).toEqual(ALL.map((e) => e.id).sort())
    const used = new Set<string>()
    for (const e of ALL) {
      const { by, from } = PROOF[e.id]
      for (const s of from) { expect(SOURCES[s], `${e.id} ${s}`).toBeDefined(); used.add(s) }
      const studies = from.filter((s) => SOURCES[s][2]), people = new Set(from.filter((s) => !SOURCES[s][2]).map((s) => SOURCES[s][0]))
      if (by === 'coaches') expect(people.size, e.id).toBeGreaterThanOrEqual(2)
      else expect(studies.length, e.id).toBeGreaterThanOrEqual(1)
    }
    expect(Object.keys(SOURCES).filter((s) => !used.has(s))).toEqual([])
  })
  it('every ladder says what it is for, and has its place in a session', () => {
    for (const t of Object.values(TRACKS)) {
      expect(t.goal, t.id).not.toBe('')
      expect(SESSIONS.some((x) => x.slots.some((y) => y.tracks.includes(t.id))), t.id).toBe(true)
    }
  })
  it('gates can all be reached: someone who always says yes gets to the end of every ladder', () => {
    const { state } = simulate({ count: 900 })
    for (const t of Object.values(TRACKS)) expect(levelOf(state, t.id), t.id).toBe(t.levels.length - 1)
  })
})

describe('the order inside a session', () => {
  const all = [simulate({ count: 70, yes: stay }).plans, simulate({ count: 700 }).plans].flat().map((p) => p.plan)
  const at = (p: (typeof all)[number], track: string) => p.items.findIndex((i) => i.track === track)
  const end = (p: (typeof all)[number], track: string) => p.items.findLastIndex((i) => i.track === track)
  const at0 = (p: (typeof all)[number], track: string) => at(p, track) >= 0
  it('the split itself comes from the first day on, right after the stretches that open it', () => {
    const [a, b] = all
    expect(a.items.some((i) => i.ex.id === 'splithands') && b.items.some((i) => i.ex.id === 'middlehands')).toBe(true)
    for (const p of all) {
      const before = [...new Set(p.items.slice(0, at(p, p.session.hero)).map((i) => i.track))]
      // close to the floor the split opens itself
      const flat = p.items.some((i) => i.track === 'front') && !at0(p, 'hams')
      expect(before, p.session.id).toEqual(p.session.id === 'B' ? ['straddle'] : flat ? ['hipflex'] : ['hipflex', 'hams'])
    }
    // the half split stays until then
    for (const { plan: p, state } of simulate({ count: 300 }).plans) if (p.session.id === 'A' && levelOf(state, 'front') < 3) expect(at0(p, 'hams')).toBe(true)
  })
  it('the main goal is done in the first two thirds of the session, also with one more set', () => {
    for (const p of all) {
      const time = (n: number) => p.items.slice(0, n).reduce((s, i) => s + i.ready + i.seconds, 0)
      expect(time(end(p, p.session.hero) + 1) / time(p.items.length), `${p.session.id} ${p.items.map((i) => i.ex.id)}`).toBeLessThanOrEqual(0.67)
    }
  })
  it('what no goal waits for comes last, so stopping early costs nothing that matters', () => {
    const small = ['twist', 'side']
    expect(all.filter((p) => p.items.some((i) => small.includes(i.track))).length).toBeGreaterThan(400)
    for (const p of all) for (const t of small) if (at(p, t) >= 0) expect(end(p, t)).toBe(p.items.length - 1)
  })
  it('neck and wrists get ready before anything loads them: right before it, or earlier in the same session', () => {
    let met = 0
    for (const p of all) p.items.forEach((i, n) => {
      const need = TRACKS[i.track].levels.find((l) => l.ex === i.ex.id)?.prep
      if (!need || i.standIn || i.prep || i.set > 1) return
      met++
      expect(p.items.slice(0, n).some((x) => x.ex.id === need), `${i.ex.id} needs ${need}`).toBe(true)
    })
    expect(met).toBeGreaterThan(300)
    // and never the same preparation twice
    for (const p of all) for (const x of ['headpress', 'chinlift', 'wrists']) expect(p.items.filter((i) => i.ex.id === x).length).toBeLessThanOrEqual(1)
  })
  it('a deep picture never comes cold: one normal set of the easier one first', () => {
    let met = 0
    for (const p of all) for (const t of ['hipflex', 'front', 'middle', 'fold', 'hips']) {
      const deep = p.items.findIndex((i) => isDeep(t, i.ex.id))
      if (deep < 0) continue
      met++
      const easier = TRACKS[t].levels.find((l) => l.ex === p.items[deep].ex.id)!.rest
      const before = p.items.slice(0, deep).filter((i) => i.track === t && i.ex.id === easier)
      expect(before.length, `${p.items[deep].ex.id} after ${easier}`).toBeGreaterThan(0)
      expect(before[0].seconds).toBeGreaterThanOrEqual(45)
    }
    expect(met).toBeGreaterThan(300)
  })
  it('feet to head stay in the program: they open the standing scorpion, with their own short hold', () => {
    const later = all.filter((p) => p.items.some((i) => i.ex.id === 'standscorpion' || i.ex.id === 'needle'))
    expect(later.length).toBeGreaterThan(20)
    for (const p of later) expect(p.items.find((i) => i.track === 'back')).toMatchObject({ ex: { id: 'scorpion' }, seconds: 30 })
  })
  it('shoulders and upper back open before the back bends, and the back bends before it carries', () => {
    for (const p of all) {
      if (at(p, 'back') >= 0) expect(end(p, 'shoulders')).toBeLessThan(at(p, 'back'))
      if (at(p, 'stand') >= 0) expect(end(p, 'back')).toBeLessThan(at(p, 'stand'))
    }
  })
})

describe('session length', () => {
  it('about 10 minutes in the first week, then about 15, later 15 to 18, and never more than 20', () => {
    const { plans } = simulate({ count: 1100 })
    for (const p of plans.slice(0, 6)) expect(p.plan.minutes, `day ${p.day}`).toBeLessThanOrEqual(12)
    for (const p of plans.slice(0, 35)) expect(p.plan.minutes, `day ${p.day} ${p.plan.session.id}`).toBeLessThanOrEqual(16)
    for (const p of plans) expect(p.plan.minutes, `day ${p.day} ${p.plan.session.id}`).toBeLessThanOrEqual(20)
    for (const p of plans) expect(p.plan.minutes).toBeGreaterThanOrEqual(8)
  })
  it('never more than 20 minutes, whoever trains: always yes, never, now and then, or only the splits stall', () => {
    const answers: ((t: string, i: number) => boolean)[] = [stay, (_, i) => i % 2 === 0, (_, i) => i % 3 === 0, (_, i) => i % 5 === 0, (t) => t !== 'front' && t !== 'middle', (t) => t === 'front' || t === 'middle']
    for (const yes of answers) {
      const { plans } = simulate({ count: 1000, yes })
      expect(Math.max(...plans.map((p) => p.plan.minutes))).toBeLessThanOrEqual(20)
      // and the small extras are still there most of the time: they give way first when a session gets too long
      const late = plans.slice(150).map((p) => p.plan)
      expect(late.filter((p) => p.items.some((i) => ['twist', 'side'].includes(i.track))).length / late.length).toBeGreaterThan(0.65)
    }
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
  // minutes a week, per side: more than 10 for the splits, more than 5 for every other goal
  const enough = (w: ReturnType<typeof weekly>, when: string) => {
    for (const m of ['ham', 'add', 'hipflex'] as const) expect(w[m], `${m} ${when}`).toBeGreaterThanOrEqual(9.5)
    for (const m of ['hip', 'round', 'shoulder', 'upback', 'instep', 'toes'] as const) expect(w[m], `${m} ${when}`).toBeGreaterThanOrEqual(5)
  }
  it('reaches the minutes the research asks for in the third week, and keeps them', () => {
    const first = simulate({ count: 70, yes: stay }).plans
    enough(weekly(first.filter((p) => p.day >= 14 && p.day < 28).map((p) => p.plan), 2), 'weeks 3-4')
    const all = simulate({ count: 1100 }).plans
    for (const from of [42, 84, 126, 182, 273, 364, 546, 728, 910]) {
      const w = weekly(all.filter((p) => p.day >= from && p.day < from + 42).map((p) => p.plan), 6)
      enough(w, `from day ${from}`)
      // the backbend itself, once hips, shoulders and upper back let it happen
      if (from > 90) expect(w.back, `back from day ${from}`).toBeGreaterThanOrEqual(3)
      // the rest of full-body contortion joins in the fourth month
      if (from > 120) for (const m of ['neck', 'side', 'twist'] as const) expect(w[m], `${m} from day ${from}`).toBeGreaterThanOrEqual(1)
    }
  })
  it('also when every session is in bed, or every one early in the morning', () => {
    for (const o of [{ bed: true }, { hour: 7 }]) {
      const w = (count: number, from: number, yes?: typeof stay) => weekly(simulate({ count, yes, ...o }).plans.filter((p) => p.day >= from).map((p) => p.plan), (count - from) / 7)
      for (const [m, x] of [[w(28, 14, stay), 'weeks 3-4'], [w(100, 58), 'month 3'], [w(364, 322), 'the end of the first year']] as const) {
        for (const k of ['ham', 'add', 'hipflex'] as const) expect(m[k], `${k} ${x} ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(8)
        for (const k of ['hip', 'shoulder', 'upback', 'instep', 'toes'] as const) expect(m[k], `${k} ${x} ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(5)
      }
    }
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
  it('holds grow from 30 to 45 to 60 seconds, also where a ladder comes every day', () => {
    const { plans } = simulate({ count: 30, yes: stay })
    const times = plans.filter((p) => p.plan.session.id === 'A').map((p) => p.plan.items.find((i) => i.track === 'front')!.seconds)
    expect(times.slice(0, 3)).toEqual([30, 30, 30])
    expect(times.slice(3, 6)).toEqual([45, 45, 45])
    expect(times.slice(6)).toEqual(times.slice(6).map(() => 60))
    const feet = plans.map((p) => p.plan.items.find((i) => i.track === 'instep')!.seconds)
    expect([feet[0], feet[5], feet[6], feet[11], feet[12]]).toEqual([30, 30, 45, 45, 60])
  })
  it('asks one question at most, never in the first two weeks, and "not yet" keeps quiet for a while', () => {
    const { plans } = simulate({ count: 60, yes: stay })
    expect(plans.slice(0, 14).every((p) => !p.offered)).toBe(true)
    expect(plans[14].offered).toBe('front')
    expect(plans[15].offered).toBe('middle')
    let s: State = plans.find((p) => p.offered)!.state
    const id = plans.find((p) => p.offered)!.offered!
    s = notYet(s, id)
    const p = plan(s, evening('2027-03-10'))
    expect(offer(s, p, new Set(p.items.map((i) => i.track)))).not.toBe(id)
  })
  it('a new picture starts with the middle hold, one that is past flat or loads the neck with the short one', () => {
    let s = simulate({ count: 30, yes: stay }).state
    s = setLevel(s, 'front', 1)
    expect(s.tracks.front).toEqual({ lv: 1, n: 3, ask: 11 })
    s = setLevel(s, 'front', 0)
    // it was there before: the question comes back after 4 sessions, not 8
    expect(s.tracks.front).toEqual({ lv: 0, n: 3, ask: 7, best: 1 })
    expect(setLevel(s, 'front', -1)).toBe(s)
    for (const [t, lv] of [['front', 3], ['middle', 3], ['fold', 3], ['hips', 6], ['stand', 1]] as const) expect(setLevel(s, t, lv).tracks[t].n, t).toBe(0)
    expect(setLevel(s, 'instep', 1).tracks.instep).toEqual({ lv: 1, n: 6, ask: 22 })
  })
  it('in long holds: two presses of 10 seconds, or a little deeper every 30 seconds; the short version has no presses', () => {
    const { plans, state } = simulate({ count: 30, yes: stay })
    for (const { plan: p } of plans) for (const i of p.items) {
      const at = (sound: string) => i.beats.filter((b) => b.sound === sound).map((b) => b.at)
      if (at('press').length) {
        expect(at('press')).toEqual([i.seconds - 40, i.seconds - 20])
        expect(at('release')).toEqual([i.seconds - 30, i.seconds - 10])
        expect(at('press')[0], i.ex.id).toBeGreaterThanOrEqual(i.move)
      } else expect(i.beats.map((b) => b.at)).toEqual(i.seconds >= 45 && !i.ex.tempo && !i.ex.still ? [30] : [])
    }
    const full = plans.at(-2)!.plan
    for (const t of ['front', 'hipflex', 'shoulders']) for (const i of full.items.filter((x) => x.track === t)) expect(i.beats, `${t} ${i.set}`).toHaveLength(4)
    expect(plan(state, evening('2027-02-04'), true).items.every((i) => i.beats.every((b) => b.sound !== 'press'))).toBe(true)
  })
  it('the first hold of every new area starts with slow in-and-out, and leaves time to stay', () => {
    const { plans } = simulate({ count: 200 })
    for (const { plan: p } of plans) for (const i of p.items) {
      if (i.ex.tempo) expect(i.move).toBe(i.seconds)
      else if (i.set > 0 || i.ex.still) expect(i.move, i.ex.id).toBe(0)
      else { expect(i.move, i.ex.id).toBeGreaterThanOrEqual(10); expect(i.seconds - i.move, i.ex.id).toBeGreaterThanOrEqual(10) }
    }
  })
  it('stuck on the main stretch: after three "not yet" it gets one more set, for about six weeks or until the user moves on', () => {
    let s = simulate({ count: 14, yes: stay }).state
    const count = (x: State) => { const p = plan(x, evening('2027-01-18')); return { p, n: p.items.filter((i) => i.track === p.session.hero && i.side !== 'right').length } }
    const hero = count(s).p.session.hero
    const before = count(s).n
    for (const more of [0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1]) {
      s = notYet(s, hero)
      expect(count(s).n).toBe(before + more)
    }
    expect(count(s).p.minutes).toBeLessThanOrEqual(20)
    expect(count(setLevel(s, hero, 1)).n).toBe(before)
  })
  it('skipped exercises do not move up', () => {
    let s = fresh()
    const p = plan(s, evening('2027-01-04'))
    s = finish(s, p, new Set(['front']), evening('2027-01-04'))
    expect(s.tracks.front.n).toBe(1)
    expect(s.tracks.hipflex).toBeUndefined()
  })
  it('a chest stand never comes by itself: it takes a yes, and the chest on the floor', () => {
    const { plans } = simulate({ count: 500, yes: (t) => t !== 'stand' })
    const met = new Set(plans.flatMap((p) => p.plan.items.map((i) => i.ex.id)))
    expect(met).toContain('forearmstand')
    expect(met).not.toContain('cheststandwall')
    const picture = (t: string, id: string) => TRACKS[t].levels.findIndex((l) => l.ex === id)
    expect(TRACKS.stand.levels[picture('stand', 'cheststandwall')].needs).toEqual([['shoulders', picture('shoulders', 'puppychin')]])
    expect(TRACKS.stand.levels[0].needs).toEqual([['back', picture('back', 'bridgelong')]])
  })
  it('a ladder joins when it can, or when the user picks it', () => {
    const s = simulate({ count: 10, yes: stay }).state
    for (const t of ['stand', 'twist', 'side']) expect(trains(s, t), t).toBe(false)
    for (const t of GOALS) expect(trains(s, t), t).toBe(true)
    const picked = setLevel(s, 'side', 0)
    expect(trains(picked, 'side')).toBe(true)
    expect(plan(finish(picked, plan(picked, evening('2027-01-14')), new Set(['front']), evening('2027-01-14')), evening('2027-01-15')).items.some((i) => i.track === 'side')).toBe(true)
    // by itself: the chest stand once the long bridge is there, twists and side bends after about four months
    const { plans } = simulate({ count: 200 })
    const first = (t: string) => plans.findIndex((p) => p.plan.items.some((i) => i.track === t))
    expect(first('stand')).toBeGreaterThan(60)
    expect(first('twist')).toBeGreaterThan(100)
    expect(first('twist')).toBeLessThan(130)
  })
})

describe('the deep end', () => {
  const all = simulate({ count: 1100 }).plans
  const has = (p: (typeof all)[number], ids: string[]) => p.plan.items.some((i) => ids.includes(i.ex.id))
  it('a leg behind the head and the plough never meet in one session', () => {
    const legs = ['lbhlying', 'lbh', 'lbh2'], folds = ['ploughbed', 'plough', 'kneesears', 'frontbend']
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
      late.forEach((p, i) => { if (i && has(p, [...ids])) {
        expect(has(late[i - 1], [...ids]), `${id} ${p.day}`).toBe(false)
        expect(has(late[i - 1], [normal]), `${id} ${p.day}`).toBe(true)
      } })
      for (const p of late) for (const i of p.plan.items) if ((ids as readonly string[]).includes(i.ex.id)) expect(i.seconds).toBeLessThanOrEqual(30)
    }
  })
  it('past the last picture both oversplits go on one blanket at a time', () => {
    for (const id of ['front', 'middle'] as const) {
      const end = TRACKS[id].levels.length - 1
      let s = setLevel(simulate({ count: 34, yes: stay }).state, id, end)
      expect(TRACKS[id].levels[end].ready).toBeTruthy()
      expect(question(s, id).name).toBe('One more blanket')
      for (let k = 1; k <= 5; k++) {
        s = reply(s, id, true)
        expect([levelOf(s, id), rungOf(s, id)]).toEqual([end, end + k])
        expect(exerciseOf(s, id).cue).toBe(`${k + 1} blankets under each leg, hands take weight`)
        expect(exerciseOf(s, id).cue.split(' ').length).toBeLessThanOrEqual(8)
        // short holds again, and about a month until the next question
        expect(s.tracks[id].n).toBe(0)
        expect(s.tracks[id].ask).toBe(12)
      }
      // not without end, and a picture chosen by hand is the plain one again
      expect(rungOf(reply(s, id, true), id)).toBe(end + 5)
      expect(offer({ ...s, tracks: { ...s.tracks, [id]: { ...s.tracks[id], n: 99 } } }, plan(s, evening('2027-03-01')), new Set([id]))).toBeUndefined()
      expect(exerciseOf(setLevel(s, id, end), id)).toBe(EX[TRACKS[id].levels[end].ex])
      // two weeks away: one blanket less
      expect(rungOf(settle(s, addDays(s.log.at(-1)!.d, 20)), id)).toBe(end + 4)
      // "Easier" in the middle of a session: one blanket less, not another picture
      let today = addDays(s.log.at(-1)!.d, 1)
      let p = plan(s, evening(today))
      const deep = () => p.items.findIndex((i) => i.ex.id === TRACKS[id].levels[end].ex)
      for (let k = 0; deep() < 0 && k < 8; k++) {
        s = finish(s, p, new Set(p.items.map((i) => i.track)), evening(today))
        today = addDays(today, 1)
        p = plan(s, evening(today))
      }
      const at = deep()
      expect(p.items[at].ex.cue).toBe('6 blankets under each leg, hands take weight')
      const less = easier(s, p, at, evening(today))!
      expect(rungOf(less.state, id)).toBe(end + 4)
      expect(less.items.slice(at).some((i) => i.ex.cue === '5 blankets under each leg, hands take weight')).toBe(true)
    }
  })
  it('the 5-minute version is cold: no plough, no oversplit, no stand, no leg behind the head, and never much longer holds than usual', () => {
    const deep = ['ploughbed', 'plough', 'kneesears', 'frontbend', 'split', 'oversplitback', 'oversplit', 'oversplitboth', 'middle', 'middleover1', 'middleover', 'foottoface', 'legtoshoulder', 'tortoise', 'lbhlying', 'lbh', 'lbh2', 'reachback', 'lungehead', 'cheststand', 'cheststandwall', 'bridge']
    for (const { state, day } of all.filter((_, i) => i % 3 === 0)) {
      for (const i of plan(state, evening(addDays('2027-01-04', day + 1)), true).items) expect(deep).not.toContain(i.ex.id)
    }
    const p = plan(simulate({ count: 1 }).state, evening('2027-01-05'), true)
    expect(p.items.find((i) => i.ex.id === 'middlehands')!.seconds).toBe(45)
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
  it('the first session after a week away is easy: one set, no presses, no question', () => {
    const { state, plans } = simulate({ count: 42, yes: stay })
    const back = evening(addDays(state.log.at(-1)!.d, 9))
    const p = plan(state, back)
    expect(p.easy).toBe(true)
    expect(p.minutes).toBeLessThan(plans[40].plan.minutes)
    expect(p.items.every((i) => i.set === 0 && i.beats.every((b) => b.sound !== 'press'))).toBe(true)
    expect(offer(state, p, new Set(p.items.map((i) => i.track)))).toBeUndefined()
    expect(plans.some((x) => x.plan.easy)).toBe(false)
    // nothing past flat, no weight on the neck and no leg behind the head on that day
    for (const x of simulate({ count: 1100 }).plans.filter((_, i) => i % 7 === 0)) for (const off of [8, 9]) {
      for (const i of plan(x.state, evening(addDays(x.state.log.at(-1)!.d, off))).items) expect(isDeep(i.track, i.ex.id), i.ex.id).toBe(false)
    }
  })
  it('after a break it starts lower, and says so', () => {
    const base = setLevel(simulate({ count: 34, yes: stay }).state, 'front', 3)
    const s = { ...base, tracks: { ...base.tracks, front: { lv: 3, n: 7 } } }
    const last = s.log.at(-1)!.d
    expect(settle(s, addDays(last, 7))).toBe(s)
    // up to two weeks: a light first day, and nothing else changes
    expect(settle(s, addDays(last, 14))).toBe(s)
    expect(plan(s, evening(addDays(last, 9))).easy).toBe(true)
    expect(settle(s, addDays(last, 15)).tracks.front).toEqual({ lv: 2, n: 3, ask: 7, best: 3 })
    expect(settle(s, addDays(last, 28)).tracks.front).toEqual({ lv: 2, n: 3, ask: 7, best: 3 })
    expect(settle(s, addDays(last, 29)).tracks.front).toEqual({ lv: 1, n: 0, ask: 4, best: 3 })
    expect(settle(s, addDays(last, 60)).tracks.front).toEqual({ lv: 1, n: 0, ask: 4, best: 3 })
    // on the first picture the holds start again in the middle, or short after a month
    const first = { ...base, tracks: { ...base.tracks, front: { lv: 0, n: 7 } } }
    expect(settle(first, addDays(last, 20)).tracks.front).toEqual({ lv: 0, n: 3 })
    expect(settle(first, addDays(last, 40)).tracks.front).toEqual({ lv: 0, n: 0 })
    // lowered once only, also when the session is started, left and finished later
    const once = settle(s, addDays(last, 15))
    expect(settle(once, addDays(last, 15))).toBe(once)
    expect(settle(once, addDays(last, 17))).toBe(once)
    expect(plan(s, evening(addDays(last, 1))).easy).toBe(false)
  })
  it('what was there before a break comes back in half the time', () => {
    const base = setLevel(simulate({ count: 34, yes: stay }).state, 'middle', 2)
    const last = base.log.at(-1)!.d
    const back = (gap: number) => {
      const { plans } = simulate({ count: 90, start: { ...base, log: [...base.log.slice(0, -1), { ...base.log.at(-1)!, d: addDays('2027-01-04', -gap) }] } })
      return plans.filter((p) => p.plan.session.id === 'B').findIndex((p) => (p.state.tracks.middle?.lv ?? 0) >= 2) + 1
    }
    expect(last).toBeTruthy()
    // the light first day does not count, then 4 sessions for one picture, 8 for two
    expect(back(20)).toBeLessThanOrEqual(6)
    expect(back(40)).toBeLessThanOrEqual(10)
  })
  it('asks "floor or bed?" only when it changes something', () => {
    // both splits need a floor, from the first day on
    expect(placesDiffer(fresh(), evening('2027-01-04'))).toBe(true)
    expect(placesDiffer(simulate({ count: 1 }).state, evening('2027-01-05'))).toBe(true)
  })
  it('in bed there is no split, bridge or neck-loaded exercise; in the morning no deep rounding', () => {
    const floorOnly = ALL.filter((e) => e.bed).map((e) => e.id)
    for (const id of ['split', 'bridge', 'plough', 'lbh', 'cheststand', 'forearmstand']) expect(floorOnly).toContain(id)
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
    expect(picture('2027-02-04')).toBe('lungereach')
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
    const stuck = ['front', 'hipflex', 'shoulders', 'back', 'middle', 'instep', 'straddle']
    const { state, plans } = simulate({ count: 365, yes: (t) => !stuck.includes(t) })
    const asked = new Set(plans.map((p) => p.offered))
    for (const t of stuck) { expect(asked, t).toContain(t); expect(state.tracks[t].lv, t).toBe(0) }
    // everything else that could move did
    expect(Object.values(TRACKS).filter((t) => t.levels.length > 1 && !stuck.includes(t.id) && joins(state, t.id) && open(state, t.id, 1) && levelOf(state, t.id) === 0).map((t) => t.id)).toEqual([])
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
  it('the chest stand waits again when the bridge it needs went down', () => {
    const start = simulate({ count: 60, yes: stay }).state
    const s = ([['back', 4], ['shoulders', 2], ['stand', 0]] as const).reduce((x, [t, lv]) => setLevel(x, t, lv), start)
    const items = (x: State, off: number) => plan(x, evening(addDays(x.log.at(-1)!.d, off))).items.map((i) => i.track)
    expect(items(s, 1)).toContain('stand')
    expect(items(s, 20)).not.toContain('stand')
    expect(items(s, 20)).toContain('back')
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
    // the first program: the days stay, the ladders of the new one start at their first picture
    const { program: _p, ...old } = ok
    const moved = parse(JSON.stringify(old))!
    expect(moved.log).toEqual(ok.log)
    expect(moved.tracks).toEqual({})
    // a ladder that got shorter in an update must not break the plan
    const odd = { ...ok, tracks: { ...ok.tracks, front: { lv: 99, n: 3 } } }
    expect(() => plan(odd, evening('2027-02-01'))).not.toThrow()
  })
})