/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import films from '../../test/iphone/film/films.json'
import { after, depthAt, first, pace, partAt, total, turn, type Parts, type Want } from './order'
import { keyOf, readTape } from './tape'

const f = films.drawn as Parts, end = f.in + f.hold, wants: Want[] = ['start', 'in', 'hold', 'out', 'show']
const run = (i: number, want: Want, n: number) => Array.from({ length: n }, () => { const at = i; i = after(f, i, want); return at })

describe('the order of the pictures', () => {
  it('start waits, in goes in once and then holds for ever', () => {
    expect(new Set(run(first(f, 'start'), 'start', 50))).toEqual(new Set([0]))
    const w = run(first(f, 'in'), 'in', 2000)
    expect(w.slice(0, f.in)).toEqual(Array.from({ length: f.in }, (_, i) => i))
    expect(w.slice(f.in).every((i) => partAt(f, i) === 'hold')).toBe(true)
    expect(w[end]).toBe(f.in)
  })
  it('hold is there at once; out ends on the last picture and stays', () => {
    expect(run(first(f, 'hold'), 'hold', 500).every((i) => partAt(f, i) === 'hold')).toBe(true)
    for (const w of ['out', 'start'] as const) expect(run(f.in + 5, w, 600).at(-1)).toBe(total(f) - 1)
  })
  it('show plays all of it and begins again', () => expect(run(0, 'show', total(f) + 1)).toEqual([...Array.from({ length: total(f) }, (_, i) => i), 0]))
  it('never leaves the film, and changes only to a moment that looks like this one', () => {
    for (const g of [f, { ...f, sways: 0 }]) for (const w of wants) for (let i = 0; i < total(f); i++) {
      const { to = i, rate = 1 } = turn(g, i, w)
      expect(to >= 0 && to < total(f) && rate >= 1 && rate <= 2.4).toBe(true)
      if (partAt(f, i) !== 'hold') expect(Math.abs(depthAt(f, to) - depthAt(f, i)), `${w} at ${i}`).toBeLessThan(0.12)
    }
  })
  it('the hold comes round just when its time is over', () => {
    const one = f.hold / f.fps
    for (const s of [30, 45, 60, 90, 120]) { const r = pace(f, s), rounds = (s * r) / one; expect(Math.abs(rounds - Math.round(rounds))).toBeLessThan(1e-6); expect(Math.abs(r - 1)).toBeLessThan(0.08) }
    expect(pace(f, 0)).toBe(1)
  })
})

describe('the file', () => {
  const file = readFileSync('test/iphone/film/public/film/drawn.mp4'), t = readTape(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer)
  it('has every picture, whole', () => {
    expect(t.at.length).toBe(total(f))
    expect(t.codec).toMatch(/^avc1\.64/)
    const v = new DataView(t.data.buffer)
    t.at.forEach((o, i) => { let q = o; while (q < o + t.size[i]) q += 4 + v.getUint32(q); expect(q).toBe(o + t.size[i]) })
  })
  it('can begin at each of the three parts, and half a second away from everywhere', () => {
    for (const i of [0, f.in, end]) expect(t.key[i]).toBe(1)
    for (let i = 0; i < t.at.length; i++) expect(i - keyOf(t, i)).toBeLessThan(16)
  })
})
