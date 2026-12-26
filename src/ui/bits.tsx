import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { motion } from 'motion/react'
import { cn } from 'cn'
import { drawn, large, small } from './photos'

/* The few things everything is made of. */

type Button = ButtonHTMLAttributes<HTMLButtonElement> & { [k: `data-${string}`]: unknown }

/** A round button with a sign; its name is always said. */
export const Round = ({ label, glass, className, ...p }: Button & { label: string; glass?: boolean }) =>
  <button type="button" aria-label={label} className={cn('press round', glass && 'glass', className)} {...p} />

/** The one large button of a page. */
export const Main = ({ quiet, className, ...p }: Button & { quiet?: boolean }) => <button type="button" className={cn('press main', quiet && 'quiet', className)} {...p} />

export const Pill = ({ on, glass, className, ...p }: Button & { on?: boolean; glass?: boolean }) =>
  <button type="button" data-on={on || undefined} aria-pressed={on} className={cn('press pill', !on && (glass ? 'glass' : 'bg-fill'), className)} {...p} />

/** One of a few: the light behind the chosen one slides over. */
export function Seg<T extends string>({ name, all, on, onPick, className }: { name: string; all: [T, string][]; on: T; onPick: (x: T) => void; className?: string }) {
  return (
    <div role="radiogroup" aria-label={name} className={cn('glass flex h-11 rounded-full p-[3px]', className)}>
      {all.map(([id, text]) => (
        <button key={id} type="button" role="radio" aria-checked={id === on} data-pick={id} className={cn('s15 tn relative rounded-full px-[17px] font-medium whitespace-nowrap transition-colors duration-200', id === on ? 'font-semibold text-ink' : 'text-ink2')} onClick={() => onPick(id)}>
          {id === on && <motion.i layoutId={`seg-${name}`} className="absolute inset-0 rounded-full bg-fill2" transition={{ type: 'spring', duration: 0.4, bounce: 0.12 }} />}
          <span className="relative">{text}</span>
        </button>
      ))}
    </div>
  )
}

/** A small square picture of an exercise. */
export const Thumb = ({ id, className }: { id: string; className?: string }) => (drawn(id) ? <img src={small(id)} alt="" loading="lazy" decoding="async" draggable={false} className={cn('thumb', className)} /> : <i className={cn('thumb block', className)} />)

/** Her picture as the head of a page that scrolls. */
export const Head = ({ id, children }: { id: string; children?: ReactNode }) => (
  <div className="film">
    <div className="shot">{drawn(id) && <img src={large(id)} alt="" draggable={false} style={{ backgroundImage: `url("${small(id)}")`, backgroundSize: 'cover', backgroundPosition: 'center' }} />}{children}</div>
    <i className="low-shade" /><i className="top-shade" />
  </div>
)
