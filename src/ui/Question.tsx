import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { cn } from 'cn'
import { Pic } from './bits'
import { fresh } from './ease'
import { useSize } from './size'

/* One question on a page of its own: her picture, the question, and the answers below, in reach of the thumb. */

/** What has just come up takes no tap in its first moment: that one was meant for what stood there before. `flow`: it stands among other things. */
export function Awake({ time = 0.5, flow, children }: { time?: number; flow?: boolean; children: ReactNode }) {
  const [awake, setAwake] = useState(false)
  useEffect(() => { const t = setTimeout(() => setAwake(true), time * 1000); return () => clearTimeout(t) }, [time])
  return <div inert={!awake} className={flow ? undefined : 'absolute inset-0'}>{children}</div>
}

/** `keep`: the words there were before the answer keep their room, so nothing jumps. */
export function Poster({ pic, head, title, sub, keep, foot }: { pic: string; head?: string; title: ReactNode; sub?: ReactNode; keep?: { title: ReactNode; sub?: ReactNode }; foot: ReactNode }) {
  const s = useSize(), words = <div className="grid flex-none *:col-start-1 *:row-start-1" aria-live="polite">{keep && !s.land && <div aria-hidden className="invisible pb-[6px]">{head && <p className="t-label mb-1">{head}</p>}<p className="t-title">{keep.title}</p>{keep.sub && <p className="mt-1 text-pretty">{keep.sub}</p>}</div>}<AnimatePresence mode="wait" initial={false}><motion.div key={typeof title === 'string' ? title : 'title'} {...fresh(0.02, 0.24)}>{head && <p className="t-label mb-1 text-muted">{head}</p>}<h1 className="t-title">{title}</h1>{sub && <p className="mt-1 text-pretty text-muted">{sub}</p>}</motion.div></AnimatePresence></div>
  return (
    <div className={cn('wrap absolute inset-0 flex gap-5', s.land ? 'flex-row items-stretch' : 'flex-col')} style={{ paddingTop: s.st + (s.land ? 16 : 56), paddingBottom: Math.max(s.sb, 16) + 4 }}>
      <Pic id={pic} large eager className="min-h-0 flex-[1_1_0] rounded-[24px]!" />
      {s.land ? <div className="slide-y flex min-w-0 flex-[1.35_1_0] flex-col justify-between gap-4 pt-10">{words}<div className="flex-none">{foot}</div></div> : <>{words}<div className="flex-none">{foot}</div></>}
    </div>
  )
}
