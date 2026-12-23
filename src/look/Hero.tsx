import { createContext, use, useLayoutEffect, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { metaOf } from '@/stage/figure'
import type { Placed } from './geo'
import { Pic } from './Her'
import { TURN } from './ease'

/* One picture of her stands on several pages. She is never drawn anew there: she walks from her place on the one page to her place on the next. */

interface Shown { p: Placed; from?: Placed; quick?: boolean }
const Context = createContext<Dispatch<SetStateAction<Shown | null>>>(() => {})

/** Where she stood when the finger came down: the next page lets her start there. */
let left: Placed | undefined
export const takeOff = (p?: Placed) => { left = p }

/** Her place, read from a picture on the page. */
export function placeOnPage(img: Element | null | undefined, id: string, mirror = false): Placed | undefined {
  const r = img?.getBoundingClientRect(), b = metaOf(id)?.box
  if (!r?.width || !b) return undefined
  const s = r.width / (b[2] * 1080)
  return { id, s, L: r.left - (mirror ? 1 - b[0] - b[2] : b[0]) * 1080 * s, T: r.top - b[1] * 1080 * s, mirror }
}

/** She stands here on this page; without a place nowhere. `quick`: leafing through pictures, one after the other. */
export function useHero(p?: Placed, quick = false) {
  const show = use(Context)
  const key = p && `${p.id} ${p.s.toFixed(3)} ${p.L.toFixed(0)} ${p.T.toFixed(0)} ${p.mirror}`
  useLayoutEffect(() => {
    const mine = p ? { p, from: left?.id === p.id && left.mirror === p.mirror ? left : undefined, quick } : null
    show(mine)
    left = undefined
    // the page that comes next has already put her somewhere else, or she goes with this one
    return () => show((now) => (now === mine ? null : now))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, quick, show])
}

export function Hero({ children }: { children: ReactNode }) {
  const [h, set] = useState<Shown | null>(null)
  const sharp = useMemo(() => (h ? Math.max(h.p.s, h.from?.s ?? 0) : 1), [h])
  const at = (p: Placed) => ({ x: p.L, y: p.T, scale: p.s / sharp })
  return (
    <Context value={set}>
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <AnimatePresence initial={false}>
          {h && (
            <motion.div key={h.p.id + h.p.mirror} className="absolute top-0 left-0" style={{ width: 1080 * sharp, transformOrigin: '0 0' }}
              initial={{ ...at(h.from ?? h.p), opacity: h.from ? 1 : 0 }} animate={{ ...at(h.p), opacity: 1 }} exit={{ opacity: 0, transition: { duration: h.quick ? 0.2 : 0.12, delay: h.quick ? 0.08 : 0 } }}
              transition={{ duration: 0.46, ease: TURN, opacity: { duration: h.quick ? 0.2 : 0.22, delay: h.from || h.quick ? 0 : 0.12 } }}>
              <Pic p={{ id: h.p.id, s: sharp, L: 0, T: 0, mirror: h.p.mirror }} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {children}
    </Context>
  )
}
