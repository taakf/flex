import { createContext, use, useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { animate, motion, motionValue, useMotionValue, useMotionValueEvent, useTransform } from 'motion/react'
import { cn } from 'cn'
import { SOFT } from './ease'
import { Back } from './icons'
import { Round } from './bits'
import { useSize } from './size'
import { calm } from '@/stage/stage'

/* How pages lie on each other. A page that is opened comes in from the right and the one below moves a little to the left; back is the same the other way,
   with the button or with a finger from the left edge. Only whole layers move: the phone does that without drawing anything anew. */

/** Is this page the one on top? What moves on it stands still as long as something lies over it. */
export const Seen = createContext(true)
export const useSeen = () => use(Seen)

/** The way back of the page that lies on a layer: the finger from the edge does the same as the button. `inner`: it only leads to what was on this page before. */
const Way = createContext<{ current: { back: () => void; inner: boolean } | undefined }>({ current: undefined })

/** how far a finger has pulled the page on top away: the one below comes along */
const pulled = motionValue(0)
const PUSH = { duration: calm ? 0.12 : 0.34, ease: SOFT }, AWAY = calm ? 'translateX(0%)' : 'translateX(100%)', UNDER = calm ? 'translateX(0%)' : 'translateX(-24%)', HERE = 'translateX(0%)'

/** `covered`: how many pages lie over this one. `onBack`: it was opened from another one. */
export function Layer({ covered, onBack, z, children }: { covered: number; onBack?: () => void; z: number; children: ReactNode }) {
  // under a session nothing on any page moves, also not on the one on top of them
  const seen = useSeen(), own = useRef<{ back: () => void; inner: boolean } | undefined>(undefined)
  const s = useSize(), way = useMotionValue(0), under = useRef(false), at = useRef<{ x: number; t: number } | undefined>(undefined)
  // the one right below comes along, also after the finger has let go and it is the one on top already
  useLayoutEffect(() => { if (covered === 1) under.current = true }, [covered])
  const below = useTransform(pulled, (p) => (under.current && covered < 2 ? p * 0.24 * s.W : 0))
  // what is covered completely is not drawn; it is there again before the page over it leaves
  const [away, setAway] = useState(false), [peeks, setPeeks] = useState(false), hidden = away && covered > 0 && !peeks
  useMotionValueEvent(pulled, 'change', (p) => setPeeks(covered === 1 && p > 0))
  useEffect(() => { if (!covered) return; const t = setTimeout(() => setAway(true), 420); return () => { clearTimeout(t); setAway(false) } }, [covered])
  const far = (e: PointerEvent) => (at.current ? Math.max(e.clientX - at.current.x, 0) / s.W : 0)
  const end = (e: PointerEvent) => {
    if (!at.current) return
    const d = far(e), quick = d / Math.max((e.timeStamp - at.current.t) / 1000, 0.05) > 1.2
    at.current = undefined
    void animate(pulled, 0, PUSH)
    const goes = d > 0.33 || (quick && d > 0.05), inner = !!own.current?.inner
    if (goes) (own.current?.back ?? onBack!)()
    if (!goes || inner) void animate(way, 0, PUSH)
  }
  return (
    <motion.div className="absolute inset-0" inert={covered > 0} style={{ zIndex: z, visibility: hidden ? 'hidden' : undefined }} initial={onBack ? { transform: AWAY, opacity: calm ? 0 : 1 } : false} animate={{ transform: covered ? UNDER : HERE, opacity: 1 }} exit={{ transform: AWAY, opacity: calm ? 0 : 1, pointerEvents: 'none' }} transition={PUSH}>
      <motion.div className="absolute inset-0" style={{ x: onBack ? way : below }}>
        <motion.div className="absolute inset-0" style={{ x: onBack ? below : 0 }}><Seen value={seen && !covered}><Way value={own}>{children}</Way></Seen></motion.div>
        <motion.i aria-hidden className="pointer-events-none absolute inset-0 z-40 bg-black" initial={false} animate={{ opacity: covered ? 0.12 : 0 }} transition={PUSH} />
        {onBack && <i aria-hidden data-do="edge" className="absolute bottom-0 left-0 z-50 w-5 touch-none" style={{ top: 'calc(var(--st) + 56px)' }} onPointerDown={(e) => { under.current = false; e.currentTarget.setPointerCapture(e.pointerId); at.current = { x: e.clientX, t: e.timeStamp } }} onPointerMove={(e) => { if (!at.current) return; /* one step back on the same page: it only gives way a little */ if (own.current?.inner) { way.set(far(e) * s.W * 0.2); return } way.set(far(e) * s.W); pulled.set(far(e)) }} onPointerUp={end} onPointerCancel={end} />}
      </motion.div>
    </motion.div>
  )
}

/** Where one was on each page: it is there again when one comes back. */
const places: Record<string, number> = {}
export const forget = (place: string) => { delete places[place] }

/** On its side a page has two columns. The shorter one stays in sight while the longer one goes on: half a page is never empty. */
export function Cols({ children, className, ...p }: { children: [ReactNode, ReactNode]; className?: string; [k: `data-${string}`]: string | undefined }) {
  const s = useSize(), box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const all = [...box.current!.children] as HTMLElement[]
    // one that is higher than the page stops where its end is seen
    const set = () => { const page = box.current!.closest('.scroll')!, foot = Number.parseFloat(getComputedStyle(page.firstElementChild!).paddingBottom); for (const e of all) { e.style.position = s.land ? 'sticky' : ''; e.style.top = s.land ? `${Math.min(s.st + 60, page.clientHeight - foot - e.offsetHeight)}px` : '' } }
    set()
    if (!s.land) return
    const o = new ResizeObserver(set)
    for (const e of all) o.observe(e)
    return () => o.disconnect()
  }, [s.land, s.st, s.H])
  return <div ref={box} className={cn(className, s.land && 'grid grid-cols-2 items-start gap-x-8')} {...p}>{children}</div>
}

interface Props {
  /** what it is called, for whoever hears the page, and small at its top once the large title is gone */
  name: string
  /** small at the top once the large title is gone, where that is another word */
  title?: string
  /** where one scrolled to is kept under this */
  place?: string
  onBack?: () => void
  /** back leads to what was on this same page before, not to the one below */
  inner?: boolean
  /** at the top in place of the name */
  left?: ReactNode
  right?: ReactNode
  /** stays at the bottom */
  foot?: ReactNode
  /** one of the four pages of the bar at the foot */
  root?: boolean
  /** before the words, over the whole width */
  top?: ReactNode
  /** the page goes over the whole width when the phone lies on its side */
  wide?: boolean
  className?: string
  children: ReactNode
}

export function Page({ name, title = name, place = name, onBack, inner = false, left, right, foot, root, top, wide, className, children }: Props) {
  const box = useRef<HTMLDivElement>(null), [past, setPast] = useState(false)
  useLayoutEffect(() => { const y = places[place] ?? 0; box.current!.scrollTop = y; setPast(y > 34) }, [place])
  const own = use(Way), back = onBack && (() => { delete places[place]; onBack() })
  useLayoutEffect(() => { own.current = back && { back, inner }; return () => { own.current = undefined } })
  return (
    <section aria-label={name} data-page={name} className={cn('page', className)}>
      <div ref={box} className="scroll" onScroll={(e) => { const y = e.currentTarget.scrollTop; places[place] = y; if (y > 34 !== past) setPast(y > 34) }}>
        <div className="sheet-of" data-root={root || undefined} data-foot={!!foot || undefined}>{top}<div className={cn('wrap', !wide && 'narrow')}>{children}</div></div>
      </div>
      <header className="top" data-past={past || undefined}>
        {back && <Round label="Back" data-do="back" className="-ml-[11px]" onClick={back}><Back /></Round>}
        {left ?? <p className={cn('t-strong min-w-0 flex-1 truncate', onBack && 'text-center transition-opacity duration-200', onBack && !past && 'opacity-0')}>{title}</p>}
        {right ?? (onBack && <i className="w-[33px]" />)}
      </header>
      {foot && <div className="foot"><div className="wrap narrow">{foot}</div></div>}
    </section>
  )
}
