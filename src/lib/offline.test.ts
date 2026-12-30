import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { fresh } from '@/engine/store'
import { recorded } from './clips'
import { needed, wanted } from './offline'
import { GOALS } from '@/engine/program'
import { cutFile as large, cutSmall as small, drawn, everything, files } from '@/ui/photos'

describe('pictures fetched ahead of time', () => {
  // the first session of the morning has other exercises, so the clock stands at eight in the evening
  beforeAll(() => { vi.useFakeTimers({ now: new Date(2027, 0, 4, 20) }) })
  afterAll(() => { vi.useRealTimers() })
  it('today first, everything of both sessions, and the mattress for the bed', () => {
    const ids = needed(fresh(), () => true)
    expect(ids.slice(0, 3)).toEqual(['jackknife', 'lungelong', 'halfsplit'])
    for (const id of ['middlefloor', 'frog', 'widestand', 'straddle', 'heelsit', 'splitmid', 'roundsit', 'lyingcurl', 'garland', 'pigeon', 'tortoisebent', 'machine', 'halfsplit', 'figure4']) expect(ids, id).toContain(id)
    expect(new Set(ids).size).toBe(ids.length)
    // not the whole app: the far end of the ladders comes when it is near
    for (const id of ['needle', 'cheststandfloor', 'puppy', 'kneesears', 'knot']) expect(ids).not.toContain(id)
  })
  it('the same position with moving feet comes along, where it is drawn', () => {
    const some = new Set(['straddle', 'straddle_bed', 'straddlefeet', 'machinefeet', 'frog'])
    expect(needed(fresh(), (id) => some.has(id)).sort()).toEqual(['frog', 'machinefeet', 'straddle', 'straddle_bed', 'straddlefeet'])
    const all = needed(fresh(), () => true)
    for (const id of ['straddlefeet', 'straddlefeet_bed', 'machinefeet']) expect(all, id).toContain(id)
  })
  it('only what is drawn is asked for', () => {
    for (const id of needed(fresh())) expect(drawn(id), id).toBe(true)
  })
  it('with the voice also what is said past the last picture, and while something hurts', () => {
    const all = wanted({ ...fresh(), voice: true })
    for (const x of ['5 cm under each leg, sink slowly', 'Heels 5 hand widths away, head between them', 'Slide a little wider']) expect(all, x).toContain(recorded(x))
  })
  it('today, then the small ones for the lists and the large ones of the goals, then the coming days, each file once', () => {
    const all = wanted(fresh()), place = (u: string) => all.indexOf(u)
    expect(new Set(all).size).toBe(all.length)
    for (const id of everything()) expect(place(small(id)), id).toBeGreaterThanOrEqual(0)
    for (const u of files('jackknife')) expect(place(u)).toBeLessThan(place(small('oversplit')))
    for (const g of GOALS) { expect(place(large(g.picture)), g.id).toBeGreaterThan(place(small('oversplit'))); expect(place(large(g.picture)), g.id).toBeLessThan(place(large('frog'))) }
  })
})

it('nothing in the app that an iPhone with iOS 16 cannot even read', () => {
  const files_ = import.meta.glob('../**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
  expect(Object.keys(files_).length).toBeGreaterThan(50)
  const looks = new RegExp(['\\(\\?<', '[=!]'].join(''))
  expect(Object.entries(files_).filter(([name, text]) => !name.includes('.test.') && looks.test(text)).map(([name]) => name)).toEqual([])
})
