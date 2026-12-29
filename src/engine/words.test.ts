import { describe, expect, it } from 'vitest'
import { ALL, EX } from './exercises'
import { INSTEAD, SPOTS } from './hurt'
import { ALSO, GOALS, SESSIONS, TRACKS } from './program'

/* The app has few words. Every one of them is counted here. */

const words = (text: string) => text.split(/\s+/).filter(Boolean).length
const most = (text: string | undefined, n: number, where: string) => { if (text !== undefined) expect(words(text), `${where}: "${text}"`).toBeLessThanOrEqual(n) }

describe('the words', () => {
  it('every text is short enough to read from the floor', () => {
    for (const e of ALL) {
      most(e.name, 4, e.id)
      for (const t of [e.how, e.mind, e.first, e.out, e.feel, e.tip, e.deeper]) most(t, 8, e.id)
      most(e.hold, 4, e.id)
      for (const t of e.press ?? []) most(t, 5, e.id)
      most(e.risk, 12, e.id)
      most(e.why, 5, e.id)
      for (const t of e.sides?.say ?? []) most(t, 5, e.id)
    }
    for (const t of Object.values(TRACKS)) for (const l of t.levels) {
      most(l.step, 5, `${t.id} ${l.ex}`)
      most(l.ready, 12, `${t.id} ${l.ex}`)
      most(l.higher?.how, 8, `${t.id} ${l.ex}`)
      most(l.choice, 12, `${t.id} ${l.ex}`)
    }
    for (const s of SPOTS) most(s.name, 5, s.id)
  })
  it('every stretch says the one thing most people get wrong, and nothing the hold says anyway', () => {
    // what goes up and down says it with every time
    for (const e of ALL) { expect(!!e.tip, e.id).toBe(!e.tempo); if (e.tip) expect([e.how, e.hold, e.mind], e.id).not.toContain(e.tip) }
  })
  it('no sentence hides in what has to be read at a glance', () => {
    for (const e of ALL) for (const t of [e.name, e.how, e.hold, e.tip ?? '', ...(e.press ?? []), ...(e.arch ?? [])]) expect(t, e.id).not.toMatch(/[.!?;:]/)
    // a warning is one or two whole sentences
    for (const e of ALL) if (e.risk) expect(e.risk, e.id).toMatch(/^[A-Z].*\.$/)
  })
  it('the same picture has one name, and two different names never mean the same', () => {
    // the split keeps its name on the way down: its steps have their own words
    const steps = new Set(['front', 'middle'].flatMap((t) => TRACKS[t].levels.filter((l) => l.step).map((l) => l.ex)))
    const others = ALL.filter((e) => !steps.has(e.id)).map((e) => e.name)
    expect(new Set(others).size).toBe(others.length)
    for (const t of ['front', 'middle']) {
      const names = TRACKS[t].levels.map((l) => l.step ?? EX[l.ex].name)
      expect(new Set(names).size, t).toBe(names.length)
    }
  })
  it('every step but the last says what to look for, as one question', () => {
    for (const t of Object.values(TRACKS)) t.levels.forEach((l, n) => {
      if (n === t.levels.length - 1 && !l.higher) return expect(l.ready, `${t.id} ${l.ex}`).toBe('')
      expect(l.ready, `${t.id} ${l.ex}`).toMatch(/^[A-Z][^.?!]+\?$/)
      expect(l.ready.split(/\s+/).length, l.ready).toBeLessThanOrEqual(12)
    })
  })
  it('one side is always named, never "this side" or "other side"', () => {
    for (const e of ALL) if (e.sides) for (const t of e.sides.say) expect(t, e.id).toMatch(/left|right/i)
    for (const e of ALL) if (e.sides) expect(e.sides.say[0]).not.toBe(e.sides.say[1])
  })
  it('what is risky says so, and says what to do', () => {
    for (const e of ALL) if (e.care) { expect(e.risk, e.id).toBeTruthy(); expect(e.risk, e.id).toMatch(/Come out|come out|helper|Slide back/) }
  })
})

describe('the program holds together', () => {
  it('every picture, stand-in, preparation and gate exists', () => {
    for (const e of ALL) for (const x of [e.without, e.am, ...Object.values(e.home ?? {})]) if (x && x !== '-') expect(EX[x], `${e.id} ${x}`).toBeDefined()
    for (const t of Object.values(TRACKS)) for (const l of t.levels) {
      for (const x of [l.ex, l.prep, l.rest, l.first, l.low, l.easy, l.later, l.open, l.quiet?.ex]) if (x) expect(EX[x], `${t.id} ${x}`).toBeDefined()
      for (const [tr, n] of l.needs ?? []) expect(TRACKS[tr].levels[n], `${tr} ${n}`).toBeDefined()
    }
    for (const s of SESSIONS) {
      expect(TRACKS[s.hero]).toBeDefined()
      for (const x of s.slots) expect(TRACKS[x.track], x.track).toBeDefined()
      for (const x of s.bed) { expect(TRACKS[x.track], x.track).toBeDefined(); if (x.ex) expect(EX[x.ex], x.ex).toBeDefined() }
    }
    for (const g of GOALS) { for (const k of [...g.way, ...g.help]) expect(TRACKS[k], k).toBeDefined(); expect(EX[g.picture], g.id).toBeDefined() }
    // and every ladder leads to one of the goals or helps with one: nothing is in the program for its own sake. The others wait until somebody adds them
    for (const [k, t] of Object.entries(TRACKS)) { expect(GOALS.some((g) => g.way.includes(k) || g.help.includes(k)), k).toBe(!t.extra); expect(ALSO.way.includes(k), k).toBe(!!t.extra) }
    for (const m of Object.values(INSTEAD)) for (const [a, b] of Object.entries(m)) expect(EX[a] && EX[b], `${a} ${b}`).toBeDefined()
    // "For …" is one line next to the pause button
    for (const t of Object.values(TRACKS)) expect(t.goal.length, t.goal).toBeLessThanOrEqual(21)
  })
  it('what needs something says what comes instead, and that chain ends', () => {
    for (const e of ALL) {
      expect(!!e.need, e.id).toBe(!!e.without)
      let x = e, k = 0
      while (x.without && x.without !== '-') { x = EX[x.without]; expect(++k, e.id).toBeLessThan(5) }
    }
    // the morning version is one that may be done in the morning
    for (const e of ALL) if (e.am && e.am !== '-') expect(EX[e.am].am, e.id).toBeUndefined()
  })
  it('no exercise is left without a place', () => {
    const used = new Set<string>()
    for (const t of Object.values(TRACKS)) if (t.more) used.add(t.more)
    for (const t of Object.values(TRACKS)) for (const l of t.levels) for (const x of [l.ex, l.prep, l.rest, l.first, l.low, l.easy, l.later, l.open, l.quiet?.ex]) if (x) used.add(x)
    for (const e of ALL) for (const x of [e.without, e.am, ...Object.values(e.home ?? {})]) if (x) used.add(x)
    for (const s of SESSIONS) for (const x of s.bed) if (x.ex) used.add(x.ex)
    for (const s of SESSIONS) for (const x of s.slots) if (x.between) used.add(x.between)
    // the figure four is only there for a knee that hurts now
    for (const m of Object.values(INSTEAD)) for (const x of Object.values(m)) used.add(x)
    expect(ALL.map((e) => e.id).filter((id) => !used.has(id))).toEqual([])
  })
  it('there are only stretches: whatever does not add range says why it is there', () => {
    const range = (id: string) => Object.entries(EX[id].works).filter(([m]) => !['strong', 'wrist', 'neck'].includes(m)).reduce((s, [, v]) => s + v, 0)
    const others = ALL.filter((e) => e.why).map((e) => e.id).sort()
    // the points in the pause are no stretch either: they take nobody a second of one
    expect(others).toEqual(['airpoint', 'chinlift', 'dropback', 'forearmscorpion', 'forearmstand', 'standup', 'wrists'])
    for (const e of ALL) if (!e.why) expect(range(e.id), e.id).toBeGreaterThanOrEqual(0.9)
    // what is strength and balance more than stretching is asked for first
    for (const id of ['dropback', 'standup']) expect(TRACKS.back.levels.find((l) => l.ex === id)!.choice).toBeTruthy()
  })
  it('every ladder says what it is for and has its place in a session', () => {
    for (const t of Object.values(TRACKS)) {
      expect(t.goal, t.id).not.toBe('')
      expect(SESSIONS.some((x) => x.slots.some((y) => y.track === t.id)), t.id).toBe(true)
    }
  })
  it('the machine is only ever a second way: no step, no bed line and no stand-in needs it', () => {
    const own = ['machine']
    for (const t of Object.values(TRACKS)) for (const l of t.levels) for (const x of [l.ex, l.first, l.open, l.quiet?.ex, l.rest, l.prep]) expect(own).not.toContain(x)
    for (const e of ALL) for (const x of [e.without, e.am]) expect(own).not.toContain(x)
  })
})
