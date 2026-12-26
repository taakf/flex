import { Arc } from './Arc'
import { useMemo, type ReactNode } from 'react'

/* The clock of a hold: half a circle with one mark for every second, from closed to flat. */

interface Props {
  /** what stands inside, and how large: digits, or a word */
  num: ReactNode
  word?: boolean
  hint?: ReactNode
  /** seconds of this hold, and how many are over */
  all: number
  over: number
  /** from … to in seconds: something is pressed there */
  parts?: [number, number][]
  quiet?: boolean
}

export function Dial({ num, word, hint, all, over, parts, quiet }: Props) {
  // more than a hundred marks would run into each other
  const step = all > 100 ? 2 : 1, n = Math.max(Math.round(all / step), 1) + 1
  const pressed = useMemo(() => parts?.map(([a, b]): [number, number] => [Math.round(a / step), Math.round(b / step)]), [parts, step])
  return (
    <div className="dial" role="timer" aria-live="off">
      <Arc n={n} on={over <= 0 ? 0 : Math.min(Math.floor(over / step) + 1, n)} long={10 / step} parts={pressed} style={quiet ? { opacity: 0.35 } : undefined} />
      {hint && <span className="hint">{hint}</span>}
      <span className="num" style={word ? { fontSize: 'calc(var(--u) * 46)', fontWeight: 560, letterSpacing: '-0.03em', top: 'calc(var(--u) * 78)' } : undefined}>{num}</span>
    </div>
  )
}
