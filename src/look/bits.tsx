import type { CSSProperties, ReactNode } from 'react'
import { cn } from 'cn'
import { rise, type Geo, type Voice } from './geo'

/* The few parts all pages are made of. Every word is placed by the line it stands on. */

interface LineProps {
  /** height of the line it stands on (of its first line, when there are more) */
  b: number
  size: number
  left?: number
  right?: number
  lh?: number
  voice?: Voice
  quiet?: boolean
  className?: string
  style?: CSSProperties
  as?: 'p' | 'h1' | 'h2' | 'span'
  children: ReactNode
}
export function Line({ b, size, left, right, lh = 1.2, voice = 'plain', quiet, className, style, as: As = 'p', children }: LineProps) {
  return (
    <As className={cn('absolute whitespace-nowrap', voice, quiet && 'text-quiet', right !== undefined && 'text-right', className)} style={{ top: b - rise(size, lh), left, right, fontSize: size, lineHeight: lh, ...style }}>
      {children}
    </As>
  )
}

/** Several lines, broken where the sense breaks. */
export const Broken = ({ lines }: { lines: string[] }) => lines.map((l) => <span key={l} className="block">{l}</span>)

/** The heading of a page. */
export function Title({ g, lines, quiet }: { g: Geo; lines: string[]; quiet?: boolean }) {
  return (
    <h1 className={cn('cut absolute whitespace-nowrap', quiet && 'text-quiet')} style={{ left: g.m, top: titleTop(g), fontSize: g.lg, lineHeight: 0.97 }}>
      <Broken lines={lines} />
    </h1>
  )
}
export const titleTop = (g: Geo) => g.st + 8 - g.lg * 0.15

/** The way back, always at the same place: the whole lowest strip of the page. */
export function Door({ g, label, quiet, onClick, name = 'close' }: { g: Geo; label: string; quiet?: boolean; onClick: () => void; name?: string }) {
  return (
    <button data-do={name} onClick={onClick} className={cn('press absolute inset-x-0', quiet && 'text-quiet')} style={{ top: g.H - g.low, height: g.low }}>
      <Line as="span" b={(g.low - g.sb * 0.7) / 2 + g.tx * 0.34} size={g.tx} left={g.m}>{label}</Line>
    </button>
  )
}

/** A word that can be tapped. */
export function Word({ children, onClick, on, quiet, className, style, ...data }: { children: ReactNode; onClick: () => void; on?: boolean; quiet?: boolean; className?: string; style?: CSSProperties; [data: `data-${string}`]: string | undefined }) {
  return (
    <button onClick={onClick} aria-pressed={on} className={cn('press inline-block min-w-11 text-left leading-[44px] whitespace-nowrap', quiet || on === false ? 'text-quiet' : 'text-ink', className)} style={style} {...data}>
      <span className={cn('relative inline-block', on && 'after:absolute after:inset-x-0 after:top-[calc(24.5px+.6em)] after:h-[1.5px] after:bg-current')}>{children}</span>
    </button>
  )
}

/** One thing to do: the whole lighter field at the bottom is the button. `y` is its upper edge; the field itself lies under all pages. */
export function Band({ g, y, label, side, name, onClick }: { g: Geo; y: number; label: string; side?: ReactNode; name: string; onClick: () => void }) {
  const b = (g.H - y - g.sb * 0.72) / 2 + g.lg * 0.35
  return (
    <button data-do={name} onClick={onClick} className="press absolute inset-x-0 bottom-0" style={{ top: y }}>
      <Line as="span" b={b} size={g.lg} left={g.m} lh={1} voice="cut">{label}</Line>
      {side && <Line as="span" b={b} size={g.tx} right={g.m}>{side}</Line>}
    </button>
  )
}
