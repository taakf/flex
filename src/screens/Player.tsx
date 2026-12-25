import { useEffect, useRef, useState } from 'react'
import { animate, AnimatePresence, motion } from 'motion/react'
import type { Now } from '@/engine/session'
import type { Kit, Place, SoundMode } from '@/engine/types'
import { exerciseOf } from '@/engine/plan'
import { beatNow, type Run } from '@/engine/run'
import { whatFor } from '@/engine/view'
import { feetOf, loadFigure, metaOf, pictureOf } from '@/stage/figure'
import { arrows, spot, type Joint } from '@/stage/marks'
import type { StageMode } from '@/stage/Stage'
import { usePlayer } from '@/app/usePlayer'
import { fit, lift, on, put, rise, useGeo, widthOf, type Geo, type Placed } from '@/look/geo'
import { easeOut, fresh, SETTLE, TURN } from '@/look/ease'
import { AWAY, useLayers } from '@/look/Ground'
import { useHero } from '@/look/Hero'
import { goTop, Num } from '@/look/Num'
import { Broken, titleTop, Word } from '@/look/bits'
import { Her, Pic } from '@/look/Her'
import { tie, tieAbove, Ties, type TieSpec } from '@/look/Tie'
import { facing, hangOf, TOES } from '@/look/hang'
import { Paused, pausedAt } from './Paused'
import { Ask } from './Ask'
import { Hurts } from './Hurts'

/* The session. One thing at a time: she shows it, the seconds sink to the floor she lies on, and the words hang on her.
   The whole page is one button: it waits while one gets ready, and stops while one holds. */

interface Props {
  start: Now
  place: Place
  sound: SoundMode
  voice: boolean
  onSound: () => void
  onVoice: () => void
  keep: (n: Now) => void
  onOver: (n: Now) => void
  onLeave: (n: Now) => void
}

/** Seconds she stands still in the position before she shows how to get there, and before it begins. */
const LOOK = 3
const STAND = 6
/** Seconds until something that is done only once was seen. */
const ONCE = 7

const KITS: Record<Kit | 'none', string> = { blocks: 'Blocks', machine: 'Machine', none: 'Without' }

/** Her place on the page. Upright nothing of her stands higher than the foot of the number. */
function room(g: Geo, id: string, mirror: boolean, of: 'end' | 'way', words = 0): Placed {
  const mat = metaOf(id)?.box[2] ?? 1
  return put(id, { x: g.bx, w: g.bw, bottom: g.matB, h: g.matB - g.top - words, of, mirror, max: g.land ? (g.W - g.spine + 24) / (mat * 1080) : undefined })
}

export function Player({ start, place, sound, voice, onSound, onVoice, keep, onOver, onLeave }: Props) {
  const g = useGeo(true), layers = useLayers()
  useHero()
  const paint = useRef<(r: Run) => void>(() => {})
  const pl = usePlayer({ start, keep, onOver, onLeave, onTick: (r) => paint.current(r) })
  const { run, item, view, paused } = pl
  const { ex } = view, bed = place === 'bed'
  const [hurting, setHurting] = useState(false)
  const [seen, setSeen] = useState(-1)
  // while it waits a tap on her shows the position from another side
  const [turnedAt, setTurnedAt] = useState(-1)

  const id = pictureOf(ex.id, bed), mirror = facing(ex, view.mirror)
  // while only the feet move she has other pictures, taken from the same spot: everything on the page is still measured on the usual ones
  const feet = view.feet && feetOf(ex, bed)
  const out = view.figure === 'out', waiting = run.phase === 'wait'
  const get = view.counts === 'start' || view.counts === 'nothing', lead = view.counts === 'lead', press = view.press === 'press' && !lead
  const next = run.items[run.n + 1], soon = view.counts === 'hold' && view.seconds <= 9 ? next : undefined

  // ── she ────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!get || !item.ex.still) return
    const t = setTimeout(() => setSeen(run.n), ONCE * 1000)
    return () => clearTimeout(t)
  }, [get, item, run.n])
  const stands = !waiting && (run.t < LOOK || view.seconds <= STAND)
  const mode: StageMode = view.figure === 'show' ? (paused || stands || seen === run.n ? 'hold' : 'show') : (paused && view.figure !== 'out') || (view.feet && !feet) ? 'hold' : view.figure
  const hang = out ? undefined : hangOf(ex, item.side)
  const above = hang?.dir === 'up' ? g.tag * 1.16 + 8 * g.k : 0
  const holding = room(g, id, mirror, 'end', above)
  const fromSide = paused && turnedAt === run.n && !!metaOf(id)?.b
  const p = paused ? pausedAt(g, id, mirror) : get && !out ? room(g, id, mirror, 'way', above) : holding
  const at = (joint: Joint, t = 1) => { const s = spot(id, joint, t, mirror); return s && on(p, s) }

  // the next one is unpacked before it is called
  const after = soon ?? (get ? undefined : next)
  const ahead = after && pictureOf(after.ex.id, bed)
  const near = view.seconds <= 12 && !get
  useEffect(() => { if (near && ahead && metaOf(ahead)) void loadFigure(ahead).catch(() => {}) }, [near, ahead])
  const other = get && item.feet && feetOf(item.ex, bed)
  useEffect(() => { if (other) void loadFigure(other).catch(() => {}) }, [other])

  // ── words on her ───────────────────────────────────────────────────────────
  const specs: TieSpec[] = []
  const foot = hang && at(hang.joint)
  // not while the big words say it, and not next to LET GO
  if (foot && view.side && !view.press && !lead && !(get && view.again)) specs.push({ at: foot, say: [view.side], dir: hang!.dir })
  const tied = specs.map((s) => (s.dir === 'up' ? tieAbove(g, p, s, get) : tie(g, s)))
  const words = useRef(tied)
  useEffect(() => { words.current = tied })

  // ── floor, field and line ──────────────────────────────────────────────────
  const level = (r: Run) => {
    const i = r.items[r.n], f = r.phase === 'work' ? Math.max(0, i.seconds - r.t) / i.seconds : 0
    return g.zero - f * easeOut(r.t / 0.8) * (g.zero - g.home)
  }
  useEffect(() => {
    paint.current = (r) => {
      if (r.phase !== 'work' || r.lead > 0 || r.over) return
      const y = level(r), beat = beatNow(r)
      layers.floor.jump(y)
      if (beat?.sound === 'press') {
        const end = r.items[r.n].beats.find((b) => b.sound === 'release' && b.at > beat.at)!.at
        layers.shown.jump(0)
        layers.sinks.jump(1)
        layers.field.jump(g.H + ((1 - (end - r.t) / (end - beat.at)) * g.zero - 2 - g.H) * easeOut((r.t - beat.at) / 0.28))
        return
      }
      if (layers.sinks.get()) { layers.sinks.jump(0); animate(layers.field, AWAY, { duration: 0.38, ease: TURN }) }
      layers.line.jump(y)
      layers.left.jump(g.land ? g.numR + 18 * g.k : 0)
      layers.shown.jump(1)
      const over = words.current.find((t) => y > t.box[1] - 3 && y < t.box[3] + 3)
      const cut = over ? [over.box[0] - 8 - layers.left.get(), over.box[2] + 8 - layers.left.get()] : undefined
      layers.gap.jump(cut ? `linear-gradient(90deg,#000 ${cut[0]}px,transparent 0 ${cut[1]}px,#000 0)` : 'none')
    }
  })
  const resting = paused || get || lead || !!pl.ask || hurting
  useEffect(() => {
    if (!resting || pl.ask || hurting) return
    layers.shown.jump(0)
    layers.sinks.jump(0)
    const to = paused ? pausedAt(g, id, mirror).T + (metaOf(id) ? (metaOf(id)!.box[1] + metaOf(id)!.box[3]) * 1080 * pausedAt(g, id, mirror).s : 0) - 42 * g.k : level(run)
    const a = [animate(layers.floor, to, { duration: 0.46, ease: TURN }), animate(layers.field, paused ? goTop(g) : AWAY, { duration: 0.46, ease: TURN })]
    return () => a.forEach((x) => x.stop())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resting, paused, lead, run.n, g, id, layers, !!pl.ask, hurting])

  if (hurting) return <Hurts onBack={() => setHurting(false)} onPick={(s, sudden) => { setHurting(false); pl.hurts(s, sudden) }} />
  if (pl.ask) return <Ask ask={pl.ask} bed={bed} onAnswer={pl.answer} />

  // ── what stands above and below her ────────────────────────────────────────
  // the last line leaves room for the sign beside it
  const capLast = g.capW - (g.land ? 0 : 60 * g.k)
  const head = fit(view.again ?? view.name, { width: g.land ? g.capW : g.W - 2 * g.m - g.nw * 0.48 - 8, size: g.lg, voice: 'cut' })
  const turned = view.again === 'Switch sides'
  // from still to moving feet and back only the feet are different: the one picture melts into the other
  const way: Turning = turned ? 'turn' : ex.feet && !get ? 'melt' : 'next'
  const warns = !!view.loud && waiting
  const told = waiting || run.t >= LOOK || view.seconds <= STAND
  const note = view.note && !view.loud && !waiting && view.seconds <= item.ready / 2 ? view.note : undefined
  const saysSide = get && view.again && view.side && !out
  const ways = place === 'home' && get && !view.again && !out ? waysOf(start.state.kit, exerciseOf(start.state, item.track), item.ex.id) : undefined
  const lacks = waiting && ex.need && !ways ? ex.need : undefined

  const cap = press || view.press === 'release' ? <Push g={g} line={view.line} release={!press} />
    : lead ? <Big g={g} text={`Starts in ${view.lead}`} width={capLast} />
      : saysSide ? <Big g={g} text={view.side!} width={capLast} />
        : get ? !told ? <p className="whitespace-nowrap text-quiet" style={{ fontSize: g.how, lineHeight: 1.2 }}>{whatFor(ex, item.track)}</p> : (warns ? <Big g={g} text={view.note!} width={capLast} lines={3} size={g.small && specs.length ? 30 : g.md} /> : <How g={g} text={note ?? view.line} width={capLast} />)
          : <Big g={g} text={view.line} width={capLast} />

  const toes = !g.land && view.counts === 'hold' && TOES[ex.id] && at(TOES[ex.id])
  const tap = get ? (waiting ? pl.go : pl.wait) : pl.pause

  return (
    <div className="absolute inset-0 overflow-hidden" data-screen="play" data-ex={ex.id} data-phase={paused ? 'paused' : lead ? 'lead' : press ? 'press' : run.phase} data-side={item.side} data-left={view.seconds} data-n={run.n} data-figure={mode}>
      {!out && !waiting && <Num g={g} value={view.seconds} size={paused ? 'pause' : get ? 'small' : 'big'} asleep={lead && !paused} />}

      <Way g={g} parts={pl.parts} sizes={pl.sizes} part={pl.part} />

      {/* she; the other side is the next page of the same book */}
      <AnimatePresence initial={false} custom={way}>
        <motion.div key={`${feet ?? id}${mirror}`} custom={way} variants={PAGE} initial="in" animate="here" exit="out" className="absolute inset-0 z-5">
          <motion.div className="absolute inset-0" animate={{ y: press && !paused ? -10 * g.k : 0, opacity: fromSide ? 0 : 1 }} transition={{ ...(press ? { duration: 0.3, ease: 'easeOut' } : { duration: 1.6, ease: SETTLE }), opacity: { duration: 0.24, delay: fromSide ? 0.1 : 0 } }}>
            <Her p={feet ? { ...p, id: feet } : p} sharp={holding.s} mode={mode} heat={pl.heat} tempo={view.feet?.tempo ?? ex.tempo} stay={view.feet?.stay ?? ex.stay} settled={!feet} label={ex.name} />
          </motion.div>
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {fromSide && <motion.div key={`${id}${mirror}`} className="absolute inset-0 z-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.24 }}><Pic p={pausedAt(g, id, mirror, 'side')} alt={`${ex.name}, from another side`} /></motion.div>}
      </AnimatePresence>

      <motion.div className="pointer-events-none absolute inset-0 z-20" animate={{ opacity: paused ? 0 : 1 }} transition={{ duration: paused ? 0.12 : 0.2 }}>
        {get && (
          <motion.h2 key={`${run.n}${view.again ?? view.name}`} className="cut absolute whitespace-nowrap" style={{ left: g.m, top: titleTop(g), fontSize: head.size, lineHeight: 0.97 }} {...fresh()}><Broken lines={head.lines} /></motion.h2>
        )}
        {get && !out && (
          <motion.p key={`${run.n}${run.phase}`} className="absolute whitespace-nowrap" style={{ left: g.m, top: g.base - rise(g.tx) - (waiting ? 0 : 50), fontSize: g.tx, lineHeight: 1.2 }} {...fresh()}>{waiting ? 'Tap when ready' : 'Starts in'}</motion.p>
        )}
        {!!tied.length && <Ties g={g} items={tied} delay={turned ? 0.62 : 0.12} />}
        {toes && <Lead g={g} from={toes} text={view.line} width={capLast} />}
        {press && <Arrows g={g} id={id} mirror={mirror} p={p} />}
        <div aria-live="polite" className="absolute" style={{ left: g.m, ...(g.land ? { top: g.capT } : { bottom: g.H - g.capB }) }}>
          <motion.div key={`${run.n}${view.counts}${view.press}${view.line}${note}${told}${warns}`} {...fresh(get ? 0.12 : 0.05)}>{cap}</motion.div>
        </div>
        {soon && <Then g={g} id={pictureOf(soon.ex.id, bed)} mirror={facing(soon.ex, soon.side !== undefined && (soon.side === 1) !== !!soon.ex.sides?.flip)} text={soon.ex.id !== ex.id ? soon.ex.name : soon.side !== item.side && soon.set === item.set ? 'Switch sides' : 'Once more'} />}
        <Sign g={g} play={waiting} />
      </motion.div>

      {!paused && <button data-do="tap" aria-label={get ? (waiting ? 'Ready' : 'Wait') : 'Pause'} className="absolute inset-0 z-30" onClick={tap} />}
      {!paused && (ways || lacks) && (
        <div className="absolute z-40 flex" style={{ left: g.m, top: titleTop(g) + head.size * 0.97 * head.lines.length + 2, gap: 22 * g.k, fontSize: g.sm }}>
          {ways ? ways.all.map((w) => <Word key={w} on={w === ways.now} data-way={w} onClick={() => w !== ways.now && pl.way(ways.id, w)}>{KITS[w]}</Word>)
            : <Word data-do="nothere" onClick={() => pl.notHere(lacks!)}>Without</Word>}
        </div>
      )}
      {!paused && get && !waiting && !out && (
        <button data-do="now" className="press absolute z-40 flex h-11 items-center whitespace-nowrap" style={{ left: g.m, top: g.base - 41, fontSize: g.sm }} onClick={pl.go}><span className="flex h-[38px] items-center rounded-[9px] bg-band" style={{ paddingInline: 13 * g.k }}>Start now</span></button>
      )}
      {!paused && waiting && (
        <div className="absolute z-40 text-right" style={{ right: g.land ? g.W - g.numR : g.m, top: g.base - lift(g.sm), fontSize: g.sm }}><Word data-do="more" onClick={pl.pause}>More</Word></div>
      )}

      <AnimatePresence>
        {paused && <Paused key="paused" g={g} item={item} bed={bed} id={id} onTurn={() => setTurnedAt((x) => (x === run.n ? -1 : run.n))} sound={sound !== 'off'} voice={voice} onSound={onSound} onVoice={onVoice} player={pl} onHurts={() => setHurting(true)} />}
      </AnimatePresence>
    </div>
  )
}

// ── how she comes and goes ───────────────────────────────────────────────────

type Turning = 'turn' | 'melt' | 'next'
const PAGE = {
  in: (w: Turning) => (w === 'turn' ? { x: '100%', opacity: 1 } : { x: w === 'next' ? '22%' : 0, opacity: 0 }),
  here: (w: Turning) => ({ x: 0, opacity: 1, transition: w === 'turn' ? { duration: 0.85, ease: TURN } : w === 'melt' ? { duration: 0.3 } : { duration: 0.62, delay: 0.1, ease: SETTLE, opacity: { duration: 0.3, delay: 0.1 } } }),
  // the old one goes only when the new one is there
  // an exercise that is over leaves to the left, the next one comes from the right, a shorter way than the other side of the same one
  out: (w: Turning) => (w === 'turn' ? { x: '-100%', transition: { duration: 0.85, ease: TURN } } : { x: w === 'next' ? '-14%' : 0, opacity: 0, transition: w === 'melt' ? { duration: 0.3, delay: 0.22 } : { duration: 0.24 } }),
}

// ── words ────────────────────────────────────────────────────────────────────

/** Words beside the sign. When the letters are small the sign reaches up to the line above, so that one ends early, too. */
function beside(g: Geo, text: string, lh: number, o: { last: number; size: number; lines?: number; voice?: 'cut' }) {
  const t = fit(text, { ...o, width: g.capW })
  return t.lines.length > 1 && t.size * lh < 37 * g.k ? fit(text, { ...o, width: o.last }) : t
}

/** The big words of a moment. */
function Big({ g, text, width, lines = 2, size = g.lg }: { g: Geo; text: string; width: number; lines?: number; size?: number }) {
  const t = beside(g, text, 0.97, { last: width, size, lines, voice: 'cut' })
  return <p className="cut whitespace-nowrap" style={{ fontSize: t.size, lineHeight: 0.97 }}><Broken lines={t.lines} /></p>
}

/** What to do, while one gets there. */
function How({ g, text, width }: { g: Geo; text: string; width: number }) {
  const t = beside(g, text, 1.2, { last: width, size: g.how })
  return <p className="whitespace-nowrap" style={{ fontSize: t.size, lineHeight: 1.2 }}><Broken lines={t.lines} /></p>
}

/** PRESS and LET GO: the first word fills the page, the rest says what. */
function Push({ g, line, release }: { g: Geo; line: string; release: boolean }) {
  const cut = release ? line.indexOf(',') : line.indexOf(' ')
  const word = (cut < 0 ? line : line.slice(0, cut)).toUpperCase(), rest = cut < 0 ? '' : line.slice(cut + 1).trim()
  const size = Math.min(g.capW / widthOf(word, 'cut'), g.land ? 80 : g.xl), t = fit(rest || ' ', { width: g.capW - 60 * g.k, size: g.how, lines: 1 })
  return (
    <>
      <p className="cut whitespace-nowrap" style={{ fontSize: size, lineHeight: 0.78, marginLeft: '-0.035em' }}>{word}</p>
      <p className="whitespace-nowrap" style={{ fontSize: t.size, lineHeight: 1.2, marginTop: (g.land ? 7 : 27) * g.k }}>{t.lines[0]}</p>
    </>
  )
}

/** From her toes down to the big words: straight on to them, or down and then along to their end. */
function Lead({ g, from: [x, y], text, width }: { g: Geo; from: [number, number]; text: string; width: number }) {
  const t = beside(g, text, 0.97, { last: width, size: g.lg, voice: 'cut' }), top = g.capB - t.size * 0.97 * t.lines.length, end = g.m + widthOf(t.lines[0], 'cut') * t.size
  const d = x < end ? `M${x} ${y}V${top + t.size * 0.06}` : `M${x} ${y}V${top + t.size * 0.55}H${end + 10 * g.k}`
  return <Ties g={g} items={[]} threads={[d]} />
}

/** What comes next, at the empty place of the tens. */
function Then({ g, id, mirror, text }: { g: Geo; id: string; mirror: boolean; text: string }) {
  const w = g.nl + g.nw / 2 - g.m - 4, t = fit(text, { width: w, size: g.tx }), h = g.dh - 5 - g.tx * 1.12 * (1 + t.lines.length)
  return (
    <motion.div className="absolute" style={{ left: g.m, top: g.base - g.dh, width: w, height: g.dh }} {...fresh(0)}>
      <p className="absolute left-0 whitespace-nowrap" style={{ top: -5, fontSize: g.tx, lineHeight: 1.12 }}><span className="block text-quiet">Then</span><span className="block" style={{ fontSize: t.size }}><Broken lines={t.lines} /></span></p>
      <Pic p={put(id, { x: 0, w, bottom: g.dh + 4 * g.k, h, of: 'mat', align: 'left', mirror })} tiny />
    </motion.div>
  )
}

/** How far the session is: one piece for every exercise, as long as it takes. */
function Way({ g, parts, sizes, part }: { g: Geo; parts: number[]; sizes: number[]; part: number }) {
  return (
    <div aria-hidden className="absolute z-20 flex" style={{ left: g.m, right: g.land ? g.sr : g.m, top: g.st - 7, gap: 4 }}>
      {parts.map((x, i) => (
        <span key={i} className={`relative block h-[3px] overflow-hidden rounded-full ${i === part ? 'bg-quiet/60' : 'bg-quiet/25'}`} style={{ flexGrow: sizes[i], flexBasis: 0 }}>
          <motion.i className="absolute inset-0 origin-left bg-ink" initial={false} animate={{ scaleX: x }} transition={{ duration: 0.6, ease: TURN }} />
        </span>
      ))}
    </div>
  )
}

const BARS = 'M9 3h7l-.7 34h-5.6zM24 3h7l-.7 34h-5.6z', PLAY = 'M9 2.5 35 20 9 37.5z'
/** This page can be stopped. */
function Sign({ g, play }: { g: Geo; play: boolean }) {
  const q = 33 * g.k, right = g.land ? g.W - g.numR : g.m
  return <svg viewBox="0 0 40 40" aria-hidden className="absolute fill-ink" style={{ right: right - 9 * g.k, bottom: g.H - g.capB - 2, width: q, height: q }}><path d={play ? PLAY : BARS} /></svg>
}

/** Heavy arrows: thin where they hang, wide where one pushes. */
function Arrows({ g, id, mirror, p }: { g: Geo; id: string; mirror: boolean; p: Placed }) {
  const k = g.k
  return (
    <motion.svg className="absolute inset-0 overflow-visible" width={g.W} height={g.H} aria-hidden initial={{ opacity: 0, y: -28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.34, delay: 0.1, ease: SETTLE }}>
      {arrows(id, mirror).map((a, i) => {
        const [x, y] = on(p, [a.x, a.y]), down = a.dx === 0 && a.dy === 1
        // into the floor: a plumb line from above; every other way: a short one, beginning at her and ending on her page
        const edge = a.dx < 0 ? x - (g.land ? g.spine : 0) : g.W - x, room = a.dx ? edge / Math.abs(a.dx) - 24 * k : 92 * k
        const long = down ? y - 8 * k - Math.max(g.land ? g.st + 22 * k : g.base + 30 * k, y - 210 * k) : Math.min(92 * k, Math.max(room, 46 * k)), off = 14 * k - Math.max(0, 46 * k - room)
        const from = down ? [x, y - 8 * k - long] : [x + a.dx * off, y + a.dy * off], turn = (Math.atan2(a.dy, a.dx) * 180) / Math.PI - 90, n = long - 25 * k
        return <path key={i} className="fill-ink" transform={`translate(${from[0]} ${from[1]}) rotate(${turn})`} d={`M${-2 * k} 0h${4 * k}L${8 * k} ${n - 2 * k}l${12 * k} ${-4 * k}L0 ${long}L${-20 * k} ${n - 6 * k}l${12 * k} ${4 * k}z`} />
      })}
    </motion.svg>
  )
}

/** At home some exercises can be done with the blocks or on the machine. */
function waysOf(kit: Kit[], base: { id: string; home?: Partial<Record<Kit, string>> }, now: string) {
  const mine = kit.filter((k) => base.home?.[k])
  if (!mine.length) return undefined
  const way = mine.find((k) => base.home![k] === now)
  return way || base.id === now ? { id: base.id, all: [...mine, 'none'] as (Kit | 'none')[], now: way ?? ('none' as const) } : undefined
}
