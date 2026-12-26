/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import films from '../../test/iphone/film/films.json'
import { total } from './score'
import { keyOf, readTape } from './tape'

const file = readFileSync('test/iphone/film/public/film/bridge.mp4'), f = films.bridge, t = readTape(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer)

describe('the film file', () => {
  it('has every picture, one after the other, inside the file', () => {
    expect(t.at.length).toBe(total(f))
    expect(t.codec).toMatch(/^avc1\.64/)
    t.at.forEach((o, i) => { expect(t.size[i]).toBeGreaterThan(0); expect(o + t.size[i]).toBeLessThanOrEqual(t.data.length) })
    // a picture is made of parts that begin with their length: together they are exactly the picture
    const v = new DataView(t.data.buffer)
    for (const i of [0, 1, 40, t.at.length - 1]) { let o = t.at[i]; while (o < t.at[i] + t.size[i]) o += 4 + v.getUint32(o); expect(o).toBe(t.at[i] + t.size[i]) }
  })
  it('can begin at each of the three parts, and nearly everywhere', () => {
    for (const i of [0, f.in, f.in + f.hold]) expect(t.key[i]).toBe(1)
    for (let i = 0; i < t.at.length; i++) expect(i - keyOf(t, i)).toBeLessThan(16)
  })
})
