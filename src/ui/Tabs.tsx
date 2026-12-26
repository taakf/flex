import { motion } from 'motion/react'
import { cn } from 'cn'
import { SOFT } from './ease'
import { useSize } from './size'

const ALL = [['today', 'Today'], ['goals', 'Goals'], ['stretches', 'Stretches']] as const
export type Tab = (typeof ALL)[number][0]

/** How far above the lower edge the three words end, and how high their line is. */
export const LINE = 48
export const lowOf = (sb: number) => Math.max(sb - 7, 10)

/** The three pages of the app: three words, always in the same place. */
export function Tabs({ at, off, onGo }: { at: Tab; /** a page lies over them */ off: boolean; onGo: (t: Tab) => void }) {
  const s = useSize()
  return (
    <motion.nav aria-label="Pages" inert={off} className="absolute z-3" style={{ left: s.land ? s.sl : 0, bottom: 0, pointerEvents: off ? 'none' : undefined }} initial={false} animate={{ opacity: off ? 0 : 1 }} transition={{ duration: off ? 0.12 : 0.28, delay: off ? 0 : 0.12, ease: SOFT }}>
      <div className="flex gap-1 pl-[13px]" style={{ height: LINE, marginBottom: lowOf(s.sb) }}>
        {ALL.map(([id, text]) => <button key={id} type="button" data-tab={id} aria-current={id === at ? 'page' : undefined} onClick={() => onGo(id)} className={cn('press px-[11px] font-semibold transition-colors duration-200', id === at ? 'text-ink' : 'text-ink3')}>{text}</button>)}
      </div>
    </motion.nav>
  )
}
