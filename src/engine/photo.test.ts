import { describe, expect, it } from 'vitest'
import { addDays, dateName } from '@/lib/day'
import { changeOf, EVERY, fits, marksOf, measureOf, photoDone, photoDue, photoHold, photoIn, photoLater, photoNow, photoOff, photoSoon, POSES, posesOf, SERIES, titleOf, type Marks, type Pose } from './photo'
import { plan, setLevel } from './plan'
import { GOALS, TRACKS } from './program'
import { begin, go, room } from './run'
import { smallQuestion } from './session'
import { simulate } from './simulate'
import { fresh, parse } from './store'
import type { PlayItem, State } from './types'

const START = '2027-01-04', day = (n: number) => addDays(START, n), trained = simulate({ count: 60, yes: () => false, place: 'home' })
const log = (...s: ('A' | 'B')[]): State => ({ ...fresh(), log: s.map((x, i) => ({ d: day(i), s: x, m: 20 })) })
const holds = (items: PlayItem[]) => items.flatMap((_, n) => { const p = photoHold(items, n); return p ? [{ n, p }] : [] })

describe('when a photo is due', () => {
  it('not on the first day, then every four weeks, each goal for itself', () => {
    expect(photoDue(fresh(), 'front', START)).toBe(false)
    expect(photoDue(log('A'), 'front', day(2))).toBe(true)
    expect(photoDue(log('A'), 'middle', day(2))).toBe(false)
    expect(photoDue(log('A', 'B'), 'middle', day(2))).toBe(true)
    const s = photoDone(log('A', 'B', 'A'), 'front', day(2))
    expect(photoIn(s, 'front', day(3))).toBe(EVERY - 1)
    expect(photoDue(s, 'front', day(2 + EVERY - 1))).toBe(false)
    expect(photoDue(s, 'front', day(2 + EVERY))).toBe(true)
    expect(photoDue(s, 'middle', day(3))).toBe(true)
  })
  it('nobody tapped on it: again in a week. Asked for by hand: at once, even on the first day', () => {
    const s = photoSoon(log('A', 'B'), 'front', day(2))
    expect(photoIn(s, 'front', day(2))).toBe(7)
    expect(photoDue(s, 'front', day(9))).toBe(true)
    expect(photoDue(photoNow(fresh(), 'middle'), 'middle', START)).toBe(true)
  })
  it('asked for by hand, and then not wanted: it is due when it was before', () => {
    for (const s of [log('A', 'B'), photoDone(log('A', 'B'), 'front', day(1)), photoSoon(log('A', 'B'), 'front', day(1))]) {
      const off = photoOff(photoNow(photoNow(s, 'front'), 'front'), 'front')
      for (const n of [2, 9, 30]) expect(photoIn(off, 'front', day(n))).toBe(photoIn(s, 'front', day(n)))
      expect(parse(JSON.stringify(off))).toEqual(parse(JSON.stringify({ ...s, photo: off.photo })))
    }
    // it was taken after all: the old day is forgotten
    expect(photoOff(photoNow(photoDone(photoNow(photoDone(log('A'), 'front', day(1)), 'front'), 'front', day(5)), 'front'), 'front').photo).toEqual({ front: day(5) })
  })
  it('feet and round back are asked about after a session, one on a day, and not before a few of them', () => {
    const quiet = (s: State): State => ({ ...s, told: ['up'], kit: ['machine'] })
    expect(smallQuestion(quiet(log('A', 'B')), day(1))).toBeUndefined()
    const s = quiet(log('A', 'B', 'A', 'B'))
    expect(smallQuestion(s, day(3))).toEqual({ kind: 'photo', goal: 'feet' })
    expect(smallQuestion(photoDone(s, 'feet', day(3)), day(3))).toEqual({ kind: 'photo', goal: 'knot' })
    expect(smallQuestion(photoDone(photoDone(s, 'feet', day(3)), 'knot', day(3)), day(3))).toBeUndefined()
    const last = s.log.at(-1)!
    for (const e of [{ bed: true as const }, { short: true as const }]) expect(smallQuestion({ ...s, log: [...s.log.slice(0, -1), { ...last, ...e }] }, day(3))?.kind).not.toBe('photo')
  })
  it('it is kept with the progress, and nonsense is not', () => {
    const s = photoNow(photoDone(log('A'), 'feet', day(3)), 'front')
    expect(parse(JSON.stringify(s))!.photo).toEqual({ feet: day(3), front: 'now' })
    expect(parse(JSON.stringify({ ...s, photo: { feet: 'soon', back: day(1), middle: 5, knot: null } }))!.photo).toEqual({})
    expect(parse(JSON.stringify({ ...s, photo: 'x' }))!.photo).toBeUndefined()
    expect(parse(JSON.stringify(log('A')))!.photo).toBeUndefined()
  })
})

describe('the hold it is taken in', () => {
  it('is the last one of the split of the day, on each side, in every session', () => {
    for (const { plan: p } of trained.plans) {
      const h = holds(p.items)
      expect(h.map((x) => x.p), p.session.id).toEqual(p.session.id === 'A' ? ['frontleft', 'frontright'] : ['middle'])
      for (const { n, p: pose } of h) {
        const i = p.items[n]
        expect(i.ex.id).not.toBe('machine')
        expect(i.track).toBe(POSES[pose].goal)
        // warm: some of the same split was held before, and nothing of it comes after
        expect(p.items.slice(0, n).some((x) => x.track === i.track)).toBe(true)
        expect(photoLater(p.items, n)).toBe(n !== h.at(-1)!.n)
      }
      // both legs in one go: the phone stays where it is
      if (h.length > 1) expect(h[1].n - h[0].n).toBe(1)
    }
  })
  it('on every step of both ladders, past flat too', () => {
    for (const [t, kind] of [['front', 'A'], ['middle', 'B']] as const) for (let lv = 0; lv < TRACKS[t].levels.length + 3; lv++) {
      const s = setLevel(trained.state, t, lv, day(40)), log = s.log.at(-1)!.s === kind ? s.log.slice(0, -1) : s.log
      const p = plan({ ...s, log }, new Date(`${addDays(log.at(-1)!.d, 1)}T19:00`))
      expect(p.session.id).toBe(kind)
      expect(holds(p.items).map((x) => x.p), `${t} ${lv}`).toEqual(posesOf(t))
    }
  })
  it('there is time to walk back from the phone, and none is lost', () => {
    const { items } = trained.plans[0].plan, n = holds(items)[0].n, r = { ...begin(items), n, t: 9 }, x = room(r, 30)
    expect(x).toMatchObject({ n, phase: 'ready', t: 0 })
    expect(x.items[n].ready).toBe(30)
    expect(room({ ...r, items: items.map((i) => ({ ...i, ready: 45 })) }, 30).items[n].ready).toBe(45)
    expect(go(x).items[n].seconds).toBe(items[n].seconds)
  })
})

describe('what can be measured', () => {
  const at = (pose: Pose, ...m: number[][]) => measureOf(pose, m.map(([x, y]) => [x / 400, y / 300]) as Marks)
  it('a split: flat is 180, past it more, and a crooked phone changes nothing', () => {
    expect(at('middle', [50, 200], [200, 200], [350, 200])).toBe(180)
    expect(at('frontleft', [50, 250], [200, 200], [350, 250])).toBeCloseTo(143, 0)
    expect(at('frontright', [50, 150], [200, 200], [350, 150])).toBeCloseTo(217, 0)
    // turned by 5 degrees
    const turn = (x: number, y: number, a = 0.087) => [200 + (x - 200) * Math.cos(a) - (y - 200) * Math.sin(a), 200 + (x - 200) * Math.sin(a) + (y - 200) * Math.cos(a)]
    expect(at('middle', turn(60, 240), turn(200, 200), turn(340, 240))).toBe(at('middle', [60, 240], [200, 200], [340, 240]))
  })
  it('a foot: 180 is one line with the shin, more when it goes past, about 90 when it is pulled up; the same for both feet', () => {
    expect(at('point', [40, 200], [200, 200], [360, 200])).toBe(180)
    expect(at('point', [40, 200], [200, 200], [340, 230])!).toBeGreaterThan(185)
    expect(at('point', [40, 200], [200, 200], [340, 170])!).toBeLessThan(175)
    expect(at('flex', [40, 200], [200, 200], [200, 60])).toBe(90)
    expect(at('flex', [40, 200], [200, 200], [170, 60])!).toBeLessThan(85)
    const same = (pose: Pose, m: number[][]) => expect(at(pose, ...m.map(([x, y]) => [400 - x, y]))).toBe(at(pose, ...m))
    same('point', [[40, 200], [200, 200], [340, 230]])
    same('flex', [[40, 200], [200, 200], [170, 60]])
  })
  it('the arch: how high it is, in percent of its length, wherever the phone stands', () => {
    expect(at('arch', [100, 250], [200, 220], [300, 250])).toBe(15)
    expect(at('arch', [300, 250], [200, 220], [100, 250])).toBe(15)
    expect(at('arch', [100, 125], [150, 110], [200, 125])).toBe(15)
    expect(at('round', [1, 1], [2, 2], [3, 3])).toBeUndefined()
  })
  it('small differences are none, and less is more when the foot is pulled up', () => {
    expect(changeOf('middle', 150, 152)).toBe('About the same')
    expect(changeOf('middle', 150, 157)).toBe('About 7° further')
    expect(changeOf('frontleft', 157, 150)).toBe('About 7° less')
    expect(changeOf('flex', 95, 85)).toBe('About 10° further')
    expect(changeOf('arch', 15, 17)).toBe('About 2 % higher')
  })
  it('the dots begin somewhere sensible, and the other foot looks the other way', () => {
    for (const pose of posesOf('feet')) {
      const l = marksOf({ pose, foot: 'left' })!, r = marksOf({ pose, foot: 'right' })!
      expect(l.map(([x]) => +(1 - x).toFixed(3))).toEqual(r.map(([x]) => +x.toFixed(3)))
      expect(measureOf(pose, l)).toBe(measureOf(pose, r))
    }
    expect(measureOf('point', POSES.point.marks!)!).toBeGreaterThan(150)
    expect(measureOf('flex', POSES.flex.marks!)!).toBeLessThan(105)
    expect(titleOf({ pose: 'point', foot: 'left' })).toBe('Point, left foot')
  })
})

describe('the words', () => {
  it('every goal has its positions, and every position says where the phone stands', () => {
    expect(GOALS.map((g) => g.id).toSorted()).toEqual(Object.keys(SERIES).toSorted())
    expect(posesOf('back')).toEqual([])
    for (const [id, p] of Object.entries(POSES)) {
      expect(posesOf(p.goal), id).toContain(id)
      for (const t of [p.where, p.far, p.act]) expect(t.split(' ').length, t).toBeLessThanOrEqual(12)
      expect(!!p.dots, id).toBe(!!p.marks)
    }
  })
  it('a date has its year only when it is another one', () => {
    expect(dateName('2027-01-19', '2027-03-01')).toBe('19 January')
    expect(dateName('2026-12-28', '2027-03-01')).toBe('28 December 2026')
  })
})

describe('all of them as a short film', () => {
  const at = (m: Marks, f: { k: number; x: number; y: number }) => m.map(([x, y]) => [x * f.k + f.x, y * f.k + f.y])
  it('the body stays in its place and in its size, and no edge is ever seen', () => {
    // the same split from a little further away, and a little to the side; the hip sinks
    const all: Marks[] = [[[0.14, 0.72], [0.5, 0.56], [0.86, 0.72]], [[0.2, 0.7], [0.52, 0.6], [0.84, 0.7]], [[0.12, 0.74], [0.49, 0.7], [0.86, 0.74]]], f = fits('frontleft', all), feet = all.map((m, i) => at(m, f[i])).map(([a, , c]) => [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2])
    for (const x of f) { expect(x.k).toBeGreaterThanOrEqual(1); expect(x.k).toBeLessThanOrEqual(1.6); for (const y of [x.x, x.y]) { expect(y).toBeLessThanOrEqual(0); expect(y + x.k).toBeGreaterThanOrEqual(1 - 1e-9) } }
    for (const x of feet) { expect(Math.abs(x[0] - feet[0][0])).toBeLessThan(0.03); expect(Math.abs(x[1] - feet[0][1])).toBeLessThan(0.03) }
    const hips = all.map((m, i) => at(m, f[i])[1][1])
    expect(hips[2]).toBeGreaterThan(hips[0])
  })
  it('without dots on every one they are shown as they are', () => {
    const m = POSES.middle.marks!
    expect(fits('middle', [m, undefined, m])).toEqual(Array.from({ length: 3 }, () => ({ k: 1, x: 0, y: 0 })))
    expect(fits('round', [undefined, undefined])).toHaveLength(2)
  })
})
