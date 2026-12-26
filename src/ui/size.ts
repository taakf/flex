import { useSyncExternalStore } from 'react'

/* The phone is measured once, and every page takes its sizes from here. One line counts everywhere: the floor she is on.
   Upright her picture is as wide as the phone and her floor lies a little above the middle; below it are the words.
   On its side she stands on the right half and the words on the left one. */

export interface Size {
  W: number
  H: number
  /** clear of the clock and the camera, and of the bar at the bottom */
  st: number
  sr: number
  sb: number
  sl: number
  land: boolean
  /** the phone keeps its clock in a bar of its own, and the page begins below it: in Safari, and with an icon from an earlier version */
  bar: boolean
  /** everything below her is this much larger or smaller than on a phone 393 wide */
  k: number
  /** the words: left edge and width, and the line their places are counted from: upright her floor */
  bx: number
  bw: number
  by: number
  /** her picture: width, left, top */
  fw: number
  fx: number
  fy: number
  /** the line of her floor in a session, and on the pages that stand like a poster: words on the wall above her, buttons below */
  floor: number
  low: number
}

/** shares of the picture: how high she reaches at most, and where her floor lies */
const TOP = 0.12, FLOOR = 0.735
/** where her floor lies on the page; from where to where the words of a session reach, counted from there */
const LINE = 0.492, FROM = 44, TO = 390
/** the three words that lead from page to page: how high their line is, and how far above the lower edge it ends */
export const TABS = 48
export const lowOf = (sb: number) => (sb > 24 ? sb - 7 : Math.max(sb - 3, 10))
/** on its side: the bar above the words */
const BAR = 52

const between = (a: number, x: number, b: number) => Math.min(Math.max(x, a), b)

export function measure(W: number, H: number, [t, r, b, l]: number[]): Size {
  const land = W > H, st = Math.max(t, land ? 12 : 20), sb = Math.max(b, land ? 10 : 14), sl = Math.max(l, land ? 20 : 0), sr = Math.max(r, land ? 20 : 0)
  if (land) {
    // as high as the page, but never wider than its half; what is left over is above and below her
    const half = (W - sr - sl) / 2, high = FLOOR + 0.04 - TOP, fw = Math.min((H - st) / high / 1.5, half * 1.08), fh = fw * 1.5
    const k = between(0.55, (H - st - sb - BAR) / (TO - FROM), 1.3), fx = sl + half + (half - fw) / 2
    return { W, H, st, sr, sb, sl, land, bar: false, k, bx: sl, bw: fx + 24 - sl, by: st + BAR - FROM * k, fw, fx, ...place(st + (H - st - high * fh) / 2 - TOP * fh + FLOOR * fh, fw) }
  }
  const floor = LINE * H, fw = Math.min(W, (floor - st * 0.6) / ((FLOOR - TOP) * 1.5))
  return { W, H, st, sr, sb, sl, land, bar: t === 0, k: between(0.6, Math.min((H - sb - floor - 8) / TO, W / 360), 1.14), bx: 0, bw: W, by: floor, fw, fx: (W - fw) / 2, ...place(floor, fw), low: H - lowOf(sb) - TABS - 68 - between(56, H * 0.117, 104) }
}

const place = (floor: number, fw: number) => ({ floor, low: floor, fy: floor - FLOOR * 1.5 * fw })

/* The phone says its own sizes late: opened from the home screen, all of them are 0 for the first third of a second, and nothing tells when they come
   (measured on iOS 26, see test/iphone/size.html). So three things lie in the page unseen, as large as what they measure, and are watched. */
const FEEL = ['width:env(safe-area-inset-top);height:env(safe-area-inset-bottom)', 'width:env(safe-area-inset-left);height:env(safe-area-inset-right)', 'width:1px;height:100vh']
let feelers: HTMLElement[] = []
function safe(): number[] {
  // while developing: ?safe=59,0,34,0
  const asked = import.meta.env.DEV && new URLSearchParams(location.search).get('safe')
  if (asked) return asked.split(',').map(Number)
  if (!feelers.length) {
    feelers = FEEL.map((css) => { const e = document.createElement('i'); e.style.cssText = `position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;${css}`; document.body.append(e); return e })
    const watch = new ResizeObserver(() => look())
    feelers.forEach((e) => watch.observe(e))
  }
  const [a, b] = feelers.map((e) => e.getBoundingClientRect())
  return [a.width, b.height, a.height, b.width]
}

/** What it said the last time, for the moment in which it says nothing: so the first page does not jump. */
const KEPT = 'flex.space', SOON = 1500
const alone = () => (navigator as Navigator & { standalone?: boolean }).standalone === true
function known(now: number[], way: string): number[] {
  if (!alone()) return now
  let kept: Record<string, number[]> = {}
  try { kept = JSON.parse(localStorage.getItem(KEPT) ?? '{}') } catch { /* then without */ }
  if (now.some((x) => x > 0)) {
    if (`${kept[way]}` !== `${now}`) try { localStorage.setItem(KEPT, JSON.stringify({ ...kept, [way]: now })) } catch { /* then without */ }
    return now
  }
  const wait = SOON - performance.now()
  if (wait <= 0 || !kept[way]) return now
  setTimeout(look, wait + 20)
  return kept[way]
}

let size: Size | undefined
const all = new Set<() => void>()
function look() {
  const next = measure(innerWidth, innerHeight, known(safe(), innerWidth > innerHeight ? 'side' : 'up'))
  if (size && JSON.stringify(size) === JSON.stringify(next)) return
  size = next
  const s = document.documentElement.style, px = (n: number) => `${n.toFixed(2)}px`
  for (const [name, n] of Object.entries({ '--st': size.st, '--sb': size.sb, '--sl': size.sl, '--sr': size.sr, '--u': size.k, '--fw': size.fw, '--fx': size.fx, '--fy': size.fy, '--bx': size.bx, '--bw': size.bw, '--by': size.by })) s.setProperty(name, px(n))
  document.documentElement.dataset.lies = size.land ? 'side' : size.fw < size.W - 1 ? 'small' : 'up'
  all.forEach((f) => f())
}
function follow(f: () => void) {
  if (!all.size) { addEventListener('resize', look); addEventListener('orientationchange', look) }
  all.add(f)
  return () => { all.delete(f); if (!all.size) { removeEventListener('resize', look); removeEventListener('orientationchange', look) } }
}
export const useSize = () => useSyncExternalStore(follow, () => { if (!size) look(); return size! })
