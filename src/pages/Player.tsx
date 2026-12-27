import { Fragment, useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type RefObject } from 'react'
import { cn } from 'cn'
import { AnimatePresence, motion } from 'motion/react'
import type { Now } from '@/engine/session'
import { EX } from '@/engine/exercises'
import { cueOf } from '@/engine/guide'
import { kneels } from '@/engine/hurt'
import { exerciseOf, kitOf } from '@/engine/plan'
import type { View } from '@/engine/view'
import type { Exercise, Kit, Need, Place, Spot, State } from '@/engine/types'
import { usePlayer, type Player as Clock } from '@/app/usePlayer'
import { NONE_WORDS } from '@/app/things'
import { filmOf, loadTape } from '@/stage/film'
import { flips } from '@/stage/score'
import { Cap, Main, Round, Seg } from '@/ui/bits'
import { fresh, SOFT } from '@/ui/ease'
import { How } from '@/ui/How'
import { Ask, Close, Flexed, Loud, Mute, Next, Pointed, Prev } from '@/ui/icons'
import { feetOf, pictureOf } from '@/ui/photos'
import { Question } from '@/ui/Question'
import { ahead, Layer, useScene } from '@/ui/Room'
import { useSize } from '@/ui/size'
import { touch } from '@/ui/touch'
import { wide } from '@/ui/wide'
import { Hurts } from './Hurts'

/* The session. While she gets ready one sees what comes and what to do; how long until it begins stands on the button. When the hold begins the lamp
   goes down: then there is only she, the seconds, and the one thing to think of. A large number always means: hold. A tap anywhere stops the clock, and the light comes back.
   What is read from the mat always begins at the same height and never moves. */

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
/** From a minute on in minutes, below that plain seconds. */
const clock = (left: number) => (left >= 60 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : `${left}`)

export function Player({ start, place, first, solo, quiet, onQuiet, keep, onOver, onLeave, onHurts }: Props) {
  const s = useSize(), bed = place === 'bed', pl = usePlayer({ start, bed, keep: solo ? nothing : keep, onOver, onLeave })
  const { run, item, view, paused } = pl, { ex } = view, [hurting, setHurting] = useState(false)
  /** how it is done, read in peace: the clock stands as long, and goes on by itself if it ran before */
  const [reads, setReads] = useState<'no' | 'ran' | 'stood'>('no')
  const read = () => { if (asks || hurting || out) return; touch(); setReads(paused ? 'stood' : 'ran'); if (!paused) pl.pause() }
  const shut = () => { const ran = reads === 'ran'; setReads('no'); if (ran && paused) pl.goOn() }
  // a finger that goes up anywhere on her brings it, too
  const from = useRef<{ x: number; y: number } | undefined>(undefined), went = useRef(false)
  const out = view.doing === 'out', get = view.doing === 'get' || out, asks = !!pl.ask, waits = !!view.waits
  /** she holds: nothing but her, the seconds and one sentence */
  const holds = !get && !paused && !asks && view.lead === undefined
  /** it began with a tap on "next" just now: a second one there still means "next" */
  const quick = holds && !!run.hand && run.t < 1.2
  useScene(pl.ask ? { id: pictureOf(pl.ask.ex.id, bed), high: true, poster: true, bed } : { run: pl.moment, high: !holds, bed })

  // the next ones are there before they are called
  const next = run.items[run.n + 1], near = [item.ex, next?.ex, ...pl.later.slice(0, 2).map((id) => ({ id }))].flatMap((e) => (e ? [pictureOf(e.id, bed)] : []))
  const feet = item.feet && feetOf(ex, bed), wanted = [feet, ...near].filter(Boolean).join(' ')
  useEffect(() => { ahead(wanted.split(' ')) }, [wanted])
  // from the pause it is one tap to the picture of her body
  useEffect(() => { if (paused) ahead(['body']) }, [paused])
  const tape = !get && view.seconds <= 12 && next ? pictureOf(next.ex.id, bed) : ''
  useEffect(() => { if (tape && filmOf(tape)) void loadTape(tape).catch(() => {}) }, [tape])
  // something new can be felt, too, where the phone knows how
  useEffect(() => { if (pl.beat) touch() }, [pl.beat])

  // on the smallest pages there is room for one row: without the thing it needs, too easy or too hard means nothing
  const lacks = !solo && ex.need ? ex.need : undefined, few = !!lacks && s.k < 0.78
  const ways = !solo && place === 'home' && view.doing === 'get' && !view.again ? waysOf(start.state, exerciseOf(start.state, item.track), item.ex.id) : undefined
  const told = !first || !holds || run.t >= 8 ? undefined : run.n === 0 ? 'Tap anywhere to pause' : run.n === 1 ? 'Swipe up: how to do it' : undefined
  // the other side: first only that and which one, while she comes out of the old one; then she lies the other way round, and with her comes what to do
  const turns = get && !!view.turns, turning = turns && !paused && !run.clear && run.t < Math.max(flips(filmOf(pictureOf(ex.id, bed)), item.ready), TURN)
  /** one thing at a time: what belongs together stands together, comes together, and is gone before the next comes */
  const block = asks ? undefined : waits && !paused ? 'waits' : paused ? 'paused' : out ? `out${run.n}` : view.lead !== undefined ? 'lead' : get ? `get${run.n}` : `hold${run.n}`
  const off = (time: number) => ({ opacity: 0, transition: { duration: time, ease: SOFT } }), on = { opacity: 1, transition: { duration: 0.28, delay: 0.1, ease: SOFT } }
  return (
    <div className="absolute inset-0" data-screen="play" data-ex={ex.id} data-phase={paused ? 'paused' : asks ? 'ask' : waits ? 'wait' : view.lead ? 'lead' : view.press ? 'press' : get ? 'ready' : 'work'} data-doing={view.doing} data-side={item.side} data-left={view.seconds} data-n={run.n}>
      {/* where it hurts is a page of its own: the words of the session make room for it */}
      <motion.div className="absolute inset-0" inert={hurting} initial={false} animate={{ opacity: hurting ? 0 : 1 }} transition={{ duration: hurting ? 0.12 : 0.28, delay: hurting ? 0 : 0.12, ease: SOFT }}>
      {/* the whole page is the largest button */}
      <button type="button" data-do="her" aria-label={paused ? 'Go on, large' : 'Pause'} className="absolute inset-0" inert={asks || (waits && !paused)} style={{ touchAction: 'pan-x pinch-zoom' }}
        onPointerDown={(e) => { from.current = { x: e.clientX, y: e.clientY }; went.current = false }} onPointerUp={(e) => { const f = from.current; from.current = undefined; if (f && f.y - e.clientY > 60 && Math.abs(e.clientX - f.x) < 70) { went.current = true; read() } }} onPointerCancel={() => { from.current = undefined }}
        onClick={() => { if (went.current) { went.current = false; return } if (paused) pl.goOn(); else pl.pause() }} />

      <AnimatePresence initial={false}>
        {ways && !paused && <motion.div key="ways" className="absolute flex justify-center" style={{ left: s.land ? s.fx : 0, right: 0, top: s.st + (s.land ? 6 : 58) }} {...fresh(0.2)}><Seg name="With" className="bg-fill2" all={ways.all.map((w): [Kit | 'none', string] => [w, KITS[w]])} on={ways.now} onPick={(w) => w !== ways.now && pl.way(ways.id, w)} /></motion.div>}
      </AnimatePresence>

      <div className="low pointer-events-none" style={{ height: u(390) }}>
        <AnimatePresence initial={false}>
          {block && (
            <motion.div key={block} className="stack" data-block={block.replace(/\d+$/, '')} {...fresh(turns ? 0.26 : holds ? 0.12 : 0.1)}>
              {waits && !paused ? <><h2 className="head">{view.head}</h2><p className="say">{view.line}</p>{view.note && <p className="say" data-len={view.note.length > 45 ? 'd' : 'c'} data-care>{view.note}</p>}</>
                : paused ? <Stopped pl={pl} solo={solo} lacks={lacks} few={few} onHurts={() => setHurting(true)} />
                  : out ? <><h2 className="head">{view.head}</h2><Say text={view.line} /></>
                    : view.lead !== undefined ? <Ready view={{ ...view, line: ex.how, feet: cueOf(ex.id), note: undefined, again: undefined, turns: false }} all={1} turning={false} />
                        : get ? <Ready view={view} all={item.ready} turning={turning} />
                          : <Hold view={view} />}
            </motion.div>
          )}
        </AnimatePresence>
        <motion.div className="keys pointer-events-auto" inert={(holds && !quick) || (waits && !paused) || asks} style={{ top: u(326), pointerEvents: (holds && !quick) || (waits && !paused) || asks ? 'none' : undefined }} initial={false} animate={holds || (waits && !paused) || asks ? off(0.12) : on}>
          <Round label="Back" data-do="back" onClick={pl.back}><Prev /></Round>
          {/* the same button as on the first page: what it does on the left, the seconds on the right. A number in it always means: it goes on by itself */}
          <Main data-do="main" className="go" right={paused || out ? undefined : view.lead ?? (get ? view.seconds : ' ')} onClick={() => { touch(); if (paused) pl.goOn(); else if (out) pl.next(); else if (!holds) pl.now() }}>{paused ? 'Go on' : out ? 'Next' : 'Starts in'}</Main>
          <Round label="Next" data-do="skip" onClick={pl.next}><Next /></Round>
        </motion.div>
        {/* the neck and the spine: nothing begins before somebody is there */}
        <AnimatePresence initial={false}>{waits && !paused && <motion.div key="helper" className="helper pointer-events-auto" style={{ top: u(324) }} {...fresh(0.1)}><Cap data-do="helper" onClick={pl.helperHere}>Yes</Cap><Cap data-do="easier" onClick={pl.easier}>Easier one</Cap></motion.div>}</AnimatePresence>
      </div>
      {/* where the buttons were */}
      <AnimatePresence>{told && <motion.p key="told" className="t22 pointer-events-none absolute text-center text-ink2" style={{ left: s.bx + 24, width: s.bw - 48, top: s.st + 9 }} {...fresh(0.7, 0.4)}>{told}</motion.p>}</AnimatePresence>
      <AnimatePresence>{pl.ask && <motion.div key="ask" className="absolute inset-0" data-ask={pl.ask.ex.id} {...fresh(0.16)}><Question bar {...pl.ask} onAnswer={pl.answer} /></motion.div>}</AnimatePresence>
      {/* above everything, also above a question: one can always leave, and always make it quiet */}
      <motion.div className="absolute flex items-center gap-3" inert={holds} style={{ left: s.bx + 24, right: s.W - s.bx - s.bw + 24, top: s.st + 1 }} initial={false} animate={holds ? off(0.4) : on}>
        <Round label={quiet ? 'Sound on' : 'Sound off'} data-do="sound" onClick={() => onQuiet(!quiet)}>{quiet ? <Mute /> : <Loud />}</Round>
        <span className="grid min-w-0 flex-1 items-center *:col-start-1 *:row-start-1">
          <AnimatePresence initial={false}>{paused && !solo
            ? <motion.span key="left" className="text-center font-medium text-ink2" data-minutes={pl.minutes} {...fresh(0.1)}>{pl.minutes} min left</motion.span>
            : <motion.span key="parts" {...fresh(0.1)}><Parts parts={pl.parts} sizes={pl.sizes} part={pl.part} inside={get ? 0 : run.t / item.seconds} n={pl.within} /></motion.span>}</AnimatePresence>
        </span>
        {!asks && !out && <Round label="How to do it" data-do="how" onClick={read}><Ask /></Round>}
        <Round label="Leave" data-do="end" onClick={pl.leave}><Close /></Round>
      </motion.div>
      </motion.div>
      <How ex={item.ex} side={item.side === 1 ? 'right' : 'left'} open={reads !== 'no'} onOpen={(yes) => { if (!yes) shut() }} />
      <AnimatePresence>
        {hurting && <Layer key="hurts"><Hurts onBack={() => setHurting(false)} onKneel={kneels(ex.id) ? () => { setHurting(false); pl.goOn(true) } : undefined}
          onPick={(x, sudden) => { if (!solo) return pl.hurts(x, sudden); setHurting(false); onHurts?.(x, sudden) }} onRested={(then) => { if (then === 'on') setHurting(false); pl.rested(then) }} /></Layer>}
      </AnimatePresence>
    </div>
  )
}

/** The one thing to do now: it is read from the mat, two metres away. A line ends where one would breathe: at a comma or a colon, but no word stands alone on the last one. */
const Say = ({ text, ...p }: { text: string } & HTMLAttributes<HTMLParagraphElement>) => <p aria-live="polite" className="say" data-len={text.length > 45 ? 'd' : text.length <= 40 ? undefined : 'c'} {...p}>{text.split(/(?<=[,:]) (?=\S+ )/).map((x, i) => <Fragment key={i}>{i > 0 && ' '}<span>{x}</span></Fragment>)}</p>

/** the sizes of what is read from the mat, from the largest down */
const LENS = ['a', 'b', 'c', 'd']
/** As large as it fits: on three lines at most, and with everything that belongs to it still in its place. */
function useFit(box: RefObject<HTMLElement | null>, key: string, over = 0) {
  const s = useSize(), [size, setSize] = useState({ s, key, n: 0 }), n = size.s === s && size.key === key ? size.n : 0
  useLayoutEffect(() => {
    const e = box.current!, say = e.querySelector('.say')!, all = e.closest('.stack')!, lines = say.getBoundingClientRect().height / parseFloat(getComputedStyle(say).lineHeight)
    if (n < LENS.length - 1 && (e.getBoundingClientRect().bottom - all.getBoundingClientRect().top > all.clientHeight + over || lines > 3.4)) setSize({ s, key, n: n + 1 })
  }, [box, n, s, key, over])
  return LENS[n]
}

/** Into the position: on which side, and what to do; that stays. What it is called one hears, and reads in the pause. What to watch out for comes a little later below it, and stays, too. */
function Ready({ view, all, turning }: { view: View; all: number; turning: boolean }) {
  const box = useRef<HTMLDivElement>(null), s = useSize(), size = useFit(box, `${view.line}${view.feet}${view.note}`)
  // on one line, as large as it goes; left and right in the same size: the longer one decides
  const width = view.side ? Math.max(...(view.ex.sides?.say ?? [view.side]).map((x) => wide(x, 700, -0.025))) : 1
  const warns = !!view.note && all - view.seconds >= Math.min(SAYS, all * 0.4), round = view.again?.startsWith('Round') ? view.again : undefined
  return (
    <div ref={box} className="flex w-full flex-none flex-col items-center">
      <h2 className="sr-only">{view.name}</h2>
      {view.side && <p className="head" style={{ fontSize: `min(${u(43)}, ${((s.bw - 48) / width).toFixed(1)}px)` }}>{view.side}</p>}
      {/* she comes out of the old side first: until then only that */}
      <div className="grid w-full justify-items-center *:col-start-1 *:row-start-1">
        <AnimatePresence initial={false}>{turning && <motion.p key="turn" className="say text-ink2" data-len="a" {...fresh(0, 0.3)}>Switch sides</motion.p>}</AnimatePresence>
        <motion.div aria-hidden={turning} initial={false} animate={{ opacity: turning ? 0 : 1 }} transition={{ duration: 0.4, delay: turning ? 0 : 0.15, ease: SOFT }}><Say text={view.line} data-len={size} /></motion.div>
      </div>
      {view.feet && <motion.p className="toes" data-feet={view.feet.startsWith('Point') ? 'point' : 'flex'} aria-hidden={turning} initial={false} animate={{ opacity: turning ? 0 : 1 }} transition={{ duration: 0.4, delay: turning ? 0 : 0.15, ease: SOFT }}>{view.feet.startsWith('Point') ? <Pointed /> : <Flexed />}{view.feet}</motion.p>}
      {round && !view.note && !view.feet && <p className="note">{round}</p>}
      {view.note && <motion.p className="mind" data-care={view.care || undefined} data-soon={!warns || undefined} aria-hidden={!warns} initial={{ opacity: 0 }} animate={{ opacity: warns ? 1 : 0 }} transition={{ duration: 0.4, ease: SOFT }}>{view.note}</motion.p>}
    </div>
  )
}
/** seconds until the warning comes */
const SAYS = 5
/** seconds "Switch sides" stands alone where there is no film of it */
const TURN = 1.6

/** The hold: only the seconds, as large as they go, and one sentence. While something is pressed the short count stands there, in orange, and the half circle is only that. */
function Hold({ view }: { view: View }) {
  const press = view.press !== undefined, hot = press ? { color: 'var(--acc)' } : undefined
  return (
    <>
      <div className="grid justify-items-center">
        <AnimatePresence initial={false}>
          <motion.div key={press ? 'press' : 'all'} role="timer" aria-live="off" className="num col-start-1 row-start-1" style={hot} initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1, transition: { duration: 0.5, ease: SOFT, opacity: { duration: 0.28, delay: 0.08 } } }} exit={{ opacity: 0, transition: { duration: 0.1 } }}>{press ? view.press : clock(view.seconds)}</motion.div>
        </AnimatePresence>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={view.line} {...fresh(0.05)}><Cue text={view.line} hot={press} more={view.more} /></motion.div>
      </AnimatePresence>
    </>
  )
}

/** The one thing to think of in a hold. */
function Cue({ text, hot, more }: { text: string; hot: boolean; more?: number }) {
  const box = useRef<HTMLDivElement>(null), size = useFit(box, text, 10)
  return <div ref={box}><Say text={text} data-len={size} style={hot ? { color: 'var(--acc)' } : undefined} />{more !== undefined && <p className="note tn">{more} more</p>}</div>
}

/** The clock stands: what to do, to read it in peace, and what one can say about this one. */
function Stopped({ pl, solo, lacks, few, onHurts }: { pl: Clock; solo?: boolean; lacks?: Need; few: boolean; onHurts: () => void }) {
  const { view, item } = pl
  return (
    <>
      <h2 className="name">{view.name}</h2>
      {view.side && !lacks && <p className="head">{view.side}</p>}
      <p className="say" data-len={lacks || item.ex.how.length > 45 ? 'd' : 'c'}>{item.ex.how}</p>
      <div className="answers pointer-events-auto">
        <Cap data-do="hurts" className="text-pain" onClick={onHurts}>It hurts</Cap>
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
    <div aria-hidden className={cn('flex min-w-0 flex-1', parts.length > 8 ? 'gap-[3px]' : 'gap-1')}>
      {parts.map((x, i) => (
        <span key={i} className={cn('relative block h-[3px] overflow-hidden rounded-full transition-colors duration-300', i === part ? 'bg-ink/45' : 'bg-ink/25')} style={{ flexGrow: sizes[i], flexBasis: 0 }}>
          <i className="absolute inset-0 origin-left rounded-full bg-ink" style={{ transform: `scaleX(${Math.min(x + (i === part ? inside / Math.max(n, 1) : 0), 1)})` }} />
        </span>
      ))}
    </div>
  )
}

/** At home some exercises can be done with the blocks or on the machine. */
function waysOf(state: State, base: Exercise, now: string) {
  const mine = state.kit.filter((k) => base.home?.[k])
  if (!mine.length) return undefined
  // the first hold of a middle split is on the floor on the machine's day, too: then the machine is what comes after it
  return base.id === now || mine.some((k) => base.home![k] === now || EX[now].home?.[k]) ? { id: base.id, all: [...mine, 'none'] as (Kit | 'none')[], now: kitOf(state, base.id) ?? ('none' as const) } : undefined
}
