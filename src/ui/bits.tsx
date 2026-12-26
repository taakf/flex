import type { ButtonHTMLAttributes, ImgHTMLAttributes, ReactNode } from 'react'
import { motion } from 'motion/react'
import { cn } from 'cn'
import { SOFT } from './ease'
import { usePainted } from './painted'
import { drawn } from './photos'

/* The few things everything is made of. */

type Button = ButtonHTMLAttributes<HTMLButtonElement> & { [k: `data-${string}`]: unknown }

/** A round button with a sign; its name is always said. */
export const Round = ({ label, className, ...p }: Button & { label: string }) => <button type="button" aria-label={label} className={cn('press round', className)} {...p} />

/** The one large button of a page: what happens on the left, how long it takes on the right. */
export const Main = ({ quiet, right, className, children, ...p }: Button & { quiet?: boolean; right?: ReactNode }) =>
  <button type="button" className={cn('press main', quiet && 'quiet', !right && 'justify-center!', className)} {...p}><span>{children}</span>{right && <span className="right">{right}</span>}</button>

/** One of two or three answers. */
export const Cap = ({ on, className, ...p }: Button & { on?: boolean }) => <button type="button" data-on={on || undefined} className={cn('press cap', className)} {...p} />

/** A word that can be tapped, without anything around it. */
export const Word = ({ className, ...p }: Button) => <button type="button" className={cn('press word', className)} {...p} />

/** One of a few: the light behind the chosen one slides over. */
export function Seg<T extends string>({ name, all, on, onPick, className }: { name: string; all: [T, string][]; on: T; onPick: (x: T) => void; className?: string }) {
  return (
    <div role="radiogroup" aria-label={name} className={cn('flex h-11 rounded-full bg-fill p-[3px]', className)}>
      {all.map(([id, text]) => (
        <button key={id} type="button" role="radio" aria-checked={id === on} data-pick={id} className={cn('tn relative flex-auto rounded-full px-2 text-center whitespace-nowrap before:absolute before:inset-x-0 before:-inset-y-[5px]', id === on ? 'font-semibold text-dark' : 'text-ink2')} onClick={() => onPick(id)}>
          {id === on && <motion.i layoutId={`seg-${name}`} className="absolute inset-0 rounded-full bg-(--main)" transition={{ duration: 0.28, ease: SOFT }} />}
          <span className="relative">{text}</span>
        </button>
      ))}
    </div>
  )
}

/** A small picture of an exercise, cut to her. */
export const Pic = ({ id, className, ...p }: { id: string; className?: string; [k: `data-${string}`]: unknown }) =>
  drawn(id) ? <Painted id={id} alt="" loading="lazy" decoding="async" draggable={false} className={cn('pic', className)} {...p} /> : <i className={cn('pic', className)} {...p} />
/** The same in the colour of the room; `rows`: the photograph itself, and which part of its height is seen. */
export function Painted({ id, rows, ...p }: { id: string; rows?: [number, number] } & ImgHTMLAttributes<HTMLImageElement>) { return <img src={usePainted(id, rows)} {...p} /> }
