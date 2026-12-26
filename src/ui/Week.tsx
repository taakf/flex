import type { State } from '@/engine/types'
import { week } from '@/lib/day'
import { cn } from 'cn'

/** Monday to Sunday by their letters: a dot below a day with training, today in the colour of the light. Nothing is counted, and nothing is missing. */
export function Week({ state, today, className }: { state: State; today: string; className?: string }) {
  const days = new Set(state.log.map((e) => e.d)), all = week(today)
  return (
    <div role="img" aria-label={`This week: ${all.filter((d) => days.has(d)).length} days trained`} className={cn('s13 flex gap-1 text-center font-medium', className)}>
      {all.map((d, i) => <span key={d} className={cn('grid w-[17px] justify-items-center gap-[3px]', d === today ? 'text-acc' : days.has(d) ? 'text-ink' : 'text-ink3')}>{'MTWTFSS'[i]}<i className={cn('size-[5px] rounded-full', days.has(d) ? 'bg-current' : 'bg-transparent')} /></span>)}
    </div>
  )
}
