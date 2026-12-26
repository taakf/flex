import { motion } from 'motion/react'
import type { State } from '@/engine/types'
import { week } from '@/lib/day'
import { cn } from 'cn'
import { SOFT } from './ease'

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

/** Monday to Sunday: a full dot is a day with training, the ring is today. Nothing is counted and nothing is missing.
    `grow`: the dot of today comes in on the page. */
export function Week({ state, today, grow, className }: { state: State; today: string; grow?: boolean; className?: string }) {
  const days = new Set(state.log.map((e) => e.d))
  return (
    <div role="img" aria-label={`This week: ${week(today).filter((d) => days.has(d)).length} days trained`} className={cn('flex gap-[13px]', className)}>
      {week(today).map((d, i) => {
        const did = days.has(d), now = d === today
        return (
          <span key={d} className={cn('flex w-[13px] flex-col items-center gap-[7px] text-[12px] leading-[15px] font-semibold tracking-normal', now ? 'text-ink' : did ? 'text-ink2' : 'text-ink3')}>
            {LETTERS[i]}
            <i className="relative block size-[7px] rounded-full" style={now ? { boxShadow: 'inset 0 0 0 1.7px var(--acc)' } : { background: did ? 'var(--ink)' : 'var(--fill2)' }}>
              {now && did && <motion.i className="absolute inset-0 rounded-full bg-acc" initial={grow ? { scale: 0 } : false} animate={{ scale: grow ? [0, 1.7, 1] : 1 }} transition={{ duration: 0.7, delay: 1.2, ease: SOFT }} />}
            </i>
          </span>
        )
      })}
    </div>
  )
}
