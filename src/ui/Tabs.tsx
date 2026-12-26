import { motion } from 'motion/react'
import { cn } from 'cn'
import { Goal, Grid, Play } from './icons'
import { useSize } from './size'

const ALL = [['today', 'Today', Play], ['goals', 'Goals', Goal], ['stretches', 'Stretches', Grid]] as const
export type Tab = (typeof ALL)[number][0]

/** The three pages of the app, always in the same place. */
export function Tabs({ at, onGo }: { at: Tab; onGo: (t: Tab) => void }) {
  const s = useSize(), side = s.land && at === 'today', mid = side ? (s.sl + s.fx + 24) / 2 : s.W / 2
  return (
    <>
      <i className="edge z-10" style={side ? { right: s.W - s.fx - 24 } : undefined} />
      <nav aria-label="Pages" className="glass absolute z-10 flex -translate-x-1/2 rounded-[31px] p-1" style={{ left: mid, bottom: Math.max(s.sb - 8, 12), height: s.land ? 54 : 62 }}>
        {ALL.map(([id, text, Sign]) => (
          <button key={id} type="button" data-tab={id} aria-current={id === at ? 'page' : undefined} onClick={() => onGo(id)}
            className={cn('press relative flex w-[98px] flex-col items-center justify-center gap-[3px] rounded-[27px] text-[10.5px] leading-[13px] font-semibold tracking-[0.005em] transition-colors duration-200', id === at ? 'text-ink' : 'text-ink2')}>
            {id === at && <motion.i layoutId="tab" className="absolute inset-0 rounded-[27px] bg-fill2" transition={{ type: 'spring', duration: 0.45, bounce: 0.14 }} />}
            <span className="relative text-[23px]"><Sign /></span><span className="relative">{text}</span>
          </button>
        ))}
      </nav>
    </>
  )
}
