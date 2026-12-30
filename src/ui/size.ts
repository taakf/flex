import { useSyncExternalStore } from 'react'

/* The phone is measured once, and every page takes its sizes from here: what lies under its clock and beside its camera, and how much larger or smaller than on
   a phone 393 wide the words of a session are. */

export interface Size {
  W: number
  H: number
  /** clear of the clock and the camera, and of the bar at the bottom */
  st: number
  sr: number
  sb: number
  sl: number
  land: boolean
  /** the page begins below the clock of the phone, which has a bar of its own: in Safari */
  bar: boolean
  /** what is read from the mat is this much larger or smaller than on a phone 393 wide and 852 high */
  k: number
  /** from the edge to the words */
  gut: number
}

const between = (a: number, x: number, b: number) => Math.min(Math.max(x, a), b)

export function measure(W: number, H: number, [t, r, b, l]: number[]): Size {
  const land = W > H, st = Math.max(t, land ? 8 : 0), sb = Math.max(b, 10), sl = land ? Math.max(l, 12) : l, sr = land ? Math.max(r, 12) : r
  // upright everything that is not her takes 420 points of the height; on its side the words have a little less than half of the width
  const k = land ? between(0.62, Math.min((H - st - sb) / 372, (W - sl - sr) / 740), 1.3) : between(0.66, Math.min((H - st - sb) / 700, W / 375), 1.14)
  return { W, H, st, sr, sb, sl, land, bar: t === 0, k, gut: W <= 360 || land ? 16 : 20 }
}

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
  const root = document.documentElement, px = (n: number) => `${n.toFixed(2)}px`
  for (const [name, n] of Object.entries({ '--st': size.st, '--sb': size.sb, '--sl': size.sl, '--sr': size.sr, '--u': size.k, '--gut': size.gut })) root.style.setProperty(name, px(n))
  root.dataset.lies = size.land ? 'side' : 'up'
  root.toggleAttribute('data-bar', size.bar)
  all.forEach((f) => f())
}
function follow(f: () => void) {
  if (!all.size) { addEventListener('resize', look); addEventListener('orientationchange', look) }
  all.add(f)
  return () => { all.delete(f); if (!all.size) { removeEventListener('resize', look); removeEventListener('orientationchange', look) } }
}
export const useSize = () => useSyncExternalStore(follow, () => { if (!size) look(); return size! })