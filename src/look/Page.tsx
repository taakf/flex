import type { CSSProperties, ReactNode } from 'react'
import { motion } from 'motion/react'
import { cn } from 'cn'
import type { Geo, Placed } from './geo'
import { AWAY, usePage } from './Ground'
import { useHero } from './Hero'
import { Pic } from './Her'

interface Props {
  g: Geo
  name: string
  /** height of the floor on this page, and of the field one taps */
  floor?: number
  field?: number
  /** her, when she may walk here from another page */
  hero?: Placed
  quick?: boolean
  className?: string
  style?: CSSProperties
  children: ReactNode
  [data: `data-${string}`]: string | number | undefined
}

/** One page. The old words are gone in a moment, the floor is already on its way, then the new words come.
    On a phone that lies on its side it is a column that scrolls, and carries its own floor. */
export function Page({ g, name, floor, field, hero, quick, className, children, ...rest }: Props) {
  usePage(g.read ? AWAY : floor, g.read ? AWAY : field)
  useHero(g.read ? undefined : hero, quick)
  return (
    <motion.section data-screen={name} className={cn('absolute inset-0', g.read ? 'overflow-y-auto overscroll-contain' : 'overflow-hidden', className)}
      initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.22, delay: 0.12 } }} exit={{ opacity: 0, transition: { duration: 0.12 } }} {...rest}>
      {g.read ? (
        <div className="relative" style={{ height: g.H }}>
          {floor !== undefined && <i className="absolute inset-x-0 bottom-0 bg-field" style={{ top: floor }} />}
          {field !== undefined && <i className="absolute inset-x-0 bottom-0 bg-band" style={{ top: field }} />}
          <div className="absolute inset-y-0 left-1/2 -translate-x-1/2" style={{ width: g.W }}>{hero && <Pic p={hero} />}{children}</div>
        </div>
      ) : children}
    </motion.section>
  )
}
