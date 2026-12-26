import { useCallback, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { SOFT } from './ease'
import { Back } from './icons'
import { Round } from './bits'
import { dim, letGo, pull, useTop } from './Room'
import { useSize } from './size'
import { cn } from 'cn'

/* A page of words over the room. They begin below her floor and are pushed up over her, and the room goes down. Back with the button,
   or with a finger from the left edge. On its side the words stay on the left and she stays as she is. */

interface Props {
  name: string
  onBack: () => void
  /** it came out of a picture in a list: a finger makes it small again */
  grown?: boolean
  /** stays at the bottom */
  foot?: ReactNode
  children: ReactNode
}

export function Over({ name, onBack, grown, foot, children }: Props) {
  const s = useSize(), top = useTop(), box = useRef<HTMLDivElement>(null), [past, setPast] = useState(false)
  const start = s.land ? s.st + 60 : s.by + 34 * s.k
  const follow = useCallback((time?: number) => {
    const y = box.current?.scrollTop ?? 0
    dim(s.land ? 0 : Math.min(Math.max(y, 0) / 260, 1) * 0.86, time)
    setPast(y > start - s.st - 14)
  }, [s, start])
  useLayoutEffect(() => { if (top) follow(0.3) }, [top, follow])

  // ── the finger from the edge ──
  const at = useRef<{ x: number; t: number } | undefined>(undefined), way = useMotionValue(0), x = useTransform(way, (d) => d * s.W * (grown ? 0.25 : 0.7)), opacity = useTransform(way, (d) => 1 - Math.min(d * (grown ? 4 : 1.5), 1))
  const far = (e: PointerEvent) => (at.current ? Math.max(e.clientX - at.current.x, 0) / s.W : 0)
  const move = (e: PointerEvent) => { if (!at.current) return; way.set(far(e)); if (grown) pull(far(e)) }
  const end = (e: PointerEvent) => {
    if (!at.current) return
    const d = far(e), quick = d / Math.max((e.timeStamp - at.current.t) / 1000, 0.05) > 1.2
    at.current = undefined
    if (d > 0.3 || (quick && d > 0.05)) { onBack(); return }
    void animate(way, 0, { duration: 0.3, ease: SOFT })
    if (grown) letGo()
  }
  return (
    <section aria-label={name} data-page={name} className="absolute inset-0">
      <motion.div className="absolute inset-0" style={{ x, opacity }}>
        <div ref={box} className="scroll" onScroll={() => follow()} style={s.land ? { left: s.bx, right: 'auto', width: s.bw } : undefined}>
          <div className="px-6" style={{ paddingTop: start, paddingBottom: Math.max(s.sb, 20) + (foot ? 60 + 44 : 28), minHeight: `calc(100% + ${s.land ? 0 : 1}px)` }}>{children}</div>
        </div>
        <motion.div aria-hidden className="pointer-events-none absolute inset-x-0 top-0" initial={false} animate={{ opacity: past ? 1 : 0 }} transition={{ duration: 0.2 }}>
          <i className="shade-top" /><p className="absolute inset-x-16 truncate text-center leading-11 font-semibold" style={{ top: s.st + 1, ...(s.land ? { right: s.W - s.bw } : {}) }}>{name}</p>
        </motion.div>
        {foot && <div className={cn('absolute', s.land ? '' : 'inset-x-0')} style={{ bottom: 0, height: Math.max(s.sb, 20) + 60, ...(s.land ? { left: s.bx, width: s.bw } : {}) }}><i className="shade-low" style={{ height: Math.max(s.sb, 20) + 60 + 64 }} /><div className="absolute inset-x-6 top-0">{foot}</div></div>}
      </motion.div>
      <Round label="Back" data-do="back" className="absolute z-20" style={{ left: Math.max(s.sl, 20), top: s.st + 1 }} onClick={onBack}><Back /></Round>
      <i className="absolute inset-y-0 left-0 z-10 w-5 touch-none" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); at.current = { x: e.clientX, t: e.timeStamp } }} onPointerMove={move} onPointerUp={end} onPointerCancel={end} />
    </section>
  )
}
