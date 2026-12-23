import { motion } from 'motion/react'
import { cn } from 'cn'
import type { Geo } from './geo'
import { TURN } from './ease'

/** How far a digit has to move so that its ink, not its cell, stands in the middle. */
const INK: Record<string, number> = { 1: 3.3, 7: 0.6 }

/** big: as wide as the page. small: in the corner while one gets ready. pause: on the line of "Go on" */
export type Size = 'big' | 'small' | 'pause'

/** The seconds. Two fixed cells: nothing jumps from 20 to 19. `asleep` = this is where it goes on in a moment. */
export function Num({ g, value, size, asleep, still }: { g: Geo; value: number; size: Size; asleep?: boolean; still?: boolean }) {
  const text = String(Math.min(value, 99)).padStart(2, ' ')
  const to = size === 'big' ? { x: 0, y: 0, scale: 1 }
    : size === 'small' ? { x: g.land ? 0 : g.W - g.m + 4 - g.nl - g.nw, y: 0, scale: g.land ? 0.5 : 0.48 }
      : { x: (g.land ? g.W - g.sr : g.W - g.m) - (g.nl + g.nw) + 3, y: goLine(g) - g.base, scale: (g.lg * 0.713) / g.dh }
  return (
    <motion.svg role="timer" aria-label={`${value} seconds`} viewBox="0 0 124 70" className={cn('pointer-events-none absolute overflow-visible transition-[fill] duration-250', size === 'pause' ? 'z-40' : 'z-10', asleep ? 'fill-moss' : 'fill-digit')}
      style={{ left: g.nl, top: g.base - g.dh, width: g.nw, height: g.dh, transformOrigin: '100% 100%' }}
      initial={false} animate={to} transition={still ? { duration: 0 } : { duration: 0.8, ease: TURN }}>
      {[0, 1].map((i) => (
        <text key={i} y="70" x={31 + 62 * i + (INK[text[i]] ?? 0)} textAnchor="middle" className="cut tracking-normal" style={{ fontSize: 100 }}>{text[i].trim()}</text>
      ))}
    </motion.svg>
  )
}

/** Upper edge of the field with "Go on", and the line its words stand on. */
export const goTop = (g: Geo) => g.H - (g.land ? 84 : g.sb + (g.small ? 92 : 116 * g.k))
const goLine = (g: Geo) => goTop(g) + (g.H - goTop(g) - g.sb * 0.72) / 2 + g.lg * 0.35
