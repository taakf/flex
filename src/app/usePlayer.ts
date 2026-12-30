import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MotionGlobalConfig } from 'motion/react'
import { answer, asked, canHarder, chooseWay, goBack, harder, itHurts, makeEasier, notHere, plain, resume, shorter, type Now } from '@/engine/session'
import { AWAY } from '@/engine/live'
import { advance, FAR, go, helped, LEAD, left, room, roomy, skip, toGo, waiting, type Run } from '@/engine/run'
import { pains, practice } from '@/engine/plan'
import { asking, viewOf, type Asking, type View } from '@/engine/view'
import { rowsOf } from './words'
import type { Exercise, Hurt, Kit, Need, Pain, PlayItem, Spot, State } from '@/engine/types'
import { onCut, play, sleepSound, wakeSound } from '@/lib/sound'
import { hush, news, returns, say } from '@/lib/voice'
import { keepAwake } from '@/lib/wake'
import { momentOf } from '@/stage/moment'
import type { Moment } from '@/stage/stage'
import { pictureOf } from '@/ui/photos'
import { there } from '@/ui/Stage'

/* The one clock of a session, with its sounds, its voice and the screen that stays on. */

/** Something hurts there now: until when it rests, and what comes in the session instead. Nothing left: that is it for today. */
export interface Rested { hurt: Hurt; next?: Exercise }

export interface Player {
  run: Run
  item: PlayItem
  view: View
  /** a question, while it is on the screen */
  ask?: Asking
  paused: boolean
  /** before what can hurt a neck or a spine the clock stands until somebody is there */
  waits: boolean
  helperHere: () => void
  /** what the room shows right now: asked for every picture */
  moment: () => Moment
  /** and where the clock is, to the fraction of a second */
  clock: () => Run
  /** goes up by one with everything that is worth a look: a new exercise, the other side, press, let go */
  beat: number
  /** one entry per exercise: how much of it is done, and how long it is compared to the others */
  parts: number[]
  part: number
  sizes: number[]
  /** how many goes the stretch one is in has */
  within: number
  /** minutes until the end */
  minutes: number
  /** the exercises that are still to come, in their order */
  later: string[]
  pause: () => void
  /** `far`: one was up to fetch something */
  goOn: (far?: boolean) => void
  answer: (yes: boolean) => void
  /** exactly back after "next"; else this hold once more, or the one before when it has just begun */
  back: () => void
  /** on to the next exercise */
  next: () => void
  /** into the hold right now, without the rest of the count */
  now: () => void
  easier: () => void
  /** "Too easy"; left out where the next picture keeps its own time */
  harder?: () => void
  notHere: (n: Need) => void
  /** in the pause: about five minutes from here on, the split among them. Left out where that saves nothing */
  shorter?: { minutes: number; go: () => void }
  /** all of it again, as long as nobody has gone on */
  longer?: () => void
  way: (id: string, w: Kit | 'none') => void
  /** It is kept at once, but nothing moves: first one sees what it changes, and then goes on, stops here, or takes it back. */
  hurts: (spot: Spot, kind: Pain) => Rested
  rested: (then: 'on' | 'stop' | 'undo') => void
  leave: () => void
  /** the progress as this session knows it */
  state: State
  /** the phone was put up for a photo: this hold begins in so many seconds */
  shoot: (seconds: number) => void
  /** only something about the photos changes */
  note: (f: (s: State) => State) => void
}

interface Props {
  start: Now
  bed: boolean
  keep: (n: Now) => void
  onOver: (n: Now) => void
  onLeave: (n: Now) => void
  /** a photo that is written only after the end */
  late?: (f: (s: State) => State) => void
  /** something is read or put up while the clock stands: the screen stays on */
  awake?: boolean
}

/** Only while developing: ?speed=20, and the tests can stop the clock. */
const clock = { speed: import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('speed') ?? 1) : 1 }
/** Seconds the clock waits at most for a picture that is still being loaded. */
const LATE = 3
const minutesLeft = (r: Run) => Math.max(1, Math.round(toGo(r) / 60))
/** Minutes the screen stays on while something waits for an answer. */
const PATIENCE = 5

export function usePlayer({ start, bed, keep, onOver, onLeave, late, awake }: Props): Player {
  const at = useRef<Now>(start)
  const [shown, setShown] = useState<Now>(start)
  const [paused, setPaused] = useState(false)
  const [beat, setBeat] = useState(0)
  const stands = useRef(false), since = useRef(0)
  const calls = useRef({ keep, onOver, late }), gone = useRef(false)
  /** the end comes once, and whoever has left is out: while the page still fades nothing here counts, ends or is written down any more */
  const over = useCallback((n: Now) => { gone.current = true; calls.current.onOver(n) }, [])
  useEffect(() => { gone.current = false; return () => { gone.current = true } }, [])
  /** the whole session, from before it was made shorter */
  const [whole, setWhole] = useState<Now>()
  /** something was said to hurt, and it is not decided yet how it goes on */
  const after = useRef<Now>(undefined)
  useEffect(() => { calls.current = { keep, onOver, late }; stands.current = paused })
  const sessions = useMemo(() => practice(start.state), [start])

  const set = useCallback((n: Now, store = true) => {
    if (gone.current) return
    at.current = n
    // over: the page that goes keeps showing what stood there
    if (n.live.run.over) { over(n); return }
    setShown(n)
    if (store) calls.current.keep(n)
  }, [over])

  const put = useCallback((run: Run) => ({ state: at.current.state, live: { ...at.current.live, run } }), [])
  // for the tests: any moment of a session at once
  useEffect(() => { if (import.meta.env.DEV) Object.assign(window, { flex: { clock, at, motion: MotionGlobalConfig, to: (r: Partial<Run>) => set(put({ ...at.current.live.run, ...r }), false) } }) }, [set, put])

  // one clock for the whole session; while a question stands on the screen nothing runs
  const asks = shown.live.run.phase === 'ask'
  useEffect(() => {
    if (paused || asks) return
    let raf = 0
    let last = performance.now()
    let kept = last, slow = 0, waited = -1
    const tick = (now: number) => {
      if (gone.current) return
      // the time of the first picture can lie before the start of the clock
      const dt = Math.max(0, Math.min((now - last) / 1000, 1)) * clock.speed
      last = Math.max(now, last)
      const before = at.current.live.run
      // so long for one exercise, and not once more for every picture of the screen
      if (before.n !== waited) { waited = before.n; slow = 0 }
      if (before.phase === 'ready' && before.t < 0.5 && slow < LATE && !there(pictureOf(before.items[before.n].ex.id, bed))) { slow += dt; raf = requestAnimationFrame(tick); return }
      const { run: r, sound } = advance(before, dt)
      if (r !== before) {
        at.current = put(r)
        if (sound) { play(sound); if (sound !== 'deeper') setBeat((b) => b + 1) }
        say(news(before, r, sessions))
        if (r.over) { over(at.current); return }
        if (r.n !== before.n || r.phase !== before.phase || left(r) !== left(before) || r.t < 0 !== before.t < 0 || Math.ceil(r.lead) !== Math.ceil(before.lead)) setShown(at.current)
        if (r.n !== before.n || now - kept > 5000) { kept = now; calls.current.keep(at.current) }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [paused, asks, put, over, bed])

  /** Whoever is in pain may put the phone away right there: what was said is kept, even when nothing is left to do. */
  const store = useCallback(() => {
    if (gone.current) return
    const n = after.current, was = at.current
    calls.current.keep(!n ? was : n.live.run.over ? { state: n.state, live: { ...was.live, hurt: true } } : n)
  }, [])
  const pause = useCallback(() => {
    if (gone.current || at.current.live.run.over) return
    if (!stands.current) since.current = Date.now()
    setPaused(true)
    hush()
    store()
  }, [store])

  /** Go on from here; what stands on the screen is said once more. */
  const on = (n: Now, far?: boolean) => {
    if (gone.current) return
    wakeSound()
    setWhole(undefined)
    const r = n.live.run, was = at.current.live.run
    if (!r.over && r !== was) say(news(r.n === was.n && r.phase === 'work' && was.phase === 'ready' ? was : null, r, sessions))
    else if (!r.over && r.phase === 'ready') say(news(null, r, sessions))
    else if (!r.over && r.phase === 'work' && paused) say(returns(r))
    set(r.phase === 'work' && !r.over && paused ? { ...n, live: { ...n.live, run: { ...r, lead: far ? FAR : LEAD } } } : r.phase === 'ready' && !r.over && paused ? { ...n, live: { ...n.live, run: roomy(r, far) } } : n)
    setPaused(false)
  }

  const waits = waiting(shown.live.run)
  useEffect(() => {
    keepAwake(!paused || !!awake, gone)
    const later = asks || waits || awake ? setTimeout(() => keepAwake(false, gone), PATIENCE * 60_000) : undefined
    return () => { clearTimeout(later); keepAwake(false, gone) }
  }, [paused, asks, waits, awake])
  useEffect(() => { const r = at.current.live.run; if (r.phase === 'ready') say(news(null, r, sessions)); else if (r.lead > 0) say(returns(r)) }, [])
  useEffect(() => {
    // leaving or locking the phone pauses. The sound is let go: iPhones can leave an interrupted one silent for good; going on starts a new one.
    const hide = () => { if (document.visibilityState === 'hidden') { pause(); sleepSound() } }
    document.addEventListener('visibilitychange', hide)
    addEventListener('pagehide', pause)
    return () => { document.removeEventListener('visibilitychange', hide); removeEventListener('pagehide', pause) }
  }, [pause])

  // a call, or the phone itself takes the sound away: nobody hears any more when to stop. The clock waits, and going on starts a new one
  useEffect(() => onCut(pause), [pause])

  const { run } = shown.live, q = asked(shown.live)
  const item = run.items[run.n]
  // one piece for every stretch, the same ones the list of the day has
  const rows = useMemo(() => { let n = 0; return rowsOf(run.items).map((r) => ({ from: n, to: (n += r.items.length), size: r.items.reduce((x, i) => x + i.seconds + i.ready, 0) })) }, [run.items]), row = Math.max(rows.findIndex((r) => run.n < r.to), 0)
  const parts = useMemo(() => rows.map((r) => Math.min(Math.max((run.n - r.from) / (r.to - r.from), 0), 1)), [rows, run.n])
  const sizes = useMemo(() => rows.map((r) => r.size), [rows])
  const later = useMemo(() => [...new Set(run.items.slice(run.n + 1).map((i) => i.ex.id))].filter((id) => id !== run.items[run.n].ex.id), [run.items, run.n])
  const moment = useCallback(() => { const r = at.current.live.run; return momentOf(r.items[r.n] ? r : start.live.run, bed, stands.current) }, [bed, start])

  const now = useCallback(() => at.current.live.run, [])
  const change = (f: (n: Now) => Now) => () => on(f(at.current))
  const few = useMemo(() => (paused && !whole ? shorter(shown) : undefined), [paused, whole, shown])
  return {
    run, item, paused, waits, beat, parts, sizes, later, moment, clock: now,
    helperHere: () => { const n = put(helped(at.current.live.run)); wakeSound(); say(news(at.current.live.run, n.live.run, sessions)); set(n); setPaused(false) },
    view: viewOf(asks ? { ...run, phase: 'ready', t: 0 } : run, sessions),
    ask: q && asking(shown.state, q),
    part: row,
    within: rows[row] ? rows[row].to - rows[row].from : 1,
    minutes: minutesLeft(run),
    pause,
    // the phone lay there locked for a while: nobody is in the hold any more
    goOn: (far) => { const n = at.current, away = paused && Date.now() - since.current > AWAY; on(away ? { ...n, live: resume({ ...n, live: { ...n.live, at: since.current } }) } : n, far) },
    answer: (yes) => on(answer(at.current, yes)),
    back: change(goBack),
    // in the pause the finger never comes too late
    next: () => { const n = plain(at.current), { run: r } = n.live; on({ ...n, live: { ...n.live, run: skip(paused ? { ...r, hand: true } : r) } }) },
    now: () => {
      const was = at.current.live.run, n = put(go(was))
      if (n.live.run === was) return
      play('start')
      if (was.lead > 0) { wakeSound(); set(n) } else on(n)
    },
    easier: change(makeEasier),
    harder: paused && canHarder(shown) ? change(harder) : undefined,
    notHere: (need) => on(notHere(at.current, need)),
    way: (id, w) => on(chooseWay(at.current, id, w)),
    // nothing begins by itself: one sees first how much is left
    shorter: few && { minutes: minutesLeft(few.live.run), go: () => { setWhole(shown); set(few) } },
    longer: paused && whole ? () => { set(whole); setWhole(undefined) } : undefined,
    hurts: (spot, kind) => {
      const n = after.current = itHurts(at.current, spot, kind), { run: r } = n.live
      store()
      return { hurt: pains(n.state).find((x) => x.spot === spot)!, next: r.over ? undefined : r.items[r.n].ex }
    },
    rested: (then) => {
      const n = after.current
      after.current = undefined
      if (then === 'undo' || !n) store()
      else if (then === 'on' && !n.live.run.over) on(n)
      else { hush(); over(n) }
    },
    leave: () => { if (gone.current) return; gone.current = true; hush(); onLeave(at.current) },
    state: shown.state,
    shoot: (seconds) => on(put(room(at.current.live.run, seconds))),
    note: (f) => gone.current ? calls.current.late?.(f) : set({ ...at.current, state: f(at.current.state) }),
  }
}
