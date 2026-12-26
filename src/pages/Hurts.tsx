import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { PARTS, SPOTS } from '@/engine/hurt'
import type { Hurt, Part, Spot } from '@/engine/types'
import type { Rested } from '@/app/usePlayer'
import { restOf, small } from '@/app/words'
import { dayKey } from '@/lib/day'
import { Cap, Round, Word } from '@/ui/bits'
import { fresh, SOFT } from '@/ui/ease'
import { Back } from '@/ui/icons'
import { drawn, spotsOf } from '@/ui/photos'
import { useEdge } from '@/ui/edge'
import { Low } from '@/ui/Question'
import { useScene } from '@/ui/Room'
import { useSize } from '@/ui/size'
import { cn } from 'cn'

/* Where does it hurt? She stands on the left, the nine places on the right, from the neck down. One can tap the word or the place on her,
   and a line of light shows that they belong together. Then one more question, because something sudden needs longer, and in a session what it
   changes: what rests, for how long, and what comes instead. A knee that only hurts on the hard floor needs a towel, not a week.
   On a small phone and on its side nine lines are too many: there the places stand in two columns and make room for what comes next. */

/** From the top of the body to the bottom, so that no line crosses another one. */
const ORDER: Spot[] = ['neck', 'shoulder', 'back', 'wrist', 'hip', 'sitbone', 'groin', 'knee', 'foot']

interface Props {
  onBack: () => void
  /** in a session it says what that changes, and waits for what one wants to do now */
  onPick: (spot: Spot, sudden: boolean) => Rested | void
  onRested?: (then: 'on' | 'stop' | 'undo') => void
  /** she kneels right now: a knee may only need something soft */
  onKneel?: () => void
  /** outside of a session: what is known already, and what else can be said */
  hurt?: Hurt[]
  sore?: boolean
  soreAt?: Part[]
  onSore?: (yes: boolean, where?: Part[]) => void
  onGone?: (spot: Spot) => void
}

export function Hurts({ onBack, onPick, onRested, onKneel, hurt: all = [], sore, soreAt = [], onSore, onGone }: Props) {
  const s = useSize(), [spot, setSpot] = useState<Spot>(), [picked, setAt] = useState<Spot>(), [asks, setAsks] = useState(false)
  const [rest, setRest] = useState<Rested & { sudden: boolean }>(), [floor, setFloor] = useState<'ask' | 'yes' | 'no'>('ask')
  const top = s.st + 52, tight = s.land || (s.H - top - 68 - 230) / 9 < 43, row = Math.min(48, (s.H - top - 68 - (sore ? 262 : 230)) / 9)
  const at = all.some((x) => x.spot === picked) ? picked : all[0]?.spot, known = all.find((x) => x.spot === at), places = drawn('body') && (s.land || !tight) ? spotsOf('body') : undefined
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
  /** what is said below, or instead of the places where there is no room for both */
  const kneel = spot === 'knee' && !!onKneel && floor !== 'no' ? floor : undefined
  const says = rest ? 'rest' : kneel ? `floor-${kneel}` : spot ? 'how' : known && onGone && !asks ? `rests-${known.spot}` : sore && onSore && !asks ? 'sore' : undefined
  /** the place on her that is closest to the finger */
  const touched = (e: MouseEvent) => {
    const near = ORDER.flatMap((id) => { const p = on(id); return p ? [{ id, d: Math.hypot(p[0] - e.clientX, p[1] - e.clientY) }] : [] }).sort((a, b) => a.d - b.d)[0]
    if (near && near.d < 70) pick(near.id)
  }
  const pick = (id: Spot) => { if (rest) return; setFloor('ask'); if (all.some((x) => x.spot === id) && !spot) { setAt(id); setAsks(false) } else setSpot(id) }
  const settle = (sudden: boolean) => {
    const r = onPick(spot!, sudden)
    if (r) { setRest({ ...r, sudden }); return }
    setAt(spot); setSpot(undefined); setAsks(false)
  }
  // one step back each time; what was said to hurt is taken back, too
  const back = () => { if (rest) { setRest(undefined); onRested?.('undo') } else if (kneel === 'yes') setFloor('ask'); else if (floor === 'no' && spot) setFloor('ask'); else if (spot) setSpot(undefined); else if (asks) setAsks(false); else onBack() }
  const { style, edge } = useEdge(back, { stays: !!spot || asks })
  const other = tight && <Word data-do="other" className="mt-1 text-ink2" onClick={() => setAsks(true)}>Something else hurts</Word>
  const place = (id: Spot) => <button key={id} type="button" role="radio" aria-checked={lit(id)} data-spot={id} className={cn('press block w-full text-left leading-5', lit(id) ? 'text-acc' : quiet ? 'text-ink2' : '')} style={tight ? undefined : { height: row }} onClick={() => pick(id)}>{name(id)}</button>
  return (
    <div className="absolute inset-0" data-screen="hurts" data-chosen={spot ?? known?.spot}>
      <Round label="Back" data-do="back" className="absolute z-10" style={{ left: Math.max(s.sl, 20), top: s.st + 1 }} onClick={back}><Back /></Round>
      {edge}
      <motion.div className="absolute inset-0" style={style}>
      <svg aria-hidden data-do="body" className="absolute inset-0" width={s.W} height={s.H} fill="none" onClick={touched}>
        {ORDER.map((id) => { const p = on(id), e = ends[id], now = lit(id); return p && (s.land || e) && <motion.g key={id} initial={{ opacity: 0 }} animate={{ opacity: now ? 1 : quiet ? 0.35 : 0.85 }} transition={{ duration: 0.3, delay: now ? 0 : 0.2 }}>{now && !s.land && <motion.path d={`M${p[0]} ${p[1]}L${e[0] - 22} ${e[1]}H${e[0] - 10}`} stroke="var(--acc)" strokeWidth={1.6} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, ease: SOFT }} />}<circle cx={p[0]} cy={p[1]} r={now ? 5 : 3.5} fill={now ? 'var(--acc)' : 'var(--ink)'} /></motion.g> })}
      </svg>
      {!tight && (
        <div ref={list} role="radiogroup" aria-label="Where does it hurt?" className="absolute" style={{ left: '52%', right: 12, top }}>
          <h1 className="t22 mb-3">Where does<br />it hurt?</h1>
          {ORDER.map(place)}
        </div>
      )}
      <AnimatePresence mode="wait" initial={false}>
        {tight && !says && (
          <motion.div key="places" className="absolute" style={{ left: s.bx + 24, width: s.bw - 48, top: s.land ? s.st + 1 : top + 8 }} {...fresh()}>
            <h1 className={s.land ? 't22 pl-14 leading-11' : 't28 mb-4'}>Where does it hurt?</h1>
            <div role="radiogroup" aria-label="Where does it hurt?" className="grid grid-flow-col grid-cols-2 grid-rows-5 gap-x-4" style={{ height: s.land ? s.H - s.st - s.sb - 52 : 280 }}>
              {ORDER.map(place)}
              {onSore && !sore && <button type="button" data-do="sore" className="press block w-full text-left leading-5 text-ink2" onClick={() => { setAsks(false); onSore(true) }}>Only sore</button>}
            </div>
          </motion.div>
        )}
        {rest ? (
          <motion.div key="rest" data-rest={rest.hurt.spot} data-days={rest.hurt.until} {...fresh()}><Low>
            <h2 className="t28">{restOf(rest.hurt, rest.hurt.from)}</h2>
            <p className="mt-2 text-balance text-ink2">What loads it stays out until then. {rest.next ? `Next: ${small(rest.next.name)}.` : 'That was it for today.'}{rest.sudden && ' Swollen or getting worse? See a doctor.'}</p>
            <div className="mt-5 flex gap-[10px]">{rest.next && <Cap on={!rest.sudden} data-do="rest-on" onClick={() => onRested!('on')}>Go on</Cap>}<Cap on={rest.sudden || !rest.next} data-do="rest-stop" onClick={() => onRested!('stop')}>Stop here</Cap></div>
          </Low></motion.div>
        ) : kneel === 'ask' ? (
          <motion.div key="floor" {...fresh()}><Low>{tight && <p className="text-ink2">{name('knee')}</p>}<h2 className="t28">Only when you kneel on it?</h2><div className="mt-5 flex gap-[10px]"><Cap data-do="floor-yes" onClick={() => setFloor('yes')}>Yes</Cap><Cap data-do="floor-no" onClick={() => setFloor('no')}>No</Cap></div></Low></motion.div>
        ) : kneel === 'yes' ? (
          <motion.div key="pad" {...fresh()}><Low><h2 className="t28">Put something soft under it</h2><p className="mt-2 text-balance text-ink2">A folded towel or T-shirt. Still hurts then? Tap “It hurts” again.</p><div className="mt-5 flex"><Cap on data-do="floor-on" onClick={onKneel}>Go on</Cap></div></Low></motion.div>
        ) : spot ? (
          <motion.div key={spot} {...fresh()}><Low>{tight && <p className="text-ink2">{name(spot)}</p>}<h2 className="t28">How did it start?</h2><div className="mt-5 flex gap-[10px]"><Cap data-do="slow" onClick={() => settle(false)}>Slowly</Cap><Cap data-do="sudden" onClick={() => settle(true)}>Suddenly</Cap></div></Low></motion.div>
        ) : says && known && says !== 'sore' ? (
          <motion.div key={says} {...fresh()}><Low><h2 className="t28">{restOf(known, dayKey())}</h2><p className="mt-2 text-balance text-ink2">What loads it stays out until then. Everything else goes on.</p><div className="mt-5 flex"><Cap data-do="gone" onClick={() => { onGone!(known.spot); setAt(undefined) }}>It’s OK again</Cap></div>{other}</Low></motion.div>
        ) : tight && !says ? null : onSore ? (
          <motion.div key="sore" {...fresh()}><Low>
            <h2 className="t28">{sore ? 'Sore where?' : 'Or only sore?'}</h2><p className="mt-1 text-ink2">{sore ? 'It gets softer there today.' : 'Then today gets softer.'}</p>
            {sore ? <><div className="mt-5 grid grid-cols-2 gap-2">{PARTS.map((p) => <Cap key={p.id} on={soreAt.includes(p.id)} aria-pressed={soreAt.includes(p.id)} data-do={`sore-${p.id}`} className={cn('h-[52px]', s.bw < 330 && 'px-0 text-[15px]')} onClick={() => onSore(true, soreAt.includes(p.id) ? soreAt.filter((x) => x !== p.id) : [...soreAt, p.id])}>{p.name}</Cap>)}</div><div className="flex justify-center gap-6"><Word data-do="unsore" className="mt-1 text-ink2" onClick={() => onSore(false)}>Not sore</Word>{other}</div></>
              : <div className="mt-5 flex"><Cap data-do="sore" onClick={() => onSore(true)}>I’m only sore</Cap></div>}
          </Low></motion.div>
        ) : <motion.div key="what" {...fresh()}><Low><p className="text-balance text-ink2">Tap the place. What loads it stays out until it is OK again.</p></Low></motion.div>}
      </AnimatePresence>
      </motion.div>
    </div>
  )
}
