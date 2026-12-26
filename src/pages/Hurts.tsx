import { useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { PARTS, SPOTS } from '@/engine/hurt'
import type { Hurt, Part, Spot } from '@/engine/types'
import { dayKey, dayName } from '@/lib/day'
import { Pill, Round } from '@/ui/bits'
import { fresh } from '@/ui/ease'
import { Film } from '@/ui/Film'
import { Back } from '@/ui/icons'
import { drawn, spotsOf } from '@/ui/photos'
import { useSize } from '@/ui/size'
import { cn } from 'cn'

/* Where does it hurt? She stands on the left, the nine places on the right, from the neck down, and a thin line shows which is which.
   Then one more question, because something sudden needs longer. */

/** From the top of the body to the bottom, so that no line crosses another one. */
const ORDER: Spot[] = ['neck', 'shoulder', 'back', 'wrist', 'hip', 'sitbone', 'groin', 'knee', 'foot']

interface Props {
  onBack: () => void
  onPick: (spot: Spot, sudden: boolean) => void
  /** outside of a session: what is known already, and what else can be said */
  hurt?: Hurt[]
  sore?: boolean
  soreAt?: Part[]
  onSore?: (yes: boolean, where?: Part[]) => void
  onGone?: (spot: Spot) => void
}

export function Hurts({ onBack, onPick, hurt: all = [], sore, soreAt = [], onSore, onGone }: Props) {
  const s = useSize(), [spot, setSpot] = useState<Spot>(), [picked, setAt] = useState<Spot>()
  const at = all.some((x) => x.spot === picked) ? picked : all[0]?.spot
  const known = all.find((x) => x.spot === at), places = drawn('body') ? spotsOf('body') : undefined
  const name = (id: Spot) => SPOTS.find((x) => x.id === id)!.name
  // she moves to the left so that the words have room
  const shift = s.land ? 0 : -0.24 * s.W, on = (id: Spot): [number, number] | undefined => places?.[id] && [s.fx + shift + places[id][0] * s.fw, s.fy + places[id][1] * s.fw * 1.5]

  const list = useRef<HTMLDivElement>(null), [ends, setEnds] = useState<Record<string, [number, number]>>({})
  useLayoutEffect(() => {
    if (!list.current) return
    const page = list.current.parentElement!.getBoundingClientRect()
    setEnds(Object.fromEntries([...list.current.querySelectorAll('[data-spot]')].map((e) => { const b = e.getBoundingClientRect(); return [(e as HTMLElement).dataset.spot!, [b.left - page.left - 6, b.top - page.top + b.height / 2]] })))
  }, [s])

  const lit = (id: Spot) => (spot ? id === spot : all.some((x) => x.spot === id))
  const pick = (id: Spot) => { if (all.some((x) => x.spot === id) && !spot) setAt(id); else setSpot(id) }
  return (
    <div className="absolute inset-0 overflow-hidden bg-bg" data-screen="hurts" data-chosen={spot ?? known?.spot}>
      {places && <div className="absolute inset-0" style={{ transform: `translateX(${shift}px)` }}><Film id="body" still /></div>}
      <i className="absolute inset-0" style={{ background: s.land ? undefined : 'linear-gradient(90deg, transparent 44%, var(--bg) 74%)' }} />
      <Round label="Back" glass data-do="back" className="absolute z-10" style={{ left: Math.max(s.sl, 20), top: s.st + 1 }} onClick={() => (spot ? setSpot(undefined) : onBack())}><Back /></Round>
      <svg aria-hidden className="absolute inset-0" width={s.W} height={s.H} fill="none">
        {ORDER.map((id) => { const p = on(id), e = ends[id]; return p && e && <g key={id} className="transition-opacity duration-200" opacity={lit(id) ? 1 : spot || all.length ? 0.35 : 0.7}><path d={`M${p[0]} ${p[1]}L${e[0] - 14} ${e[1]}H${e[0]}`} stroke={lit(id) ? 'var(--acc)' : 'var(--ink3)'} strokeWidth={lit(id) ? 1.6 : 1} /><circle cx={p[0]} cy={p[1]} r={lit(id) ? 5 : 3.5} fill={lit(id) ? 'var(--acc)' : 'var(--ink)'} /></g> })}
      </svg>
      <div ref={list} role="radiogroup" aria-label="Where does it hurt?" className="absolute flex flex-col" style={s.land ? { left: Math.max(s.sl, 20) + 60, top: s.st, bottom: s.sb } : { left: places ? '55%' : 24, right: 16, top: s.st + 48 }}>
        <h1 className={cn('t2', s.land ? 'mb-1' : 'mb-2')}>Where does it hurt?</h1>
        {ORDER.map((id) => <button key={id} type="button" role="radio" aria-checked={lit(id)} data-spot={id} className={cn('press text-left', lit(id) ? 'font-semibold text-acc' : spot || all.length ? 'text-ink2' : '')} style={{ height: s.land ? (s.H - s.st - s.sb - 44) / 9 : Math.min(44, s.H * 0.054) }} onClick={() => pick(id)}>{name(id)}</button>)}
      </div>

      <div className="block-low px-6 text-left" style={s.land ? { left: '46%', right: s.sr } : undefined}>
        <AnimatePresence mode="wait" initial={false}>
          {spot ? (
            <motion.div key={spot} {...fresh()}>
              <p className="t3">Did it come suddenly, or with a pop?</p>
              <p className="s15 mt-1 text-ink2">Something sudden rests longer.</p>
              <div className="mt-4 flex gap-2"><Pill data-do="slow" onClick={() => { onPick(spot, false); setAt(spot); setSpot(undefined) }}>No, slowly</Pill><Pill data-do="sudden" onClick={() => { onPick(spot, true); setAt(spot); setSpot(undefined) }}>Yes</Pill></div>
            </motion.div>
          ) : known && onGone ? (
            <motion.div key={`k${known.spot}`} {...fresh()}>
              <p className="t3">{name(known.spot)} rests until {dayName(known.until, dayKey())}</p>
              <p className="s15 mt-1 text-balance text-ink2">Nothing pulls there until then. Everything else goes on.</p>
              <div className="mt-4"><Pill data-do="gone" onClick={() => { onGone(known.spot); setAt(undefined) }}>It is gone</Pill></div>
            </motion.div>
          ) : onSore ? (
            <motion.div key="sore" {...fresh()}>
              <p className="t3">{sore ? 'Sore where?' : 'Or only sore?'}</p>
              <p className="s15 mt-1 text-ink2">{sore ? 'Softer there today.' : 'Then today gets softer.'}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {sore ? <>{PARTS.map((p) => <Pill key={p.id} on={soreAt.includes(p.id)} data-do={`sore-${p.id}`} onClick={() => onSore(true, soreAt.includes(p.id) ? soreAt.filter((x) => x !== p.id) : [...soreAt, p.id])}>{p.name}</Pill>)}<Pill data-do="unsore" onClick={() => onSore(false)}>Not sore</Pill></>
                  : <Pill data-do="sore" onClick={() => onSore(true)}>I’m only sore</Pill>}
              </div>
            </motion.div>
          ) : <motion.p key="what" className="text-balance text-ink2" {...fresh()}>Tap the place. What pulls there stays out until it is quiet.</motion.p>}
        </AnimatePresence>
      </div>
    </div>
  )
}
