import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { PARTS, SPOTS } from '@/engine/hurt'
import type { Hurt, Part, Spot } from '@/engine/types'
import { PLACE } from '@/app/words'
import { dayKey, dayName } from '@/lib/day'
import { Cap, Round, Word } from '@/ui/bits'
import { fresh, SOFT } from '@/ui/ease'
import { Back } from '@/ui/icons'
import { drawn, spotsOf } from '@/ui/photos'
import { Low } from '@/ui/Question'
import { useScene } from '@/ui/Room'
import { useSize } from '@/ui/size'
import { cn } from 'cn'

/* Where does it hurt? She stands on the left, the nine places on the right, from the neck down. One can tap the word or the place on her,
   and a line of light shows that they belong together. Then one more question, because something sudden needs longer. */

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
  const at = all.some((x) => x.spot === picked) ? picked : all[0]?.spot, known = all.find((x) => x.spot === at), places = drawn('body') ? spotsOf('body') : undefined
  const name = (id: Spot) => SPOTS.find((x) => x.id === id)!.name
  // she stands further to the left so that the words have room
  const shift = s.land ? 0 : Math.round(-0.25 * s.W), on = (id: Spot): [number, number] | undefined => places?.[id] && [s.fx + shift + places[id][0] * s.fw, s.fy + places[id][1] * s.fw * 1.5]
  useScene({ id: places ? 'body' : undefined, shift, high: true })

  const list = useRef<HTMLDivElement>(null), [ends, setEnds] = useState<Record<string, [number, number]>>({})
  useLayoutEffect(() => {
    if (!list.current) return
    const page = list.current.parentElement!.getBoundingClientRect()
    setEnds(Object.fromEntries([...list.current.querySelectorAll('[data-spot]')].map((e) => { const b = e.getBoundingClientRect(); return [(e as HTMLElement).dataset.spot!, [b.left - page.left, b.top - page.top + b.height / 2]] })))
  }, [s])

  const lit = (id: Spot) => (spot ? id === spot : all.some((x) => x.spot === id)), quiet = !!spot || all.length > 0
  /** the place on her that is closest to the finger */
  const touched = (e: MouseEvent) => {
    const near = ORDER.flatMap((id) => { const p = on(id); return p ? [{ id, d: Math.hypot(p[0] - e.clientX, p[1] - e.clientY) }] : [] }).sort((a, b) => a.d - b.d)[0]
    if (near && near.d < 70) pick(near.id)
  }
  const pick = (id: Spot) => { if (all.some((x) => x.spot === id) && !spot) setAt(id); else setSpot(id) }
  const settle = (sudden: boolean) => { onPick(spot!, sudden); setAt(spot); setSpot(undefined) }
  // on its side the list is on the left, and the words below stand beside it
  const top = s.st + (s.land ? 6 : 52), row = s.land ? (s.H - top - s.sb - 40) / 9 : Math.min(48, (s.H - top - 44 - 236) / 9)
  return (
    <div className="absolute inset-0" data-screen="hurts" data-chosen={spot ?? known?.spot}>
      <Round label="Back" data-do="back" className="absolute z-10" style={{ left: Math.max(s.sl, 20), top: s.st + 1 }} onClick={() => (spot ? setSpot(undefined) : onBack())}><Back /></Round>
      <svg aria-hidden data-do="body" className="absolute inset-0" width={s.W} height={s.H} fill="none" onClick={touched}>
        {ORDER.map((id) => { const p = on(id), e = ends[id], now = lit(id); return p && e && <motion.g key={id} initial={{ opacity: 0 }} animate={{ opacity: now ? 1 : quiet ? 0.35 : 0.85 }} transition={{ duration: 0.3, delay: now ? 0 : 0.2 }}>{now && !s.land && <motion.path d={`M${p[0]} ${p[1]}L${e[0] - 22} ${e[1]}H${e[0] - 10}`} stroke="var(--acc)" strokeWidth={1.6} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, ease: SOFT }} />}<circle cx={p[0]} cy={p[1]} r={now ? 5 : 3.5} fill={now ? 'var(--acc)' : 'var(--ink)'} /></motion.g> })}
      </svg>
      <div ref={list} role="radiogroup" aria-label="Where does it hurt?" className="absolute" style={s.land ? { left: Math.max(s.sl, 20) + 60, top } : { left: places ? '52%' : 24, right: 12, top }}>
        <h1 className="t22 mb-3">{s.land ? 'Where does it hurt?' : <>Where does<br />it hurt?</>}</h1>
        {ORDER.map((id) => <button key={id} type="button" role="radio" aria-checked={lit(id)} data-spot={id} className={cn('press block w-full text-left leading-5', lit(id) ? 'font-semibold text-acc' : quiet ? 'text-ink2' : '')} style={{ height: row }} onClick={() => pick(id)}>{name(id)}</button>)}
      </div>

      <div style={s.land ? { position: 'absolute', inset: 0, left: s.sl + 190 } : undefined}>
        <AnimatePresence mode="wait" initial={false}>
          {spot ? (
            <motion.div key={spot} {...fresh()}><Low><h2 className="t28">How did it start?</h2><div className="mt-5 flex gap-[10px]"><Cap data-do="slow" onClick={() => settle(false)}>Slowly</Cap><Cap data-do="sudden" onClick={() => settle(true)}>Suddenly</Cap></div></Low></motion.div>
          ) : known && onGone ? (
            <motion.div key={`k${known.spot}`} {...fresh()}><Low><h2 className="t28">{PLACE[known.spot]} rests until {dayName(known.until, dayKey())}</h2><p className="mt-2 text-balance text-ink2">Nothing pulls there until then. Everything else goes on.</p><div className="mt-5 flex"><Cap data-do="gone" onClick={() => { onGone(known.spot); setAt(undefined) }}>It’s OK again</Cap></div></Low></motion.div>
          ) : onSore ? (
            <motion.div key="sore" {...fresh()}><Low>
              <h2 className="t28">{sore ? 'Sore where?' : 'Or only sore?'}</h2><p className="mt-1 text-ink2">{sore ? 'It gets softer there today.' : 'Then today gets softer.'}</p>
              {sore ? <><div className="mt-5 grid grid-cols-2 gap-2">{PARTS.map((p) => <Cap key={p.id} on={soreAt.includes(p.id)} aria-pressed={soreAt.includes(p.id)} data-do={`sore-${p.id}`} className="h-[52px]" onClick={() => onSore(true, soreAt.includes(p.id) ? soreAt.filter((x) => x !== p.id) : [...soreAt, p.id])}>{p.name}</Cap>)}</div><Word data-do="unsore" className="mt-1 w-full text-center text-ink2" onClick={() => onSore(false)}>Not sore</Word></>
                : <div className="mt-5 flex"><Cap data-do="sore" onClick={() => onSore(true)}>I’m only sore</Cap></div>}
            </Low></motion.div>
          ) : <motion.div key="what" {...fresh()}><Low><p className="text-balance text-ink2">Tap the place. What pulls there stays out until it is OK again.</p></Low></motion.div>}
        </AnimatePresence>
      </div>
    </div>
  )
}
