import { useRef, type PointerEvent } from 'react'
import { animate, useMotionValue, useTransform } from 'motion/react'
import { SOFT } from './ease'
import { letGo, pull } from './Room'
import { useSize } from './size'

/** Back with a finger from the left edge: what lies on the page follows it.
    grown: it came out of a picture in a list and becomes small again. stays: back is only one step on the same page. */
export function useEdge(onBack: () => void, { grown = false, stays = false } = {}) {
  const s = useSize(), at = useRef<{ x: number; t: number } | undefined>(undefined), way = useMotionValue(0)
  const x = useTransform(way, (d) => d * s.W * (grown ? 0.25 : 0.7)), opacity = useTransform(way, (d) => 1 - Math.min(d * (grown ? 4 : 1.5), 1))
  const far = (e: PointerEvent) => (at.current ? Math.max(e.clientX - at.current.x, 0) / s.W : 0)
  const move = (e: PointerEvent) => { if (!at.current) return; way.set(far(e)); if (grown) pull(far(e)) }
  const end = (e: PointerEvent) => {
    if (!at.current) return
    const d = far(e), quick = d / Math.max((e.timeStamp - at.current.t) / 1000, 0.05) > 1.2, goes = d > 0.3 || (quick && d > 0.05)
    at.current = undefined
    if (goes) onBack()
    if (goes && !stays) return
    void animate(way, 0, { duration: 0.3, ease: SOFT })
    if (grown) letGo()
  }
  return {
    style: { x, opacity },
    edge: <i aria-hidden data-do="edge" className="absolute inset-y-0 left-0 z-10 w-5 touch-none" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); at.current = { x: e.clientX, t: e.timeStamp } }} onPointerMove={move} onPointerUp={end} onPointerCancel={end} />,
  }
}
