import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { cn } from 'cn'
import { Cap } from './bits'
import { fresh } from './ease'
import { useSize } from './size'

/* The pages that stand like a poster: words on the wall above her, she on her floor, and the buttons below, in reach of the thumb. */

/** What has just come up takes no tap in its first moment: that one was meant for what stood there before. */
export function Awake({ time = 0.65, children }: { time?: number; children: ReactNode }) {
  const [awake, setAwake] = useState(false)
  useEffect(() => { const t = setTimeout(() => setAwake(true), time * 1000); return () => clearTimeout(t) }, [time])
  return <div inert={!awake} className="pointer-events-none absolute inset-0 [&_button]:pointer-events-auto">{children}</div>
}

/** The words above her. `bar`: they begin below the round button of the page. */
export function Top({ bar, className, children }: { bar?: boolean; className?: string; children: ReactNode }) {
  const s = useSize()
  return <div className={cn('absolute', className)} style={{ left: s.bx + 24, width: s.bw - 48, top: s.st + (bar ? 58 : -2) }}>{children}</div>
}

/** What one can tap below her. */
export function Low({ children }: { children: ReactNode }) {
  const s = useSize()
  return <div className="absolute" style={{ left: s.bx + 24, width: s.bw - 48, bottom: Math.max(s.sb, 20) }}>{children}</div>
}

/** One question with two answers: what it is about, the question itself, and yes always first. */
export function Question({ head, text, yes, no, said, bar, onAnswer }: { head?: string; text: string; yes: string; no: string; /** the answer that was tapped */ said?: boolean; bar?: boolean; onAnswer: (yes: boolean) => void }) {
  return (
    <>
      <Top bar={bar}>
        <AnimatePresence mode="wait" initial={false}>{head && <motion.p key={head} className="mb-1 text-ink2" {...fresh(0.02, 0.24)}>{head}</motion.p>}</AnimatePresence>
        <h2 className="t28">{text}</h2>
      </Top>
      <Low>
        <div className="flex gap-2">
          <Cap data-do="yes" on={said === true} disabled={said !== undefined} onClick={() => onAnswer(true)}>{yes}</Cap>
          <Cap data-do="no" on={said === false} disabled={said !== undefined} onClick={() => onAnswer(false)}>{no}</Cap>
        </div>
      </Low>
    </>
  )
}
