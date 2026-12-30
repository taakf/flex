import { beforeEach, expect, it, vi } from 'vitest'

vi.mock('react', () => import('./mini'))
vi.mock('motion/react', () => ({ MotionGlobalConfig: {} }))
const pic = { there: true }
vi.mock('@/ui/Stage', () => ({ there: () => pic.there }))
const heard = { sounds: [] as string[], said: [] as string[], cut: undefined as (() => void) | undefined }
vi.mock('@/lib/sound', () => ({ play: (x: string) => heard.sounds.push(x), sleepSound() {}, wakeSound() {}, onCut: (f: () => void) => { heard.cut = f; return () => { if (heard.cut === f) heard.cut = undefined } }, setSound() {}, setTalk() {}, speaker: async () => null }))

const box = new Map<string, string>()
const g = globalThis as any
g.localStorage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v), removeItem: (k: string) => box.delete(k) }
const on: Record<string, Set<() => void>> = {}
const add = (n: string, f: () => void) => { (on[n] ??= new Set()).add(f) }, off = (n: string, f: () => void) => { on[n]?.delete(f) }
g.document = { visibilityState: 'visible', addEventListener: add, removeEventListener: off }
g.addEventListener = add; g.removeEventListener = off; g.location = { search: '' }; g.window = g
let frames = new Map<number, (t: number) => void>(), time = 0, count = 0
g.requestAnimationFrame = (f: any) => { frames.set(++count, f); return count }
g.cancelAnimationFrame = (id: number) => { frames.delete(id) }
vi.spyOn(performance, 'now').mockImplementation(() => time)
/** so many seconds of the phone, 60 pictures each */
const pass = (s: number) => { for (let k = 0; k < s * 60; k++) { time += 1000 / 60; const f = frames; frames = new Map(); f.forEach((x) => x(time)) } }
const see = (state: string) => { g.document.visibilityState = state; for (const f of [...(on.visibilitychange ?? [])]) f() }

beforeEach(() => { box.clear(); frames = new Map(); pic.there = true; vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'setTimeout'] }) })
const all = async () => ({ mini: await import('./mini'), flex: await import('@/app/useFlex'), player: await import('@/app/usePlayer'), store: await import('@/engine/store'), sess: await import('@/engine/session'), hurt: await import('@/engine/hurt'), sim: await import('@/engine/simulate'), live: await import('@/engine/live') })
const nights = (d: string, h: number) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`)

async function app(when: Date, state?: any) {
  vi.setSystemTime(when)
  const x = await all()
  x.live.saveLive(null)
  x.store.update(() => ({ ...x.store.fresh(), told: ['intro'], ...state }))
  const f = x.mini.mount(() => x.flex.useFlex(true, true))
  const play = () => x.mini.mount(() => x.player.usePlayer({ start: { state: f.now.state, live: f.now.live }, bed: false, keep: f.now.keep, onOver: f.now.finish, onLeave: f.now.leave, late: f.now.late }))
  return { ...x, f, play, act: x.mini.act }
}

it('A. left the session, said on the first page that the knee hurts, went on: nothing for the knee comes', async () => {
  const a = await app(nights('2027-03-01', 20))
  a.act(() => a.f.now.start(false))
  let p = a.play()
  a.act(() => p.now.now()); pass(20)
  a.act(() => p.now.leave()); p.off()
  a.act(() => a.f.now.hurts('knee', true))
  a.act(() => a.f.now.goOn())
  p = a.play()
  const rest = p.now.run.items.slice(p.now.run.n).map((i: any) => i.ex.id)
  expect(rest.filter((id: string) => a.hurt.OUT.knee.includes(id))).toEqual([])
})

it('B. it hurt in the session; left, back after two hours: the warm-up is not what hurts', async () => {
  const a = await app(nights('2027-03-01', 15))
  a.act(() => a.f.now.start(false))
  let p = a.play()
  // into the third exercise
  while (p.now.item.track !== 'front') { a.act(() => p.now.now()); pass(3); a.act(() => p.now.next()) }
  a.act(() => p.now.now()); pass(20); a.act(() => p.now.pause())
  a.act(() => { p.now.hurts('thigh', false) }); a.act(() => p.now.rested('on')); pass(2)
  a.act(() => p.now.leave()); p.off()
  vi.setSystemTime(nights('2027-03-01', 17))
  a.act(() => a.f.now.goOn())
  p = a.play()
  expect(a.hurt.OUT.thigh).not.toContain(p.now.item.ex.id)
})

it('a call takes the sound away in the middle of a hold: the clock waits, and goes on after a tap', async () => {
  const a = await app(nights('2027-03-01', 20))
  a.act(() => a.f.now.start(false))
  const p = a.play()
  a.act(() => p.now.now()); pass(5)
  expect(p.now.paused).toBe(false)
  a.act(() => heard.cut!())
  expect(p.now.paused).toBe(true)
  const { t } = p.now.run; pass(20)
  expect(p.now.run.t).toBe(t)
  a.act(() => p.now.goOn()); pass(12)
  expect(p.now.run.t).toBeGreaterThan(t)
  p.off()
  expect(heard.cut).toBeUndefined()
})

it('C. the clock waits three seconds at most for a picture that does not come', async () => {
  const a = await app(nights('2027-03-01', 20))
  a.act(() => a.f.now.start(false))
  pic.there = false
  const p = a.play()
  pass(3 + 10)
  const at13 = p.now.view.seconds
  pass(60)
  let more = 73; while (p.now.run.phase === 'ready' && more < 600) { pass(1); more++ }
  expect(at13).toBeLessThanOrEqual(21)
})

it('D. the phone was locked in the middle of a hold for three hours: warm again first, or at least the whole time to get ready', async () => {
  const a = await app(nights('2027-03-01', 12))
  a.act(() => a.f.now.start(false))
  const p = a.play()
  while (p.now.item.track !== 'front') { a.act(() => p.now.now()); pass(3); a.act(() => p.now.next()) }
  a.act(() => p.now.now()); pass(20)
  see('hidden')
  vi.setSystemTime(nights('2027-03-01', 15))
  a.act(() => see('visible'))
  expect(a.f.now.screen).toBe('play')
  a.act(() => p.now.goOn())
  expect(p.now.item.prep || p.now.run.phase === 'ready').toBe(true)
})

it('E. paused right after a change, then "Next" in the pause: the next exercise', async () => {
  const a = await app(nights('2027-03-01', 20))
  a.act(() => a.f.now.start(false))
  const p = a.play()
  a.act(() => p.now.now())
  // out of the one before already
  while (p.now.run.n === 0 || p.now.run.t < 0) pass(0.1)
  a.act(() => p.now.pause())
  const was = p.now.item.ex.id
  a.act(() => p.now.next())
  expect(p.now.item.ex.id).not.toBe(was)
})


it('F. a groin that hurts, middle split day: something can be done, and no button does nothing', async () => {
  const a = await app(nights('2027-03-02', 20), { log: [{ d: '2027-03-01', s: 'A', m: 20 }] })
  a.act(() => a.f.now.hurts('groin', false))
  const short = a.f.now.short.items.length
  a.act(() => a.f.now.start(!!short))
  expect(a.f.now.screen).toBe('play')
})

it('G. it hurts in the last exercise, the phone is put away there and the app is closed by the phone: what hurts is not offered again', async () => {
  const a = await app(nights('2027-03-01', 20))
  a.act(() => a.f.now.start(false))
  const p = a.play()
  while (p.now.item.track !== 'instep') { a.act(() => p.now.now()); pass(3); a.act(() => p.now.next()) }
  a.act(() => p.now.now()); pass(20); a.act(() => p.now.pause())
  a.act(() => { p.now.hurts('foot', true) })
  see('hidden'); p.off(); a.f.off()
  vi.setSystemTime(nights('2027-03-01', 21)); g.document.visibilityState = 'visible'
  a.sess.countLeft(undefined, true)
  const f = a.mini.mount(() => a.flex.useFlex(true, true))
  expect(f.now.live?.run.items.slice(f.now.live.run.n).filter((i: any) => a.hurt.OUT.foot.includes(i.ex.id)) ?? []).toEqual([])
})

it('H. nobody is there to help, the phone was locked: "Next" in the pause leaves the exercise out', async () => {
  const a = await app(nights('2027-03-01', 20), { tracks: { stand: { lv: 1, n: 0 }, back: { lv: 3, n: 1 }, shoulders: { lv: 1, n: 1 }, fold: { lv: 1, n: 1 } }, log: Array.from({ length: 30 }, (_, i) => ({ d: `2027-01-${String(i + 1).padStart(2, '0')}`, s: i % 2 ? 'B' : 'A', m: 20 })).concat([{ d: '2027-02-28', s: 'B', m: 20 }]) })
  a.act(() => a.f.now.start(false))
  const p = a.play()
  for (let k = 0; k < 400 && !p.now.waits; k++) { a.act(() => p.now.next()); pass(1.1) }
  see('hidden'); see('visible')
  const was = p.now.item.ex.id
  a.act(() => p.now.next())
  // it was the last one: then the session is over
  expect(p.now.item.ex.id !== was || a.f.now.screen !== 'play').toBe(true)
})

it('I. too hard, and then it hurts: the harder one does not come back, not now and not tomorrow', async () => {
  const a = await app(nights('2027-03-02', 20), { tracks: { round: { lv: 1, n: 2 } }, log: [{ d: '2027-03-01', s: 'A', m: 20 }] })
  a.act(() => a.f.now.start(false))
  const p = a.play()
  while (p.now.item.track !== 'round') { a.act(() => p.now.now()); pass(3); a.act(() => p.now.next()) }
  const hard = p.now.item.ex.id
  a.act(() => p.now.now()); pass(10); a.act(() => p.now.pause()); a.act(() => p.now.easier())
  a.act(() => p.now.now()); pass(10); a.act(() => p.now.pause())
  a.act(() => { p.now.hurts('back', false) }); a.act(() => p.now.rested('on'))
  expect(p.now.item.ex.id).not.toBe(hard)
})

it('J. made quiet, the app closed, and loud again: the voice is back', async () => {
  const a = await app(nights('2027-03-01', 20), { voice: true })
  a.act(() => a.f.now.mute(true)); a.f.off()
  const f = a.mini.mount(() => a.flex.useFlex(true, true))
  a.act(() => f.now.mute(false))
  expect(f.now.state.voice).toBe(true)
})


it('K. session left, one stretch looked at on its own, app closed: the session is still there', async () => {
  const a = await app(nights('2027-03-01', 20))
  a.act(() => a.f.now.start(false))
  let p = a.play()
  while (p.now.item.track !== 'front') { a.act(() => p.now.now()); while (p.now.run.phase === 'work') pass(1); if (p.now.run.n > 60) break }
  a.act(() => p.now.leave()); p.off()
  const before = a.live.readLive()!
  a.act(() => a.f.now.alone('puppy'))
  const solo = a.mini.mount(() => a.player.usePlayer({ start: { state: a.f.now.state, live: a.f.now.solo! }, bed: false, keep: () => {}, onOver: a.f.now.leaveAlone, onLeave: a.f.now.leaveAlone }))
  a.act(() => solo.now.now()); pass(20)
  a.act(() => solo.now.leave()); solo.off(); a.f.off()
  const f = a.mini.mount(() => a.flex.useFlex(true, true))
  vi.setSystemTime(nights('2027-03-02', 20)); a.sess.countLeft()
  expect(f.now.live?.run.items.length).toBe(before.run.items.length)
})


it('L. as K, but the stretch on its own was half done: what is in the log on the next day', async () => {
  const a = await app(nights('2027-03-01', 20))
  a.act(() => a.f.now.start(false))
  let p = a.play()
  a.act(() => p.now.now()); pass(20)
  a.act(() => p.now.leave()); p.off()
  a.act(() => a.f.now.alone('puppy'))
  const solo = a.mini.mount(() => a.player.usePlayer({ start: { state: a.f.now.state, live: a.f.now.solo! }, bed: false, keep: () => {}, onOver: a.f.now.leaveAlone, onLeave: a.f.now.leaveAlone }))
  a.act(() => solo.now.now()); while (solo.now.run.n === 0) pass(1); pass(3)
  a.act(() => solo.now.pause()); a.act(() => solo.now.leave()); solo.off(); a.f.off()
  vi.setSystemTime(nights('2027-03-02', 20)); a.sess.countLeft()
  expect(a.store.getState().log.filter((e: any) => !e.part)).toEqual([])
})

it('M. a step that was reached in the middle of a session stays in the list, whatever is kept or answered after it', async () => {
  const a = await app(nights('2027-01-04', 20))
  a.act(() => a.f.now.start(false))
  const p = a.play()
  a.act(() => p.now.now()); pass(4); a.act(() => p.now.pause())
  expect(p.now.harder).toBeTruthy()
  a.act(() => p.now.harder()); a.act(() => p.now.answer(true))
  const steps = () => (a.store.getState().steps ?? []).map((x: any) => x.t), first = steps()
  expect(first).toHaveLength(1)
  pass(14)
  expect(steps()).toEqual(first)
  // to the end, with every question answered
  while (!a.f.now.ended) { a.act(() => p.now.now()); pass(40); a.act(() => p.now.next()) }
  expect(steps()).toEqual(first)
  if (a.f.now.ended.hero) a.act(() => a.f.now.sank('forearm'))
  for (const q of [...a.f.now.ended.asks]) { a.act(() => a.f.now.say(q, true)); expect(steps()).toEqual(expect.arrayContaining([...first, q.track])) }
  p.off()
})

it('N. the phone was put away one second before a hold began: there is time again to get into position', async () => {
  const a = await app(nights('2027-01-04', 20))
  a.act(() => a.f.now.start(false))
  let p = a.play()
  pass(p.now.item.ready - 1)
  expect(p.now.run.phase).toBe('ready')
  a.act(() => p.now.leave()); p.off()
  vi.setSystemTime(nights('2027-01-04', 20).getTime() + 12 * 60_000)
  a.act(() => a.f.now.goOn())
  p = a.play()
  expect(p.now.run.phase).toBe('ready')
  expect(p.now.run.items[p.now.run.n].ready - p.now.run.t).toBeGreaterThanOrEqual(Math.min(15, p.now.item.ready))
  p.off()
})

it('O. "Too easy" and then "Not yet" right before a hold begins: it does not begin at once', async () => {
  const a = await app(nights('2027-01-04', 20))
  a.act(() => a.f.now.start(false))
  const p = a.play()
  pass(p.now.item.ready - 1); a.act(() => p.now.pause()); a.act(() => p.now.harder()); a.act(() => p.now.answer(false))
  expect(p.now.run.phase).toBe('ready')
  expect(p.now.run.items[p.now.run.n].ready - p.now.run.t).toBeGreaterThanOrEqual(Math.min(10, p.now.item.ready))
  p.off()
})

/** to the end of the session that runs, every hold in full */
const finish = (a: any, p: any) => { for (let k = 0; !a.f.now.ended && k < 90; k++) { if (p.now.run.phase === 'ready') a.act(() => p.now.now()); a.act(() => pass(30)) } expect(a.f.now.ended).toBeTruthy() }

it('P. another progress is loaded while a session waits: that session goes with the old one', async () => {
  const a = await app(nights('2027-01-04', 20))
  a.act(() => a.f.now.start(false))
  const p = a.play()
  a.act(() => p.now.now()); pass(20); a.act(() => p.now.leave()); p.off()
  expect(a.f.now.live).toBeTruthy()
  const copy = JSON.stringify({ ...a.store.fresh(), told: ['intro'] })
  a.act(() => { expect(a.f.now.load(copy)).toBe(true) })
  expect(a.f.now.live).toBeNull()
  expect(a.live.readLive()).toBeNull()
})

it('Q. the photo of a session is written after its end: it is noted, and the answers stay', async () => {
  const a = await app(nights('2027-01-04', 20))
  a.act(() => a.f.now.start(false))
  const p = a.play()
  finish(a, p)
  expect(a.f.now.ended.hero).toBe('front')
  a.act(() => a.f.now.sank('flat'))
  expect(a.store.getState().tracks.front.lv).toBeGreaterThan(0)
  const before = JSON.stringify(a.store.getState().tracks), log = JSON.stringify(a.store.getState().log)
  a.act(() => p.now.note((s: any) => ({ ...s, photo: { ...s.photo, front: '2027-01-04' } })))
  expect(a.store.getState().photo?.front).toBe('2027-01-04')
  expect(JSON.stringify(a.store.getState().tracks)).toBe(before)
  expect(JSON.stringify(a.store.getState().log)).toBe(log)
  for (const q of a.f.now.ended.asks) a.act(() => a.f.now.say(q, false))
  expect(a.store.getState().photo?.front).toBe('2027-01-04')
  p.off()
})

it('R. begun before four in the morning, answered after it: the answer counts for the day of the session', async () => {
  const a = await app(new Date('2027-01-05T03:40:00'))
  a.act(() => a.f.now.start(false))
  const p = a.play()
  finish(a, p)
  vi.setSystemTime(new Date('2027-01-05T04:10:00')); see('visible')
  expect(a.f.now.today).toBe('2027-01-05')
  a.act(() => a.f.now.sank('flat'))
  expect(a.store.getState().tracks[a.f.now.ended.hero].since).toBe('2027-01-04')
  p.off()
})

it('S. after a session at two in the night "tomorrow" is the session of the day that begins', async () => {
  const { tomorrow } = (await all()).sess, { sessionNow } = await import('@/engine/plan'), { fresh } = (await all()).store
  const s = { ...fresh(), log: [{ d: '2027-01-03', s: 'B', m: 20 }, { d: '2027-01-04', s: 'A', m: 20 }] } as any
  expect(tomorrow(s, '2027-01-04', 2).id).toBe(sessionNow(s, new Date('2027-01-05T12:00')).id)
  expect(tomorrow(s, '2027-01-04', 20).id).toBe(sessionNow(s, new Date('2027-01-05T20:00')).id)
})

/** a session that waits after its first stretch */
const waiting = async (skip = 0) => {
  const a = await app(nights('2027-01-06', 20))
  a.act(() => a.f.now.start(false))
  const p = a.play()
  a.act(() => p.now.now()); pass(40)
  while (skip && p.now.run.n < p.now.run.items.length - skip) a.act(() => p.now.next())
  a.act(() => p.now.leave()); p.off()
  const l = a.f.now.live!
  return { ...a, ids: () => a.f.now.live?.run.items.map((i: any) => `${i.ex.id} ${i.side} ${i.seconds}`), before: l.run.items.map((i: any) => `${i.ex.id} ${i.side} ${i.seconds}`) }
}

it('T. "My knee hurts" was a wrong tap: the session that waits is whole again, also on the shelf', async () => {
  const a = await waiting()
  a.act(() => a.f.now.hurts('knee', false))
  expect(a.ids()!.length).toBeLessThan(a.before.length)
  a.act(() => a.f.now.notHurt('knee'))
  expect(a.ids()).toEqual(a.before)
  expect(a.f.now.live!.hurt).toBeFalsy()
  expect(a.live.readLive()!.run.items.length).toBe(a.before.length)
  // two places, one of them wrong: only the other one rests
  a.act(() => a.f.now.hurts('knee', false)); a.act(() => a.f.now.hurts('neck', false)); a.act(() => a.f.now.notHurt('knee'))
  const both = a.ids()
  a.act(() => a.f.now.notHurt('neck')); a.act(() => a.f.now.hurts('neck', false))
  expect(a.ids()).toEqual(both)
})

it('U. sore, and then ready after all: nothing of it stays in the session that waits', async () => {
  const a = await waiting()
  a.act(() => a.f.now.sore(true, ['front']))
  expect(a.f.now.live!.plan.sore).toBeTruthy()
  a.act(() => a.f.now.sore(false))
  expect(a.ids()).toEqual(a.before)
  expect(a.f.now.live!.plan.sore).toBeFalsy()
})

it('V. the last stretch hurts, so the session that waited has ended: a wrong tap brings it back, and nothing was counted', async () => {
  const a = await waiting(1), log = a.store.getState().log.length, before = JSON.stringify(a.store.getState())
  expect(a.f.now.live!.run.items.at(-1).ex.id).toBe('heelsit')
  a.act(() => a.f.now.hurts('foot', false))
  expect(a.f.now.live).toBeNull()
  expect(a.live.readLive()).toBeNull()
  expect(a.store.getState().log.length).toBe(log + 1)
  a.act(() => a.f.now.notHurt('foot'))
  expect(a.ids()).toEqual(a.before)
  expect(JSON.parse(JSON.stringify(a.store.getState()))).toEqual(JSON.parse(before))
  // on the next day it is over for good
  a.act(() => a.f.now.hurts('foot', false))
  vi.setSystemTime(nights('2027-01-07', 20)); see('visible')
  a.act(() => a.f.now.notHurt('foot'))
  expect(a.f.now.live).toBeNull()
  expect(a.store.getState().log.length).toBe(log + 1)
})

/** somebody after so many sessions, on the evening of the next day */
const later = async (count: number, day = 1, h = 20, more: any = {}) => {
  const { simulate } = await import('@/engine/simulate'), { addDays } = await import('@/lib/day'), { state } = simulate({ count })
  return app(nights(addDays(state.log.at(-1)!.d, day), h), { ...state, told: ['intro'], ...more })
}
const heldOf = (items: any[], n = items.length) => { const all: Record<string, number> = {}; for (const i of items.slice(0, n)) if (!i.stiff && !i.prep) all[`${i.slot} ${i.ex.id} ${i.side} ${i.set}`] = (all[`${i.slot} ${i.ex.id} ${i.side} ${i.set}`] ?? 0) + 1; return all }
/** up to this hold, everything before it held */
const upTo = (a: any, p: any, here: (i: any) => boolean) => { for (let k = 0; k < 90 && !here(p.now.item); k++) { a.act(() => p.now.now()); pass(p.now.item.seconds + 1) } if (p.now.run.over || !here(p.now.item)) throw new Error('it does not come') }

it('W. sore, said on the right side of a round: the left one that was held does not come once more', async () => {
  for (const day of [1, 2]) {
    const a = await later(40, day), hero = 'front'
    a.act(() => a.f.now.start(false))
    let p = a.play()
    if (a.f.now.live!.plan.session.hero !== hero) { p.off(); continue }
    upTo(a, p, (i) => i.track === hero && i.side === 1 && !i.prep)
    a.act(() => p.now.now()); pass(10); a.act(() => p.now.leave()); p.off()
    a.act(() => a.f.now.sore(true, ['upper'])); a.act(() => a.f.now.goOn()); p = a.play()
    expect(Math.max(...Object.values(heldOf(p.now.run.items)))).toBe(1)
    p.off()
    return
  }
  throw new Error('no front split day')
})

it('X. back after two hours, and then the wrist hurts in the warm-up: the rounds of the split that were held stay done', async () => {
  const a = await later(40, 1)
  a.act(() => a.f.now.start(false))
  let p = a.play()
  const { hero } = a.f.now.live!.plan.session
  upTo(a, p, (i) => i.track === hero && i.set === 2 && !i.prep)
  a.act(() => p.now.now()); pass(10); a.act(() => p.now.leave()); p.off()
  vi.setSystemTime(Date.now() + 2 * 3600_000)
  a.act(() => a.f.now.goOn()); p = a.play()
  a.act(() => p.now.now()); pass(5); a.act(() => p.now.pause())
  a.act(() => { p.now.hurts('wrist', false) }); a.act(() => p.now.rested('on'))
  expect(Math.max(...Object.values(heldOf(p.now.run.items)))).toBe(1)
  p.off()
})

it('Y. a step that was chosen while a session waits is not asked about at its end, and not counted as trained', async () => {
  const { nextRung, rungOf } = await import('@/engine/plan')
  let met = 0
  for (const count of [6, 7, 9, 12, 13]) {
    const a = await later(count)
    a.act(() => a.f.now.start(false))
    const track = a.f.now.live!.plan.asks.map((q: any) => q.track).find((t: string) => !['front', 'middle'].includes(t) && nextRung(a.store.getState(), t) !== undefined)
    if (!track) continue
    met++
    let p = a.play()
    a.act(() => p.now.now()); pass(40); a.act(() => p.now.leave()); p.off()
    const was = rungOf(a.store.getState(), track)
    a.act(() => a.f.now.choose(track, nextRung(a.store.getState(), track)!))
    a.act(() => a.f.now.goOn()); p = a.play(); finish(a, p)
    expect(a.f.now.ended!.asks.map((q: any) => q.track)).not.toContain(track)
    expect(a.store.getState().tracks[track]).toMatchObject({ lv: was + 1, n: 0 })
    p.off()
  }
  expect(met).toBeGreaterThan(0)
})

it('Z. another time to get into position counts in the session that waits, too', async () => {
  const a = await waiting(), ready = () => a.f.now.live!.run.items.slice(a.f.now.live!.run.n + 1).map((i: any) => i.ready), before = ready()
  a.act(() => a.f.now.setPace('long'))
  expect(ready()).toEqual(before.map((x: number) => Math.round(x * 1.4)))
  expect(a.live.readLive()!.run.items.at(-1)!.ready).toBe(ready().at(-1))
  a.act(() => a.f.now.setPace(undefined))
  expect(ready()).toEqual(before)
  // said to hurt, then another time, then it was a wrong tap: whole again, with the new time
  a.act(() => a.f.now.hurts('knee', false)); a.act(() => a.f.now.setPace('short')); a.act(() => a.f.now.notHurt('knee'))
  expect(a.ids()).toEqual(a.before)
  expect(ready()).toEqual(before.map((x: number) => Math.round(x * 0.7)))
})

it('AA. only a few more minutes: what hurts then makes it no longer again', async () => {
  const { toGo } = await import('@/engine/run')
  for (const spot of ['neck', 'foot', 'wrist'] as const) {
    const a = await later(40, 1)
    a.act(() => a.f.now.start(false))
    const p = a.play()
    a.act(() => p.now.now()); pass(20); a.act(() => p.now.pause()); a.act(() => p.now.shorter!.go()); a.act(() => p.now.goOn())
    while (toGo(p.now.run) > 170) { a.act(() => p.now.now()); pass(8) }
    a.act(() => p.now.pause())
    const left = toGo(p.now.run)
    a.act(() => { p.now.hurts(spot, false) }); a.act(() => p.now.rested('on'))
    // the hold itself begins again, with the way into it
    if (!p.now.run.over) expect(toGo(p.now.run), spot).toBeLessThanOrEqual(left + p.now.item.seconds + 40)
    p.off()
  }
})

it('AB. it hurt in the session, and on the first page that was a wrong tap: the rest is whole again and asks as always', async () => {
  const a = await later(40, 1)
  a.act(() => a.f.now.start(false))
  const all = a.f.now.live!.run.items.length, asks = a.f.now.live!.plan.asks.length
  let p = a.play()
  a.act(() => p.now.now()); pass(20); a.act(() => p.now.pause())
  a.act(() => { p.now.hurts('knee', false) }); a.act(() => p.now.rested('on')); a.act(() => p.now.leave()); p.off()
  expect(a.f.now.live!.run.items.length).toBeLessThan(all)
  a.act(() => a.f.now.notHurt('knee'))
  a.act(() => a.f.now.goOn()); p = a.play()
  expect(p.now.run.items.length).toBe(all)
  expect(a.f.now.live!.hurt).toBeUndefined()
  expect(a.f.now.live!.plan.asks.length).toBe(asks)
  finish(a, p); p.off()
  expect(a.store.getState().log.at(-1)!.hurt).toBeUndefined()
})

it('AC. a ladder that was taken out while a session waits stays out', async () => {
  const { setLevel } = await import('@/engine/plan'), { simulate } = await import('@/engine/simulate')
  let s = simulate({ count: 21 }).state
  for (const t of ['back', 'shoulders']) s = setLevel(s, t, 0, s.log.at(-1)!.d)
  for (const day of [1, 2]) {
    const { addDays } = await import('@/lib/day'), a = await app(nights(addDays(s.log.at(-1)!.d, day), 20), { ...s, told: ['intro'] })
    a.act(() => a.f.now.start(false))
    let p = a.play()
    a.act(() => p.now.now()); pass(40); a.act(() => p.now.leave()); p.off()
    for (const t of ['back', 'shoulders']) a.act(() => a.f.now.takeOut(t))
    a.act(() => a.f.now.goOn()); p = a.play(); finish(a, p); p.off()
    expect(Object.keys(a.store.getState().tracks).filter((t) => ['back', 'shoulders'].includes(t))).toEqual([])
  }
})

it('AD. "Too easy", then the phone was locked: back means this hold, and what was held of it is not lost', async () => {
  const a = await later(6)
  a.act(() => a.f.now.start(false))
  const p = a.play()
  for (let k = 0; k < 60; k++) {
    a.act(() => p.now.now()); pass(20); a.act(() => p.now.pause())
    if (p.now.harder && p.now.item.side === 1) break
    a.act(() => p.now.goOn()); pass(p.now.item.seconds)
  }
  const n = p.now.run.n, work = p.now.run.work[p.now.item.track] ?? 0, { track } = p.now.item
  a.act(() => p.now.harder!())
  expect(p.now.ask).toBeDefined()
  see('hidden'); see('visible')
  expect(p.now.paused).toBe(true)
  const kept = a.live.readLive()!
  a.act(() => p.now.back())
  expect([p.now.run.n, p.now.ask]).toEqual([n, undefined])
  // and said to hurt instead: the seconds of this hold count
  const m = a.sess.itHurts({ state: a.store.getState(), live: kept }, 'wrist', false)
  expect(m.live.run.work[track] ?? 0).toBeGreaterThan(work + 15)
  p.off()
})

it('AE. one step back, and then undo: the ladder is exactly as it was, with its long holds and its question', async () => {
  const { rungOf } = await import('@/engine/plan'), a = await later(60)
  a.act(() => a.f.now.start(false))
  const p = a.play()
  a.act(() => p.now.now()); pass(40); a.act(() => p.now.leave()); p.off()
  let met = 0
  for (const [track, was] of Object.entries<any>(a.store.getState().tracks)) {
    if (!was.lv) continue
    met++
    const before = JSON.stringify(a.store.getState()), asks = a.f.now.live!.plan.asks.length
    a.act(() => a.f.now.choose(track, rungOf(a.store.getState(), track) - 1))
    expect(a.store.getState().tracks[track]).not.toEqual(was)
    a.act(() => a.f.now.choose(track, was.lv, was))
    expect(JSON.parse(JSON.stringify(a.store.getState())).tracks).toEqual(JSON.parse(before).tracks)
    expect(a.f.now.live!.chose ?? []).toEqual([])
    expect(a.f.now.live!.plan.asks.length).toBe(asks)
  }
  expect(met).toBeGreaterThan(3)
})

it('AF. "just got up", for whoever is always up for an hour: only for today', async () => {
  const a = await later(20, 1, 7, { up: 'always' })
  expect(a.f.now.plan.early).toBeFalsy()
  a.act(() => a.f.now.early(true))
  expect(a.f.now.plan.early).toBe(true)
  a.act(() => a.f.now.early(false))
  expect(a.f.now.plan.early).toBeFalsy()
  a.act(() => a.f.now.early(true))
  vi.setSystemTime(Date.now() + 24 * 3600_000); see('visible')
  expect(a.f.now.plan.early).toBeFalsy()
  expect(a.store.getState().up).toBe('always')
  // and for whoever never said it: off counts for today, and tomorrow is a morning like any other
  const b = await later(20, 1, 7)
  expect(b.f.now.plan.early).toBe(true)
  b.act(() => b.f.now.early(false)); expect(b.f.now.plan.early).toBeFalsy()
  b.act(() => b.f.now.early(true)); expect(b.f.now.plan.early).toBe(true)
})

it('AG. "Start with sounds only" is never silent', async () => {
  for (const [more, sound] of [[{ sound: 'off' }, 'on'], [{ sound: 'off', music: true }, 'music'], [{}, 'on']] as const) {
    const a = await app(nights('2027-01-06', 20), { told: [], ...more })
    a.act(() => a.f.now.start(false))
    expect(a.f.now.intro).toBe(true)
    a.act(() => a.f.now.introduced(false))
    expect(a.store.getState()).toMatchObject({ sound, voice: false })
  }
})

it('AH. two places, one of them a slip: the session is as it is with only the other one', async () => {
  const list = (a: any) => { const l = a.f.now.live!; return l.run.items.slice(l.run.n).map((i: any) => i.ex.id + (i.side ?? '')).join(' ') }
  const say = (a: any, spot: any) => { a.act(() => a.f.now.goOn()); const p = a.play(); a.act(() => p.now.now()); pass(8); a.act(() => { p.now.hurts(spot, false) }); a.act(() => p.now.rested('on')); a.act(() => p.now.leave()); p.off() }
  for (const [when, more] of [['rests for days already', { hurt: { spot: 'wrist', from: '2027-02-27', until: '2027-03-06' } }], ['was said in the same session', {}]] as const) {
    const a = await app(nights('2027-03-01', 20), { log: Array.from({ length: 12 }, (_, k) => ({ d: `2027-02-${String(16 + k).padStart(2, '0')}`, s: k % 2 ? 'B' : 'A', m: 25 })), tracks: { round: { lv: 0, n: 5 }, instep: { lv: 0, n: 5 }, hips: { lv: 1, n: 1 }, front: { lv: 2, n: 1 }, middle: { lv: 2, n: 1 } }, ...more })
    a.act(() => a.f.now.start(false)); const p = a.play(); a.act(() => p.now.now()); pass(20); a.act(() => p.now.leave()); p.off()
    if (!('hurt' in more)) say(a, 'shoulder')
    const whole = list(a), asks = a.f.now.live!.plan.asks.length, said = !!a.f.now.live!.hurt
    say(a, 'knee')
    expect(list(a), when).not.toBe(whole)
    a.act(() => a.f.now.notHurt('knee'))
    expect(list(a), when).toBe(whole)
    // what was said in this session and still hurts keeps it a session in which something hurt
    expect([a.f.now.live!.plan.asks.length, !!a.f.now.live!.hurt], when).toEqual([asks, said])
  }
})

it('AI. a session in bed that goes on past four in the morning stays one in bed', async () => {
  const x = await import('@/lib/sound'), set = vi.spyOn(x, 'setSound'), a = await app(nights('2027-03-02', 3), { bed: '2027-03-01', place: 'home' })
  a.act(() => a.f.now.start(false)); expect(a.f.now.live!.plan.place).toBe('bed')
  vi.setSystemTime(new Date('2027-03-02T04:02:00')); see('visible')
  expect(a.f.now.today).toBe('2027-03-02')
  a.act(() => a.f.now.setMusic(false))
  expect(set.mock.calls.every(([, bed]) => bed === true)).toBe(true)
  // the first call is that of the button; the others come from the apps of the tests before
  for (const off of [true, false]) { set.mockClear(); a.act(() => a.f.now.mute(off)); expect(set.mock.calls[0][1]).toBe(true) }
  set.mockRestore()
})

it('AJ. "sore" and "not here", said after four in the morning, count for the session that waits', async () => {
  const start = async () => { const a = await app(nights('2027-03-02', 3), { log: Array.from({ length: 12 }, (_, k) => ({ d: `2027-02-${String(16 + k).padStart(2, '0')}`, s: k % 2 ? 'B' : 'A', m: 25 })), tracks: { front: { lv: 5, n: 3 }, middle: { lv: 4, n: 3 } } }); a.act(() => a.f.now.start(false)); const p = a.play(); a.act(() => p.now.now()); pass(20); a.act(() => p.now.leave()); p.off(); return a }
  const list = (a: any) => { const l = a.f.now.live!; return l.run.items.slice(l.run.n) }
  const a = await start(), need = list(a).find((i: any) => i.ex.need)?.ex.need
  vi.setSystemTime(new Date('2027-03-02T04:06:00')); see('visible')
  expect(a.f.now.today).toBe('2027-03-02')
  a.act(() => a.f.now.sore(true)); expect(a.f.now.live!.plan.sore).toBe(true)
  a.act(() => a.f.now.goOn()); expect(a.f.now.live!.plan.sore).toBe(true)
  if (need) { const b = await start(); vi.setSystemTime(new Date('2027-03-02T04:06:00')); see('visible'); b.act(() => b.f.now.notHere(need)); b.act(() => b.f.now.goOn()); expect(list(b).filter((i: any) => i.ex.need === need)).toEqual([]) }
})

it('AK. a slip that left nothing to train: the day is no day of rest', async () => {
  const a = await app(nights('2027-03-01', 20), { log: [{ d: '2027-02-28', s: 'A', m: 25 }] })
  for (const spot of ['thigh', 'knee', 'hip', 'back', 'groin', 'quad', 'sitbone', 'neck', 'calf', 'foot', 'shoulder', 'wrist'] as const) {
    a.act(() => a.f.now.hurts(spot, 'tingles'))
    if (a.f.now.plan.items.length) continue
    a.act(() => {}); expect(a.store.getState().rested).toContain('2027-03-01')
    a.act(() => a.f.now.notHurt(spot)); expect(a.f.now.plan.items.length).toBeGreaterThan(0)
    expect(a.store.getState().rested ?? []).not.toContain('2027-03-01')
    return
  }
})

it('AL. one place is well again and another one hurts, said in one go: what prepares the split is back', async () => {
  const list = (a: any) => { const l = a.f.now.live!; return l.run.items.slice(l.run.n).map((i: any) => i.ex.id) }
  for (const first of ['well', 'hurts']) {
    const a = await app(nights('2027-03-01', 20), { log: Array.from({ length: 12 }, (_, k) => ({ d: `2027-02-${String(16 + k).padStart(2, '0')}`, s: k % 2 ? 'B' : 'A', m: 25 })), tracks: { front: { lv: 3, n: 1 }, middle: { lv: 2, n: 1 } }, hurt: { spot: 'quad', from: '2027-02-27', until: '2027-03-06' } })
    a.act(() => a.f.now.start(false)); const p = a.play(); a.act(() => p.now.now()); pass(8); a.act(() => p.now.leave()); p.off()
    expect(list(a)).not.toContain('lungelong')
    const well = () => a.act(() => a.f.now.quiet(true, 'quad')), hurts = () => a.act(() => a.f.now.hurts('neck', false))
    if (first === 'well') { well(); hurts() } else { hurts(); well() }
    const l = list(a), split = l.findIndex((id: string) => id.startsWith('split')); expect(l, first).toContain('lungelong')
    expect(l.indexOf('lungelong'), first).toBeLessThan(split)
  }
})

it('AM. "Back" does not lead to what is not here, also when that was said after four in the morning', async () => {
  const { start, goBack } = await import('@/engine/session'), { fresh } = await import('@/engine/store'), { live } = start({ ...fresh(), log: [{ d: '2027-02-28', s: 'B', m: 25 }], place: 'home', kit: [], tracks: { front: { lv: 5, n: 3 }, middle: { lv: 4, n: 3 } } } as any, new Date('2027-03-01T20:00'), false), { items } = live.run, n = items.findIndex((_, k) => k > 0 && !!items[k - 1].ex.need && items[k - 1].ex.need !== 'wall'), need = items[n - 1]!.ex.need!
  const at = { ...live, run: { ...live.run, n, phase: 'work' as const, t: 2 } }, state = { ...fresh(), place: 'home' as const, missing: { d: '2027-03-02', needs: [need] } }
  expect(goBack({ state, live: at }, '2027-03-02').live.run.n).toBe(n)
  expect(goBack({ state: { ...state, missing: undefined }, live: at }, '2027-03-02').live.run.n).toBe(n - 1)
})

it('AN. a photo that is saved only after one has left changes nothing that was said since', async () => {
  const a = await app(nights('2027-03-01', 20))
  a.act(() => a.f.now.start(false)); const p = a.play(); a.act(() => p.now.now()); pass(20)
  a.act(() => p.now.leave())
  a.act(() => a.f.now.sore(true, ['back'])); const waits = JSON.stringify(a.f.now.live!.run)
  a.act(() => p.now.note((s: any) => ({ ...s, photo: { front: '2027-03-01' } }))); p.off()
  expect(a.store.getState()).toMatchObject({ sore: '2027-03-01', soreAt: ['back'], photo: { front: '2027-03-01' } })
  expect(JSON.stringify(a.f.now.live!.run)).toBe(waits)
  expect(JSON.stringify(a.live.readLive()!.run)).toBe(waits)
})

it('AO. left just before the end: while the page fades nothing ends, and nothing is written over what waits', async () => {
  const a = await app(nights('2027-03-01', 20))
  a.act(() => a.f.now.start(false)); const p = a.play(); a.act(() => p.now.now())
  const { items } = p.now.run, n = items.length - 1
  a.act(() => (g.flex as any).to({ n, phase: 'work', t: items[n].seconds - 0.1, work: Object.fromEntries(items.map((i: any) => [i.track, 500])) }))
  a.act(() => p.now.leave()); const kept = box.get('flex.live')
  pass(0.24); a.act(() => p.now.pause()); a.act(() => p.now.next()); a.act(() => p.now.leave()); p.off()
  expect(a.f.now.screen).toBe('today')
  expect(a.store.getState().log).toEqual([])
  expect(box.get('flex.live')).toBe(kept)
  expect(a.f.now.live!.run.t).toBeCloseTo(items[n].seconds - 0.1)
})

it('AP. left and taken up again at once: a new page, and the old one takes nothing from it on its way out', async () => {
  const a = await app(nights('2027-03-01', 20))
  a.act(() => a.f.now.start(false)); const was = a.f.now.turn, p = a.play(); a.act(() => p.now.now()); pass(9)
  a.act(() => p.now.leave()); a.act(() => a.f.now.goOn()); expect(a.f.now.turn).toBe(was + 1)
  const q = a.play(); p.off()
  expect(heard.cut).toBeDefined()
  const { t } = q.now.run; pass(20); expect(q.now.run.t).not.toBe(t)
  a.act(() => heard.cut!()); expect(q.now.paused).toBe(true); q.off()
})

it('AQ. "not here" and "sore", said after four in the morning, are still known when something hurts later in the session', async () => {
  for (const what of ['not here', 'sore']) for (const h of [21, 3]) {
    const a = await app(new Date(h === 3 ? '2027-03-02T03:40:00' : '2027-03-01T21:00:00'), { log: Array.from({ length: 12 }, (_, k) => ({ d: `2027-02-${String(17 + k).padStart(2, '0')}`, s: k % 2 ? 'B' : 'A', m: 25 })), place: 'home', kit: [], tracks: { round: { lv: 2, n: 5 }, instep: { lv: 1, n: 5 }, hips: { lv: 3, n: 1 }, front: { lv: 5, n: 1 }, middle: { lv: 4, n: 1 }, straddle: { lv: 2, n: 3 } } })
    a.act(() => a.f.now.start(false)); let p = a.play(); a.act(() => p.now.now()); pass(9); a.act(() => p.now.leave()); p.off()
    const left = () => { const l = a.f.now.live!; return l.run.items.slice(l.run.n) }, need = left().find((i: any) => i.ex.need)!.ex.need!, count = (all: any[]) => (what === 'sore' ? all.reduce((s, i) => s + i.seconds, 0) : all.filter((i) => i.ex.need === need).length), whole = count(left())
    vi.setSystemTime(new Date(h === 3 ? '2027-03-02T04:20:00' : '2027-03-01T21:40:00')); see('visible')
    a.act(() => (what === 'sore' ? a.f.now.sore(true) : a.f.now.notHere(need))); a.act(() => a.f.now.goOn()); p = a.play()
    const here = () => count(p.now.run.items.slice(p.now.run.n)), less = here()
    expect(less, `${what} ${h}`).toBeLessThan(whole)
    a.act(() => p.now.pause()); a.act(() => { p.now.hurts('wrist', false) }); a.act(() => p.now.rested('on'))
    expect(here(), `${what} ${h}, then the wrist`).toBeLessThanOrEqual(less)
    p.off()
  }
})

it('AR. "not here", said while a session waits: its list shows it at once, and the day does not say that something hurt', async () => {
  const a = await app(nights('2027-03-01', 20), { log: Array.from({ length: 12 }, (_, k) => ({ d: `2027-02-${String(17 + k).padStart(2, '0')}`, s: k % 2 ? 'B' : 'A', m: 25 })), place: 'home', kit: [], tracks: { round: { lv: 2, n: 5 }, instep: { lv: 1, n: 5 }, hips: { lv: 3, n: 1 }, front: { lv: 5, n: 1 }, middle: { lv: 4, n: 1 }, straddle: { lv: 2, n: 3 } } })
  a.act(() => a.f.now.start(false)); let p = a.play(); a.act(() => p.now.now()); pass(9); a.act(() => p.now.leave()); p.off()
  const left = () => { const l = a.f.now.live!; return l.run.items.slice(l.run.n) }, list = () => left().map((i: any) => i.ex.id + (i.side ?? '')).join(' '), whole = list(), asks = a.f.now.live!.plan.asks.length, need = left().find((i: any) => i.ex.need)!.ex.need!
  a.act(() => a.f.now.notHere(need))
  expect(left().some((i: any) => i.ex.need === need)).toBe(false)
  expect(a.f.now.live!.hurt).toBeUndefined(); expect(a.f.now.live!.plan.asks).toHaveLength(asks)
  // it is here after all
  a.act(() => a.f.now.notHere(need, false)); expect(list()).toBe(whole)
  a.act(() => a.f.now.notHere(need)); a.act(() => a.f.now.goOn()); p = a.play()
  for (let k = 0; k < 90 && a.f.now.screen === 'play'; k++) { a.act(() => p.now.now()); pass(p.now.item.seconds + 1) }
  expect(a.f.now.screen).toBe('done')
  const e = a.store.getState().log.at(-1)!; expect(e.d).toBe('2027-03-01'); expect(e.hurt).toBeUndefined()
  p.off()
})
