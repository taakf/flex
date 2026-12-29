import { useState, type MouseEvent, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { PARTS, SPOTS } from '@/engine/hurt'
import type { Hurt, Pain, Part, Spot } from '@/engine/types'
import type { Rested } from '@/app/usePlayer'
import { QUIET, restOf, small } from '@/app/words'
import { dayKey, daysBetween } from '@/lib/day'
import { Cap, Main, Round, Word } from '@/ui/bits'
import { fresh } from '@/ui/ease'
import { Back } from '@/ui/icons'
import { drawn, spotsOf } from '@/ui/photos'
import { useEdge } from '@/ui/edge'
import { Low, Top } from '@/ui/Question'
import { useScene, useSeen } from '@/ui/Room'
import { useSize } from '@/ui/size'
import { wide } from '@/ui/wide'
import { cn } from 'cn'

/* Where does it hurt? She walks through the middle, seen from the side: so everything is there to point at, what lies in front on the left, what lies
   behind on the right, each at its height, with a line to the place itself. One can tap the word or her. Then only that one is left, and the next question takes the place of the first:
   something sudden needs longer. In a session it also says what that changes: what rests, for how long, and what comes instead.
   A knee that only hurts on the hard floor needs a towel, not a week. On its side the phone has no room beside her: there the places stand in two columns. */

/** Left of her and right of her, from the top down, so that no line crosses another one. */
const LEFT: Spot[] = ['neck', 'shoulder', 'wrist', 'hip', 'quad', 'groin', 'knee', 'foot'], RIGHT: Spot[] = ['back', 'sitbone', 'thigh', 'calf'], ORDER: Spot[] = ['neck', 'shoulder', 'back', 'wrist', 'hip', 'sitbone', 'thigh', 'quad', 'groin', 'knee', 'calf', 'foot']
/** her head and her floor in the photograph, as shares */
const HEAD = 0.12, FLOOR = 0.735
/** the least room one label needs, and the gap between it and its line */
const ROW = 46, GAP = 10

interface Props {
  onBack: () => void
  /** in a session it says what that changes, and waits for what one wants to do now */
  onPick: (spot: Spot, kind: Pain) => Rested | void
  onRested?: (then: 'on' | 'stop' | 'undo') => void
  /** she kneels right now: a knee may only need something soft */
  onKneel?: () => void
  /** outside of a session: what is known already, and what else can be said */
  hurt?: Hurt[]
  sore?: boolean
  soreAt?: Part[]
  onSore?: (yes: boolean, where?: Part[]) => void
  /** its rest is over, or it feels fine earlier; or it does not yet */
  onGone?: (spot: Spot, yes: boolean) => void
  /** on the day it was said: that was a slip */
  onWrong?: (spot: Spot) => void
}

export function Hurts({ onBack, onPick, onRested, onKneel, hurt: all = [], sore: was, soreAt = [], onSore, onGone, onWrong }: Props) {
  const s = useSize(), [spot, setSpot] = useState<Spot>(), [picked, setAt] = useState<Spot>(), [asks, setAsks] = useState(false)
  // only sore: first it is asked where, and until something is tapped nothing changes
  const [soft, setSoft] = useState(false), sore = was || soft
  const [rest, setRest] = useState<Rested & { kind: Pain }>(), [floor, setFloor] = useState<'ask' | 'yes' | 'no'>('ask')
  const at = all.some((x) => x.spot === picked) ? picked : all[0]?.spot, known = all.find((x) => x.spot === at), places = drawn('body') ? spotsOf('body') : undefined
  const name = (id: Spot) => SPOTS.find((x) => x.id === id)!.name

  // as large as there is room between the question, that can have two lines, and her floor
  const tiny = !s.land && (s.H < 600 || s.W < 350), top = s.st + 58 + (s.H < 600 ? 52 : tiny ? 62 : 80) + 14, size = s.land ? undefined : Math.min((s.low - top) / ((FLOOR - HEAD) * 1.5 * s.fw), 1.24), k = (size ?? 1) * s.fw
  const on = (id: Spot): [number, number] | undefined => places && [s.fx + s.fw / 2 + (places[id][0] - 0.5) * k, s.low + (places[id][1] - FLOOR) * 1.5 * k]
  useScene({ id: places ? 'body' : undefined, size, high: true, poster: true })
  const seen = useSeen('body')
  /** on the smallest phone the labels are a little smaller, too */
  const type = tiny || s.H < 600 ? 15 : 17
  /** each label as close to the height of its place as the others allow: where they would touch they share the way evenly, so that no line crosses another */
  const each = (ids: Spot[]) => Math.min(ROW, (s.low + 6 - top) / (ids.length - 1))
  const heights = (ids: Spot[]) => {
    const EACH = each(ids)
    const runs: number[][] = [], mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length
    ids.forEach((id, i) => { runs.push([(on(id)?.[1] ?? top + i * EACH) - i * EACH]); while (runs.length > 1 && mean(runs.at(-2)!) > mean(runs.at(-1)!)) runs.push([...runs.splice(-2).flat()]) })
    const y = runs.flatMap((r) => r.map(() => mean(r))).map((v, i) => v + i * EACH)
    for (let i = y.length - 1; i >= 0; i--) y[i] = Math.min(y[i], (y[i + 1] ?? s.low + 6 + EACH) - EACH)
    // the line to her wrist runs below her hand, not through it; what comes after makes room
    const w = ids.indexOf('wrist'), hand = on('wrist')
    const next = Math.min(EACH, 44)
    if (w >= 0 && hand) for (let i = w, v = Math.min(hand[1] + 17, s.low + 30 - (y.length - 1 - w) * next); i < y.length; i++, v += next) y[i] = i > w ? v : Math.max(y[i], v)
    // and none of them stands in the words above her: from there down each one makes room for the next
    let least = top + 4
    return y.map((v) => { const h = Math.max(v, least); least = h + next; return h })
  }

  const lit = (id: Spot) => (spot ? id === spot : all.some((x) => x.spot === id))
  const kneel = spot === 'knee' && !!onKneel && floor !== 'no' ? floor : undefined
  /** which question it is, or what is known already */
  const says = rest ? 'rest' : kneel ? `floor-${kneel}` : spot ? 'how' : known && onGone && !asks ? `${dayKey() >= known.until ? 'quiet' : 'rests'}-${known.spot}` : sore && onSore && !asks ? 'sore' : 'where'
  /** the places can be chosen, or only the chosen one is left */
  const open = says === 'where' || /^(rests|quiet)/.test(says)
  /** the place on her that is closest to the finger */
  const touched = (e: MouseEvent) => {
    const near = ORDER.flatMap((id) => { const p = on(id); return p ? [{ id, d: Math.hypot(p[0] - e.clientX, p[1] - e.clientY) }] : [] }).sort((a, b) => a.d - b.d)[0]
    if (near && near.d < 60) pick(near.id)
  }
  const pick = (id: Spot) => { if (!open) return; setFloor('ask'); if (all.some((x) => x.spot === id)) { setAt(id); setAsks(false) } else setSpot(id) }
  // a nerve that tingles was pulled too far: a few days off, and a doctor if it stays numb
  const settle = (kind: Pain) => {
    const r = onPick(spot!, kind)
    if (r) { setRest({ ...r, kind }); return }
    setAt(spot); setSpot(undefined); setAsks(false)
  }
  // one step back each time; what was said to hurt is taken back, too
  const back = () => { if (rest) { setRest(undefined); onRested?.('undo') } else if (kneel === 'yes') setFloor('ask'); else if (floor === 'no' && spot) setFloor('ask'); else if (spot) setSpot(undefined); else if (asks) setAsks(false); else if (soft && !was) setSoft(false); else onBack() }
  const { style, edge } = useEdge(back, { stays: !!spot || asks || (soft && !was) })
  const other = <Word data-do="other" className="mt-1 text-ink2" onClick={() => setAsks(true)}>Something hurts</Word>

  const label = (id: Spot, left: boolean, y: number, room: number) => {
    const p = on(id), now = lit(id)
    return (
      <button key={id} type="button" role="radio" aria-checked={now} data-spot={id} tabIndex={open ? undefined : -1} className={cn('press absolute flex items-center leading-5 font-medium transition-[opacity,color] duration-200', left ? 'left-6 text-left' : 'right-6 justify-end text-right', now && 'text-pain')}
        style={{ top: y - room / 2, height: room, width: p ? (left ? p[0] - 24 : s.W - 24 - p[0]) : '45%', fontSize: type, opacity: open || now ? 1 : 0, pointerEvents: open ? undefined : 'none' }} onClick={() => pick(id)}>
        <span className="whitespace-nowrap">{name(id)}</span>
      </button>
    )
  }
  const columns: [Spot[], boolean, number[]][] = [[LEFT, true, heights(LEFT)], [RIGHT, false, heights(RIGHT)]]
  const page = (head: ReactNode, text?: ReactNode, below?: ReactNode, about?: ReactNode) => <><Top bar>{about && s.land && <p className="mb-1 text-ink2">{about}</p>}<h1 className={s.land || tiny ? 't28' : 't34'} style={tiny || (s.land && s.H < 350) ? { fontSize: 22, lineHeight: '26px' } : undefined}>{head}</h1></Top>{below && <Low>{text && <p className="mb-4 text-balance text-ink2">{text}</p>}{below}</Low>}</>
  const two = (a: ReactNode, b: ReactNode) => <div className="flex gap-2">{a}{b}</div>
  return (
    <div className="absolute inset-0" data-screen="hurts" data-chosen={spot ?? known?.spot}>
      <Round label="Back" data-do="back" className="absolute z-10" style={{ left: s.bx + 24, top: s.st + 1 }} onClick={back}><Back /></Round>
      {edge}
      <motion.div className="absolute inset-0" style={style}>
        {!s.land && (
          <motion.div className="absolute inset-0" initial={false} animate={{ opacity: says === 'sore' ? 0 : 1 }} transition={{ duration: 0.2 }} inert={says === 'sore'}>
            {/* the lines wait until she stands still, or they would point beside her */}
            <svg aria-hidden data-do="body" className="absolute inset-0 transition-opacity duration-300" style={{ opacity: seen ? 1 : 0, transitionDelay: seen ? '.2s' : '0s' }} width={s.W} height={s.H} fill="none" onClick={touched}>
              {columns.flatMap(([ids, left, ys]) => ids.map((id, i) => {
                const p = on(id), now = lit(id), w = wide(name(id)) * type, x = left ? 24 + w : s.W - 24 - w
                return p && <g key={id} className="transition-opacity duration-200" style={{ opacity: now ? 1 : open ? 0.5 : 0 }}><path d={`M${p[0]} ${p[1]}L${left ? Math.min(x + GAP + 7, p[0] - 4) : Math.max(x - GAP - 7, p[0] + 4)} ${ys[i]}H${left ? x + GAP : x - GAP}`} stroke={now ? 'var(--pain)' : 'var(--ink)'} strokeWidth={now ? 1.6 : 1} /><circle cx={p[0]} cy={p[1]} r={now ? 5.5 : 3.5} fill={now ? 'var(--pain)' : 'var(--ink)'} /></g>
              }))}
            </svg>
            <div role="radiogroup" aria-label="Where does it hurt?">{columns.flatMap(([ids, left, ys]) => ids.map((id, i) => label(id, left, ys[i], Math.min(each(ids), (ys[i + 1] ?? Infinity) - ys[i], ys[i] - (ys[i - 1] ?? -Infinity)))))}</div>
          </motion.div>
        )}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={`${says}${spot ?? ''}`} className="pointer-events-none absolute inset-0 [&_button]:pointer-events-auto" data-says={says} {...(rest ? { 'data-rest': rest.hurt.spot, 'data-days': rest.hurt.until } : {})} {...fresh(0.05, 0.3)}>
            {rest ? page(restOf(rest.hurt, rest.hurt.from), <><b className="t22 block text-ink">{rest.next ? `Next: ${small(rest.next.name)}` : 'That’s it for today'}</b>{rest.kind === 'tingles' ? 'Still numb tomorrow? See a doctor.' : rest.kind ? 'Swollen or getting worse? See a doctor.' : rest.hurt.again && 'It came back. Let a physio look at it.'}</>,
              rest.next ? two(<Cap data-do="rest-on" onClick={() => onRested!('on')}>Go on</Cap>, <Cap data-do="rest-stop" onClick={() => onRested!('stop')}>Stop here</Cap>) : <Main data-do="rest-stop" onClick={() => onRested!('stop')}>Stop here</Main>)
              : kneel === 'ask' ? page('Only when you kneel on it?', undefined, two(<Cap data-do="floor-yes" onClick={() => setFloor('yes')}>Yes</Cap>, <Cap data-do="floor-no" onClick={() => setFloor('no')}>No</Cap>), name('knee'))
                : kneel === 'yes' ? page('Put something soft under it', 'A folded towel or T-shirt. Still hurts then? Tap “It hurts” again.', <Main data-do="floor-on" onClick={onKneel}>Go on</Main>)
                  : spot ? page('What kind of pain?', undefined, <div className="flex gap-2 [&>*]:px-0 [&>*]:text-[17px]"><Cap data-do="slow" onClick={() => settle(false)}>Dull ache</Cap><Cap data-do="sudden" onClick={() => settle(true)}>Sharp</Cap><Cap data-do="tingles" onClick={() => settle('tingles')}>Tingling</Cap></div>, name(spot))
                    : says.startsWith('quiet') && known ? page(QUIET[known.spot], known.again || daysBetween(known.from, dayKey()) >= 14 ? 'Still there? Let a physio look at it.' : undefined, <>{two(<Cap data-do="gone" onClick={() => { onGone!(known.spot, true); setAt(undefined) }}>Yes</Cap>, <Cap data-do="stays" onClick={() => { onGone!(known.spot, false); setAt(undefined) }}>Not yet</Cap>)}{s.land && <div className="text-center">{other}</div>}</>)
                    : says.startsWith('rests') && known ? page(restOf(known, dayKey()), known.again ? 'It came back. Let a physio look at it.' : undefined, <><div className="flex">{known.from === dayKey() && onWrong ? <Cap data-do="wrong" onClick={() => { onWrong(known.spot); setAt(undefined) }}>Wrong tap</Cap> : <Cap data-do="gone" onClick={() => { onGone!(known.spot, true); setAt(undefined) }}>It’s OK again</Cap>}</div>{s.land && <div className="text-center">{other}</div>}</>)
                      : says === 'sore' ? page('Sore where?', 'It gets softer there today.', <><div className="grid grid-cols-2 gap-2">{PARTS.map((p) => <Cap key={p.id} on={soreAt.includes(p.id)} aria-pressed={soreAt.includes(p.id)} data-do={`sore-${p.id}`} className={`${s.H < 350 ? 'h-[40px]!' : 'h-[52px]!'} px-0! text-[17px]!`} onClick={() => { const at = soreAt.includes(p.id) ? soreAt.filter((x) => x !== p.id) : [...soreAt, p.id]; setSoft(true); onSore!(at.length > 0, at) }}>{p.name}</Cap>)}</div><div className="mt-1 flex justify-around"><Word data-do="unsore" className="text-ink2" onClick={() => { setSoft(false); onSore!(false) }}>Not sore</Word><Word data-do="other" className="text-ink2" onClick={() => setAsks(true)}>Something hurts</Word></div></>)
                        : s.land ? <Top bar><h1 className="t28" style={s.H < 350 ? { fontSize: 20, lineHeight: '44px', margin: '-58px 0 0 56px', whiteSpace: 'nowrap' } : undefined}>Where does it hurt?</h1><div role="radiogroup" aria-label="Where does it hurt?" className="mt-3 grid grid-flow-col grid-cols-2 grid-rows-6 gap-x-4" style={{ height: s.H - s.st - s.sb - (s.H < 350 ? 68 : 116) }}>{ORDER.map((id) => <button key={id} type="button" role="radio" aria-checked={lit(id)} data-spot={id} className={cn('press block w-full text-left leading-5', lit(id) && 'text-pain')} onClick={() => pick(id)}>{name(id)}</button>)}{onSore && !sore && <button type="button" data-do="sore" className="press block w-full text-left leading-5 text-ink2" onClick={() => { setAsks(false); setSoft(true) }}>Only sore</button>}</div></Top>
                          : page(onRested && (s.land || s.H > 600) ? <>Where does it hurt?<span className="mt-1 block text-[17px] leading-6 font-normal tracking-normal text-ink2">Come out of the stretch first.</span></> : 'Where does it hurt?', undefined, onSore ? <div className="flex"><Cap data-do="sore" onClick={() => { setAsks(false); setSoft(true) }}>I’m only sore</Cap></div> : <i />)}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
