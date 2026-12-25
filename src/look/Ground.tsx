import { createContext, use, useEffect, type ReactNode } from 'react'
import { animate, motion, useMotionValue, type MotionValue } from 'motion/react'
import { TURN } from './ease'

/* Three things lie under every page. They are never drawn anew, they travel: the floor she lies on, the lighter field one taps
   (and that sinks while one presses), and the white line, which is time that runs and nothing else. */

export interface Layers {
  floor: MotionValue<number>
  field: MotionValue<number>
  /** 1 while the field sinks with a press */
  sinks: MotionValue<number>
  line: MotionValue<number>
  /** the line begins here: beside the seconds when the phone lies on its side */
  left: MotionValue<number>
  shown: MotionValue<number>
  /** where the line leaves room for a word, like a contour line on a map */
  gap: MotionValue<string>
}

const Context = createContext<Layers | null>(null)
export const useLayers = () => use(Context)!

/** Far below every page. */
export const AWAY = 1600
let still = true

/** Where they lie on this page. */
export function usePage(floor = AWAY, field = AWAY) {
  const l = useLayers()
  useEffect(() => {
    l.shown.set(0)
    l.sinks.set(0)
    if (still) { still = false; l.floor.jump(floor); l.field.jump(field); return }
    const a = [animate(l.floor, floor, { duration: 0.46, ease: TURN }), animate(l.field, field, { duration: 0.46, ease: TURN })]
    return () => a.forEach((x) => x.stop())
  }, [l, floor, field])
}

export function Ground({ children }: { children: ReactNode }) {
  const floor = useMotionValue(AWAY), field = useMotionValue(AWAY), sinks = useMotionValue(0), line = useMotionValue(0), left = useMotionValue(0), shown = useMotionValue(0), gap = useMotionValue('none')
  return (
    <Context value={{ floor, field, sinks, line, left, shown, gap }}>
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* the lamp hangs with the floor: as the seconds sink, its light goes down with them */}
        <motion.div className="wall absolute inset-x-0 -top-[620px] h-[620px] opacity-65" style={{ y: floor }} />
        <motion.div className="ground absolute inset-x-0 top-0 h-[1600px]" style={{ y: floor }} />
        <motion.div className="absolute inset-x-0 top-0 h-[1600px] bg-band" style={{ y: field }} />
        <motion.div className="absolute top-0 right-0 h-0.5 bg-ink" style={{ left, y: line, opacity: shown, maskImage: gap, WebkitMaskImage: gap }} />
      </div>
      {children}
    </Context>
  )
}
