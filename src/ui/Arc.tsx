import { memo, type CSSProperties } from 'react'

/* The one sign of Flex: half a circle, like the angle between two legs. Closed on the left, flat on the right. While she holds,
   it is the clock, one mark for each second; on a goal it is the way, one mark for each step. */

interface Props {
  /** marks, and how many of them are lit */
  n: number
  on: number
  /** radius, length and strength of a mark */
  r?: number
  len?: number
  w?: number
  /** every so many marks a longer one; 0 = none */
  long?: number
  /** marks from … to: something happens there (press, then let go) */
  parts?: [number, number][]
  className?: string
  style?: CSSProperties
}

export const Arc = memo(function Arc({ n, on, r = 150, len = 9, w = 1.7, long = 0, parts, className, style }: Props) {
  const big = len * 1.55, m = Math.ceil(w) + 1, size = r + m
  return (
    <svg aria-hidden className={className} style={style} viewBox={`0 0 ${2 * size} ${size + m}`} width={2 * size} height={size + m}>
      {Array.from({ length: n }, (_, i) => {
        const a = Math.PI * (1 - i / Math.max(n - 1, 1)), x = Math.cos(a), y = Math.sin(a), more = parts?.some(([from, to]) => i >= from && i <= to)
        const L = more ? len * 1.9 : long && i % long === 0 ? big : len
        return <path key={i} className="mark" data-on={i < on || undefined} strokeWidth={long && i % long === 0 ? w + 0.5 : w} d={`M${(size + x * r).toFixed(2)} ${(size - y * r).toFixed(2)}L${(size + x * (r - L)).toFixed(2)} ${(size - y * (r - L)).toFixed(2)}`} />
      })}
    </svg>
  )
})
