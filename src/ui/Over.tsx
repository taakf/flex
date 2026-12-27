import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { useEdge } from './edge'
import { Back } from './icons'
import { Round } from './bits'
import { useDim, useTop } from './Room'
import { useSize } from './size'
import { cn } from 'cn'

/* A page of words over the room. They begin below her floor and are pushed up over her, and the room goes down. Back with the button,
   or with a finger from the left edge. On its side the words stay on the left and she stays as she is. */

interface Props {
  name: string
  /** where one scrolled to is kept under this: a goal and its steps have the same name */
  place?: string
  onBack: () => void
  /** it came out of a picture in a list: a finger makes it small again */
  grown?: boolean
  /** she stands this much higher, and the words begin there */
  lift?: number
  /** stays at the bottom */
  foot?: ReactNode
  children: ReactNode
}

/** where one was on a page when a session began from it; going back forgets it */
const places: Record<string, number> = {}

export function Over({ name, place = name, onBack: leave, grown, foot, lift = 0, children }: Props) {
  const s = useSize(), top = useTop(), dim = useDim(), box = useRef<HTMLDivElement>(null), [past, setPast] = useState(false)
  const start = s.land ? s.st + 60 : s.by - lift + 34 * s.k
  const follow = useCallback((time?: number) => {
    const y = box.current?.scrollTop ?? 0
    dim(s.land ? 0 : Math.min(Math.max(y, 0) / 230, 1), time)
    setPast(y > start - s.st - 14)
  }, [s, start, dim])
  useLayoutEffect(() => { box.current!.scrollTop = places[place] ?? 0 }, [place])
  useLayoutEffect(() => { if (top) follow(0.3) }, [top, follow])
  const onBack = () => { delete places[place]; leave() }

  const { style, edge } = useEdge(onBack, { grown })
  return (
    <section aria-label={name} data-page={name} className="absolute inset-0">
      <motion.div className="absolute inset-0" style={style}>
        <div ref={box} className="scroll" onScroll={(e) => { places[place] = e.currentTarget.scrollTop; follow() }} style={s.land ? { left: s.bx, right: 'auto', width: s.bw } : undefined}>
          <div className="px-6" style={{ paddingTop: start, paddingBottom: Math.max(s.sb, 20) + (foot ? 60 + 68 : 28), minHeight: `calc(100% + ${s.land ? 0 : 1}px)` }}>{children}</div>
        </div>
        <motion.div aria-hidden className="pointer-events-none absolute inset-x-0 top-0" initial={false} animate={{ opacity: past ? 1 : 0 }} transition={{ duration: 0.2 }}>
          <i className="shade-top" /><p className="absolute inset-x-19 truncate text-center leading-11 font-semibold" style={{ top: s.st + 1, ...(s.land ? { right: s.W - s.bw } : {}) }}>{name}</p>
        </motion.div>
        {foot && <div className={cn('absolute', s.land ? '' : 'inset-x-0')} style={{ bottom: 0, height: Math.max(s.sb, 20) + 60, ...(s.land ? { left: s.bx, width: s.bw } : {}) }}><i className="shade-low tight" style={{ height: Math.max(s.sb, 20) + 60 + 60 }} /><div className="absolute inset-x-6 top-0">{foot}</div></div>}
      </motion.div>
      <Round label="Back" data-do="back" className="absolute z-20" style={{ left: s.bx + 24, top: s.st + 1 }} onClick={onBack}><Back /></Round>
      {edge}
    </section>
  )
}
