import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { simulate } from '@/engine/simulate'
import { fresh, parse, ROOMS } from '@/engine/store'
import { drawn, lies } from './photos'
import { COLOURS, colourOf, light } from './rooms'

const css = readFileSync('src/index.css', 'utf8')
/** what a colour of the page is in this room; what a room does not say is as in the brown one */
const of = (room: string, name: string) => {
  const own = new RegExp(`:root\\[data-room='${room}'\\] \\{([^}]*)\\}`).exec(css)?.[1] ?? '', all = /:root \{([^}]*)\}/.exec(css)![1], find = (t: string) => new RegExp(`--${name}: ([^;]+);`).exec(t)?.[1]
  return find(own) ?? find(all)!
}
const bright = (hex: string) => light(hex).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0)
const contrast = (a: string, b: string) => { const [x, y] = [bright(a), bright(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

describe('the bed', () => {
  it('everything one does in bed can be shown on one', () => {
    const ids = new Set(simulate({ count: 60, place: 'bed' }).plans.flatMap((d) => d.plan.items.map((i) => i.ex.id)))
    expect(ids.size).toBeGreaterThan(6)
    for (const id of ids) expect([id, drawn(id), lies(id)]).toEqual([id, true, true])
  })
  it('who stands, or leans on something, stays on the floor', () => { for (const id of ['body', 'widestand', 'jackknife', 'wallwalk', 'machine', 'chestedge']) expect(lies(id), id).toBe(false) })
  it('only a real yes is kept', () => { for (const [x, is] of [[true, true], ['yes', undefined], [false, undefined], [1, undefined]] as const) expect(parse(JSON.stringify({ ...fresh(), linen: x }))?.linen, String(x)).toBe(is) })
})

describe('the colour of the room', () => {
  it('every colour that can be stored has a room, and nothing chosen means as photographed', () => {
    expect(COLOURS.map((c) => c.id).sort()).toEqual([...ROOMS].sort())
    expect([colourOf(undefined).id, colourOf(undefined).tone]).toEqual(['brown', undefined])
  })
  it('the wall keeps its brightness', () => { for (const { tone, id } of COLOURS) if (tone) expect(tone[0] * 0.3 + tone[1] * 0.59 + tone[2] * 0.11, id).toBeCloseTo(1, 1) })
  it('the dark around the picture is the dark of the page', () => { for (const c of COLOURS) expect(of(c.id, 'bg'), c.id).toBe(c.ground) })
  it('words can be read everywhere: on the page, in the sheet and on the light buttons', () => {
    for (const { id } of COLOURS) for (const [a, b, least] of [['ink', 'bg', 12], ['ink', 'sheet', 12], ['dark', 'main', 12], ['acc', 'bg', 7]] as const) expect(contrast(of(id, a), of(id, b)), `${id} ${a} on ${b}`).toBeGreaterThan(least)
  })
})
