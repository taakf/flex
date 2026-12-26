import { motion } from 'motion/react'
import type { State } from '@/engine/types'
import { week } from '@/lib/day'
import { cn } from 'cn'
import { SOFT } from './ease'

/** Monday to Sunday: a light dot is a day with training, the ring is today. Nothing is counted and nothing is missing: the first week begins with the first day.
    `grow`: the dot of today comes in on the page. */
export function Week({ state, today, grow, className }: { state: State; today: string; grow?: boolean; className?: string }) {
  const days = new Set(state.log.map((e) => e.d)), first = state.log[0]?.d ?? today, all = week(today).filter((d) => d >= first)
  return (
    <div role="img" aria-label={`This week: ${all.filter((d) => days.has(d)).length} days trained`} className={cn('flex gap-[13px]', className)}>
      {all.map((d) => {
        const did = days.has(d), now = d === today
        return (
          <i key={d} className="relative block size-2 rounded-full" style={now ? { boxShadow: 'inset 0 0 0 1.8px var(--acc)' } : { background: did ? 'var(--ink)' : 'var(--fill2)' }}>
            {now && did && <motion.i className="absolute inset-0 rounded-full bg-acc" initial={grow ? { scale: 0 } : false} animate={{ scale: 1 }} transition={{ duration: 0.6, delay: 1.1, ease: SOFT }} />}
          </i>
        )
      })}
    </div>
  )
}
