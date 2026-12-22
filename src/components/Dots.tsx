import { motion } from 'motion/react'

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

/** The seven days of this week. A filled dot is a day with training. */
export function Dots({ days, done, today, letters, fill }: { days: string[]; done: Set<string>; today: string; letters?: boolean; fill?: boolean }) {
  const count = days.filter((d) => done.has(d)).length
  return (
    <div className={`flex ${letters ? 'w-full justify-between' : 'gap-1.5'}`} role="img" aria-label={`${count} days this week`}>
      {days.map((d, i) => {
        const full = done.has(d)
        const now = d === today
        return (
          <span key={d} className="flex flex-col items-center gap-2.5">
            {letters && <span className={`text-[1.0625rem] ${now ? 'text-ivory' : 'text-ash'}`}>{LETTERS[i]}</span>}
            <span className={`relative grid place-items-center rounded-full ${letters ? 'size-8' : 'size-2'} ${full ? '' : now ? 'ring-[1.5px] ring-ash ring-inset' : 'bg-lamp-2'}`}>
              {full && <motion.span className="absolute inset-0 rounded-full bg-ivory" initial={now && fill ? { scale: 0 } : false} animate={{ scale: 1 }} transition={{ duration: 0.6, delay: 0.5, ease: [0.22, 0.8, 0.24, 1] }} />}
            </span>
          </span>
        )
      })}
    </div>
  )
}