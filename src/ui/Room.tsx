import { createContext, use, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { animate, motion, motionValue, useIsPresent } from 'motion/react'
import { page, SOFT } from './ease'
import { drawn, large, tileOf } from './photos'
import { light, type Colour } from './rooms'
import { Studio, type Scene, type Tile } from '@/stage/studio'
import type { Size } from './size'

/* The room lies behind the words of every page. Pages do not draw her: they say who is there, and the page that came last is right. */

let studio: Studio | undefined
const scenes = new Map<object, Scene>()
let night = false, bedding = false, due = false
let plainly: ((s: Scene | undefined) => void) | undefined
/** Once for everything that changes in the same moment: when one page follows another, she must not be gone in between. */
function show() {
  if (due) return
  due = true
  queueMicrotask(() => {
    due = false
    const s = [...scenes.values()].at(-1), now = s && { ...s, night, bed: s.bed || bedding }
    studio?.show(now)
    plainly?.(now)
  })
}

interface Page { on: boolean; dim: (x: number, time?: number) => void }
const Here = createContext<Page>({ on: true, dim: () => {} })
/** Is this page the one on top? The ones below it stay as they are, but nobody sees them. */
export const useTop = () => use(Here).on
/** The words of this page come over her: the room goes down. */
export const useDim = () => use(Here).dim
/** The words of one page, over the room. Each page keeps for itself how dark it is behind it, and only the one on top is listened to:
    a list that still rolls below it must not turn the light off, and when it is on top again it has its dark back. */
export function Layer({ on = true, children }: { on?: boolean; children: ReactNode }) {
  const here = useIsPresent() && on, dark = useRef(0), top = useRef(here)
  const dim = useCallback((x: number, time?: number) => { dark.current = x; if (top.current) studio?.dim(x, time) }, [])
  useLayoutEffect(() => { top.current = here; if (here) studio?.dim(dark.current, 0.3) }, [here])
  return <Here value={useMemo(() => ({ on, dim }), [on, dim])}><motion.div className="page" inert={!on} initial={page.initial} animate={on ? page.animate : page.exit} exit={page.exit}>{children}</motion.div></Here>
}

export function useScene(scene: Scene | undefined) {
  const key = useRef({}), here = useIsPresent(), top = useTop(), on = here && top && !!scene, { id, mirror, stay, poster, size, lit, ring, sun, run, flash, high, lift, bed } = scene ?? {}
  useLayoutEffect(() => {
    if (on) scenes.set(key.current, { id, mirror, stay, poster, size, lit, ring, sun, run, flash, high, lift, bed })
    else scenes.delete(key.current)
    show()
  }, [on, id, mirror, stay, poster, size, lit, ring, sun, run, flash, high, lift, bed])
  useLayoutEffect(() => { const k = key.current; return () => { scenes.delete(k); show() } }, [])
}

/** Have these pictures ready before they are called. */
export const ahead = (ids: string[]) => studio?.ahead(ids.filter(drawn))
/** Is she there, or is there nothing to wait for? */
export const there = (id: string) => !studio || studio.there(id)
/** Lines that point at her wait until one can see her. */
export function useSeen(id: string) {
  const [seen, setSeen] = useState(() => !studio || studio.has(id))
  useEffect(() => {
    if (seen) return
    const t = setInterval(() => { if (!studio || studio.has(id)) setSeen(true) }, 80)
    return () => clearInterval(t)
  }, [seen, id])
  return seen
}

// ── a picture of a list becomes the page, and goes back into the list ────────

/** The list below the page that came out of it: dark while the page is there, so that its words never lie under the new ones. */
export const under = motionValue(1)
let fades: { stop: () => void } | undefined
export function below(seen: boolean) {
  fades?.stop()
  if (under.get() !== (seen ? 1 : 0)) fades = animate(under, seen ? 1 : 0, seen ? { duration: 0.3, delay: 0.12, ease: SOFT } : { duration: 0.14, ease: 'easeOut' })
}

let from: { el: HTMLElement; id: string; whole?: boolean } | undefined
/** the picture in the list comes back */
let ending: (() => void) | undefined

/** Where this picture lies, and where the whole photograph would. `whole`: it is as wide as the photograph, otherwise the piece around her. */
function tileFor({ el, id, whole }: NonNullable<typeof from>): Tile | undefined {
  if (!el.isConnected) return undefined
  const b = el.getBoundingClientRect(), corner = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0
  if (!b.width || b.bottom < -40 || b.top > innerHeight + 40) return undefined
  const [l, t, w, h] = whole ? [0, Number(el.dataset.top ?? 0), 1, b.height / (b.width * 1.5)] : tileOf(id), W = b.width / w, H = whole ? W * 1.5 : b.height / h
  return { clip: [b.x, b.y, b.width, b.height], film: [b.x - l * W, b.y - t * H, W, H], corner }
}

export function openFrom(el: HTMLElement | null, id: string, whole?: boolean) {
  ending?.()
  from = el && drawn(id) ? { el, id, whole } : undefined
  const tile = from && tileFor(from)
  if (!studio || !tile) { from = undefined; return }
  studio.open(tile, id, () => { el!.style.visibility = 'hidden' })
}

/** Back into the list, wherever that picture lies now. */
export function closeInto() {
  const f = from
  from = undefined
  if (!f) return
  ending = () => { ending = undefined; f.el.style.visibility = '' }
  const tile = studio && tileFor(f)
  if (tile) studio!.shut(tile, () => ending?.())
  else { studio?.forget(); ending() }
}
/** The finger pulls the page away: 0 = there, 1 = gone; or lets go of it. */
export const pull = (x: number) => { fades?.stop(); under.set(Math.min(x * 2.5, 1)); studio?.pull(x) }
export const letGo = () => { below(false); studio?.letGo() }

export function Room({ size, dark, bed, colour }: { size: Size; /** in bed at night */ dark: boolean; /** she always lies on a bed */ bed: boolean; colour: Colour }) {
  const canvas = useRef<HTMLCanvasElement>(null), painted = useRef(false), [plain, setPlain] = useState<Scene>()
  useLayoutEffect(() => {
    painted.current = false
    try { studio = new Studio(canvas.current!) } catch { plainly = setPlain } // a phone that cannot do it sees the photograph as it is
    if (import.meta.env.DEV) Object.assign(window, { studio })
    show()
    return () => { studio?.close(); studio = undefined; plainly = undefined }
  }, [])
  useLayoutEffect(() => { studio?.colour(colour.tone, light(colour.ground), !painted.current); painted.current = true }, [colour])
  useLayoutEffect(() => { studio?.measure(size) }, [size])
  useLayoutEffect(() => { night = dark; bedding = bed; show() }, [dark, bed])
  useEffect(() => {
    const look = () => { if (document.visibilityState === 'visible') studio?.wake() }
    document.addEventListener('visibilitychange', look)
    return () => document.removeEventListener('visibilitychange', look)
  }, [])
  const now = plain && { ...plain, ...plain.run?.() }
  return (
    <>
      <canvas ref={canvas} aria-hidden className="room" />
      {now?.id && drawn(now.id) && <img aria-hidden src={large(now.id)} alt="" className="room-plain" style={now.mirror ? { transform: 'scaleX(-1)' } : undefined} />}
    </>
  )
}
