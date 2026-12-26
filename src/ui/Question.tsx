import type { ReactNode } from 'react'
import { Cap } from './bits'
import { useSize } from './size'

/** Where the words of a page stand that has one thing to say: at the lower left, in reach of the thumb. */
export function Low({ children }: { children: ReactNode }) {
  const s = useSize()
  return <div className="absolute" style={{ left: s.bx + 24, width: s.bw - 48, bottom: Math.max(s.sb, 20) }}>{children}</div>
}

/** One question with two answers: what it is about, the question itself, and yes always first. */
export function Question({ head, text, yes, no, said, onAnswer }: { head?: string; text: string; yes: string; no: string; /** the answer that was tapped */ said?: boolean; onAnswer: (yes: boolean) => void }) {
  return (
    <Low>
      {head && <p className="text-ink2">{head}</p>}
      <h2 className="t28 mt-1">{text}</h2>
      <div className="mt-7 flex gap-[10px]">
        <Cap data-do="yes" on={said === true} disabled={said !== undefined} onClick={() => onAnswer(true)}>{yes}</Cap>
        <Cap data-do="no" on={said === false} disabled={said !== undefined} onClick={() => onAnswer(false)}>{no}</Cap>
      </div>
    </Low>
  )
}
