import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Now } from '@/engine/session'
import { exerciseOf } from '@/engine/plan'
import type { Exercise, Kit, Place, Spot } from '@/engine/types'
import { usePlayer } from '@/app/usePlayer'
import { NONE_WORDS } from '@/app/things'
import { filmOf, loadTape } from '@/stage/film'
import { Round, Seg, Word } from '@/ui/bits'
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
  /** something hurts in a stretch on its own: that ends it */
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
  const out = view.doing === 'out', get = view.doing === 'get' || out, asks = !!pl.ask
  /** she holds: nothing but her, the seconds and one sentence */
  const holds = !get && !paused && !asks && view.lead === undefined
  /** it began with a tap on "next" just now: a second one there still means "next" */
  const quick = holds && !!run.hand && run.t < 1.2
  useScene(pl.ask ? { id: pictureOf(pl.ask.ex.id, bed), high: true } : { run: pl.moment, high: !holds })

  // the next ones are there before they are called
  const next = run.items[run.n + 1], near = [item.ex, next?.ex, ...pl.later.slice(0, 2).map((id) => ({ id }))].flatMap((e) => (e ? [pictureOf(e.id, bed)] : []))
  const feet = item.feet && feetOf(ex, bed), wanted = [feet, ...near].filter(Boolean).join(' ')
  useEffect(() => { ahead(wanted.split(' ')) }, [wanted])
  const tape = !get && view.seconds <= 12 && next ? pictureOf(next.ex.id, bed) : ''
  useEffect(() => { if (tape && filmOf(tape)) void loadTape(tape).catch(() => {}) }, [tape])
  // something new can be felt, too, where the phone knows how
  useEffect(() => { if (pl.beat) touch() }, [pl.beat])

  const lacks = !solo && ex.need ? ex.need : undefined
  const ways = !solo && place === 'home' && view.doing === 'get' && !view.again ? waysOf(start.state.kit, exerciseOf(start.state, item.track), item.ex.id) : undefined
  const number = view.lead ?? (get ? view.seconds : clock(view.seconds, item.seconds)), told = first && run.n === 0 && holds && run.t < 8
  // the name makes room for the number that grows; the buttons take their time
  const off = (time: number) => ({ opacity: 0, transition: { duration: time, ease: SOFT } }), on = { opacity: 1, transition: { duration: 0.28, delay: 0.1, ease: SOFT } }
  return (
    <div className="absolute inset-0" data-screen="play" data-ex={ex.id} data-phase={paused ? 'paused' : asks ? 'ask' : view.lead ? 'lead' : view.press ? 'press' : get ? 'ready' : 'work'} data-doing={view.doing} data-side={item.side} data-left={view.seconds} data-n={run.n}>
      {/* where it hurts is a page of its own: the words of the session make room for it */}
      <motion.div className="absolute inset-0" inert={hurting} initial={false} animate={{ opacity: hurting ? 0 : 1 }} transition={{ duration: hurting ? 0.12 : 0.28, delay: hurting ? 0 : 0.12, ease: SOFT }}>
      {/* the whole page is the largest button */}
      <button type="button" data-do="her" aria-label={paused ? 'Go on, large' : 'Pause'} className="absolute inset-0" inert={asks} onClick={() => (paused ? pl.goOn() : pl.pause())} />

      <motion.div className="absolute flex items-center gap-[18px]" inert={holds} style={{ left: s.land ? Math.max(s.sl, 20) : 20, right: s.land ? s.W - s.bx - s.bw : 20, top: s.st + 1 }} initial={false} animate={holds ? off(0.6) : on}>
        <Round label="Leave" data-do="end" onClick={pl.leave}><Close /></Round>
        <Parts parts={pl.parts} sizes={pl.sizes} part={pl.part} inside={get ? 0 : run.t / item.seconds} n={run.items.filter((i) => i.slot === item.slot).length} />
        <Round label={quiet ? 'Sound on' : 'Sound off'} data-do="sound" onClick={() => onQuiet(!quiet)}>{quiet ? <Mute /> : <Loud />}</Round>
      </motion.div>
      <AnimatePresence initial={false}>
        {ways && !paused && <motion.div key="ways" className="absolute flex justify-center" style={{ left: s.land ? s.fx : 0, right: 0, top: s.st + (s.land ? 6 : 58) }} {...fresh(0.2)}><Seg name="With" className="bg-fill2" all={ways.all.map((w): [Kit | 'none', string] => [w, KITS[w]])} on={ways.now} onPick={(w) => w !== ways.now && pl.way(ways.id, w)} /></motion.div>}
      </AnimatePresence>

      {!asks && (
        <div className="low pointer-events-none" style={{ height: u(390) }}>
          <motion.div style={{ bottom: u(280) }} initial={false} animate={holds ? off(0.14) : on}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={`${view.head}${view.sub}`} {...fresh(0.02)}>
                <h2 className="head">{view.head}</h2>
                {!out && <p className="sub" data-strong={(!paused && !!(view.side || view.again)) || undefined}>{paused && !solo ? `${pl.minutes} ${pl.minutes > 1 ? 'minutes' : 'minute'} left` : view.sub}</p>}
              </motion.div>
            </AnimatePresence>
          </motion.div>
          <motion.div role="timer" aria-live="off" className="num" style={{ top: u(48) }} initial={false} animate={{ scale: holds ? 1 : 0.5625, y: holds ? 0 : 46 * s.k, opacity: out ? 0 : 1 }} transition={{ duration: holds ? 0.7 : 0.3, ease: SOFT }}>{number}</motion.div>
          <AnimatePresence mode="wait" initial={false}>
            {paused ? (
              <motion.div key="paused" className="pointer-events-auto" style={{ top: u(204) }} {...fresh(0.05)}>
                <div className="flex justify-center gap-[30px]">
                  {pl.harder && !solo && <Word data-do="harder" onClick={pl.harder}>Too easy</Word>}
                  {!solo && <Word data-do="easier" onClick={pl.easier}>Too hard</Word>}
                  <Word data-do="hurts" onClick={() => setHurting(true)}>It hurts</Word>
                </div>
                {lacks && <Word data-do="nothere" className="mx-auto block text-ink2" onClick={() => pl.notHere(lacks)}>{NONE_WORDS[lacks]}</Word>}
              </motion.div>
            ) : (
              <motion.div key={`${holds}${view.line}`} style={{ top: u(out ? 124 : holds ? 198 : 206) }} {...fresh(0.05)}>
                <p aria-live="polite" className="say" data-large={holds || undefined} style={view.press !== undefined ? { color: 'var(--acc)' } : undefined}>{view.line}{view.press !== undefined && <span className="tn font-normal"> {view.press}</span>}</p>
                {view.note && <p className="note" data-care={view.care}>{view.note}</p>}
              </motion.div>
            )}
          </AnimatePresence>
          <motion.div className="keys pointer-events-auto" inert={holds && !quick} style={{ top: u(326), pointerEvents: holds && !quick ? 'none' : undefined }} initial={false} animate={holds ? off(0.6) : on}>
            <Round label="Back" data-do="back" onClick={pl.back}><Prev /></Round>
            <Round label={paused ? 'Go on' : 'Pause'} data-do="main" className="go" onClick={() => { touch(); if (paused) pl.goOn(); else pl.pause() }}>{paused ? <Play /> : <Pause />}</Round>
            <Round label="Next" data-do="skip" onClick={pl.next}><Next /></Round>
          </motion.div>
          <AnimatePresence>{told && <motion.p key="told" className="text-ink2" style={{ top: u(344) }} {...fresh(0.7, 0.4)}>Tap anywhere to pause</motion.p>}</AnimatePresence>
        </div>
      )}
      <AnimatePresence>{pl.ask && <motion.div key="ask" className="absolute inset-0" data-ask={pl.ask.ex.id} {...fresh(0.12)}><Question {...pl.ask} onAnswer={pl.answer} /></motion.div>}</AnimatePresence>
      </motion.div>
      <AnimatePresence>
        {hurting && <Layer key="hurts"><Hurts onBack={() => setHurting(false)} onPick={(x, sudden) => { setHurting(false); if (solo) onHurts?.(x, sudden); else pl.hurts(x, sudden) }} /></Layer>}
      </AnimatePresence>
    </div>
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
