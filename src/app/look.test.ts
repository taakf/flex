/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LOOKS } from '@/engine/store'
import { COLOURS, lookOf, roomOf, WALLS } from './look'

/* The colours as the browser works them out, and whether everything can be read on them. */

type Rgb = [number, number, number]
const css = readFileSync('src/index.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, sel, body]) => ({ sel: sel.trim().split(/\s*,\s*/), set: [...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, k, v]) => [k, v.trim()] as const) }))
const hex = (s: string): Rgb => { const h = s.length === 4 ? [...s.slice(1)].map((c) => c + c).join('') : s.slice(1); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb }
/** the values of <html>, or of the training page on it */
function valuesOf(dark: boolean, colour: string, wall?: string, night = false) {
  const theme = dark ? 'dark' : 'light', at = [':root', `[data-color='${colour}']`, `[data-theme='${theme}']`, `[data-theme='${theme}'][data-color='${colour}']`, `[data-color='${colour}'] [data-theme='${theme}']`, `[data-theme='${theme}'][data-color='${colour}'] .training`, ...(wall ? [`.training[data-room='${wall}']`] : []), ...(night ? [':root[data-night]'] : [])]
  const all: Record<string, string> = {}
  for (const r of rules) if (r.sel.some((s) => at.includes(s))) for (const [k, v] of r.set) all[k] = v
  const see = (v: string): Rgb => {
    const s = v.trim(), m = /^color-mix\(in srgb, (.+) (\d+)%, (.+)\)$/.exec(s), x = /^var\((--[\w-]+)\)$/.exec(s)
    if (x) return see(all[x[1]])
    if (m) { const a = see(m[1]), b = see(m[3]), p = +m[2] / 100; return a.map((c, i) => c * p + b[i] * (1 - p)) as Rgb }
    return hex(s)
  }
  return (name: string) => see(all[`--${name}`])
}
const light = (c: Rgb) => { const [r, g, b] = c.map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const contrast = (a: Rgb, b: Rgb) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
const INK: Rgb = hex('#111313')

describe('every colour, light and dark', () => {
  const both = COLOURS.flatMap((c) => [false, true].map((dark): [string, boolean] => [c.id, dark]))
  it.each(both)('%s, dark: %s: words, buttons and warnings can be read', (colour, dark) => {
    const v = valuesOf(dark, colour), pairs: [string, string, number][] = [['ink', 'canvas', 7], ['ink', 'surface', 7], ['ink', 'tint', 7], ['muted', 'canvas', 4.5], ['muted', 'surface', 4.5], ['muted', 'tint', 4.5], ['on-action', 'action', 7], ['on-inverse', 'inverse', 7], ['nav-on', 'nav', 7], ['nav-off', 'nav', 4.5], ['danger', 'danger-bg', 4.5], ['danger', 'canvas', 4.5], ['warn', 'warn-bg', 4.5], ['focus', 'canvas', 3], ['focus', 'surface', 3]]
    for (const [a, b, least] of pairs) expect(contrast(v(a), v(b)), `${a} on ${b}`).toBeGreaterThanOrEqual(least)
    expect(contrast(INK, v('accent')), 'words on the colour').toBeGreaterThanOrEqual(7)
  })
  it.each([...both.map(([c, d]): [string, boolean, string | undefined] => [c, d, undefined]), ...WALLS.flatMap((w) => COLOURS.map((c): [string, boolean, string] => [c.id, !!w.dark, w.id]))])('%s, dark: %s, room %s: the training page can be read, and the clock stands out', (colour, dark, wall) => {
    const v = valuesOf(dark, colour, wall)
    expect(contrast(v('ink'), v('room'))).toBeGreaterThanOrEqual(7)
    expect(contrast(v('ink'), v('empty'))).toBeGreaterThanOrEqual(7)
    expect(contrast(v('ink'), v('room2'))).toBeGreaterThanOrEqual(7)
    expect(contrast(v('room-muted'), v('room'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(v('room-muted'), v('empty'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(v('accent'), hex('#111313')), 'the numbers while something is pressed').toBeGreaterThanOrEqual(7)
  })
  it('in bed at night it is dimmer, and still readable', () => {
    for (const c of COLOURS) { const v = valuesOf(true, c.id, undefined, true); expect(light(v('ink'))).toBeLessThan(0.5); expect(contrast(v('ink'), v('canvas'))).toBeGreaterThanOrEqual(7); expect(contrast(v('muted'), v('canvas'))).toBeGreaterThanOrEqual(4.5); expect(contrast(v('ink'), v('room'))).toBeGreaterThanOrEqual(7); expect(contrast(INK, v('accent'))).toBeGreaterThanOrEqual(3) }
  })
  it('what can be chosen is what can be kept', () => { expect(COLOURS.map((c) => c.id).sort()).toEqual([...LOOKS.colour].sort()); expect(WALLS.map((w) => w.id).sort()).toEqual([...LOOKS.wall].sort()) })
})

describe('the start page takes the same look as the app', () => {
  const script = /<script>\s*(\(function \(\) \{[\s\S]*?\}\)\(\))\s*<\/script>/.exec(readFileSync('index.html', 'utf8'))![1]
  const run = (state: unknown, phone: boolean, at: Date) => {
    const root = { dataset: {} as Record<string, string>, night: false, setAttribute(n: string) { if (n === 'data-night') this.night = true } }, meta = { content: '' }
    class Now extends Date { constructor() { super(at.getTime()) } }
    new Function('document', 'localStorage', 'matchMedia', 'Date', script)({ documentElement: root, querySelector: () => meta }, { getItem: () => (state === undefined ? null : typeof state === 'string' ? state : JSON.stringify(state)) }, () => ({ matches: phone }), Now)
    return { dark: root.dataset.theme === 'dark', colour: root.dataset.color ?? 'mint', night: root.night, bar: meta.content }
  }
  it('for everything one can choose, by day and by night', () => {
    for (const theme of [undefined, 'light', 'dark'] as const) for (const colour of [undefined, ...LOOKS.colour]) for (const phone of [false, true]) for (const [hour, bed] of [[20, false], [22, true], [22, false], [5, true], [15, true]] as const) {
      const night = bed && (hour >= 21 || hour < 6), l = lookOf({ theme, colour }, phone, night), r = run({ theme, colour, bed: bed ? '2027-01-04' : undefined }, phone, new Date(2027, 0, 4, hour))
      expect([r.dark, r.colour, r.night]).toEqual([l.dark, l.colour, l.night])
      expect(r.bar).toBe(night ? '#000000' : l.dark ? '#131415' : '#ffffff')
    }
  })
  it('after midnight the bed of the evening still counts, until four', () => {
    for (const [day, hour, night] of [[4, 23, true], [5, 0, true], [5, 3, true], [5, 4, false], [5, 23, false]] as const) expect(run({ theme: 'light', bed: '2027-01-04' }, false, new Date(2027, 0, day, hour, 30)).night, `${day} ${hour}`).toBe(night)
  })
  it('without anything kept, or with something broken: like the phone', () => { expect(run(undefined, true, new Date()).dark).toBe(true); expect(run('{broken', false, new Date()).dark).toBe(false); expect(run({ colour: '"><script>' }, false, new Date()).colour).toBe('mint') })
  it('a room of its own decides for itself whether it is dark', () => { expect(roomOf(lookOf({ wall: 'graphite' }, false)).dark).toBe(true); expect(roomOf(lookOf({ wall: 'sand', theme: 'dark' }, false)).dark).toBe(false); expect(roomOf(lookOf({ theme: 'dark' }, false)).dark).toBe(true); expect(roomOf(lookOf({ wall: 'white' }, false, true)).wall).toBeUndefined() })
})
