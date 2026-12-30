import type { ReactNode } from 'react'
import { cn } from 'cn'
import type { Day } from '@/app/journal'
import { dayName } from '@/lib/day'
import { Tick } from './icons'

/* Seven days in a row, from Monday on. What was trained has a tick, what comes has its number, and below each stands which split it is about. A tap on a day shows its session. */

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const SAYS: Record<Day['is'], string> = { done: 'trained', rest: 'rested', none: 'nothing', today: 'today', ahead: 'to come' }

export function Week({ days, today, words = {}, onDay, className }: { days: Day[]; today: string; /** what each day is about */ words?: Record<string, string>; onDay?: (d: string, is: Day['is']) => void; className?: string }) {
  return (
    <ol className={cn('grid grid-cols-7 gap-[6px]', className)}>
      {days.map((x, i) => {
        const word = words[x.d], says = `${dayName(x.d, today)}, ${SAYS[x.is]}${word ? `, ${word} split` : ''}`
        const day = <><span aria-hidden className="t-cap text-muted">{LETTERS[i]}</span><Box is={x.is} now={x.d === today}>{Number(x.d.slice(8))}</Box><span aria-hidden className={cn('week-word', x.d === today ? 'text-ink' : 'text-muted')}>{word ?? ' '}</span></>
        return (
          <li key={x.d} data-day={x.d} data-is={x.is}>
            {onDay && word ? <button type="button" data-do="day" aria-label={says} className="press relative grid w-full justify-items-center gap-[6px] after:absolute after:-inset-x-[3px] after:inset-y-0" onClick={() => onDay(x.d, x.is)}>{day}</button> : <span role="img" aria-label={says} className="grid justify-items-center gap-[6px]">{day}</span>}
          </li>
        )
      })}
    </ol>
  )
}

/** One day: also in the calendar of a month. */
export const Box = ({ is, now, children }: { is: Day['is']; now?: boolean; children: ReactNode }) => (
  <span aria-hidden className={cn('tn grid h-9 w-full place-items-center rounded-[10px] text-[14px] font-medium', is === 'done' ? 'bg-accent text-on-accent' : is === 'ahead' || is === 'none' || is === 'rest' ? 'bg-surface text-muted' : 'bg-surface', now && 'shadow-[inset_0_0_0_1.5px_var(--focus)]')}>
    {is === 'done' ? <span className="text-[16px]"><Tick /></span> : is === 'rest' ? '–' : is === 'none' ? '·' : children}
  </span>
)
