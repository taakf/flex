import { useState, type MouseEvent, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { PARTS, SPOTS } from '@/engine/hurt'
import type { Hurt, Part, Spot } from '@/engine/types'
import type { Rested } from '@/app/usePlayer'
import { restOf, small } from '@/app/words'
import { dayKey } from '@/lib/day'
import { Cap, Main, Round, Word } from '@/ui/bits'
import { fresh } from '@/ui/ease'
import { Back } from '@/ui/icons'
import { drawn, spotsOf } from '@/ui/photos'
import { useEdge } from '@/ui/edge'
import { Low, Top } from '@/ui/Question'
import { useScene } from '@/ui/Room'
import { useSize } from '@/ui/size'
import { cn } from 'cn'

/* Where does it hurt? She stands in the middle, as large as the page allows, and the nine places stand left and right of her, each at its height,
   with a line to the place itself. One can tap the word or her. Then only that one is left, and the next question takes the place of the first:
   something sudden needs longer. In a session it also says what that changes: what rests, for how long, and what comes instead.
   A knee that only hurts on the hard floor needs a towel, not a week. On its side the phone has no room beside her: there the places stand in two columns. */

/** Left of her and right of her, from the top down, so that no line crosses another one. */
const LEFT: Spot[] = ['shoulder', 'wrist', 'groin', 'knee'], RIGHT: Spot[] = ['neck', 'back', 'hip', 'sitbone', 'foot'], ORDER: Spot[] = ['neck', 'shoulder', 'back', 'wrist', 'hip', 'sitbone', 'groin', 'knee', 'foot']
/** the middle of her body, her head and her floor in the photograph, as shares */
const MIDDLE = 0.509, HEAD = 0.119, FLOOR = 0.735
/** the least room one label needs */
const EACH = 46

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
  const at = all.some((x) => x.spot === picked) ? picked : all[0]?.spot, known = all.find((x) => x.spot === at), places = drawn('body') ? spotsOf('body') : undefined
  const name = (id: Spot) => SPOTS.find((x) => x.id === id)!.name

  // as large as there is room between the question, that can have two lines, and her floor
  const top = s.st + 58 + (s.H < 600 ? 46 : 68) + 14, size = s.land ? undefined : Math.min((s.low - top) / ((FLOOR - HEAD) * 1.5 * s.fw), 1.24), k = (size ?? 1) * s.fw
  const on = (id: Spot): [number, number] | undefined => places && [s.fx + s.fw / 2 + ((LEFT.includes(id) ? 2 * MIDDLE - places[id][0] : places[id][0]) - 0.5) * k, s.low + (places[id][1] - FLOOR) * 1.5 * k]
  useScene({ id: places ? 'body' : undefined, size, high: true, poster: true })
  /** each label at the height of its place, as long as they do not touch */
  const heights = (ids: Spot[]) => {
    const y = ids.map((id, i) => on(id)?.[1] ?? top + i * EACH)
    for (let i = 1; i < y.length; i++) y[i] = Math.max(y[i], y[i - 1] + EACH)
    const over = Math.max(y.at(-1)! - (s.low + 6), 0)
    for (let i = y.length - 1; i >= 0; i--) y[i] = Math.min(y[i], (y[i + 1] ?? s.low + 6 + EACH) - EACH)
    return over ? y.map((v) => Math.max(v, top)) : y
  }

  const lit = (id: Spot) => (spot ? id === spot : all.some((x) => x.spot === id))
  const kneel = spot === 'knee' && !!onKneel && floor !== 'no' ? floor : undefined
  /** which question it is, or what is known already */
  const says = rest ? 'rest' : kneel ? `floor-${kneel}` : spot ? 'how' : known && onGone && !asks ? `rests-${known.spot}` : sore && onSore && !asks ? 'sore' : 'where'
  /** the places can be chosen, or only the chosen one is left */
  const open = says === 'where' || says.startsWith('rests')
  /** the place on her that is closest to the finger */
  const touched = (e: MouseEvent) => {
    const near = ORDER.flatMap((id) => { const p = on(id); return p ? [{ id, d: Math.hypot(p[0] - e.clientX, p[1] - e.clientY) }] : [] }).sort((a, b) => a.d - b.d)[0]
    if (near && near.d < 60) pick(near.id)
  }
  const pick = (id: Spot) => { if (!open) return; setFloor('ask'); if (all.some((x) => x.spot === id)) { setAt(id); setAsks(false) } else setSpot(id) }
  const settle = (sudden: boolean) => {
    const r = onPick(spot!, sudden)
    if (r) { setRest({ ...r, sudden }); return }
    setAt(spot); setSpot(undefined); setAsks(false)
  }
  // one step back each time; what was said to hurt is taken back, too
  const back = () => { if (rest) { setRest(undefined); onRested?.('undo') } else if (kneel === 'yes') setFloor('ask'); else if (floor === 'no' && spot) setFloor('ask'); else if (spot) setSpot(undefined); else if (asks) setAsks(false); else onBack() }
  const { style, edge } = useEdge(back, { stays: !!spot || asks })
  const other = <Word data-do="other" className="mt-1 text-ink2" onClick={() => setAsks(true)}>Something hurts</Word>

  const label = (id: Spot, left: boolean, y: number) => {
    const p = on(id), now = lit(id)
    return (
      <button key={id} type="button" role="radio" aria-checked={now} data-spot={id} tabIndex={open ? undefined : -1} className={cn('press absolute flex items-center leading-5 font-medium transition-[opacity,color] duration-200', left ? 'left-5 text-left' : 'right-5 justify-end text-right', now && 'text-acc')}
        style={{ top: y - EACH / 2, height: EACH, width: p ? (left ? p[0] - 20 : s.W - 20 - p[0]) : '45%', opacity: open || now ? 1 : 0, pointerEvents: open ? undefined : 'none' }} onClick={() => pick(id)}>
        <span className="max-w-[86px] text-balance">{name(id)}</span>
      </button>
    )
  }
  const columns: [Spot[], boolean, number[]][] = [[LEFT, true, heights(LEFT)], [RIGHT, false, heights(RIGHT)]]
  const page = (head: ReactNode, text?: ReactNode, below?: ReactNode, about?: ReactNode) => <><Top bar>{about && s.land && <p className="mb-1 text-ink2">{about}</p>}<h1 className="t28" style={s.H < 600 && !s.land ? { fontSize: 22, lineHeight: '26px' } : undefined}>{head}</h1></Top>{below && <Low>{text && <p className="mb-4 text-center text-balance text-ink2">{text}</p>}{below}</Low>}</>
  const two = (a: ReactNode, b: ReactNode) => <div className="flex gap-2">{a}{b}</div>
  return (
    <div className="absolute inset-0" data-screen="hurts" data-chosen={spot ?? known?.spot}>
      <Round label="Back" data-do="back" className="absolute z-10" style={{ left: Math.max(s.sl, 20), top: s.st + 1 }} onClick={back}><Back /></Round>
      {edge}
      <motion.div className="absolute inset-0" style={style}>
        {!s.land && (
          <motion.div className="absolute inset-0" initial={false} animate={{ opacity: says === 'sore' ? 0 : 1 }} transition={{ duration: 0.2 }} inert={says === 'sore'}>
            <svg aria-hidden data-do="body" className="absolute inset-0" width={s.W} height={s.H} fill="none" onClick={touched}>
              {columns.flatMap(([ids, left, ys]) => ids.map((id, i) => {
                const p = on(id), now = lit(id), x = left ? 24 + wide(name(id)) : s.W - 24 - wide(name(id))
                return p && <g key={id} className="transition-opacity duration-200" style={{ opacity: now ? 1 : open ? 0.5 : 0 }}><path d={`M${p[0]} ${p[1]}L${left ? Math.min(x + 26, p[0] - 4) : Math.max(x - 26, p[0] + 4)} ${ys[i]}H${left ? x + 8 : x - 8}`} stroke={now ? 'var(--acc)' : 'var(--ink)'} strokeWidth={now ? 1.6 : 1} /><circle cx={p[0]} cy={p[1]} r={now ? 5.5 : 3.5} fill={now ? 'var(--acc)' : 'var(--ink)'} /></g>
              }))}
            </svg>
            <div role="radiogroup" aria-label="Where does it hurt?">{columns.flatMap(([ids, left, ys]) => ids.map((id, i) => label(id, left, ys[i])))}</div>
          </motion.div>
        )}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={`${says}${spot ?? ''}`} className="pointer-events-none absolute inset-0 [&_button]:pointer-events-auto" data-says={says} {...(rest ? { 'data-rest': rest.hurt.spot, 'data-days': rest.hurt.until } : {})} {...fresh(0.05, 0.3)}>
            {rest ? page(restOf(rest.hurt, rest.hurt.from), <>What loads it stays out until then. {rest.next ? `Next: ${small(rest.next.name)}.` : 'That was it for today.'}{rest.sudden && ' Swollen or getting worse? See a doctor.'}</>,
              rest.next ? two(<Cap data-do="rest-on" onClick={() => onRested!('on')}>Go on</Cap>, <Cap data-do="rest-stop" onClick={() => onRested!('stop')}>Stop here</Cap>) : <Main data-do="rest-stop" onClick={() => onRested!('stop')}>Stop here</Main>)
              : kneel === 'ask' ? page('Only when you kneel on it?', undefined, two(<Cap data-do="floor-yes" onClick={() => setFloor('yes')}>Yes</Cap>, <Cap data-do="floor-no" onClick={() => setFloor('no')}>No</Cap>), name('knee'))
                : kneel === 'yes' ? page('Put something soft under it', 'A folded towel or T-shirt. Still hurts then? Tap “It hurts” again.', <Main data-do="floor-on" onClick={onKneel}>Go on</Main>)
                  : spot ? page('How did it start?', undefined, two(<Cap data-do="slow" onClick={() => settle(false)}>Slowly</Cap>, <Cap data-do="sudden" onClick={() => settle(true)}>Suddenly</Cap>), name(spot))
                    : says.startsWith('rests') && known ? page(restOf(known, dayKey()), 'What loads it stays out until then.', <><div className="flex"><Cap data-do="gone" onClick={() => { onGone!(known.spot); setAt(undefined) }}>It’s OK again</Cap></div>{s.land && <div className="text-center">{other}</div>}</>)
                      : says === 'sore' ? page('Sore where?', 'It gets softer there today.', <><div className="grid grid-cols-2 gap-2">{PARTS.map((p) => <Cap key={p.id} on={soreAt.includes(p.id)} aria-pressed={soreAt.includes(p.id)} data-do={`sore-${p.id}`} className="h-[52px]! px-0! text-[17px]!" onClick={() => onSore!(true, soreAt.includes(p.id) ? soreAt.filter((x) => x !== p.id) : [...soreAt, p.id])}>{p.name}</Cap>)}</div><div className="mt-1 flex justify-around"><Word data-do="unsore" className="text-ink2" onClick={() => onSore!(false)}>Not sore</Word><Word data-do="other" className="text-ink2" onClick={() => setAsks(true)}>Something hurts</Word></div></>)
                        : s.land ? <Top bar><h1 className="t28">Where does it hurt?</h1><div role="radiogroup" aria-label="Where does it hurt?" className="mt-3 grid grid-flow-col grid-cols-2 grid-rows-5 gap-x-4" style={{ height: s.H - s.st - s.sb - 116 }}>{ORDER.map((id) => <button key={id} type="button" role="radio" aria-checked={lit(id)} data-spot={id} className={cn('press block w-full text-left leading-5', lit(id) && 'text-acc')} onClick={() => pick(id)}>{name(id)}</button>)}{onSore && !sore && <button type="button" data-do="sore" className="press block w-full text-left leading-5 text-ink2" onClick={() => { setAsks(false); onSore(true) }}>Only sore</button>}</div></Top>
                          : page('Where does it hurt?', 'That part rests until you say it is OK.', onSore ? <div className="flex"><Cap data-do="sore" onClick={() => { setAsks(false); onSore(true) }}>I’m only sore</Cap></div> : <i />)}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  )
}

/** About how wide a label is: its longest line. The lines to her begin beside it. */
const wide = (x: string) => Math.max(...lines(x).map((l) => l.length)) * 8.6
const lines = (x: string) => { if (x.length < 12) return [x]; const w = x.split(' '), half = x.length / 2; let a = ''; while (w.length > 1 && a.length + w[0].length / 2 < half) a += `${w.shift()} `; return [a.trim(), w.join(' ')] }
