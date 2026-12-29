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
export function Question({ head, text, yes, no, said, reply, bar, onAnswer }: { head?: string; text: string; yes: string; no: string; /** the answer that was tapped, and what it changes: that comes below the question, and nothing moves */ said?: boolean; reply?: string; bar?: boolean; onAnswer: (yes: boolean) => void }) {
  const s = useSize()
  return (
    <>
      <Top bar={bar}>
        {head && <p className="mb-1 text-ink2">{head}</p>}
        {/* a small phone on its side has 320 px: the longest questions need smaller letters there */}
        <h2 className="t28" style={s.land && s.H < 350 ? { fontSize: 21, lineHeight: '25px' } : undefined}>{text}</h2>
        <AnimatePresence initial={false}>{reply && <motion.p key="reply" aria-live="polite" className="mt-3 text-ink2" {...fresh(0.02, 0.24)}>{reply}</motion.p>}</AnimatePresence>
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
