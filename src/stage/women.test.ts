import { existsSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { EX } from '@/engine/exercises'
import { GUIDE } from '@/engine/guide'
import { exportText, fresh, LOOKS, parse, update } from '@/engine/store'
import type { Who } from '@/engine/types'
import { fetchable, second } from './second'
import { filmFile, filmOf } from './film'
import { arrives, begins, comesOutAt, total } from './score'
import { fitOf, nearOf, rightIsFree } from './stage'
import { as, her, isHers, wear, WOMEN } from './women'
import { aboveOf, cutFile, cutOf, drawn, everything, files, lacksOf, offered, photoOf, portraitOf, wrongOf } from '@/ui/photos'
import { wanted } from '@/lib/offline'

const there = (url: string) => existsSync(`public/${url.replace(/^.*?\/flex\//, '').replace(/^\//, '').replace(/\?.*/, '')}`)

describe('everybody one can choose', () => {
  it('has a photograph for every stretch, and is known to what is saved', () => {
    expect(WOMEN.map((w) => w.id)).toEqual(LOOKS.who)
    for (const w of WOMEN) { expect(lacksOf(w), w.name).toEqual([]); expect(w.folder).toBe(w === WOMEN[0] ? '' : `women/${w.id}/`); expect(w.name).toMatch(/^[A-Z][a-z]{1,11}$/) }
    expect(offered()).toEqual(WOMEN)
  })

  it('all her files are there', () => {
    for (const w of WOMEN) as(w, () => { for (const id of everything()) { for (const u of files(id)) expect(there(u), u).toBe(true); if (filmOf(id)) expect(there(filmFile(id)), filmFile(id)).toBe(true) } })
  })

  it('a film that begins earlier says where she is meanwhile, and one with steps has a place for each written one', () => {
    for (const w of WOMEN) as(w, () => {
      for (const id of everything()) {
        const f = filmOf(id), name = `${w.id} ${id}`
        if (!f) continue
        expect(!!f.pre, name).toBe(!!f.preBox)
        if (!f.steps) continue
        expect(f.steps.length, name).toBe(GUIDE[id.replace('_bed', '')].steps.length)
        expect(f.steps.at(-1), name).toBe(arrives(f))
        f.steps.forEach((s, i) => expect(s, name).toBeGreaterThanOrEqual(i ? f.steps![i - 1] : 0))
        expect(total(f)).toBeGreaterThan(comesOutAt(f))
      }
    })
  })
})

describe('two of them', () => {
  afterEach(() => { WOMEN.splice(1); wear(undefined) })

  it('whoever is chosen: her pictures, her films, her places, and nothing of the other one', () => {
    const w = second(), first = files('frog'), film = filmFile('frog'), { pre } = filmOf('frog')!
    WOMEN.push(w)
    wear(w.id)
    expect(her()).toBe(w)
    for (const id of everything()) for (const u of files(id)) expect(isHers(u), u).toBe(true)
    expect(filmFile('frog')).toMatch(/\/women\/other\/stage\/frog\.mp4\?v=b/)
    expect(photoOf('frog')).toContain('/women/other/stage/')
    expect(isHers(film)).toBe(false)
    for (const u of first) expect(isHers(u), u).toBe(false)
    expect(filmOf('frog')!.pre).toBe(90)
    wear(undefined)
    expect(files('frog')).toEqual(first)
    expect(filmOf('frog')!.pre).toBe(pre)
    wear('nobody')
    expect(her()).toBe(WOMEN[0])
  })

  it('she who lacks a picture is not offered', () => {
    const w = second()
    delete (w.photos as Record<string, unknown>).frog
    WOMEN.push(w)
    expect(lacksOf(w)).toEqual(['frog'])
    expect(offered()).toEqual([WOMEN[0]])
  })

  it('asked about another one the screen stays with her who is on it, also when that fails', () => {
    const w = second()
    WOMEN.push(w)
    expect(as(w, () => cutFile('body'))).toContain('/women/other/cut/body')
    expect(portraitOf(w)).toContain('/women/other/')
    expect(() => as(w, () => { throw new Error('x') })).toThrow()
    expect(her()).toBe(WOMEN[0])
  })

  it('the faces of both are on the phone, and else only what belongs to her', () => {
    const w = second(), before = wanted(fresh())
    WOMEN.push(w)
    const now = wanted(fresh())
    expect(now.filter((u) => !before.includes(u))).toEqual([portraitOf(WOMEN[0]), portraitOf(w)].filter((u) => !before.includes(u)))
    wear(w.id)
    expect(wanted(fresh()).filter((u) => !isHers(u) && !u.includes('/voice/'))).toEqual([portraitOf(WOMEN[0])])
    expect(fetchable(wanted(fresh()))).toBe(true)
  })

  it('a mistake has its own picture where there is one', () => {
    const w = second(), own = wrongOf('frog')?.src
    WOMEN.push(w)
    wear(w.id)
    expect(wrongOf('frog')).toMatchObject({ cut: [0.1, 0.4, 0.8, 0.3] })
    expect(wrongOf('frog')!.src).toMatch(/\/women\/other\/cut\/frog-w\.webp\?v=c/)
    expect(files('frog')).toContain(wrongOf('frog')!.src)
    // how it should be: her photograph, or a picture of its own from the side the mistake is seen from
    expect(wrongOf('frog')!.like).toEqual({ cut: cutOf('frog'), src: cutFile('frog') })
    expect(new Set(files('frog')).size).toBe(files('frog').length)
    expect(wrongOf('split')).toMatchObject({ cut: [0.2, 0.2, 0.5, 0.4], like: { cut: [0.2, 0.25, 0.5, 0.35] } })
    expect(wrongOf('split')!.src).toMatch(/\/women\/other\/cut\/splitmid-w\.webp\?v=d/)
    expect(wrongOf('split')!.like.src).toMatch(/\/women\/other\/cut\/splitmid-r\.webp\?v=e/)
    expect(files('split')).toEqual(expect.arrayContaining([wrongOf('split')!.src, wrongOf('split')!.like.src]))
    expect(wrongOf('halfsplit')).toBeUndefined()
    expect(own ?? '').not.toContain('/women/')
    expect(aboveOf('frog')?.src ?? '/women/other/').toContain('/women/other/')
  })

  it('while she stands one sees all of her, then one comes closer, and in the stretch she is as large as without that film', () => {
    const slot = [0, 0, 353, 318] as [number, number, number, number], plain = fitOf('frog', slot), sign = { w: 156, h: 78 }, signed = fitOf('frog', slot, false, 16, sign)
    const w = second()
    WOMEN.push(w)
    wear(w.id)
    const f = filmOf('frog')!, [l, t, r, b] = f.preBox!
    expect(nearOf('frog', undefined)).toBe(1)
    expect(nearOf('frog', begins(f))).toBe(1)
    expect(nearOf('frog', 0)).toBe(0)
    let last = 0
    for (let i = 0; i <= begins(f); i++) { const k = nearOf('frog', i); expect(k).toBeGreaterThanOrEqual(last); expect(k - last).toBeLessThan(0.05); last = k }
    expect(fitOf('frog', slot, false, undefined, undefined, 1)).toEqual(plain)
    expect(fitOf('frog', slot, false, 16, sign, 1)).toEqual(signed)
    for (const mirror of [false, true]) for (const corner of [undefined, sign, { ...sign, right: true }]) {
      const [x, y, wide, high] = fitOf('frog', slot, mirror, 16, corner, 0), left = x + (mirror ? 1 - r : l) * wide
      expect(left).toBeGreaterThanOrEqual(-0.01)
      expect(left + (r - l) * wide).toBeLessThanOrEqual(353.01)
      expect(y + b * high).toBeLessThanOrEqual(318.01)
      expect(y + t * high).toBeGreaterThanOrEqual(-0.01)
    }
    expect(typeof rightIsFree('frog', false)).toBe('boolean')
  })
})

describe('what is saved', () => {
  it('nobody unknown stays in it, and she who was chosen goes into the copy', () => {
    const base = JSON.stringify({ v: 1, program: 5, log: [], tracks: {} })
    expect(parse(base.replace('}', '}').replace(/}$/, ',"who":"nobody"}'))).not.toHaveProperty('who')
    expect(parse(base.replace(/}$/, ',"who":7}'))).not.toHaveProperty('who')
    expect(parse(base.replace(/}$/, ',"who":"first"}'))).toMatchObject({ who: 'first' })
    update((s) => ({ ...s, who: 'first' as Who }))
    expect(JSON.parse(exportText())).toMatchObject({ who: 'first' })
    update((s) => ({ ...s, who: undefined }))
    expect(Object.keys(EX).filter((id) => GUIDE[id] && drawn(id)).length).toBeGreaterThan(40)
  })
})
