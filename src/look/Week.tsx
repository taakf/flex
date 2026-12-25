import { motion } from 'motion/react'
import type { State } from '@/engine/types'
import { week } from '@/lib/day'
import type { Geo } from './geo'
import { SETTLE } from './ease'

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

/** Monday to Sunday. A day with training is a full mark, every other day the same thin line: nothing is counted and nothing is missing.
    `grow`: the mark of today comes in on the page. */
export function Week({ g, state, today, top, width = g.W - 2 * g.m, grow }: { g: Geo; state: State; today: string; top: number; width?: number; grow?: boolean }) {
  const days = new Set(state.log.map((e) => e.d)), gap = 7 * g.k, w = (width - 6 * gap) / 7
  return (
    <div role="img" aria-label={`This week: ${week(today).filter((d) => days.has(d)).length} days trained`} className="absolute flex" style={{ left: g.m, top, gap }}>
      {week(today).map((d, i) => {
        const did = days.has(d), now = d === today
        return (
          <span key={d} className="relative block" style={{ width: w, height: 24 }}>
            <i className="absolute inset-x-0 top-[3px] h-px bg-quiet opacity-45" />
            {did && <motion.i className="absolute inset-x-0 top-0 h-[5px] origin-left bg-ink" initial={grow && now ? { scaleX: 0 } : false} animate={{ scaleX: 1 }} transition={{ duration: 0.9, delay: 0.5, ease: SETTLE }} />}
            <span className={`absolute top-[8px] left-0 leading-none ${now ? 'text-ink' : 'text-quiet'}`} style={{ fontSize: 12.5 }}>{LETTERS[i]}</span>
          </span>
        )
      })}
    </div>
  )
}
