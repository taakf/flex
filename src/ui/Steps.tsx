import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { cn } from 'cn'
import { filmOf, loadTape } from '@/stage/film'
import { walkOf } from '@/stage/moment'
import { SOFT } from './ease'
import { useSize } from './size'
import { plays, Stage } from './Stage'

/* The written steps of a stretch, and above them she, who does them: the step she is at is marked, and a tap on one shows only that one.
   Where there is no film of the steps, or it may not or cannot run, this is a list and nothing more. */

export const comes = (n: number) => ({ initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.3, delay: 0.08 + n * 0.04, ease: SOFT } })

/** Is there a film of her in which each of its steps has its place, and can it run here? */
export const walks = (id: string) => !!filmOf(id)?.steps?.length && plays()

const LINE = 'text-[18px] leading-[25px] font-medium text-pretty', DOT = 'tn grid size-[26px] place-items-center rounded-full text-[14px] font-semibold'

/** `below`: the drawing that belongs to a step. `still`: her picture, where she does not move. */
export function Steps({ id, mirror, steps, below, still }: { id: string; mirror: boolean; steps: string[]; below: (step: string) => ReactNode; still: ReactNode }) {
  return walks(id) && filmOf(id)!.steps!.length === steps.length ? <Moving key={id} {...{ id, mirror, steps, below }} /> : <>
    {still}
    <ol className="mt-5 grid gap-[14px]">
      {steps.map((x, i) => <motion.li key={x} data-line className={cn('grid grid-cols-[38px_1fr]', LINE)} {...comes(i)}><span aria-hidden className={cn(DOT, 'bg-accent text-on-accent')}>{i + 1}</span><span>{x}</span>{below(x)}</motion.li>)}
    </ol>
  </>
}

function Moving({ id, mirror, steps, below }: { id: string; mirror: boolean; steps: string[]; below: (step: string) => ReactNode }) {
  const s = useSize(), [walk, setWalk] = useState<ReturnType<typeof walkOf>>(), [{ at, stays }, setAt] = useState<{ at?: number; stays?: boolean }>({}), [none, setNone] = useState(false)
  // she begins when her film is there. Without a network and never seen before: her photograph, and the plain list
  useEffect(() => {
    let here = true
    loadTape(id).then(() => { if (here) setWalk(walkOf(id, mirror, (at, stays) => setAt({ at, stays }))) }).catch(() => { if (here) setNone(true) })
    return () => { here = false }
  }, [id, mirror])
  // the step she is at comes into sight, just as far as it has to; whoever scrolls reads something else and is left alone
  const box = useRef<HTMLElement>(null), own = useRef(false)
  useEffect(() => {
    const all = box.current?.closest('.slide-y'), row = box.current?.querySelector('[data-now]'), top = box.current?.querySelector('.above')
    if (!all || !row || !top || own.current) return
    const a = all.getBoundingClientRect(), r = row.getBoundingClientRect(), up = r.top - (a.top + top.clientHeight), down = r.bottom + 16 - a.bottom
    if (up < 0 || down > 0) all.scrollBy({ top: up < 0 ? up : down, behavior: 'smooth' })
  }, [at])
  useEffect(() => {
    const all = box.current?.closest('.slide-y'), stop = () => { own.current = true }
    all?.addEventListener('touchmove', stop, { passive: true })
    all?.addEventListener('wheel', stop, { passive: true })
    return () => { all?.removeEventListener('touchmove', stop); all?.removeEventListener('wheel', stop) }
  }, [])
  return (
    <section ref={box} aria-label="Steps" data-walk={walk ? 'moving' : none ? 'none' : 'comes'} data-at={at} data-stays={stays || undefined}>
      {/* she stays in sight while one reads on */}
      <div className="above">
        <div className="relative overflow-hidden rounded-[20px] bg-tint" style={{ height: Math.round(Math.min(s.H * (s.land ? 0.36 : 0.31), 260)) }}><Stage scene={{ id, mirror, run: walk?.run, lit: 0.85 }} /></div>
        {!none && <p className="t-label mt-2 text-center text-muted">{stays ? 'Tap it again to go on' : 'Tap a step to see only that one'}</p>}
      </div>
      <ol className="-mx-3 grid gap-[2px]">
        {steps.map((x, i) => {
          const now = i === at, row = <><span aria-hidden className={cn(DOT, 'transition-colors duration-300', now || at === undefined ? 'bg-accent text-on-accent' : 'bg-tint text-ink')}>{i + 1}</span><span>{x}</span></>
          return (
            <motion.li key={x} data-line data-now={now || undefined} className="step" {...comes(i)}>
              {none ? <div className={cn('grid grid-cols-[38px_1fr] px-3 py-[6px]', LINE)}>{row}</div> : <button type="button" data-step={i} aria-current={now ? 'step' : undefined} disabled={!walk} className={cn('press grid w-full grid-cols-[38px_1fr] px-3 py-[6px] text-left disabled:opacity-100', LINE)} onClick={() => walk!.tap(i)}>{row}</button>}
              <div className="px-3 empty:hidden">{below(x)}</div>
            </motion.li>
          )
        })}
      </ol>
    </section>
  )
}
