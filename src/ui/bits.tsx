import { useId, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { cn } from 'cn'
import type { Piece } from '@/engine/plan'
import { SOFT } from './ease'
import { Go, Tick } from './icons'
import { her } from '@/stage/women'
import { cutFile, cutSmall, drawn } from './photos'

/* The few things everything is made of. */

type Button = ButtonHTMLAttributes<HTMLButtonElement> & { [k: `data-${string}`]: unknown }

/** A button that is only a sign; its name is always said. */
export const Round = ({ label, solid, className, ...p }: Button & { label: string; solid?: boolean }) => <button type="button" aria-label={label} className={cn('press icon-btn', solid && 'solid', className)} {...p} />

/** The one large button of a page: what happens, and how long it takes. */
export const Main = ({ quiet, right, className, children, ...p }: Button & { quiet?: boolean; right?: ReactNode }) =>
  <button type="button" className={cn('press primary', quiet && 'soft', className)} {...p}><span className="flex min-w-0 items-center gap-[10px]">{children}</span>{right !== undefined && <span className="tn font-medium opacity-65">{right}</span>}</button>

/** One of two or three answers, or something one can do besides. */
export const Cap = ({ on, danger, className, ...p }: Button & { on?: boolean; danger?: boolean }) => <button type="button" aria-pressed={on} className={cn('press second', danger && 'danger', className)} {...p} />

/** A word that can be tapped, without anything around it. */
export const Word = ({ className, ...p }: Button) => <button type="button" className={cn('press word', className)} {...p} />

/** One of a few: the black behind the chosen one slides over. */
export function Seg<T extends string>({ name, all, on, onPick, className }: { name: string; all: [T, string][]; on: T; onPick: (x: T) => void; className?: string }) {
  // two of them with the same name can stand on one page, and each has its own black
  const own = useId()
  return (
    <div role="radiogroup" aria-label={name} className={cn('seg', className)}>
      {all.map(([id, text]) => (
        <button key={id} type="button" role="radio" aria-checked={id === on} data-pick={id} onClick={() => onPick(id)}>
          {id === on && <motion.i layoutId={own} transition={{ duration: 0.24, ease: SOFT }} />}
          <span>{text}</span>
        </button>
      ))}
    </div>
  )
}

/** She in one exercise, cut out, on a soft ground: as large as she fits. */
export function Pic({ id, large, eager, mirror, className, ...p }: { id: string; /** the sharp one */ large?: boolean; eager?: boolean; /** her other side */ mirror?: boolean; className?: string; [k: `data-${string}`]: unknown }) {
  return <span className={cn('frame-pic', className)} data-large={large || undefined} {...p}>{drawn(id) && <img key={her().id} className="cut" src={large ? cutFile(id) : cutSmall(id)} alt="" loading={eager ? undefined : 'lazy'} decoding="async" draggable={false} style={mirror ? { transform: 'scaleX(-1)' } : undefined} />}</span>
}

/** A line of a list: a sign or a picture, what it is, and a word about it. */
export const Row = ({ pic, title, sub, right, go = true, className, ...p }: Button & { pic?: ReactNode; title: ReactNode; sub?: ReactNode; right?: ReactNode; go?: boolean }) => (
  <button type="button" className={cn('press row', className)} {...p}>
    {pic}<span className="min-w-0 flex-1"><b className="t-strong block text-pretty">{title}</b>{sub && <span className="t-label tn block text-pretty text-muted">{sub}</span>}</span>{right}{go && <span className="text-[18px] text-muted"><Go /></span>}
  </button>
)
/** The same without anything to tap. */
export const Fact = ({ pic, title, sub, right, className }: { pic?: ReactNode; title: ReactNode; sub?: ReactNode; right?: ReactNode; className?: string }) => <div className={cn('row', className)}>{pic}<span className="min-w-0 flex-1"><b className="t-strong block text-pretty">{title}</b>{sub && <span className="t-label tn block text-pretty text-muted">{sub}</span>}</span>{right}</div>

/** A sign in its square. */
export const Badge = ({ tone, className, children }: { tone?: 'accent' | 'inverse'; className?: string; children: ReactNode }) => <span aria-hidden className={cn('badge', tone, className)}>{children}</span>

/** A number, and what it counts. */
export const Tile = ({ n, text, tone, className, children, ...p }: { n: ReactNode; text: ReactNode; tone?: 'inverse' | 'accent'; className?: string; children?: ReactNode; [k: `data-${string}`]: unknown }) => <div className={cn('tile', tone, className)} {...p}><span className="t-metric">{n}</span><span className="t-cap">{text}</span>{children}</div>

/** The way to a goal: one piece for every step. What is behind one is full, the one one is on is paler; on the last one of a split it fills up as its height grows. */
export const Steps = ({ all, part = 0, className }: { all: Piece[]; part?: number; className?: string }) => (
  <span aria-hidden className={cn('steps', className)}>{all.map((is, i) => { const share = is === 'ok' ? 1 : is === 'now' && i === all.length - 1 ? Math.min(part, 1) : 0; return <i key={i} data-is={is === 'now' ? 'now' : undefined}>{share > 0 && <b style={share < 1 ? { width: `${share * 100}%` } : undefined} />}</i> })}</span>
)

/** Done. */
export const Checked = ({ large, className }: { large?: boolean; className?: string }) => <span aria-hidden className={cn('grid flex-none place-items-center bg-accent text-on-accent', large ? 'size-[76px] rounded-[24px] text-[38px]' : 'size-7 rounded-[9px] text-[16px]', className)}><Tick /></span>
