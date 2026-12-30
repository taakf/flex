import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { cn } from 'cn'
import type { Rested } from '@/app/usePlayer'
import { QUIET, restOf, SURE } from '@/app/words'
import { PARTS, SPOTS } from '@/engine/hurt'
import type { Hurt, Pain, Part, Spot } from '@/engine/types'
import { dayKey, daysBetween } from '@/lib/day'
import { Badge, Cap, Main, Pic, Word } from '@/ui/bits'
import { BodyMap } from '@/ui/Body'
import { fresh } from '@/ui/ease'
import { Go, Tick } from '@/ui/icons'
import { Page } from '@/ui/Page'
import { pictureOf } from '@/ui/photos'
import { useSize } from '@/ui/size'

/* Where does it hurt? One points at it, on the body or in the list. Then the next question takes the place of the first: something sudden needs longer.
   In a session it also says what that changes: what rests, for how long, and what comes instead. A knee that only hurts on the hard floor needs a towel, not a week. */

const ORDER: Spot[] = ['neck', 'shoulder', 'back', 'wrist', 'hip', 'sitbone', 'groin', 'thigh', 'quad', 'knee', 'calf', 'foot']
const KINDS: [Pain, string, string, string][] = [[false, 'slow', 'Dull ache', 'It came slowly, or feels heavy'], [true, 'sudden', 'Sharp', 'Sudden, like a sting or a tear'], ['tingles', 'tingles', 'Tingling', 'Pins and needles, or it feels numb']]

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
  /** it was opened to say where one is sore */
  soft?: boolean
  /** or to say that something hurts: also when one is sore already */
  pain?: boolean
  onSore?: (yes: boolean, where?: Part[]) => void
  /** its rest is over, or it feels fine earlier; or it does not yet */
  onGone?: (spot: Spot, yes: boolean) => void
  /** on the day it was said: that was a slip */
  onWrong?: (spot: Spot) => void
}

export function Hurts({ onBack, onPick, onRested, onKneel, hurt: all = [], sore: was, soreAt = [], soft: opened, pain, onSore, onGone, onWrong }: Props) {
  const s = useSize(), today = dayKey(), [spot, setSpot] = useState<Spot>(), [asks, setAsks] = useState(!!pain && !all.length)
  // only sore: first it is asked where, and until something is tapped nothing changes
  const [soft, setSoft] = useState(!!opened), sore = (was || soft) && !asks && !!onSore
  const [rest, setRest] = useState<Rested & { kind: Pain }>(), [floor, setFloor] = useState<'ask' | 'yes' | 'no'>('ask')
  const name = (id: Spot) => SPOTS.find((x) => x.id === id)!.name
  const kneel = spot === 'knee' && !!onKneel && floor !== 'no' ? floor : undefined
  const says = rest ? 'rest' : kneel ? `floor-${kneel}` : spot ? 'how' : soft && sore ? 'sore' : all.length && onGone && !asks ? 'known' : sore ? 'sore' : 'where'
  // from one of these pages to the other, and back the same way
  const [trail, setTrail] = useState<{ asks: boolean; soft: boolean }[]>([])
  const goes = (to: { asks: boolean; soft: boolean }) => { setTrail([...trail, { asks: says === 'where', soft: says === 'sore' }]); setAsks(to.asks); setSoft(to.soft) }
  const settle = (kind: Pain) => { const r = onPick(spot!, kind); if (r) { setRest({ ...r, kind }); return } setSpot(undefined); setAsks(false); setSoft(false); setTrail([]) }
  // one step back each time; what was said to hurt is taken back, too
  const back = () => { if (rest) { setRest(undefined); onRested?.('undo') } else if (kneel === 'yes') setFloor('ask'); else if (spot) { setSpot(undefined); setFloor('ask') } else if (trail.length) { const l = trail.at(-1)!; setTrail(trail.slice(0, -1)); setAsks(l.asks); setSoft(l.soft) } else onBack() }
  const pick = (id: Spot) => { setFloor('ask'); setSpot(id) }
  const title = (x: ReactNode, sub?: ReactNode, head?: ReactNode) => <>{head && <p className="t-label mb-1 text-muted">{head}</p>}<h1 className="t-display">{x}</h1>{sub && <p className="mt-2 text-pretty text-muted">{sub}</p>}</>
  const other = <div className="mt-4 grid gap-2"><Cap data-do="other" onClick={() => goes({ asks: true, soft: false })}>{all.length ? 'Something else hurts' : 'Something hurts'}</Cap>{!sore && onSore && <Cap data-do="sore" onClick={() => goes({ asks: false, soft: true })}>I’m only sore</Cap>}</div>
  const names: Partial<Record<typeof says, string>> = { where: 'Where does it hurt?', how: 'What kind of pain?', known: 'Resting now', sore: 'Sore where?' }
  return (
    <Page name="Something hurts" title={names[says]} place={`hurts ${says}${spot ?? ''}`} onBack={back} inner={!!rest || kneel === 'yes' || !!spot || trail.length > 0} wide={s.land && says === 'where'}>
      <div data-screen="hurts" data-chosen={spot}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={`${says}${spot ?? ''}`} data-says={says} {...(rest ? { 'data-rest': rest.hurt.spot, 'data-days': rest.hurt.until } : {})} {...fresh(0.04, 0.24)}>
            {rest ? (
              <>
                {title(`${restOf(rest.hurt, rest.hurt.from)}.`, rest.kind === 'tingles' ? 'Still numb tomorrow? See a doctor.' : rest.kind ? 'Swollen or getting worse? See a doctor.' : rest.hurt.again && 'It came back. Let a physio look at it.')}
                <div className="card tint mt-5 flex items-center gap-4">{rest.next ? <Pic id={pictureOf(rest.next.id)} className="h-[66px] w-[96px] bg-canvas!" /> : <Badge tone="accent"><Tick /></Badge>}<span className="min-w-0"><span className="t-label block text-muted">{rest.next ? 'Comes now instead' : 'Nothing is left today'}</span><b className="t-strong block">{rest.next ? rest.next.name : 'That’s it for today'}</b></span></div>
                <div className="mt-5 grid gap-2">{rest.next && <Main data-do="rest-on" onClick={() => onRested!('on')}>Go on</Main>}<Main quiet={!!rest.next} data-do="rest-stop" onClick={() => onRested!('stop')}>Stop here</Main></div>
              </>
            ) : kneel === 'ask' ? <>{title('Does it hurt only when you kneel on it?', undefined, name('knee'))}<div className="mt-5 grid grid-cols-2 gap-2"><Main quiet data-do="floor-yes" onClick={() => setFloor('yes')}>Yes</Main><Main quiet data-do="floor-no" onClick={() => setFloor('no')}>No</Main></div></>
              : kneel === 'yes' ? <>{title('Put something soft under it.', 'A folded towel or T-shirt. Still hurts then? Tap “It hurts” again.')}<Main data-do="floor-on" className="mt-5" onClick={onKneel}>Go on</Main></>
                : spot ? <>{title('What kind of pain?', undefined, name(spot))}<div className="mt-5 grid gap-2">{KINDS.map(([kind, id, t, sub]) => <button key={id} type="button" data-do={id} className="press feel" onClick={() => settle(kind)}><span className="min-w-0 flex-1"><b className="t-strong block">{t}</b><span className="t-label block text-muted">{sub}</span></span><span className="text-[18px] text-muted"><Go /></span></button>)}</div></>
                  : says === 'known' ? (
                    <>
                      {title(all.some((x) => today >= x.until) ? 'How is it now?' : 'Resting now')}
                      <div className="mt-5 grid gap-2">{all.map((x) => { const over = today >= x.until, long = x.again || (over && daysBetween(x.from, today) >= 14); return (
                        <section key={x.spot} className="card tint" data-says={`${over ? 'quiet' : 'rests'}-${x.spot}`}>
                          <h2 className="t-section">{over ? QUIET[x.spot] : `${restOf(x, today)}.`}</h2>
                          {x.yes && !over ? <p className="t-label mt-1 text-pretty">{SURE}</p> : null}
                          {long && <p className="t-label mt-1 text-pretty">{x.again && !over ? 'It came back.' : 'Still there?'} Let a physio look at it.</p>}
                          <div className="mt-3 flex gap-2 *:flex-1 *:bg-canvas!">{over ? <><Cap data-do="gone" onClick={() => onGone!(x.spot, true)}>Yes</Cap><Cap data-do="stays" onClick={() => onGone!(x.spot, false)}>Not yet</Cap></> : x.from === today && onWrong ? <Cap data-do="wrong" onClick={() => onWrong(x.spot)}>Undo</Cap> : <Cap data-do="gone" onClick={() => onGone!(x.spot, true)}>It’s OK again</Cap>}</div>
                        </section>
                      ) })}</div>
                      {other}
                    </>
                  ) : says === 'sore' ? (
                    <>
                      {title('Sore where?', 'What pulls hard there gets softer today.')}
                      <div className="mt-5 grid grid-cols-2 gap-2">{PARTS.map((p) => <Cap key={p.id} on={soreAt.includes(p.id)} data-do={`sore-${p.id}`} className="min-h-[56px]!" onClick={() => { const at = soreAt.includes(p.id) ? soreAt.filter((x) => x !== p.id) : [...soreAt, p.id]; setSoft(true); onSore!(at.length > 0, at) }}>{p.name}</Cap>)}</div>
                      {(was || soreAt.length > 0) && <Main data-do="sore-done" className="mt-4" onClick={onBack}>Done</Main>}
                      <div className="mt-2 flex justify-between"><Word data-do="unsore" onClick={() => { setSoft(false); onSore!(false); onBack() }}>Not sore</Word><Word data-do="other" onClick={() => goes({ asks: true, soft: false })}>Something hurts</Word></div>
                    </>
                  ) : (
                    <div className={s.land ? 'grid grid-cols-2 items-start gap-x-8' : ''}>
                      <div>{title('Where does it hurt?', onRested ? 'Come out of the stretch first. Then point at it.' : 'Point at it, or pick it from the list.')}<BodyMap known={all.map((x) => x.spot)} onPick={pick} /></div>
                      <div>
                        <div role="radiogroup" aria-label="Where does it hurt?" className={cn('grid grid-cols-2 gap-2', !s.land && 'mt-5')}>{ORDER.map((id) => <Cap key={id} role="radio" aria-checked={all.some((x) => x.spot === id)} aria-pressed={undefined} data-spot={id} onClick={() => pick(id)}>{name(id)}</Cap>)}</div>
                        {onSore && !sore && <Word data-do="sore" className="mt-2" onClick={() => goes({ asks: false, soft: true })}>I’m only sore</Word>}
                      </div>
                    </div>
                  )}
          </motion.div>
        </AnimatePresence>
      </div>
    </Page>
  )
}
