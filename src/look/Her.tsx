import type { ReactNode, RefObject } from 'react'
import { motion } from 'motion/react'
import { cn } from 'cn'
import { around, large, metaOf, small } from '@/stage/figure'
import { filmOf } from '@/stage/film'
import { Mat } from '@/stage/FilmStage'
import { Stage, type StageMode } from '@/stage/Stage'
import type { Placed } from './geo'
import { TURN } from './ease'

const ALL = 1080

/** A picture of her that stands still. */
export function Pic({ p, tiny, dim, className, alt = '' }: { p: Placed; /** small on the page: the small file */ tiny?: boolean; dim?: number; className?: string; alt?: string }) {
  const meta = metaOf(p.id), [x, y, w, h] = (p.side ? meta?.b : meta?.box) ?? [0, 0, 1, 1], S = ALL * p.s
  const place = { left: p.L + (p.mirror ? 1 - x - w : x) * S, top: p.T + y * S, width: w * S, height: h * S, transform: p.mirror ? 'scaleX(-1)' : undefined, filter: dim ? `brightness(${dim})` : undefined }
  const img = (
    <img src={p.side ? around(p.id) : tiny ? small(p.id) : large(p.id)} alt={alt} draggable={false} decoding="async" className={cn('her absolute', className)}
      style={place} />
  )
  return filmOf(p.id) ? <><Mat id={p.id} className={cn('her absolute', className)} style={place} />{img}</> : img
}

/** She can be seen from another side: an arrow that goes around. The button is all of her. */
export function Turn({ x, y, w, h, k, right, onClick }: { x: number; y: number; w: number; h: number; k: number; right: number; onClick: () => void }) {
  return (
    <button data-do="turn" aria-label="See her from another side" className="press absolute z-10" style={{ left: x, top: y, width: w, height: h }} onClick={onClick}>
      <svg viewBox="0 0 32 24" aria-hidden className="absolute fill-none stroke-ink" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ right, bottom: 2 * k, width: 32 * k, height: 24 * k }}>
        <path d="M9 16.6C4.900 15.600 2 13.700 2 11.500 2 8 8.300 5.500 16 5.500s14 2.500 14 6-5.500 5.600-12 5.900M22 13l-4.500 4.400L22 21.700" />
      </svg>
    </button>
  )
}

interface HerProps {
  p: Placed
  /** scale at which she is sharpest: the largest one she gets */
  sharp: number
  mode: StageMode
  heat?: RefObject<number>
  tempo?: number
  stay?: number
  settled?: boolean
  label: string
  still?: boolean
  children?: ReactNode
}

/** She herself, moving. When her place on the page changes she walks there. */
export function Her({ p, sharp, label, still, ...stage }: HerProps) {
  return (
    <motion.div className="her absolute top-0 left-0" style={{ width: ALL * sharp, transformOrigin: '0 0' }} initial={false} animate={{ x: p.L, y: p.T, scale: p.s / sharp }} transition={still ? { duration: 0 } : { duration: 0.6, ease: TURN }}>
      <Stage id={p.id} mirror={p.mirror} label={label} {...stage} />
    </motion.div>
  )
}

/** A part of a picture, enlarged, in a frame. `area` = left, top, right, bottom as shares of the picture. */
export function Detail({ id, area, x, bottom, h, mirror, dim }: { id: string; area: readonly [number, number, number, number]; x: number; bottom: number; h: number; mirror?: boolean; dim?: boolean }) {
  const s = h / ((area[3] - area[1]) * ALL), w = (area[2] - area[0]) * ALL * s, left = mirror ? 1 - area[2] : area[0]
  return (
    <span className={cn('absolute overflow-hidden transition-opacity duration-200', dim && 'opacity-40')} style={{ left: x, top: bottom - h, width: w, height: h }}>
      <Pic p={{ id, s, L: -left * ALL * s, T: -area[1] * ALL * s, mirror: !!mirror }} />
      <span className="absolute inset-0 border-[1.5px] border-quiet" />
    </span>
  )
}
export const detailWidth = (area: readonly [number, number, number, number], h: number) => (h * (area[2] - area[0])) / (area[3] - area[1])
