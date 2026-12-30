import { beforeEach, expect, it, vi } from 'vitest'

/* A session that was left in the middle, with a stand-in for the phone's storage. */
const box = new Map<string, string>()
vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v), removeItem: (k: string) => box.delete(k) })
beforeEach(() => { box.clear(); vi.resetModules() })

const HOUR = 3600_000
const start = new Date(2027, 0, 4, 22).getTime()

/** Left right after the last hold of this ladder, or in the middle of the first exercise. */
async function leftAfter(track?: string) {
  const [{ plan, nextSession }, { advance, begin }, store, live, session] = await Promise.all([import('./plan'), import('./run'), import('./store'), import('./live'), import('./session')])
  const p = plan(store.fresh(), new Date(start))
  let r = begin(p.items)
  const end = track ? p.items.findLastIndex((i) => i.track === track) + 1 : 0
  while (r.n < end) r = advance(r, 0.5).run
  for (let k = 0; k < 40; k++) r = advance(r, 0.5).run
  const l = { plan: p, run: r, start, at: start + HOUR / 4 }
  live.saveLive(l)
  return { ...live, ...session, l, store, log: () => store.getState().log, next: () => nextSession(store.getState()).id }
}

it('can go on all day; after more than an hour something easy comes first, and the next day it is over', async () => {
  const x = await leftAfter('front')
  expect(x.readLive(false, start + HOUR)).not.toBeNull()
  expect(x.countLeft(start + HOUR)).toBe(false)
  // the same evening: still offered, and warm again before the deep hold it stopped in
  const late = x.readLive(false, start + 1.5 * HOUR)
  expect(late).not.toBeNull()
  const w = x.warmed(late!), was = late!.run.items[late!.run.n], now = w.run.items[w.run.n]
  expect([now.ex.id, now.prep]).toEqual([late!.run.items[0].ex.id, true])
  const n = w.run.items.findIndex((i, k) => k >= w.run.n && !i.prep)
  expect(w.run.items[n]).toBe(was)
  expect(w.run.items.length - late!.run.items.length).toBe(n - w.run.n)
  expect(w.plan.items).toEqual(w.run.items)
  // after midnight it goes on for an hour, then it belongs to yesterday
  expect(x.readLive(false, start + 1.2 * HOUR)).not.toBeNull()
  expect(x.readLive(false, start + 10 * HOUR)).toBeNull()
  expect(x.readLive(true, start + 10 * HOUR)).not.toBeNull()
})
it('a damaged one is not taken up', async () => {
  for (const spoil of [{ plan: 'x' }, { plan: { items: [null], session: { title: 'A' }, asks: [] } }, { plan: { items: [], session: {}, asks: [] } }, { run: null }]) {
    const x = await leftAfter('front')
    box.set('flex.live', JSON.stringify({ ...x.l, ...spoil }))
    expect(x.readLive(false, start + HOUR / 2)).toBeNull()
  }
})
it('one with a number missing starts afresh instead of showing one that is none', async () => {
  type Left = { plan: { minutes?: number }; run: { t?: number; n?: number; items: { seconds?: number; ready?: number }[] } }
  const breaks: ((l: Left) => void)[] = [(l) => { delete l.run.t }, (l) => { l.run.n = 999 }, (l) => { delete l.plan.minutes }, (l) => { delete l.run.items.at(-1)!.seconds }, (l) => { delete l.run.items.at(-1)!.ready }]
  for (const spoil of breaks) {
    const x = await leftAfter('front'), old = JSON.parse(box.get('flex.live')!)
    spoil(old)
    box.set('flex.live', JSON.stringify(old))
    expect(x.readLive(false, start + HOUR / 2)).toBeNull()
  }
})
it('after that it counts for its own day, and the next session is the other one: the split was done', async () => {
  const x = await leftAfter('front')
  expect(x.countLeft(start + 10 * HOUR)).toBe(true)
  expect(x.log()).toMatchObject([{ d: '2027-01-04', s: 'A' }])
  expect(x.log()[0].part).toBeUndefined()
  expect(x.next()).toBe('B')
  expect(x.countLeft(start + 11 * HOUR)).toBe(false)
})
it('one finished exercise is enough for the day to count, but the split day comes again', async () => {
  const x = await leftAfter('fold')
  expect(x.countLeft(start + 10 * HOUR)).toBe(true)
  expect(x.log()).toMatchObject([{ d: '2027-01-04', s: 'A', part: true }])
  expect(x.next()).toBe('A')
})
it('left after one exercise and forgotten, today is offered again; ended by hand it was enough', async () => {
  const x = await leftAfter('fold'), day = '2027-01-04'
  const byHand = x.stop({ state: x.store.getState(), live: x.l })
  expect(byHand.log).toMatchObject([{ part: true, enough: true }])
  expect(x.isDone(byHand, day)).toBe(true)
  x.countLeft(start + 10 * HOUR)
  expect(x.isDone(x.store.getState(), day)).toBe(false)
  const y = await leftAfter('front')
  y.countLeft(start + 10 * HOUR)
  expect(y.isDone(y.store.getState(), day)).toBe(true)
})
it('and it is forgotten when nothing was finished', async () => {
  const x = await leftAfter()
  expect(x.countLeft(start + 10 * HOUR)).toBe(true)
  expect(x.log()).toEqual([])
  expect(x.readLive(false, start + HOUR)).toBeNull()
})
it('keeps what was made easier and that something hurt', async () => {
  const x = await leftAfter('front')
  x.saveLive({ ...x.l, eased: ['fold'], hurt: true })
  expect(x.countLeft(start + 10 * HOUR)).toBe(true)
  expect(x.log()).toMatchObject([{ eased: ['fold'], hurt: true }])
  const { getState } = x.store
  expect(getState().tracks.front.n).toBe(1)
  expect(getState().tracks.fold.n).toBe(0)
})
it('one from the version whose clock waited for taps goes on', async () => {
  const x = await leftAfter('hipflex'), old = JSON.parse(box.get('flex.live')!), { n } = old.run
  // it stood and waited before an exercise, or it asked right after one
  for (const [phase, at] of [['wait', n], ['ask', n + 1]] as const) {
    box.set('flex.live', JSON.stringify({ ...old, run: { ...old.run, phase, asks: [n], t: 3 }, plan: { ...old.plan, asks: undefined } }))
    const l = x.readLive(false, start + HOUR)!
    expect([l.run.phase, l.run.n, l.run.t, l.plan.asks]).toEqual(['ready', at, 0, []])
  }
})
it('one with other exercises is not opened, but what was done of it counts', async () => {
  const x = await leftAfter('front'), old = JSON.parse(box.get('flex.live')!)
  old.run.items.forEach((i: { slot?: number; group?: number }) => { i.group = i.slot; delete i.slot })
  box.set('flex.live', JSON.stringify(old))
  expect(x.readLive(false, start + HOUR)).toBeNull()
  expect(x.countLeft(start + HOUR)).toBe(true)
  expect(x.log()).toMatchObject([{ d: '2027-01-04', s: 'A' }])
  expect(box.has('flex.live')).toBe(false)
  expect(x.countLeft(start + HOUR)).toBe(false)
})
it('and nothing counts when nothing of it was finished', async () => {
  const x = await leftAfter(), old = JSON.parse(box.get('flex.live')!)
  old.run.items.forEach((i: { slot?: number }) => { delete i.slot })
  box.set('flex.live', JSON.stringify(old))
  expect(x.countLeft(start + HOUR)).toBe(false)
  expect(x.log()).toEqual([])
})
it('saved data that cannot be read is put aside, not overwritten', async () => {
  box.set('flex.v1', '{"v":1,"log":[{"d":"2027-01-0')
  const { update } = await import('./store')
  update((s) => ({ ...s, voice: true }))
  expect(box.get('flex.v1.unread')).toBe('{"v":1,"log":[{"d":"2027-01-0')
})

it('cold again after a long break: of the round that comes once more only what does not hurt', async () => {
  const { warmed } = await import('./live'), { start } = await import('./session'), { simulate } = await import('./simulate'), { state } = simulate({ count: 60 })
  for (const h of [0, 1]) {
    const { live } = start(state, new Date(new Date('2027-05-10T19:00').getTime() + h * 86400_000), false), { items } = live.run, first = items[0], round = items.filter((i) => i.slot === first.slot && i.set === first.set), n = items.findIndex((i) => i.slot > first.slot + 1)
    const at = { ...live, run: { ...live.run, n } }, all = warmed(at), bad = round.at(-1)!.ex.id
    expect(all.run.items.length).toBe(items.length + round.length)
    if (bad === first.ex.id) continue
    expect(warmed(at, (i) => i.ex.id !== bad).run.items.slice(n, n + round.length).some((i) => i.ex.id === bad && i.prep && i.slot % 1)).toBe(false)
  }
})
