import { useEffect, useRef } from 'react'
import { animate, useReducedMotion } from 'motion/react'
import type { Sign } from '@/engine/guide'
import { AT, FRAME, outline } from './toes'

/* What the feet do, to be seen from the floor: one foot from the inner side that goes where hers should go. Behind it stays, faint, the relaxed one: so the way can be seen even when nothing moves. */

const soft = (k: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(Math.max(k, 0), 1))
/** Second t of a pace: from the one place to the other, stay there, and back, just as she does it */
export const paced = (t: number, { tempo, stay }: { tempo: number; stay: number }, from: number, to: number) => { const x = t % tempo, way = (tempo - stay) / 2; return from + (to - from) * (x < way ? soft(x / way) : x < way + stay ? 1 : 1 - soft((x - way - stay) / way)) }

export function ToeSign({ sign, pace, clock }: { sign: Sign; /** the feet move with the clock: from here to there and back, over and over */ pace?: { tempo: number; stay: number; from: number }; clock?: () => number }) {
  const path = useRef<SVGPathElement>(null), at = useRef(0), calm = useReducedMotion(), to = AT[sign.is], { tempo, stay, from } = pace ?? {}
  useEffect(() => {
    const draw = (v: number) => { at.current = v; path.current?.setAttribute('d', outline(v)) }
    if (calm) { draw(to); return }
    if (tempo === undefined || !clock) {
      if (Math.abs(at.current - to) < 0.01) { draw(to); return }
      // a moment to look at it first, then the way
      const go = animate(at.current, to, { duration: 1.1, delay: 0.55, ease: [0.45, 0, 0.2, 1], onUpdate: draw })
      return () => go.stop()
    }
    let raf = 0
    const tick = () => { draw(paced(clock(), { tempo, stay: stay! }, from!, to)); raf = requestAnimationFrame(tick) }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [to, calm, tempo, stay, from, clock])
  return (
    <div className="feet" data-feet={sign.is}>
      <svg aria-hidden viewBox={`0 0 ${FRAME.w} ${FRAME.h}`}>
        <path d={outline(0)} fill="currentColor" opacity="0.13" />
        <path ref={path} d={outline(calm ? to : 0)} fill="currentColor" />
      </svg>
      <p>{sign.say}</p>
    </div>
  )
}