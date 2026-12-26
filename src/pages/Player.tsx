import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Now } from '@/engine/session'
import { exerciseOf } from '@/engine/plan'
import type { Exercise, Kit, Place, Spot } from '@/engine/types'
import { whatFor } from '@/engine/view'
import { usePlayer } from '@/app/usePlayer'
import { NONE_WORDS } from '@/app/things'
import type { StageMode } from '@/stage/move'
import { loadTape, filmOf } from '@/stage/film'
import { Pill, Round, Seg } from '@/ui/bits'
import { ahead, minutes } from '@/ui/ahead'
import { Dial } from '@/ui/Dial'
import { fresh, SOFT } from '@/ui/ease'
import { Film } from '@/ui/Film'
import { Close, Loud, Mute, Next, Pause, Play, Prev } from '@/ui/icons'
import { feetOf, pictureOf } from '@/ui/photos'
import { useSize } from '@/ui/size'
import { touch } from '@/ui/touch'
import { Ask } from './Ask'
import { Hurts } from './Hurts'

/* The session. She shows it, one line says what to do, the arc fills with the seconds, and three buttons move through it like through music.
   A tap on her stops the clock, another one goes on. */

interface Props {
  start: Now
  place: Place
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

/** Seconds she stands still in the position before she shows how to get there, and before it begins. */
const LOOK = 3
const STAND = 6
const KITS: Record<Kit | 'none', string> = { blocks: 'Blocks', machine: 'Machine', none: 'Without' }
const nothing = () => {}

export function Player({ start, place, solo, quiet, onQuiet, keep, onOver, onLeave, onHurts }: Props) {
  const s = useSize(), pl = usePlayer({ start, keep: solo ? nothing : keep, onOver, onLeave })
  const { run, item, view, paused } = pl, { ex } = view, bed = place === 'bed'
  const [hurting, setHurting] = useState(false)

  const waiting = run.phase === 'wait', get = run.phase !== 'work', out = view.figure === 'out', lead = view.counts === 'lead', press = view.press === 'press' && !lead
  const stands = !waiting && (run.t < LOOK || view.seconds <= STAND)
  const mode: StageMode = view.figure === 'show' ? (paused || stands ? 'hold' : 'show') : paused && !out ? 'hold' : view.figure

  // the next ones are there before they are called
  const next = run.items[run.n + 1], soon = view.counts === 'hold' && view.seconds <= 10 ? next : undefined
  const near = [item, next, ...pl.later.slice(0, 2).map((e) => ({ ex: e }))].flatMap((i) => (i ? [pictureOf(i.ex.id, bed)] : [])).join(' ')
  useEffect(() => { ahead(near.split(' ')) }, [near])
  const tape = view.seconds <= 12 && !get && next ? pictureOf(next.ex.id, bed) : ''
  useEffect(() => { if (tape && filmOf(tape)) void loadTape(tape).catch(() => {}) }, [tape])
  // something new can be felt, too, where the phone knows how
  useEffect(() => { if (pl.beat) touch() }, [pl.beat])

  if (hurting) return <Hurts onBack={() => setHurting(false)} onPick={(x, sudden) => { setHurting(false); if (solo) onHurts?.(x, sudden); else pl.hurts(x, sudden) }} />
  if (pl.ask) return <Ask ask={pl.ask} bed={bed} onAnswer={pl.answer} />

  const rounds = run.items.filter((i) => i.slot === item.slot && i.ex.id === item.ex.id && i.side === item.side), of = rounds.length > 1 ? `${rounds.indexOf(item) + 1} of ${rounds.length}` : ''
  const sub = out ? 'Come out of it' : [view.side, of].filter(Boolean).join(', ') || (solo ? 'On its own' : whatFor(ex, item.track))
  const warns = !!view.loud && waiting && !paused
  const note = get && view.note && !view.loud && !waiting && view.seconds <= item.ready / 2 ? view.note : undefined
  const lacks = !solo && ex.need && (waiting || paused) ? ex.need : undefined
  const ways = !solo && place === 'home' && get && !view.again && !out ? waysOf(start.state.kit, exerciseOf(start.state, item.track), item.ex.id) : undefined

  const strong = press || view.press === 'release' || (get && !out && !!view.again && run.t < 5)
  const cue = get && !out && view.again && run.t < 5 ? view.again : note ?? (soon ? `Then ${soon.ex.id !== ex.id ? lower(soon.ex.name) : soon.side !== item.side && soon.set === item.set ? 'the other side' : 'once more'}` : view.line)
  const num = waiting ? 'Ready?' : lead ? view.lead : get || press ? view.seconds : minutes(view.seconds)
  const hint = lead ? 'Goes on in' : waiting ? '' : out ? '' : get ? 'Get ready' : press ? 'Press' : ''
  const presses = item.beats.flatMap((b, i): [number, number][] => { const end = item.beats[i + 1]; return b.sound === 'press' && end ? [[b.at, end.at]] : [] })

  const main = paused ? pl.goOn : get ? pl.go : pl.pause, name = paused ? 'Go on' : waiting ? 'Ready' : get ? 'Start now' : 'Pause'
  return (
    <div className="absolute inset-0 overflow-hidden bg-bg" data-screen="play" data-ex={ex.id} data-phase={paused ? 'paused' : lead ? 'lead' : press ? 'press' : run.phase} data-side={item.side} data-left={view.seconds} data-n={run.n} data-figure={mode}>
      <Film id={(view.feet && feetOf(ex, bed)) || pictureOf(ex.id, bed)} mirror={view.mirror} mode={mode} lit={!get && !paused} heat={pl.heat} dim={paused} label={ex.name} />
      {/* she is the largest button: a tap stops, another one goes on */}
      <button type="button" data-do="her" aria-label={paused ? 'Go on, large' : 'Pause, large'} className="absolute" style={{ left: s.land ? s.fx : 0, right: 0, top: 0, height: s.land ? '100%' : s.H * 0.5 }} onClick={() => (paused ? pl.goOn() : pl.pause())} />

      <div className="absolute flex items-center gap-[18px]" style={{ left: Math.max(s.sl, 20), right: s.land ? s.W - s.fx - 24 : 20, top: s.st + 1 }}>
        <Round label="Leave" glass data-do="end" onClick={pl.leave}><Close /></Round>
        <Parts parts={pl.parts} sizes={pl.sizes} part={pl.part} inside={get ? 0 : run.t / item.seconds} n={run.items.filter((i) => i.slot === item.slot).length} />
        <Round label={quiet ? 'Sound on' : 'Sound off'} glass data-do="sound" onClick={() => onQuiet(!quiet)}>{quiet ? <Mute /> : <Loud />}</Round>
      </div>
      <div className="pointer-events-none absolute flex flex-col items-center gap-2 *:pointer-events-auto" style={{ left: s.land ? s.fx : 0, right: 0, top: s.st + (s.land ? 6 : 60) }}>
        <AnimatePresence initial={false}>
          {paused && !solo && <motion.p key="left" className="s15 text-ink2" {...fresh(0)}>{pl.minutes} {pl.minutes > 1 ? 'minutes' : 'minute'} left</motion.p>}
          {ways && !paused && <motion.div key="ways" {...fresh(0.2)}><Seg name="With" all={ways.all.map((w): [Kit | 'none', string] => [w, KITS[w]])} on={ways.now} onPick={(w) => w !== ways.now && pl.way(ways.id, w)} /></motion.div>}
          {lacks && !ways && <motion.div key="lacks" {...fresh(0.2)}><Pill glass data-do="nothere" onClick={() => pl.notHere(lacks)}>{NONE_WORDS[lacks]}</Pill></motion.div>}
        </AnimatePresence>
      </div>

      <div className="block-low">
        <motion.div key={`${ex.id}${view.side}${out}`} {...fresh(0.05)}>
          <h2 className="t2 px-6">{view.name}</h2>
          <p className="mt-0.5 min-h-[22px] px-6 text-ink2" style={{ fontSize: 'max(15px, calc(var(--u) * 17))' }}>{sub}</p>
        </motion.div>
        {warns ? (
          <motion.div className="dial grid content-center px-7" {...fresh(0.1)}><p className="s15 font-semibold text-acc">Careful</p><p className="t3 mt-1 text-balance">{view.note}</p></motion.div>
        ) : <Dial num={num} word={waiting} hint={hint} all={item.seconds} over={get ? 0 : run.t} parts={presses} quiet={paused || lead} />}
        {paused ? (
          <motion.div key="opts" className="cue !flex justify-center gap-2" {...fresh(0.02)}>
            {pl.harder && !solo && <Pill data-do="harder" onClick={pl.harder}>Too easy</Pill>}
            {!solo && <Pill data-do="easier" onClick={pl.easier}>Too hard</Pill>}
            <Pill data-do="hurts" onClick={() => setHurting(true)}>It hurts</Pill>
          </motion.div>
        ) : <motion.p key={`${run.n}${cue}`} aria-live="polite" className="cue" data-strong={strong || undefined} {...fresh(0.05)}>{cue}</motion.p>}
        <div className="keys">
          <Round label="Back" data-do="back" onClick={pl.back}><Prev /></Round>
          <Round label={name} data-do="main" className="go" onClick={() => { touch(); main() }}>
            <motion.span key={paused || get ? 'play' : 'pause'} initial={{ scale: 0.7, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.22, ease: SOFT }}>{paused || get ? <Play /> : <Pause />}</motion.span>
          </Round>
          <Round label="Skip" data-do="skip" onClick={pl.skip}><Next /></Round>
        </div>
      </div>
    </div>
  )
}

const lower = (x: string) => x.replace(/^./, (c) => c.toLowerCase())

/** How far the session is: one piece for every exercise, as long as it takes. */
function Parts({ parts, sizes, part, inside, n }: { parts: number[]; sizes: number[]; part: number; inside: number; n: number }) {
  return (
    <div aria-hidden className="flex min-w-0 flex-1 gap-1">
      {parts.map((x, i) => (
        <span key={i} className="relative block h-[3px] overflow-hidden rounded-full bg-ink/25" style={{ flexGrow: sizes[i], flexBasis: 0 }}>
          <i className="absolute inset-0 origin-left rounded-full bg-ink transition-transform duration-300 ease-linear" style={{ transform: `scaleX(${Math.min(x + (i === part ? inside / Math.max(n, 1) : 0), 1)})` }} />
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
