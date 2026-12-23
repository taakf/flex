import type { CSSProperties } from 'react'
import { motion } from 'motion/react'
import { cn } from 'cn'
import { skyAt, widthOf, type Geo, type Placed } from './geo'
import { fresh } from './ease'

/* A word hangs on the part of her body that it means. Only two directions exist: along the floor, and down to it. */

export interface TieSpec {
  /** the place on her */
  at: [number, number]
  say: string[]
  dir: 'down' | 'up' | 'left' | 'right'
  /** which side of the plumb line the words stand on; left out: where there is room */
  side?: 'left' | 'right'
  /** down: height of the words. up, left and right: length of the line */
  y?: number
  len?: number
  /** how far a word beside her may run before it meets her */
  clear?: number
  size?: number
}

export interface Tied {
  key: string
  d: string
  size: number
  lines: string[]
  style: CSSProperties
  /** the words on the page: left, top, right, bottom */
  box: [number, number, number, number]
}

/** Words that lack room get smaller, never cut off. */
export function tie(g: Geo, o: TieSpec): Tied {
  const [X, Y] = o.at, gap = 8 * g.k, reach = 14 * g.k, plumb = o.dir === 'down' || o.dir === 'up'
  const side = plumb ? o.side ?? ((o.dir === 'down' ? X > g.mid : X < g.mid) ? 'left' : 'right') : o.dir as 'left' | 'right'
  const free = o.clear ?? X, wide = Math.max(0.1, ...o.say.map((l) => widthOf(l)))
  const room = (side === 'left' ? free - g.x0 : g.x1 - free) - (plumb ? gap : reach)
  const full = o.size ?? g.tag, size = Math.min(full, room / wide), h = size * 1.16 * o.say.length, w = wide * size
  const n = (v: number) => v.toFixed(1), key = o.say.join() + o.dir + side
  if (plumb) {
    const top = o.dir === 'down' ? (o.y ?? g.tagT) + (full - size) * 1.16 : Y - (o.len ?? h + 5), end = o.dir === 'down' ? top + h - 3 : top + 3
    return {
      key, size, lines: o.say, d: `M${n(X)} ${n(Y)}V${n(end)}`,
      style: side === 'left' ? { right: g.W - X + gap, top, textAlign: 'right' } : { left: X + gap, top },
      box: side === 'left' ? [X - gap - w, top, X, top + h] : [X, top, X + gap + w, top + h],
    }
  }
  const long = o.clear !== undefined ? (side === 'left' ? X - g.x0 : g.x1 - X) : o.len ?? w + reach, x = side === 'left' ? X - long : X + long, top = Y - h - 4
  return {
    key, size, lines: o.say, d: `M${n(X)} ${n(Y)}H${n(x)}`,
    style: side === 'left' ? { left: x, top } : { right: g.W - x, top, textAlign: 'right' },
    box: side === 'left' ? [x, top, x + w, Y] : [x - w, top, x, Y],
  }
}

/** Words above her: on the side where they fit best, and so high that nothing of her stands behind them. */
export function tieAbove(g: Geo, p: Placed, o: TieSpec, way: boolean, highest = g.top): Tied {
  const [a, b] = (['left', 'right'] as const).map((side) => {
    // the words count, not the line: it may run over her
    const { box } = tie(g, { ...o, side }), h = box[3] - box[1], near = 8 * g.k - 3
    const sky = side === 'left' ? skyAt(p, box[0] - 4, box[2] - near, way) : skyAt(p, box[0] + near, box[2] + 4, way)
    return tie(g, { ...o, side, len: Math.min(Math.max(h + 5, o.at[1] - sky + h + 5 * g.k), o.at[1] - highest + 5 * g.k) })
  })
  // large letters count most, then a short line
  const worth = (t: Tied) => t.size * 5 - (o.at[1] - t.box[1]) * 0.2
  return worth(a) >= worth(b) ? a : b
}

/** The dark casing keeps a line visible on skin, as on a map. */
export function Thread({ d, quiet }: { d: string; quiet?: boolean }) {
  return (
    <>
      <path d={d} fill="none" stroke="var(--page)" strokeOpacity={0.45} strokeWidth={3.9} />
      <path d={d} fill="none" stroke={quiet ? 'var(--quiet)' : 'var(--ink)'} strokeOpacity={quiet ? 0.6 : 1} strokeWidth={1.5} />
    </>
  )
}

export function Ties({ g, items, threads = [], delay = 0.12, className }: { g: Geo; items: Tied[]; /** lines without words */ threads?: string[]; delay?: number; className?: string }) {
  const key = items.map((t) => t.key).join('|') + threads.length
  return (
    <motion.div key={key} className={cn('pointer-events-none absolute inset-0 z-20', className)} {...fresh(delay)}>
      <svg className="absolute inset-0 overflow-visible" width={g.W} height={g.H} aria-hidden>
        {[...items.map((t) => t.d), ...threads].map((d) => <Thread key={d} d={d} />)}
      </svg>
      {items.map((t) => (
        <p key={t.key} className="absolute leading-[1.16] whitespace-nowrap" style={{ ...t.style, fontSize: t.size }}>
          {t.lines.map((l) => <span key={l} className="block">{l}</span>)}
        </p>
      ))}
    </motion.div>
  )
}
