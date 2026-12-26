import { useSyncExternalStore } from 'react'

/* The phone is measured once, and every page takes its sizes from here. One line counts everywhere: the floor she is on.
   Upright her film is as wide as the phone and her floor lies a little above the middle; below it is the page.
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
  /** everything below her is this much larger or smaller than on a phone 393 wide */
  k: number
  /** her film: width, left, top */
  fw: number
  fx: number
  fy: number
}

/** shares of the film: how high she reaches at most, and where her floor lies */
const TOP = 0.12, FLOOR = 0.735
/** where her floor lies on the page, and how high the block with the clock is */
const LINE = 0.492, BLOCK = 372

const between = (a: number, x: number, b: number) => Math.min(Math.max(x, a), b)

export function measure(W: number, H: number, [t, r, b, l]: number[]): Size {
  const land = W > H, st = Math.max(t, land ? 12 : 20), sb = Math.max(b, land ? 10 : 14), sl = Math.max(l, land ? 20 : 0), sr = Math.max(r, land ? 20 : 0)
  if (land) {
    // as high as the page, but never wider than its half; what is left over is above and below her
    const half = (W - sr - sl) / 2, high = FLOOR + 0.04 - TOP, fw = Math.min((H - st) / high / 1.5, half * 1.08), fh = fw * 1.5
    return { W, H, st, sr, sb, sl, land, k: between(0.55, (H - st - sb - 54) / BLOCK, 1.3), fw, fx: sl + half + (half - fw) / 2, fy: st + (H - st - high * fh) / 2 - TOP * fh }
  }
  const floor = LINE * H, fw = Math.min(W, (floor - st * 0.6) / ((FLOOR - TOP) * 1.5))
  return { W, H, st, sr, sb, sl, land, k: between(0.6, Math.min((H - sb - floor - 28) / BLOCK, W / 360), 1.14), fw, fx: (W - fw) / 2, fy: floor - FLOOR * 1.5 * fw }
}

function safe(): number[] {
  // while developing: ?safe=59,0,34,0
  const asked = import.meta.env.DEV && new URLSearchParams(location.search).get('safe')
  if (asked) return asked.split(',').map(Number)
  const e = document.createElement('i')
  e.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'
  document.body.append(e)
  const c = getComputedStyle(e), r = [c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft].map(parseFloat)
  e.remove()
  return r
}

let size: Size | undefined
const all = new Set<() => void>()
function look() {
  size = measure(innerWidth, innerHeight, safe())
  const s = document.documentElement.style, px = (n: number) => `${n.toFixed(2)}px`
  for (const [name, n] of Object.entries({ '--st': size.st, '--sb': size.sb, '--sl': size.sl, '--sr': size.sr, '--u': size.k, '--fw': size.fw, '--fx': size.fx, '--fy': size.fy })) s.setProperty(name, px(n))
  document.documentElement.dataset.lies = size.land ? 'side' : size.fw < size.W - 1 ? 'small' : 'up'
  all.forEach((f) => f())
}
function follow(f: () => void) {
  if (!all.size) { addEventListener('resize', look); addEventListener('orientationchange', look) }
  all.add(f)
  return () => { all.delete(f); if (!all.size) { removeEventListener('resize', look); removeEventListener('orientationchange', look) } }
}
export const useSize = () => useSyncExternalStore(follow, () => { if (!size) look(); return size! })
