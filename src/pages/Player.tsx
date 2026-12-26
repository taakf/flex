import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Now } from '@/engine/session'
import { kneels } from '@/engine/hurt'
import { exerciseOf } from '@/engine/plan'
import type { View } from '@/engine/view'
import type { Exercise, Kit, Need, Place, Spot } from '@/engine/types'
import { usePlayer, type Player as Clock } from '@/app/usePlayer'
import { NONE_WORDS } from '@/app/things'
import { filmOf, loadTape } from '@/stage/film'
import { Cap, Round, Seg } from '@/ui/bits'
import { fresh, SOFT } from '@/ui/ease'
import { Close, Loud, Mute, Next, Pause, Play, Prev } from '@/ui/icons'
import { feetOf, pictureOf } from '@/ui/photos'
import { Question } from '@/ui/Question'
import { ahead, Layer, useScene } from '@/ui/Room'
import { useSize } from '@/ui/size'
import { touch } from '@/ui/touch'
import { Hurts } from './Hurts'

/* The session. While she gets ready one sees what comes, how much time there is, and the buttons. When the hold begins the lamp goes down:
   then there is only she, the seconds, and the one thing to think of. A tap anywhere stops the clock, and the light comes back. */

interface Props {
  start: Now
  place: Place
  /** the very first session: it is said once how the clock is stopped */
  first?: boolean
  /** one stretch on its own, outside of the program */
  solo?: boolean
  quiet: boolean
  onQuiet: (yes: boolean) => void
  keep: (n: Now) => void
  onOver: (n: Now) => void
  onLeave: (n: Now) => void
  /** something hurts in a stretch on its own: that ends it, and the page about it says what rests now */
  onHurts?: (spot: Spot, sudden: boolean) => void
}

const KITS: Record<Kit | 'none', string> = { blocks: 'Blocks', machine: 'Machine', none: 'Without' }
const nothing = () => {}
const u = (n: number) => `calc(var(--u) * ${n})`
/** A hold of a minute or more counts in minutes until its end, a shorter one in seconds: the number never changes its kind on the way. */
const clock = (left: number, all: number) => (all >= 60 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : `${left}`)

export function Player({ start, place, first, solo, quiet, onQuiet, keep, onOver, onLeave, onHurts }: Props) {
  const s = useSize(), bed = place === 'bed', pl = usePlayer({ start, bed, keep: solo ? nothing : keep, onOver, onLeave })
  const { run, item, view, paused } = pl, { ex } = view, [hurting, setHurting] = useState(false)
  const out = view.doing === 'out', get = view.doing === 'get' || out, asks = !!pl.ask, waits = !!view.waits
  /** she holds: nothing but her, the seconds and one sentence */
  const holds = !get && !paused && !asks && view.lead === undefined
  /** it began with a tap on "next" just now: a second one there still means "next" */
  const quick = holds && !!run.hand && run.t < 1.2
  useScene(pl.ask ? { id: pictureOf(pl.ask.ex.id, bed), high: true, poster: true } : { run: pl.moment, high: !holds })

  // the next ones are there before they are called
  const next = run.items[run.n + 1], near = [item.ex, next?.ex, ...pl.later.slice(0, 2).map((id) => ({ id }))].flatMap((e) => (e ? [pictureOf(e.id, bed)] : []))
  const feet = item.feet && feetOf(ex, bed), wanted = [feet, ...near].filter(Boolean).join(' ')
  useEffect(() => { ahead(wanted.split(' ')) }, [wanted])
  const tape = !get && view.seconds <= 12 && next ? pictureOf(next.ex.id, bed) : ''
  useEffect(() => { if (tape && filmOf(tape)) void loadTape(tape).catch(() => {}) }, [tape])
  // something new can be felt, too, where the phone knows how
  useEffect(() => { if (pl.beat) touch() }, [pl.beat])

  // on the smallest pages there is room for one row: without the thing it needs, too easy or too hard means nothing
  const lacks = !solo && ex.need ? ex.need : undefined, few = !!lacks && s.k < 0.78
  const ways = !solo && place === 'home' && view.doing === 'get' && !view.again ? waysOf(start.state.kit, exerciseOf(start.state, item.track), item.ex.id) : undefined
  const told = first && run.n === 0 && holds && run.t < 8
  /** one thing at a time: what belongs together stands together, comes together, and is gone before the next comes */
  const block = asks ? undefined : waits && !paused ? 'waits' : paused ? 'paused' : out ? `out${run.n}` : view.lead !== undefined ? 'lead' : get ? `get${run.n}` : `hold${run.n}`
  // the other side: she turns in the dark, and the words wait for that
  const turns = get && view.again === 'Switch sides'
  const off = (time: number) => ({ opacity: 0, transition: { duration: time, ease: SOFT } }), on = { opacity: 1, transition: { duration: 0.28, delay: 0.1, ease: SOFT } }
  return (
    <div className="absolute inset-0" data-screen="play" data-ex={ex.id} data-phase={paused ? 'paused' : asks ? 'ask' : waits ? 'wait' : view.lead ? 'lead' : view.press ? 'press' : get ? 'ready' : 'work'} data-doing={view.doing} data-side={item.side} data-left={view.seconds} data-n={run.n}>
      {/* where it hurts is a page of its own: the words of the session make room for it */}
      <motion.div className="absolute inset-0" inert={hurting} initial={false} animate={{ opacity: hurting ? 0 : 1 }} transition={{ duration: hurting ? 0.12 : 0.28, delay: hurting ? 0 : 0.12, ease: SOFT }}>
      {/* the whole page is the largest button */}
      <button type="button" data-do="her" aria-label={paused ? 'Go on, large' : 'Pause'} className="absolute inset-0" inert={asks || (waits && !paused)} onClick={() => (paused ? pl.goOn() : pl.pause())} />

      <motion.div className="absolute flex items-center gap-[18px]" inert={holds} style={{ left: s.land ? Math.max(s.sl, 20) : 20, right: s.land ? s.W - s.bx - s.bw : 20, top: s.st + 1 }} initial={false} animate={holds ? off(0.6) : on}>
        <Round label="Leave" data-do="end" onClick={pl.leave}><Close /></Round>
        <Parts parts={pl.parts} sizes={pl.sizes} part={pl.part} inside={get ? 0 : run.t / item.seconds} n={run.items.filter((i) => i.slot === item.slot).length} />
        <Round label={quiet ? 'Sound on' : 'Sound off'} data-do="sound" onClick={() => onQuiet(!quiet)}>{quiet ? <Mute /> : <Loud />}</Round>
      </motion.div>
      <AnimatePresence initial={false}>
        {ways && !paused && <motion.div key="ways" className="absolute flex justify-center" style={{ left: s.land ? s.fx : 0, right: 0, top: s.st + (s.land ? 6 : 58) }} {...fresh(0.2)}><Seg name="With" className="bg-fill2" all={ways.all.map((w): [Kit | 'none', string] => [w, KITS[w]])} on={ways.now} onPick={(w) => w !== ways.now && pl.way(ways.id, w)} /></motion.div>}
      </AnimatePresence>

      <div className="low pointer-events-none" style={{ height: u(390) }}>
        <AnimatePresence initial={false}>
          {block && (
            <motion.div key={block} className="stack" data-block={block.replace(/\d+$/, '')} {...fresh(turns ? 0.26 : holds ? 0.12 : 0.1)}>
              {waits && !paused ? <><h2 className="head">{view.head}</h2><p className="say mt-(--gap)">{view.line}</p>{view.note && <p className="care mt-[calc(var(--u)*10)]" data-care>{view.note}</p>}</>
                : paused ? <Stopped pl={pl} solo={solo} lacks={lacks} few={few} onHurts={() => setHurting(true)} />
                  : out ? <><h2 className="head">{view.head}</h2><p className="say mt-[calc(var(--u)*10)]">{view.line}</p></>
                    : view.lead !== undefined ? <><Count word="Starts in" number={view.lead} /><p className="say mt-(--gap)">{view.line}</p></>
                      : get ? <Ready view={view} gone={item.ready - view.seconds} />
                        : <Hold view={view} all={item.seconds} />}
            </motion.div>
          )}
        </AnimatePresence>
        <motion.div className="keys pointer-events-auto" inert={(holds && !quick) || (waits && !paused) || asks} style={{ top: u(326), pointerEvents: (holds && !quick) || (waits && !paused) || asks ? 'none' : undefined }} initial={false} animate={holds ? off(0.5) : (waits && !paused) || asks ? off(0.12) : on}>
          <Round label="Back" data-do="back" onClick={pl.back}><Prev /></Round>
          <Round label={paused ? 'Go on' : 'Pause'} data-do="main" className="go" onClick={() => { touch(); if (paused) pl.goOn(); else pl.pause() }}>{paused ? <Play /> : <Pause />}</Round>
          <Round label="Next" data-do="skip" onClick={pl.next}><Next /></Round>
        </motion.div>
        {/* the neck and the spine: nothing begins before somebody is there */}
        <AnimatePresence initial={false}>{waits && !paused && <motion.div key="helper" className="helper pointer-events-auto" style={{ top: u(324) }} {...fresh(0.1)}><Cap data-do="helper" onClick={pl.helperHere}>Yes</Cap><Cap data-do="easier" onClick={pl.easier}>Easier one</Cap></motion.div>}</AnimatePresence>
        <AnimatePresence>{told && <motion.p key="told" className="text-ink2" style={{ top: u(352) }} {...fresh(0.7, 0.4)}>Tap anywhere to pause</motion.p>}</AnimatePresence>
      </div>
      <AnimatePresence>{pl.ask && <motion.div key="ask" className="absolute inset-0" data-ask={pl.ask.ex.id} {...fresh(0.16)}><Question bar {...pl.ask} onAnswer={pl.answer} /></motion.div>}</AnimatePresence>
      </motion.div>
      <AnimatePresence>
        {hurting && <Layer key="hurts"><Hurts onBack={() => setHurting(false)} onKneel={kneels(ex.id) ? () => { setHurting(false); pl.goOn() } : undefined}
          onPick={(x, sudden) => { if (!solo) return pl.hurts(x, sudden); setHurting(false); onHurts?.(x, sudden) }} onRested={(then) => { if (then === 'on') setHurting(false); pl.rested(then) }} /></Layer>}
      </AnimatePresence>
    </div>
  )
}

/** "Starts in 7": one row on one line, always in the middle. The number is as wide as its digits, and that width moves softly. */
const Count = ({ word, number }: { word: string; number: number | string }) =>
  <p className="count"><span className="word">{word}</span><span role="timer" aria-live="off" className="digits" style={{ width: `${String(number).replace(':', '').length * 0.56 + (String(number).includes(':') ? 0.26 : 0)}em` }}>{number}</span></p>

/** Into the position: what comes, on which side, how long there is, and what to do. What to watch out for comes first, alone, and then makes room. */
function Ready({ view, gone }: { view: View; gone: number }) {
  const warns = !!view.note && gone < WARN
  return (
    <>
      <h2 className="head">{view.head}</h2>
      {view.sub && <p className="sub" data-strong={!!(view.side || view.again) || undefined}>{view.sub}</p>}
      <Count word="Starts in" number={view.seconds} />
      <div className="mt-(--gap) grid w-full justify-items-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p key={warns ? 'note' : 'say'} aria-live="polite" className={warns ? 'care' : 'say'} data-care={(warns && view.care) || undefined} {...fresh(0.05)}>{warns ? view.note : view.line}</motion.p>
        </AnimatePresence>
      </div>
    </>
  )
}
/** seconds a warning stands there alone */
const WARN = 7

/** The hold: only the seconds, as large as they go, and one sentence. While something is pressed the short count stands there, in orange; the band above shows the whole. */
function Hold({ view, all }: { view: View; all: number }) {
  const press = view.press !== undefined, hot = press ? { color: 'var(--acc)' } : undefined
  return (
    <>
      <div className="grid justify-items-center">
        <AnimatePresence initial={false}>
          <motion.div key={press ? 'press' : 'all'} role="timer" aria-live="off" className="num col-start-1 row-start-1" style={hot} initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1, transition: { duration: 0.5, ease: SOFT, opacity: { duration: 0.28, delay: 0.08 } } }} exit={{ opacity: 0, transition: { duration: 0.1 } }}>{press ? view.press : clock(view.seconds, all)}</motion.div>
        </AnimatePresence>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={view.line} {...fresh(0.05)}><p aria-live="polite" className="say" data-large style={hot}>{view.line}</p>{view.more !== undefined && <p className="note tn">{view.more} more</p>}</motion.div>
      </AnimatePresence>
    </>
  )
}

/** The clock stands: what one can say about this one. */
function Stopped({ pl, solo, lacks, few, onHurts }: { pl: Clock; solo?: boolean; lacks?: Need; few: boolean; onHurts: () => void }) {
  const { view, item } = pl, get = view.doing === 'get'
  return (
    <>
      <h2 className="head">{view.name}</h2>
      {!solo && <p className="sub">{pl.minutes} {pl.minutes > 1 ? 'minutes' : 'minute'} left</p>}
      <Count word="Paused" number={get ? view.seconds : clock(view.seconds, item.seconds)} />
      <div className="answers pointer-events-auto">
        <Cap data-do="hurts" className="text-acc" onClick={onHurts}>It hurts</Cap>
        {!solo && !few && <Cap data-do="easier" onClick={pl.easier}>Too hard</Cap>}
        {pl.harder && !solo && !few && <Cap data-do="harder" onClick={pl.harder}>Too easy</Cap>}
        {lacks && <Cap data-do="nothere" className={few ? '' : 'basis-full!'} onClick={() => pl.notHere(lacks)}>{NONE_WORDS[lacks]}</Cap>}
      </div>
    </>
  )
}

/** How far the session is: one piece for every exercise, as long as it takes. */
function Parts({ parts, sizes, part, inside, n }: { parts: number[]; sizes: number[]; part: number; inside: number; n: number }) {
  return (
    <div aria-hidden className="flex min-w-0 flex-1 gap-1">
      {parts.map((x, i) => (
        <span key={i} className="relative block h-[3px] overflow-hidden rounded-full bg-fill2" style={{ flexGrow: sizes[i], flexBasis: 0 }}>
          <i className="absolute inset-0 origin-left rounded-full bg-ink" style={{ transform: `scaleX(${Math.min(x + (i === part ? inside / Math.max(n, 1) : 0), 1)})` }} />
        </span>
      ))}
    </div>
  )
}

/** At home some exercises can be done with the blocks or on the machine. */
function waysOf(kit: Kit[], base: Exercise, now: string) {
  const mine = kit.filter((k) => base.home?.[k])
  if (!mine.length) return undefined
  const way = mine.find((k) => base.home![k] === now)
  return way || base.id === now ? { id: base.id, all: [...mine, 'none'] as (Kit | 'none')[], now: way ?? ('none' as const) } : undefined
}
