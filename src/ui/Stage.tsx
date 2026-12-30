import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { useIsPresent } from 'motion/react'
import { cn } from 'cn'
import { roomOf, useLook, type Look } from '@/app/look'
import type { Colour } from '@/engine/types'
import { canPlay } from '@/stage/reel'
import { calm, Stage as Machine, fitOf, type Rect, type Scene } from '@/stage/stage'
import { her } from '@/stage/women'
import { useSeen } from './Page'
import { cutFile, cutOf, drawn, mapsOf, photoOf } from './photos'

/* She on a page. The machine that draws her is made once and handed from page to page; while one page goes and the next one comes each has its own. */

const free: Machine[] = [], busy: Machine[] = []
/** no graphics chip for it: she is shown as a still picture */
let none = false
function take(): Machine | undefined {
  if (none) return undefined
  try { const m = free.pop() ?? new Machine(); busy.push(m); return m } catch { none = true; return undefined }
}
/** Can she move at all on this phone, and may she? */
export const plays = () => !none && canPlay() && !calm
/** Made while nothing moves, so that the tap that needs it does not wait for it. `more`: also while there is one on the page. */
export function warm(more = false) { if (!none && !free.length && (more || !busy.length)) try { free.push(new Machine()) } catch { none = true } }
function give(m: Machine) { m.show(undefined); m.canvas.remove(); busy.splice(busy.indexOf(m), 1); free.push(m) }

const at = () => busy.at(-1)
/** Have these pictures ready before they are called. */
export const ahead = (ids: string[]) => at()?.ahead(ids.filter(drawn))
/** The same from a page without a stage: they come over the network now, and are only taken off the shelf later. */
const asked = new Set<string>()
export const soon = (ids: string[]) => { for (const id of ids.filter(drawn)) if (!asked.has(photoOf(id))) { asked.add(photoOf(id)); for (const url of [photoOf(id), mapsOf(id)]) new Image().src = url } }
/** Is she there, or is there nothing to wait for? */
export const there = (id: string) => at()?.there(id) ?? true

/** The colour of linen on each ground, as light from 0 to 1: white, or in the dark a little of the colour that was chosen. */
const TAKES: Record<Colour, number[]> = { mint: [0.15, 0.235, 0.215], glacier: [0.15, 0.205, 0.28], lavender: [0.21, 0.185, 0.28], citron: [0.215, 0.245, 0.155], coral: [0.27, 0.2, 0.175], rose: [0.26, 0.185, 0.22], sand: [0.24, 0.215, 0.175], mono: [0.19, 0.21, 0.22] }
const cloth = (dark: boolean, l: Look): [number, number, number] => (l.night ? [0.3, 0.29, 0.28] : !dark ? [0.985, 0.98, 0.97] : l.wall ? [0.5, 0.5, 0.5] : (TAKES[l.colour].map((v) => v * 0.8 + 0.31) as [number, number, number]))

/** `place`: the part of the stage that is free for her; else all of it. */
export function Stage({ scene, place, training, className }: { scene: Scene; place?: RefObject<HTMLElement | null>; /** on the training page the wall that was chosen counts */ training?: boolean; className?: string }) {
  const box = useRef<HTMLDivElement>(null), machine = useRef<Machine | undefined>(undefined), here = useIsPresent()
  const look = useLook(), dark = training ? roomOf(look).dark : look.dark, [plain, setPlain] = useState(none), { id, mirror, run, bed, lit, sign } = scene, who = her().id
  useLayoutEffect(() => {
    const el = box.current!, m = machine.current = take()
    if (!m) { setPlain(true); return }
    el.append(m.canvas)
    if (import.meta.env.DEV) Object.assign(window, { stage: m })
    const size = () => {
      const { width: w, height: h, x, y } = el.getBoundingClientRect(), p = place?.current?.getBoundingClientRect(), k = el.offsetWidth ? w / el.offsetWidth : 1
      // while its page slides in it is measured as it will stand
      if (el.offsetWidth) m.measure(el.offsetWidth, el.offsetHeight, p ? ([(p.x - x) / k, (p.y - y) / k, p.width / k, p.height / k] as Rect) : [0, 0, w / k, h / k])
    }
    const watch = new ResizeObserver(size)
    // the place that is free for her may stand further down on the page: it is there as soon as the whole page is
    const begin = () => { if (machine.current !== m) return; size(); watch.observe(el); if (place?.current) watch.observe(place.current) }
    if (place && !place.current) queueMicrotask(begin); else begin()
    const seen = () => { if (document.visibilityState === 'visible') m.wake() }
    document.addEventListener('visibilitychange', seen)
    return () => { watch.disconnect(); document.removeEventListener('visibilitychange', seen); machine.current = undefined; give(m) }
  }, [place])
  useLayoutEffect(() => { machine.current?.colours({ dark, cloth: cloth(dark, look) }) }, [dark, look])
  // under another page she stands still
  const seen = useSeen()
  useLayoutEffect(() => { machine.current?.rest(!seen) }, [seen])
  // a page that goes keeps its last picture
  useLayoutEffect(() => { if (here) machine.current?.show({ id, mirror, run, bed, lit, sign }) }, [here, id, mirror, run, bed, lit, sign, who])
  return <div ref={box} aria-hidden className={cn('stage', className)}>{plain && <Plain scene={scene} box={box} place={place} />}</div>
}

/** Without a graphics chip: her photograph, changed as often as somebody else is wanted. */
function Plain({ scene, box, place }: { scene: Scene; box: RefObject<HTMLDivElement | null>; place?: RefObject<HTMLElement | null> }) {
  const now = () => { const m = scene.run?.(); return { id: m?.id ?? scene.id, mirror: !!(m ? m.mirror : scene.mirror) } }
  const [on, setOn] = useState(now), [rect, setRect] = useState<Rect>()
  useEffect(() => {
    const look = () => { setOn((o) => { const n = now(); return n.id === o.id && n.mirror === o.mirror ? o : n }) }
    look()
    const t = setInterval(look, 200)
    return () => clearInterval(t)
  }, [scene.run, scene.id, scene.mirror])
  useLayoutEffect(() => {
    const size = () => { const b = box.current?.getBoundingClientRect(), p = (place?.current ?? box.current)?.getBoundingClientRect(); if (b && p) setRect([p.x - b.x, p.y - b.y, p.width, p.height]) }
    const watch = new ResizeObserver(size), begin = () => { size(); for (const e of [box.current, place?.current]) if (e) watch.observe(e) }
    // the page around it may only just come up
    let gone = false
    if (box.current && (!place || place.current)) begin(); else queueMicrotask(() => { if (!gone) begin() })
    return () => { gone = true; watch.disconnect() }
  }, [box, place])
  if (!on.id || !drawn(on.id) || !rect) return null
  const [x, y, w, h] = fitOf(on.id, rect, on.mirror, undefined, scene.sign?.(on.id, on.mirror)), [l, t, cw, ch] = cutOf(on.id)
  return <img key={her().id} src={cutFile(on.id)} alt="" style={{ left: x + (on.mirror ? 1 - l - cw : l) * w, top: y + t * h, width: cw * w, height: ch * h, transform: on.mirror ? 'scaleX(-1)' : undefined }} />
}