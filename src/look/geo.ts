import { useLayoutEffect, useState } from 'react'
import { metaOf } from '@/stage/figure'

/* The page is measured once, and everything on it is placed from these numbers. One line is the floor: she lies on it on every page,
   the seconds sink to it, and the words hang on her. Sizes are the ones of a phone 393 wide; `k` carries them to every other one. */

export interface Geo {
  W: number; H: number
  /** the phone lies on its side and this is a page for reading: a column that scrolls and carries its own floor */
  read: boolean
  /** the phone lies on its side during a session: number and words on the left page, she on the right one */
  land: boolean
  /** a short phone: everything a step smaller */
  small: boolean
  /** clear of the clock at the top, the bar at the bottom, the camera on the side */
  st: number; sb: number; sl: number; sr: number
  k: number
  /** margin */
  m: number
  /** sizes of type: name of the day, names and the words of a hold, middle, words that hang on her, what to do, other words, small ones */
  xl: number; lg: number; md: number; tag: number; how: number; tx: number; sm: number
  /** the large number: height, width, left, the line it stands on, and its right edge */
  dh: number; nw: number; nl: number; base: number; numR: number
  /** left edge of her page */
  spine: number
  /** where her mat ends, where words that hang on her stand, how high she may reach, and how wide her place is */
  matB: number; tagT: number; top: number; bx: number; bw: number
  /** the seconds: where the line hangs when a hold begins, and the floor it sinks to */
  home: number; zero: number
  /** the words under her: from, to, and how wide */
  capT: number; capB: number; capW: number
  /** words on her stay between these */
  x0: number; x1: number; mid: number
  /** height of the way back at the bottom of a page */
  low: number
  /** height of the four ways into the app at the bottom of the first page */
  tabs: number
}

export interface Safe { t: number; r: number; b: number; l: number }

export function measure(W: number, H: number, safe: Safe, training: boolean, read = false): Geo {
  const flat = W > H
  const land = flat && training
  const st = Math.max(safe.t, flat ? 12 : 20), sb = Math.max(safe.b, flat ? 10 : 14)
  const sl = flat ? Math.max(safe.l, 20) : 0, sr = flat ? Math.max(safe.r, 20) : 0
  const k = land ? H / 393 : Math.min(W / 393, H / 800), small = !land && H < 700
  const m = land ? sl : W < 390 ? 20 : W > 420 ? 26 : 24
  const pick = (s: number, side: number, x: number) => (small ? s : land ? side : Math.round(x))
  const xl = Math.min((W - 2 * m) / 3.13, H * 0.131), lg = pick(42, 40, 51 * k), md = pick(34, 34, 40 * k)
  const tx = pick(21, 22, 24 * Math.min(k, 1.08)), sm = pick(17, 18, 18.4 * Math.min(k, 1.06)), how = pick(23, 22, 28 * Math.min(k, 1.06)), tag = pick(28, 26, 33 * Math.min(k, 1.06))
  const low = sb + (small ? 54 : 64)
  const tabs = sb * 0.72 + (small ? 50 : 56)
  const g = { W, H, read, land, small, st, sb, sl, sr, k, m, xl, lg, md, tag, how, tx, sm, low, tabs }
  if (land) {
    const dh = H * 0.5, nw = (dh * 124) / 70, nl = sl - dh * 0.07, base = st + 4 + dh, spine = nl + nw + 16, matB = H - sb - tag * 1.16 - 8
    return { ...g, dh, nw, nl, base, numR: nl + nw - 12 * k, spine, matB, tagT: matB + 6, top: st, bx: spine + 14, bw: W - sr * 0.55 - spine - 14, home: 0, zero: matB - 42 * k,
      capT: base + 24, capB: H - sb - 1, capW: spine - sl - 20, x0: spine + 10, x1: W - sr * 0.5, mid: (spine + W) / 2 }
  }
  const dh = Math.min(((W - 14) * 70) / 124, H * (small ? 0.285 : 0.262)), nw = (dh * 124) / 70, base = st + 8 + dh
  const capB = H - sb - 14, tagT = capB - 2 * lg * 0.97 - 13 - tag * 1.16, matB = tagT - 9
  return { ...g, dh, nw, nl: (W - nw) / 2 - 3, base, numR: W - m, spine: 0, matB, tagT, top: base + 16 * k, bx: 12, bw: W - 24, home: base + 10 * k, zero: matB - 42 * k,
    capT: 0, capB, capW: W - 2 * m, x0: m, x1: W - m, mid: W / 2 }
}

// ── the phone ────────────────────────────────────────────────────────────────

let probe: HTMLElement | undefined
function phone(): { w: number; h: number; safe: Safe } {
  if (!probe) {
    probe = document.createElement('i')
    probe.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'
    document.body.append(probe)
  }
  const c = getComputedStyle(probe), n = (x: string) => parseFloat(x) || 0
  return { w: probe.offsetWidth, h: probe.offsetHeight, safe: { t: n(c.paddingTop), r: n(c.paddingRight), b: n(c.paddingBottom), l: n(c.paddingLeft) } }
}

/** Pages for reading stay upright when the phone lies on its side: a column in the middle that scrolls. */
const COLUMN = 400
export const upright = (w: number, h: number) => (w > h ? { W: Math.min(COLUMN, w), H: Math.max(h, 780) } : { W: w, H: h })

/** A column that needs more than its height gets it: the way back stands below everything, never on it. */
export const tall = (g: Geo, need: number): Geo => (g.read && need > g.H ? { ...g, H: need } : g)

export function useGeo(training = false): Geo {
  const read = () => {
    const { w, h, safe } = phone()
    if (training) return measure(w, h, safe, true)
    const p = upright(w, h)
    return measure(p.W, p.H, w > h ? { ...safe, l: 0, r: 0 } : safe, false, w > h)
  }
  const [g, set] = useState(read)
  useLayoutEffect(() => {
    const again = () => set((old) => { const n = read(); return (Object.keys(n) as (keyof Geo)[]).every((k) => n[k] === old[k]) ? old : n })
    again()
    const o = new ResizeObserver(again)
    o.observe(probe!)
    addEventListener('orientationchange', again)
    return () => { o.disconnect(); removeEventListener('orientationchange', again) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [training])
  return g
}

// ── text ─────────────────────────────────────────────────────────────────────

/** How far the letters of the typeface reach above and below their line, for every pixel of their size. */
const INK = { a: 0.93, d: 0.24 }
/** The typeface arrived: measure it. */
export function readInk() {
  known.clear()
  const c = document.createElement('canvas').getContext('2d')
  if (!c) return
  c.font = '430 100px Commissioner'
  const m = c.measureText('H')
  if (m.fontBoundingBoxAscent) { INK.a = m.fontBoundingBoxAscent / 100; INK.d = m.fontBoundingBoxDescent / 100 }
}
/** From the top of a text down to the line its first letters stand on. */
export function rise(size: number, lh = 1.2) {
  // browsers count in whole pixels here
  const a = Math.round(INK.a * size), d = Math.round(INK.d * size)
  return Math.floor((lh * size - a - d) / 2 + 1e-6) + a
}
/** The same for a word that can be tapped: it stands in a height of 44. */
export const lift = (size: number) => rise(size, 44 / size)

/** cut: digits, names, headings. plain: everything else */
export type Voice = 'cut' | 'plain'
const known = new Map<string, number>()
let ruler: HTMLElement | undefined

/** Width of a text for every pixel of its size. */
export function widthOf(text: string, voice: Voice = 'plain'): number {
  const key = voice + text
  const hit = known.get(key)
  if (hit !== undefined) return hit
  if (!ruler) {
    ruler = document.createElement('span')
    ruler.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;white-space:pre;font-size:100px'
    document.body.append(ruler)
  }
  ruler.className = voice
  ruler.textContent = text
  const w = ruler.getBoundingClientRect().width / 100
  ruler.textContent = ''
  known.set(key, w)
  return w
}
export interface Fitted { size: number; lines: string[] }

/** The largest size at which a text fits into so many lines. The last line can be shorter (a sign stands beside it).
    Lines break where the sense breaks if that costs little. */
export function fit(text: string, o: { width: number; last?: number; size: number; lines?: number; voice?: Voice }): Fitted {
  const words = text.split(' '), most = Math.min(o.lines ?? 2, words.length), last = o.last ?? o.width
  let best: (Fitted & { score: number }) | undefined
  const look = (from: number, lines: string[]) => {
    if (from === words.length) {
      const size = Math.min(o.size, ...lines.map((l, i) => (i === lines.length - 1 ? last : o.width) / widthOf(l, o.voice)))
      const w = lines.map((l) => widthOf(l, o.voice)), even = Math.min(...w) / Math.max(...w)
      const sense = lines.slice(0, -1).every((l) => /[.,?!:]$/.test(l))
      const score = size * (1 + (sense ? 0.09 : 0) + even * 0.03 - (lines.length - 1) * 0.05)
      if (!best || score > best.score + 1e-6) best = { size, lines, score }
      return
    }
    if (lines.length === most) return
    for (let to = lines.length === most - 1 ? words.length : from + 1; to <= words.length; to++) look(to, [...lines, words.slice(from, to).join(' ')])
  }
  look(0, [])
  return { size: Math.floor(best!.size * 10) / 10, lines: best!.lines }
}

// ── her on the page ──────────────────────────────────────────────────────────

/** Where her square picture lies: `s` = pixels of the page for one of 1080. */
export interface Placed { id: string; s: number; L: number; T: number; mirror: boolean; /** seen from the other side */ side?: boolean }

const ALL = 1080
type Box = [number, number, number, number]
const box = (b?: number[]): Box => (b ? [b[0] * ALL, b[1] * ALL, (b[0] + b[2]) * ALL, (b[1] + b[3]) * ALL] : [0, 0, ALL, ALL])

export interface Place {
  /** the place: from x, w wide, her mat ends at `bottom`, she is at most `h` high */
  x: number; w: number; bottom: number; h: number
  /** end: the position only. way: room for the whole movement. mat: with everything around her. side: the picture from the other side */
  of?: 'end' | 'way' | 'mat' | 'side'
  align?: 'left' | 'right'
  mirror?: boolean
  /** largest scale */
  max?: number
  /** words stand left of this line: nothing in the picture reaches over it, not even her mat */
  clear?: number
}

export function put(id: string, o: Place): Placed {
  const meta = metaOf(id), side = o.of === 'side' && !!meta?.b, all = box(side ? meta.b : meta?.box), her = side || o.of === 'mat' ? all : box(o.of === 'way' ? meta?.go ?? meta?.body : meta?.body), mirror = !!o.mirror
  const l = mirror ? ALL - her[2] : her[0], r = mirror ? ALL - her[0] : her[2], mat = mirror ? ALL - all[2] : all[0], clear = o.clear ?? -1e6
  const s = Math.min(o.w / (her[2] - her[0]), o.h / (all[3] - her[1]), o.max ?? 9, (o.x + o.w - clear) / (r - mat))
  const L = o.align === 'left' ? o.x - l * s : o.align === 'right' ? o.x + o.w - r * s : o.x + o.w / 2 - ((l + r) / 2) * s
  return { id, s, L: Math.max(L, clear - mat * s), T: o.bottom - all[3] * s, mirror, ...(side ? { side } : {}) }
}

/** A place on her (shares of the square picture, as she is seen) on the page. */
export const on = (p: Placed, [x, y]: readonly [number, number]): [number, number] => [p.L + x * ALL * p.s, p.T + y * ALL * p.s]
/** The highest thing in the picture between two places of the page: in the position, or on the whole way there. */
export function skyAt(p: Placed, x0: number, x1: number, way = false): number {
  const meta = metaOf(p.id), S = ALL * p.s, sky = (way && meta?.skies) || meta?.sky
  if (!sky) return p.T + (meta?.box[1] ?? 0) * S
  let top = 1
  sky.forEach((y, i) => {
    const a = p.L + ((p.mirror ? sky.length - 1 - i : i) / sky.length) * S
    if (a + S / sky.length > x0 && a < x1) top = Math.min(top, y)
  })
  return p.T + top * S
}
/** Where her mat ends. */
export const matOf = (p: Placed) => p.T + box(metaOf(p.id)?.box)[3] * p.s
/** Style of her square. */
export const square = (p: Placed) => ({ position: 'absolute' as const, left: p.L, top: p.T, width: ALL * p.s })
/** The left and right edge of her mat on the page. */
export function edges(p: Placed): [number, number] {
  const b = box(metaOf(p.id)?.box)
  return p.mirror ? [p.L + (ALL - b[2]) * p.s, p.L + (ALL - b[0]) * p.s] : [p.L + b[0] * p.s, p.L + b[2] * p.s]
}
