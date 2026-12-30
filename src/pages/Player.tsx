import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode, type RefObject } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { cn } from 'cn'
import { roomOf, useLook } from '@/app/look'
import type { Flex } from '@/app/useFlex'
import { usePlayer, type Player as Clock } from '@/app/usePlayer'
import { NONE_WORDS } from '@/app/things'
import { doseOf, nameOf, rowsOf, small } from '@/app/words'
import type { Now } from '@/engine/session'
import { EX } from '@/engine/exercises'
import { signed, signOf, type Sign } from '@/engine/guide'
import { kneels } from '@/engine/hurt'
import { exerciseOf, kitOf } from '@/engine/plan'
import { photoDone, photoDue, photoHold, photoLater, POSES, photoSoon, type Pose } from '@/engine/photo'
import { comesOut } from '@/engine/run'
import type { Exercise, Kit, Need, Pain, Place, Spot, State } from '@/engine/types'
import { firstOf, keepPhoto, readAlbum } from '@/lib/album'
import { films, packed, sharpest, type Facing, type Reel, type Trouble } from '@/lib/camera'
import { dayKey } from '@/lib/day'
import { filmOf, loadTape } from '@/stage/film'
import { pressesOf } from '@/stage/moment'
import { flips } from '@/stage/score'
import { calm, rightIsFree } from '@/stage/stage'
import { Badge, Cap, Fact, Main, Pic, Round, Seg } from '@/ui/bits'
import { fresh, SOFT } from '@/ui/ease'
import { footOf, Frame, SetUp, type Eye } from '@/ui/Frame'
import { ToeSign } from '@/ui/ToeSign'
import { How } from '@/ui/How'
import { Ask, Camera, Close, Letters, Loud, Mute, Next, Pause, Plan, Play, Prev, Tick, Turn } from '@/ui/icons'
import { Panel } from '@/ui/Panel'
import { feetOf, pictureOf } from '@/ui/photos'
import { Replay, type Film } from '@/ui/Replay'
import { Seen, useSeen } from '@/ui/Page'
import { ahead, Stage } from '@/ui/Stage'
import { walks } from '@/ui/Steps'
import { useSize, type Size } from '@/ui/size'
import { touch } from '@/ui/touch'
import { Hurts } from './Hurts'
import { Display } from './Settings'

/* The session. She stands above, and below her what is read from the mat: the name, the one thing to do now, and the clock, which is the largest thing on the page.
   The colour in it is the time that is left. While something is pressed it turns black. A tap anywhere on her stops everything, and what one can say about this stretch comes up from below.
   What is read always stands at the same height and never moves. */

interface Props {
  start: Now
  flex: Flex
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
  onHurts?: (spot: Spot, kind: Pain) => void
}

const KITS: Record<Kit | 'none', string> = { machine: 'Machine', none: 'Floor' }
const nothing = () => {}
/** From a minute on in minutes, below that plain seconds. */
const clock = (left: number) => (left >= 60 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : `${left}`)
/** what lies over the clock while it stands */
type Sheet = 'list' | 'display'

export function Player({ start, flex, place, first, solo, quiet, onQuiet, keep, onOver, onLeave, onHurts }: Props) {
  /** a photo in the last hold of the split. set: the phone is being put up, and the clock stands. on: it runs, and the photo takes itself */
  const [cam, setCam] = useState<'off' | 'set' | 'on'>('off')
  /** the last seconds of this split, seen once right after it: the clock stands as long */
  const [film, setFilm] = useState<Film>()
  /** how it is done, read in peace: the clock stands as long, and goes on by itself if it ran before */
  const [reads, setReads] = useState<'no' | 'ran' | 'stood'>('no'), [sheet, setSheet] = useState<Sheet>()
  const s = useSize(), bed = place === 'bed', pl = usePlayer({ start, bed, keep: solo ? nothing : keep, onOver, onLeave, late: flex.late, awake: cam === 'set' || !!film || reads !== 'no' || !!sheet })
  const { run, item, view, paused } = pl, { ex } = view, [hurting, setHurting] = useState(false), slot = useRef<HTMLDivElement>(null), seen = useSeen()
  const look = useLook(), room = roomOf(look), linen = bed || !!flex.state.linen, shown = flex.state.view ?? 'usual'
  const read = () => { if ((asks && !paused) || hurting || out || film) return; touch(); setReads(paused ? 'stood' : 'ran'); if (!paused) pl.pause() }
  const shut = () => { const ran = reads === 'ran'; setReads('no'); if (ran && paused) pl.goOn() }
  const opens = (x: Sheet) => { touch(); if (!paused) pl.pause(); setSheet(x) }
  // a finger that goes up anywhere on her brings it, too
  const from = useRef<{ x: number; y: number } | undefined>(undefined), went = useRef(false)
  const out = view.doing === 'out', get = view.doing === 'get' || out, asks = !!pl.ask, waits = !!view.waits
  /** she holds */
  const holds = !get && !paused && !asks && view.lead === undefined
  const shot = useShots(pl, cam, setCam, setFilm, { solo: solo || bed || start.live.plan.short, get, holds, free: !paused && !asks && !waits && !out }), sets = cam === 'set', aside = hurting || sets || !!film
  const alone = !!film || (!!shot.pose && cam !== 'off')
  /** the sign for her feet has its own room: never on the very foot it is about */
  const corner = useCallback((id: string, mirror: boolean) => { const k = Math.max(s.k, 0.82); return signed(id) ? { w: 156 * k, h: 66 * k + 12, right: rightIsFree(id, mirror) } : undefined }, [s.k])
  const scene = useMemo(() => (alone ? {} : pl.ask ? { id: pictureOf(pl.ask.ex.id, bed), bed: linen, sign: corner } : { run: pl.moment, bed: linen, sign: corner }), [alone, pl.ask?.ex.id, pl.moment, bed, linen, corner]) // eslint-disable-line react-hooks/exhaustive-deps

  // the next ones are there before they are called
  const next = run.items[run.n + 1], near = [item.ex, next?.ex, ...pl.later.slice(0, 2).map((id) => ({ id }))].flatMap((e) => (e ? [pictureOf(e.id, bed)] : []))
  const feet = item.feet && feetOf(ex, bed), wanted = [feet, ...near].filter(Boolean).join(' ')
  useEffect(() => { ahead(wanted.split(' ')) }, [wanted])
  const tape = !get && view.seconds <= 12 && next ? pictureOf(next.ex.id, bed) : ''
  useEffect(() => { if (tape && filmOf(tape)) void loadTape(tape).catch(() => {}) }, [tape])
  // something new can be felt, too, where the phone knows how
  useEffect(() => { if (pl.beat) touch() }, [pl.beat])

  const lacks = !solo && ex.need ? ex.need : undefined
  const ways = !solo && cam === 'off' && place === 'home' && view.doing === 'get' && !view.again && !paused ? waysOf(start.state, exerciseOf(start.state, item.track), item.ex.id) : undefined
  const told = !first || !holds || run.t >= 8 ? undefined : run.n === 0 ? 'Tap anywhere to pause' : run.n === 1 ? 'Swipe up: how to do it' : undefined
  // the other side: first only that, while she comes out of the old one; then she lies the other way round, and with her comes what to do
  const turning = get && !!view.turns && !paused && !run.clear && run.t < Math.max(flips(filmOf(pictureOf(ex.id, bed)), item.ready), TURN)
  const { clock: now } = pl, beats = useCallback(() => now().t, [now])
  const phase = paused ? 'paused' : asks ? 'ask' : waits ? 'wait' : view.lead ? 'lead' : view.press ? 'press' : get ? 'ready' : 'work'
  const lead = view.lead !== undefined && !paused, line = turning ? 'Switch sides' : lead ? ex.how : view.line
  // the feet: while one gets into it, and as long as one is there. Where they move in the pace of the clock the sign moves with them
  const moves = view.doing === 'feet' && item.feet ? { tempo: item.feet.tempo, stay: item.feet.stay, from: 0 } : ex.id === 'airpoint' && !get ? { tempo: ex.tempo!, stay: ex.stay ?? 0, from: 0 } : undefined
  const sign: Sign | undefined = moves ? (view.doing === 'feet' ? { is: 'point', say: 'Point, let go' } : signOf(ex.id, true)) : signOf(ex.id, !get)
  // one line for each stretch: which one, of how many; and which go of this one
  const go = Math.round((pl.parts[pl.part] ?? 0) * pl.within) + 1, tiles = shown === 'usual' && cam === 'off' && !s.land && !asks
  const note = !paused && !asks && !turning && !lead ? view.note : undefined, points = !!sign && !turning && !paused && !asks && !out, hint = shot.said ?? told ?? (get && view.again && !/^(Round|Switch)/.test(view.again) && !paused ? view.again : undefined)
  const low = paused ? 'paused' : asks ? 'ask' : 'words'
  return (
    <div className="training absolute inset-0 overflow-hidden" data-screen="play" data-theme={room.dark ? 'dark' : 'light'} data-room={room.wall} data-view={shown} data-tiles={tiles || undefined} data-ex={ex.id} data-phase={phase} data-doing={view.doing} data-side={item.side} data-left={view.seconds} data-n={run.n}>
      <Seen value={seen && !(reads !== 'no' && walks(ex.id))}><Stage scene={scene} place={slot} training className="her" /></Seen>
      {shot.frame && <Frame {...shot.frame} hidden={hurting || asks || !!film} size={s} />}
      <div className="absolute inset-0" inert={aside} style={{ opacity: sets || film ? 0 : 1, transition: 'opacity 0.16s' }}>
        {/* the whole page is the largest button */}
        <button type="button" data-do="her" aria-label={paused ? 'Go on' : 'Pause'} className="absolute inset-0 w-full" inert={asks || (waits && !paused)} style={{ touchAction: 'pan-x pinch-zoom' }}
          onPointerDown={(e) => { from.current = { x: e.clientX, y: e.clientY }; went.current = false }} onPointerUp={(e) => { const f = from.current; from.current = undefined; if (f && f.y - e.clientY > 60 && Math.abs(e.clientX - f.x) < 70) { went.current = true; read() } }} onPointerCancel={() => { from.current = undefined }}
          onClick={() => { if (went.current) { went.current = false; return } if (paused) pl.goOn(); else pl.pause() }} />
        <div className="col">
          <header className="bar-top">
            <Round label="Leave" data-do="end" className="-ml-[11px]" onClick={pl.leave}><Close /></Round>
            <p className="t-strong tn min-w-0 flex-1 truncate text-center">{solo ? 'One stretch' : tiles || asks ? <>{nameOf(start.live.plan.session, run.items)}<span className="font-medium text-muted" data-minutes={pl.minutes}>, {pl.minutes} min left</span></> : <>Stretch {pl.part + 1} of {pl.parts.length}{shown === 'usual' && s.land && s.W >= 640 && !paused && <span className="font-medium text-muted">, {pl.minutes} min left</span>}</>}</p>
            <Round label={quiet ? 'Sound on' : 'Sound off'} data-do="sound" className="-mr-[11px]" onClick={() => onQuiet(!quiet)}>{quiet ? <Mute /> : <Loud />}</Round>
          </header>
          {tiles && (
            <div className="tiles">
              <button type="button" data-do="list" aria-label={`Stretch ${pl.part + 1} of ${pl.parts.length}. Session plan`} className="press tile inverse" onClick={() => opens('list')} disabled={solo}><Count k={pl.part + 1} n={pl.parts.length} what="Stretch" /><Whole parts={pl.parts} sizes={pl.sizes} now={pl.part} /></button>
              <div className="tile" data-go={go}><Count k={go} n={pl.within} what={item.side === undefined ? 'Round' : pl.within === 2 ? 'Side' : 'Hold'} /><span aria-hidden className="goes">{Array.from({ length: pl.within }, (_, i) => <i key={i} data-is={i < go - 1 ? 'ok' : i === go - 1 ? 'now' : undefined} />)}</span></div>
            </div>
          )}
          <div className="tops" data-full={!!note || !!ways || !!hint || (points && (shot.offer || shot.films)) || undefined}><AnimatePresence initial={false}>
            {note && <motion.p key="note" role="status" data-note data-care={view.care || undefined} className="hint t-strong bg-warn-bg! text-warn" {...rises}>{note}</motion.p>}
            {ways && <motion.div key="ways" className="w-full" {...rises}><Seg name="With" all={ways.all.map((w): [Kit | 'none', string] => [w, KITS[w]])} on={ways.now} onPick={(w) => w !== ways.now && pl.way(ways.id, w)} /></motion.div>}
            {shot.offer && <motion.button key="photo" type="button" data-do="photo" className="press chip" onClick={shot.begin} {...rises}><Camera />Take a photo</motion.button>}
            {shot.films && <motion.button key="film" type="button" data-do="film" className="press chip" onClick={shot.roll} {...rises}><Camera />Watch yourself</motion.button>}
            {hint && <motion.p key="said" role="status" className="hint t-strong" {...rises}>{hint}</motion.p>}
          </AnimatePresence></div>
          {/* the room that is hers */}
          <div ref={slot} className="slot"><AnimatePresence>{points && <motion.div key={`${ex.id} ${item.side}`} className="signs" data-right={rightIsFree(pictureOf(ex.id, bed), view.mirror) || undefined} {...fresh(0.2)}><ToeSign sign={sign!} pace={moves} clock={beats} /></motion.div>}</AnimatePresence></div>
          {low === 'paused' ? <Stopped s={s} pl={pl} solo={solo} left={!tiles} lacks={lacks} onHurts={() => setHurting(true)} onRead={read} onOpen={opens} />
            : low === 'ask' && pl.ask ? (
              <motion.section key="ask" data-ask={pl.ask.ex.id} className="lower" {...comes}>
                {pl.ask.head && <p className="t-label mb-1 text-muted">{pl.ask.head}</p>}<h2 className="t-title">{pl.ask.text}</h2>
                <div className="mt-4 grid grid-cols-2 gap-2"><Main data-do="yes" onClick={() => pl.answer(true)}>{pl.ask.yes}</Main><Main quiet data-do="no" onClick={() => pl.answer(false)}>{pl.ask.no}</Main></div>
              </motion.section>
            ) : (
              <motion.section key="words" className="lower" {...comes}>
                <h2 className="which"><span>{view.name}</span>{(view.side ?? (view.again?.startsWith('Round') ? view.again : undefined)) && !out && <span className="side">{view.side ?? view.again}</span>}</h2>
                <Cue text={line} />
                {waits ? <div className="clock gap-2 bg-transparent! p-0!" data-helper><button type="button" data-do="helper" className="press primary h-full" onClick={pl.helperHere}>Yes</button><button type="button" data-do="easier" className="press primary soft h-full" onClick={pl.easier}>Easier one</button></div>
                  : <Time pl={pl} is={out ? 'out' : lead ? 'lead' : get ? 'ready' : 'hold'} />}
                <nav aria-label="Session" className="keys links">
                  <button type="button" data-do="back" className="press" onClick={pl.back}><Prev />Back</button>
                  <button type="button" data-do="how" className="press" onClick={read} disabled={out}><Ask />How to do it</button>
                  <button type="button" data-do="skip" className="press" onClick={pl.next}>Next<Next /></button>
                </nav>
              </motion.section>
            )}
        </div>
      </div>
      <AnimatePresence>{sets && <motion.div key="set" className="absolute inset-0" data-photo={shot.trouble ? 'trouble' : 'set'} {...fresh(0.12)}>
        <SetUp pose={shot.pose!} trouble={shot.trouble} first={shot.what === 'photo' && !shot.ghost}>{!shot.trouble && (shot.what === 'film' ? 'It films your last ten seconds, shows them once and keeps nothing.' : 'The photo takes itself in the last seconds of this hold.')}</SetUp>
        <div className="absolute" style={footOf(s)}>{shot.trouble ? <Main data-do="without" onClick={shot.without}>Go on without</Main> : <Main data-do="shoot" disabled={!shot.ready} right={`${Math.max(PUT, item.ready)} s`} onClick={shot.go}>Hold begins in</Main>}</div>
        <div className="at-top"><Round label={shot.what === 'film' ? 'No film' : 'No photo'} data-do="photo-shut" className="-ml-[11px]" onClick={shot.without}><Close /></Round>{!shot.trouble && <Round label="Other camera" data-do="turn" className="-mr-[11px]" onClick={shot.turn}><Turn /></Round>}</div>
      </motion.div>}</AnimatePresence>
      <AnimatePresence>{film && <Replay key="film" film={film} onOver={shot.seen} />}</AnimatePresence>
      <How ex={item.ex} side={item.side === 1 ? 'right' : 'left'} open={reads !== 'no'} onOpen={(yes) => { if (!yes) shut() }} />
      <Panel name="list" title="Session plan" about="What was done, what is now, and what comes" open={sheet === 'list'} onOpen={(yes) => { if (!yes) setSheet(undefined) }}><List pl={pl} bed={bed} /></Panel>
      <Panel name="display" title="Display" about="How the training page looks" open={sheet === 'display'} onOpen={(yes) => { if (!yes) setSheet(undefined) }}><Display flex={flex} /></Panel>
      <AnimatePresence>
        {hurting && <motion.div key="hurts" className="absolute inset-0 z-30" initial={{ transform: calm ? 'translateY(0%)' : 'translateY(100%)', opacity: calm ? 0 : 1 }} animate={{ transform: 'translateY(0%)', opacity: 1 }} exit={{ transform: calm ? 'translateY(0%)' : 'translateY(100%)', opacity: calm ? 0 : 1 }} transition={{ duration: 0.3, ease: SOFT }}><Hurts onBack={() => setHurting(false)} onKneel={kneels(ex.id) ? () => { setHurting(false); pl.goOn(true) } : undefined}
          onPick={(x, kind) => { if (!solo) return pl.hurts(x, kind); setHurting(false); onHurts?.(x, kind) }} onRested={(then) => { if (then === 'on') setHurting(false); pl.rested(then) }} /></motion.div>}
      </AnimatePresence>
    </div>
  )
}

/** seconds "Switch sides" stands alone where there is no film of it */
const TURN = 1.6
const comes = { initial: { opacity: 0, transform: calm ? 'translateY(0px)' : 'translateY(14px)' }, animate: { opacity: 1, transform: 'translateY(0px)' }, transition: { duration: 0.24, ease: SOFT } }
const rises = { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.24, delay: 0.1, ease: SOFT } }, exit: { opacity: 0, transition: { duration: 0.1 } } }

/** What is counted: "Stretch 2 of 10" */
const Count = ({ k, n, what }: { k: number; n: number; what: string }) => <span className="count tn">{n === 1 ? <><b>1</b> {small(what)}</> : <>{what} <b>{k}</b> <i>of {n}</i></>}</span>
/** How far the session is: one piece for every stretch, as long as it takes. */
const Whole = ({ parts, sizes, now }: { parts: number[]; sizes: number[]; now: number }) => <span aria-hidden className="whole">{parts.map((x, i) => <i key={i} data-is={i === now ? 'now' : undefined} style={{ flexGrow: sizes[i] }}><b style={{ transform: `scaleX(${x})` }} /></i>)}</span>

// ── the clock ────────────────────────────────────────────────────────────────

/** The clock, and the one button in it. The colour goes out of it from the right to the left: two layers that slide against each other, which the phone does by itself, without drawing anything anew. */
function Time({ pl, is }: { pl: Clock; is: 'out' | 'ready' | 'lead' | 'hold' }) {
  const { view, run, item } = pl, press = is === 'hold' && view.press !== undefined, hold = is === 'hold', sum = hold && !press ? item.seconds : 1
  const says = is === 'out' ? undefined : is === 'lead' ? view.lead! : view.press ?? view.seconds
  const face = <><span className="digits" data-long={(typeof says === 'number' && says >= 600) || undefined} data-wide={(typeof says === 'number' && says >= 60) || undefined}>{typeof says === 'number' && clock(says)}</span>{press ? <span className="more">Press</span> : view.more !== undefined && hold && <span className="more" data-more={view.more}>{view.more} more<span>{view.more > 1 ? 'presses' : 'press'}</span></span>}</>
  const main = is === 'out' ? { name: 'Next', go: pl.next, sign: <Next /> } : hold ? { name: 'Pause', go: pl.pause, sign: <Pause /> } : { name: 'Start now', go: pl.now, sign: <Play /> }
  // the button turns by itself when the time is up. A finger that was on its way means the one before: it runs already, or it should stop
  const turned = useRef({ name: main.name, was: '', at: -1e9 })
  useLayoutEffect(() => { if (turned.current.name !== main.name) turned.current = { name: main.name, was: turned.current.name, at: performance.now() } }, [main.name])
  const tap = (e: MouseEvent) => { const { was, at } = turned.current; touch(); if (e.detail === 0 || e.timeStamp - at > 500) main.go(); else if (was === 'Pause') pl.pause() }
  return (
    <div className="clock" data-is={is} data-press={press || undefined} role="timer" aria-live="off">
      {hold ? <><span className="face">{face}</span><Drain pl={pl} key={`${run.n}${press ? `p${pressesOf(item).findIndex(([, z]) => run.t < z)}` : ''}`} press={press} all={sum}>{!press && <span className="face">{face}</span>}</Drain></>
        : <span className="face"><span className="starts">{is === 'out' ? <>Come out<small>{`Next: ${pl.run.items[run.n].ex.name}`}</small></> : is === 'lead' ? 'Goes on in' : 'Starts in'}</span>{is !== 'out' && face}</span>}
      <button type="button" data-do={hold ? 'pause' : 'main'} aria-label={main.name} className="press square" onClick={tap}>{main.sign}</button>
    </div>
  )
}

/** The time that is left, as colour. */
function Drain({ pl, press, all, children }: { pl: Clock; press: boolean; all: number; children: ReactNode }) {
  const box = useRef<HTMLSpanElement>(null), inner = useRef<HTMLSpanElement>(null), { clock: now, paused, view } = pl, { items, n } = pl.run
  useLayoutEffect(() => {
    const at = () => { const r = now(), t = r.n === n ? r.t : 0; if (!press) return { rest: Math.max(all - t, 0), of: all }; const p = pressesOf(items[n]).find(([a, z]) => t >= a - 0.2 && t < z); return p ? { rest: p[1] - t, of: p[1] - p[0] } : { rest: view.press ?? 0, of: view.press ?? 1 } }
    let moves: Animation[] = []
    const run = () => {
      moves.forEach((m) => m.cancel())
      const { rest, of } = at(), gone = Math.min(Math.max(1 - rest / of, 0), 1) * 100, go = (e: HTMLElement | null, a: number, b: number) => e?.animate([{ transform: `translateX(${a}%)` }, { transform: `translateX(${b}%)` }], { duration: Math.max((rest * 1000) / speed(), 1), easing: 'linear', fill: 'both', id: 'drain' })
      moves = [go(box.current, -gone, -100), go(inner.current, gone, 100)].filter((x) => !!x)
      if (paused) moves.forEach((m) => m.pause())
    }
    run()
    // the clock of the session decides: where the phone was busy for a moment the colour goes back to it
    const t = setInterval(() => { const { rest, of } = at(), m = moves[0]; if (m && !paused && Math.abs(Number(m.currentTime) / 1000 * speed() + rest - (Number(m.effect?.getTiming().duration) / 1000) * speed()) > Math.max(of * 0.01, 0.25)) run() }, 1000)
    return () => { clearInterval(t); moves.forEach((m) => m.cancel()) }
  }, [now, items, n, press, all, paused]) // eslint-disable-line react-hooks/exhaustive-deps
  return <span ref={box} aria-hidden className="drain"><span ref={inner} className="drain-in">{children}</span></span>
}
/** Only while developing the clock can run faster. */
const speed = () => (import.meta.env.DEV ? ((window as { flex?: { clock?: { speed: number } } }).flex?.clock?.speed ?? 1) || 0.0001 : 1)

// ── the words ────────────────────────────────────────────────────────────────

/** the sizes of what is read from the mat, from the largest down */
const LENS = ['a', 'b', 'c', 'd', 'e']
/** As large as it fits into the room that is kept for it. */
function useFit(box: RefObject<HTMLElement | null>, key: string) {
  const s = useSize(), [size, setSize] = useState({ s, key, n: 0 }), n = size.s === s && size.key === key ? size.n : 0
  useLayoutEffect(() => { const e = box.current!, p = e.firstElementChild as HTMLElement; if (n < LENS.length - 1 && (p.offsetHeight > e.clientHeight + 1 || p.scrollWidth > e.clientWidth + 1)) setSize({ s, key, n: n + 1 }) }, [box, n, s, key])
  return LENS[n]
}
/** Where a line may end: where one would breathe, at a comma or a colon. A word alone gets no line of its own. */
const linesOf = (text: string) => text.replace(/([,:]) (?=\S+ )/g, '$1\n').split('\n').reduce<string[]>((all, x) => { if (all.length && !all.at(-1)!.includes(' ')) all[all.length - 1] += ` ${x}`; else all.push(x); return all }, [])
/** The one thing to do now. */
function Cue({ text }: { text: string }) {
  const box = useRef<HTMLDivElement>(null), size = useFit(box, text)
  return <div ref={box} className="cue-room"><motion.p key={text} aria-live="polite" className="cue" data-len={size} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.24, ease: SOFT }}>{linesOf(text).map((x, i) => <Fragment key={i}>{i > 0 && ' '}<span>{x}</span></Fragment>)}</motion.p></div>
}

// ── the clock stands ─────────────────────────────────────────────────────────

/** What to do, to read it in peace, and what one can say about this one. */
function Stopped({ s, pl, solo, left, lacks, onHurts, onRead, onOpen }: { s: Size; pl: Clock; solo?: boolean; /** how long it still takes does not stand at the top */ left?: boolean; lacks?: Need; onHurts: () => void; onRead: () => void; onOpen: (x: Sheet) => void }) {
  const { view, item, run } = pl
  return (
    <motion.section key="paused" data-block="paused" className="lower stopped" {...comes}>
      <p className="t-label tn flex justify-between gap-3 text-muted"><span>Paused{run.phase === 'work' && `, ${clock(view.seconds)}${view.seconds < 60 ? ' s' : ''} ${s.land && s.W < 800 ? '' : 'of this hold '}left`}</span>{!solo && left && <span className="flex-none" data-minutes={pl.minutes}>{pl.minutes} min left</span>}</p>
      <h2 className="t-title">{view.name}</h2>
      <p className="mt-1 text-pretty">{view.side && !lacks && <b className="font-semibold">{view.side}. </b>}{item.ex.how}</p>
      <div className="keys mt-3 grid grid-cols-[56px_1fr_56px] gap-2">
        <button type="button" aria-label="Back" data-do="back" className="press primary soft px-0! text-[22px]!" onClick={pl.back}><Prev /></button>
        <Main data-do="main" onClick={() => { touch(); pl.goOn() }}><span className="text-[17px]"><Play /></span>Go on</Main>
        <button type="button" aria-label="Next" data-do="skip" className="press primary soft px-0! text-[22px]!" onClick={pl.next}><Next /></button>
      </div>
      <div className="mt-2 grid grid-cols-6 gap-2">
        <Cap danger data-do="hurts" className={solo ? 'col-span-6' : pl.harder ? 'col-span-2' : 'col-span-3'} onClick={onHurts}>It hurts</Cap>
        {!solo && <Cap data-do="easier" className={pl.harder ? 'col-span-2' : 'col-span-3'} onClick={pl.easier}>Too hard</Cap>}
        {pl.harder && !solo && <Cap data-do="harder" className="col-span-2" onClick={pl.harder}>Too easy</Cap>}
        {lacks && <Cap data-do="nothere" className={pl.shorter || pl.longer ? 'col-span-3' : 'col-span-6'} onClick={() => pl.notHere(lacks)}>{NONE_WORDS[lacks]}</Cap>}
        {pl.shorter ? <Cap data-do="shorter" className={lacks ? 'col-span-3' : 'col-span-6'} onClick={() => { touch(); pl.shorter!.go() }}><span className="tn">Finish in {pl.shorter.minutes} min</span></Cap> : pl.longer && <Cap data-do="longer" className={lacks ? 'col-span-3' : 'col-span-6'} onClick={pl.longer}>Undo: all of it</Cap>}
      </div>
      <div className="links mt-1">
        <button type="button" data-do="how" className="press" onClick={onRead}><Ask />How to do it</button>
        {!solo && <button type="button" data-do="list" aria-label="Session plan" className="press" onClick={() => onOpen('list')}><Plan />Plan</button>}
        <button type="button" data-do="display" className="press" onClick={() => onOpen('display')}><Letters />Display</button>
      </div>
    </motion.section>
  )
}

/** The whole session: what is done, where one is, what comes. */
function List({ pl, bed }: { pl: Clock; bed: boolean }) {
  const rows = useMemo(() => rowsOf(pl.run.items), [pl.run.items])
  return <ol className="pb-2">{rows.map((r, i) => { const is = i < pl.part ? 'ok' : i === pl.part ? 'now' : 'far'; return <li key={r.key} data-row={r.ex.id} data-is={is} aria-current={is === 'now' ? 'step' : undefined} className={cn('border-t border-line first:border-0', is === 'now' && '-mx-3 rounded-[16px] border-0! bg-tint px-3')}><Fact pic={<Pic id={pictureOf(r.ex.id, bed)} className={cn('h-[52px] w-[76px]', is === 'now' && 'bg-canvas!')} />} title={r.ex.name} sub={is === 'now' ? `Now, ${doseOf(r)}` : is === 'ok' ? 'Done' : doseOf(r)} right={is === 'ok' ? <Badge tone="accent" className="size-7! rounded-[9px]! text-[15px]!"><Tick /></Badge> : undefined} /></li> })}</ol>
}

/** Seconds from the phone back into the split. */
const PUT = 30
/** Seconds before the end of a hold in which the pictures are taken: then one is as low as it goes, and still in it. */
const FROM = 6, TO = 2
/** So many seconds are filmed. */
const FILM = 10
/** Seconds to sit up, where nothing is said about it. */
const SIT = 3

/** The photo of a split: offered on the way into its last hold, taken near the end of it. It costs no second of the session.
    When none is due the camera can film the last seconds of it instead: one sees them once, and they are gone. */
function useShots(pl: Clock, cam: 'off' | 'set' | 'on', setCam: (x: 'off' | 'set' | 'on') => void, setFilm: (x?: Film) => void, { solo, get, holds, free }: { solo: boolean; get: boolean; holds: boolean; free: boolean }) {
  const { run, view } = pl, [day] = useState(() => dayKey()), pose = solo ? undefined : photoHold(run.items, run.n), goal = pose && (POSES[pose].goal as 'front' | 'middle')
  const [facing, setFacing] = useState<Facing>('user'), [ready, setReady] = useState(false), [trouble, setTrouble] = useState<Trouble>(), [said, setSaid] = useState<string>(), [what, setWhat] = useState<'photo' | 'film'>('photo')
  const eye = useRef<Eye>(null), best = useRef<{ n: number; pose: Pose; c: HTMLCanvasElement } | undefined>(undefined)
  const due = !!goal && cam === 'off' && photoDue(pl.state, goal, day), offer = due && get && free, last = run.n + 1 >= run.items.length
  useEffect(() => { if (due) void readAlbum() }, [due])
  // nobody tapped on it, and this was the last one: next week again
  const missed = due && holds && !photoLater(run.items, run.n) ? goal : undefined, { note } = pl, notes = useRef(note)
  useEffect(() => { notes.current = note })
  useEffect(() => { if (missed) notes.current((x) => (x.photo?.[missed] === 'now' ? x : photoSoon(x, missed, day))) }, [missed, day])
  // the phone was put away: the camera is off, and is not switched on again by itself
  useEffect(() => { if (cam === 'off') return; const hide = () => { if (document.visibilityState === 'hidden') setCam('off') }; document.addEventListener('visibilitychange', hide); return () => document.removeEventListener('visibilitychange', hide) }, [cam, setCam])

  // the last photo is taken: the camera is not left on for the rest of the session
  useEffect(() => { if (cam === 'on' && !pose) setCam('off') }, [cam, pose, setCam])

  const n = run.n, sees = cam === 'on' && what === 'photo' && holds && view.seconds <= FROM && view.seconds >= TO ? view.seconds : 0
  useEffect(() => {
    const c = sees && pose ? eye.current?.shot() : undefined
    // of a few pictures the one that is not blurred; the later one when they are alike
    if (c && pose) best.current = { n, pose, c: best.current?.n === n ? sharpest([c, best.current.c]) : c }
  }, [sees, pose, n])
  useEffect(() => {
    const b = best.current
    // in the very last hold of a session there is no moment after it
    if (!b || (b.n === n && !get && !(last && holds && view.seconds < TO))) return
    best.current = undefined
    const tell = (x: string) => { setSaid(x); setTimeout(() => setSaid(undefined), 3500) }
    void packed(b.c).then(({ data, thumb }) => keepPhoto({ pose: b.pose, d: day, t: Date.now(), thumb }, data)).then(() => { /* one leg is half of it: whoever stops there is asked again */ if (b.pose !== 'frontleft') notes.current((x) => photoDone(x, POSES[b.pose].goal, day)); tell('Photo saved') }, () => tell('Photo not saved. Storage full?'))
  }, [n, get, day, last, holds, view.seconds])

  // the film: it runs in the last seconds, and stops with the hold. Whoever stops the clock in it gets none of that part
  const roll = useRef<{ n: number; film: Film; reel: Reel; done?: Promise<Blob | undefined> } | undefined>(undefined), url = useRef<string>(undefined), { ex } = run.items[n], { side } = run.items[n], calls = useRef({ pause: pl.pause, on: pl.goOn })
  useEffect(() => { calls.current = { pause: pl.pause, on: pl.goOn } })
  /** the film one waits for or sees: put away before it was there, it does not come any more */
  const shows = useRef<unknown>(undefined)
  const gone = () => { shows.current = undefined; if (url.current) URL.revokeObjectURL(url.current); url.current = undefined }
  useEffect(() => gone, [])
  // one gets out of the split first, and hears how; only then there is something to see
  const out = get && run.t >= (comesOut(run.items, n) ? 0 : SIT)
  const rolls = cam === 'on' && what === 'film' && holds && !!pose && view.seconds <= FILM, quits = cam === 'off' || pl.paused
  useEffect(() => {
    const r = roll.current
    if (r && r.n === n && quits) { roll.current = undefined; void r.reel.stop() } else if (rolls && !r) { const reel = eye.current?.film(); if (reel) roll.current = { n, film: { ex, side, facing }, reel } }
  }, [rolls, quits, n, ex, side, facing])
  useEffect(() => {
    const r = roll.current
    if (!r || (r.n === n && !get)) return
    r.done ??= r.reel.stop()
    // whoever goes straight into the next hold does not want to see it now
    if (holds) roll.current = undefined
    if (!out) return
    roll.current = undefined
    calls.current.pause()
    setFilm(r.film)
    shows.current = r
    void r.done.then((b) => { if (shows.current !== r) return; if (b) { gone(); url.current = URL.createObjectURL(b); setFilm({ ...r.film, url: url.current }) } else { setFilm(undefined); calls.current.on(true) } })
  }, [n, get, holds, out, setFilm])

  const ghost = pose && cam !== 'off' && what === 'photo' ? firstOf(pose) : undefined, open = (x: 'photo' | 'film') => { touch(); pl.pause(); setWhat(x); setTrouble(undefined); setReady(false); setCam('set') }
  return {
    pose, offer, said, trouble, ready, ghost, what,
    films: !!pose && !due && !last && cam === 'off' && get && free && films(),
    frame: pose && cam !== 'off' && !trouble ? { facing, eye, ghost: cam === 'set' ? ghost : undefined, onReady: () => setReady(true), onTrouble: (t: Trouble) => { if (cam === 'set') setTrouble(t); else setCam('off') } } : undefined,
    begin: () => open('photo'),
    roll: () => open('film'),
    /** it was seen: a little time to get back into position */
    seen: () => { gone(); setFilm(undefined); pl.goOn(true) },
    turn: () => { setReady(false); setFacing(facing === 'user' ? 'environment' : 'user') },
    go: () => { touch(); setCam('on'); pl.shoot(PUT) },
    without: () => { if (trouble && goal && what === 'photo') note((x) => photoSoon(x, goal, day)); setCam('off'); setTrouble(undefined); pl.goOn(true) },
  }
}

/** At home some exercises can be done on the machine. */
function waysOf(state: State, base: Exercise, now: string) {
  const mine = state.kit.filter((k) => base.home?.[k])
  if (!mine.length) return undefined
  // the first hold of a middle split is on the floor on the machine's day, too: then the machine is what comes after it
  return base.id === now || mine.some((k) => base.home![k] === now || EX[now].home?.[k]) ? { id: base.id, all: [...mine, 'none'] as (Kit | 'none')[], now: kitOf(state, base.id) ?? ('none' as const) } : undefined
}
