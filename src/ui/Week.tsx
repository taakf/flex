import type { ReactNode } from 'react'
import { cn } from 'cn'
import type { Day } from '@/app/journal'
import { dayName } from '@/lib/day'
import { Tick } from './icons'

/* Seven days in a row, from Monday on. What was trained has a tick, what comes has its number. */

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const SAYS: Record<Day['is'], string> = { done: 'trained', rest: 'rested', none: 'nothing', today: 'today', ahead: 'to come' }

export function Week({ days, today, className }: { days: Day[]; today: string; className?: string }) {
  return (
    <ol className={cn('grid grid-cols-7 gap-[6px]', className)}>
      {days.map((x, i) => (
        <li key={x.d} className="grid justify-items-center gap-[7px]" data-day={x.d} data-is={x.is} aria-label={`${dayName(x.d, today)}, ${SAYS[x.is]}`}>
          <span aria-hidden className="t-cap text-muted">{LETTERS[i]}</span>
          <Box is={x.is} now={x.d === today}>{Number(x.d.slice(8))}</Box>
        </li>
      ))}
    </ol>
  )
}

/** One day: also in the calendar of a month. */
export const Box = ({ is, now, children }: { is: Day['is']; now?: boolean; children: ReactNode }) => (
  <span aria-hidden className={cn('tn grid h-9 w-full place-items-center rounded-[10px] text-[14px] font-medium', is === 'done' ? 'bg-accent text-on-accent' : is === 'ahead' || is === 'none' || is === 'rest' ? 'bg-surface text-muted' : 'bg-surface', now && 'shadow-[inset_0_0_0_1.5px_var(--focus)]')}>
    {is === 'done' ? <span className="text-[16px]"><Tick /></span> : is === 'rest' ? '–' : is === 'none' ? '·' : children}
  </span>
)
