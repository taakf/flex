import { AnimatePresence, motion } from 'motion/react'
import { CalendarDays, ChartNoAxesColumnIncreasing, PersonStanding, Rows3, SlidersHorizontal, type LucideIcon } from 'lucide-react'
import { useGeo } from './geo'
import { SETTLE } from './ease'

/* The five pages of the app. The bar stays where it is while the pages change; only the mark above the word travels. */

export type Tab = 'today' | 'list' | 'progress' | 'hurts' | 'settings'
export const TABS: [Tab, string, LucideIcon][] = [['today', 'Today', CalendarDays], ['list', 'Exercises', Rows3], ['progress', 'Progress', ChartNoAxesColumnIncreasing], ['hurts', 'It hurts', PersonStanding], ['settings', 'Settings', SlidersHorizontal]]

/** `dot`: something rests today, so the way to it stands out. */
export function Tabs({ at, dot, onGo }: { at?: Tab; dot: boolean; onGo: (to: Tab) => void }) {
  const g = useGeo(true)
  return (
    <AnimatePresence initial={false}>
      {at && !g.land && (
        <motion.nav key="tabs" aria-label="Pages" className="absolute inset-x-0 bottom-0 z-20 flex bg-page" style={{ height: g.tabs, paddingInline: g.m - 18 }} initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.22, delay: 0.12 } }} exit={{ opacity: 0, transition: { duration: 0.12 } }}>
          {TABS.map(([to, t, Icon]) => {
            const here = to === at
            return (
              <button key={to} data-do={to === 'today' ? (here ? 'today' : 'close') : to} aria-current={here ? 'page' : undefined} className={`press relative flex min-w-0 flex-1 flex-col items-center ${here ? 'text-ink' : 'text-quiet'}`} style={{ paddingTop: g.small ? 8 : 10, gap: 4 }} onClick={() => { if (!here) onGo(to) }}>
                {here && <motion.i layoutId="tab" aria-hidden className="absolute top-0 h-[2.5px] w-7 rounded-b-full bg-ink" transition={{ duration: 0.34, ease: SETTLE }} />}
                <span className="relative"><Icon aria-hidden size={22} strokeWidth={here ? 2 : 1.7} />{to === 'hurts' && dot && <i className="absolute -top-0.5 -right-1.5 size-[7px] rounded-full bg-ink" />}</span>
                <span className="leading-none whitespace-nowrap" style={{ fontSize: g.W < 350 ? 11.5 : 13 }}>{t}</span>
              </button>
            )
          })}
        </motion.nav>
      )}
    </AnimatePresence>
  )
}
