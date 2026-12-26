import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { MotionGlobalConfig } from 'motion/react'
import { answer, asked, canHarder, chooseWay, goBack, harder, itHurts, makeEasier, notHere, type Now } from '@/engine/session'
import { advance, go, LEAD, left, skip, stay, toGo, type Run } from '@/engine/run'
import { practice } from '@/engine/plan'
import { asking, viewOf, type Asking, type View } from '@/engine/view'
import type { Exercise, Kit, Need, PlayItem, Spot } from '@/engine/types'
import { play, sleepSound, wakeSound } from '@/lib/sound'
import { hush, news, say } from '@/lib/voice'
import { keepAwake } from '@/lib/wake'

/* The one clock of a session, with its sounds, its voice and the screen that stays on. */

export interface Player {
  run: Run
  item: PlayItem
  view: View
  /** a question, while it is on the screen */
  ask?: Asking
  paused: boolean
  /** 0 to 1: how far into the hold. Read by the figure every frame */
  heat: RefObject<number>
  /** goes up by one with everything that is worth a look: a new exercise, the other side, press, let go */
  beat: number
  /** one entry per exercise: how much of it is done */
  parts: number[]
  part: number
  /** how long each exercise is, compared to the others */
  sizes: number[]
  /** minutes until the end */
  minutes: number
  /** what comes after this exercise */
  after?: Exercise
  /** every exercise that is still to come, in its order */
  later: Exercise[]
  pause: () => void
  goOn: () => void
  /** "I'm ready" */
  go: () => void
  /** "wait for me" */
  wait: () => void
  answer: (yes: boolean) => void
  /** this hold once more, or the one before when it has just begun */
  back: () => void
  skip: () => void
  easier: () => void
  /** "Too easy"; left out where the next picture keeps its own time */
  harder?: () => void
  notHere: (n: Need) => void
  way: (id: string, w: Kit | 'none') => void
  hurts: (spot: Spot, sudden: boolean) => void
  leave: () => void
}

interface Props {
  start: Now
  keep: (n: Now) => void
  onOver: (n: Now) => void
  onLeave: (n: Now) => void
  /** told every frame while the clock runs: for what moves with it (the floor, the line, the field of a press) */
  onTick?: (r: Run) => void
}

/** Only while developing: ?speed=20, and the tests can stop the clock. */
const clock = { speed: import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('speed') ?? 1) : 1 }

export function usePlayer({ start, keep, onOver, onLeave, onTick }: Props): Player {
  const at = useRef<Now>(start)
  const [shown, setShown] = useState<Now>(start)
  const [paused, setPaused] = useState(false)
  const [beat, setBeat] = useState(0)
  const heat = useRef(0.35)
  const calls = useRef({ keep, onOver, onTick })
  useEffect(() => { calls.current = { keep, onOver, onTick } })
  const sessions = useMemo(() => practice(start.state), [start])

  const set = useCallback((n: Now, store = true) => {
    at.current = n
    setShown(n)
    if (n.live.run.over) calls.current.onOver(n)
    else if (store) calls.current.keep(n)
  }, [])

  const put = useCallback((run: Run) => ({ state: at.current.state, live: { ...at.current.live, run } }), [])
  // for the tests: any moment of a session at once
  useEffect(() => { if (import.meta.env.DEV) Object.assign(window, { flex: { clock, at, motion: MotionGlobalConfig, to: (r: Partial<Run>) => set(put({ ...at.current.live.run, ...r }), false) } }) }, [set, put])

  // one clock for the whole session
  useEffect(() => {
    if (paused) return
    let raf = 0
    let last = performance.now()
    let kept = last
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1) * clock.speed
      last = now
      const before = at.current.live.run
      const { run: r, sound } = advance(before, dt)
      if (r !== before) {
        at.current = put(r)
        if (sound) { play(sound); if (sound !== 'start' && sound !== 'deeper') setBeat((b) => b + 1) }
        say(news(before, r))
        if (r.over) { setShown(at.current); calls.current.onOver(at.current); return }
        heat.current = r.phase === 'work' ? 0.35 + 0.65 * Math.min(r.t / r.items[r.n].seconds, 1) : 0.35
        if (r.n !== before.n || r.phase !== before.phase || left(r) !== left(before) || Math.ceil(r.lead) !== Math.ceil(before.lead)) setShown(at.current)
        if (r.n !== before.n || now - kept > 5000) { kept = now; calls.current.keep(at.current) }
        calls.current.onTick?.(r)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [paused, put])

  const pause = useCallback(() => {
    if (at.current.live.run.over) return
    setPaused(true)
    hush()
    calls.current.keep(at.current)
  }, [])

  /** Go on from here; what is new on the screen is said. */
  const on = (n: Now) => {
    wakeSound()
    const r = n.live.run
    if (n !== at.current && r.phase !== 'work' && !r.over) say(news(null, r))
    set(r.phase === 'work' && !r.over && paused ? { ...n, live: { ...n.live, run: { ...r, lead: LEAD } } } : n)
    setPaused(false)
  }

  useEffect(() => { keepAwake(!paused); return () => keepAwake(false) }, [paused])
  useEffect(() => { if (at.current.live.run.phase !== 'work') say(news(null, at.current.live.run)) }, [])
  useEffect(() => {
    // leaving or locking the phone pauses. The sound is let go: iPhones can leave an interrupted one silent for good; going on starts a new one.
    const hide = () => { if (document.visibilityState === 'hidden') { pause(); sleepSound() } }
    document.addEventListener('visibilitychange', hide)
    addEventListener('pagehide', pause)
    return () => { document.removeEventListener('visibilitychange', hide); removeEventListener('pagehide', pause) }
  }, [pause])

  const { run } = shown.live, q = asked(shown.live)
  const item = run.items[run.n]
  const parts = useMemo(() => {
    const slots = [...new Set(run.items.map((i) => i.slot))]
    return slots.map((s) => {
      const mine = run.items.flatMap((i, n) => (i.slot === s ? [n] : []))
      return mine.filter((n) => n < run.n || (n === run.n && run.phase === 'ask')).length / mine.length
    })
  }, [run.items, run.n, run.phase])

  const sizes = useMemo(() => [...new Set(run.items.map((i) => i.slot))].map((s) => run.items.reduce((n, i) => (i.slot === s ? n + i.seconds + i.ready : n), 0)), [run.items])
  const later = useMemo(() => run.items.slice(run.n + 1).filter((i, n, all) => i.ex.id !== run.items[run.n].ex.id && all.findIndex((x) => x.ex.id === i.ex.id) === n).map((i) => i.ex), [run.items, run.n])

  const change = (f: (n: Now) => Now) => () => on(f(at.current))
  return {
    run, item, paused, heat, beat, parts, sizes, later,
    view: viewOf(run.phase === 'ask' ? { ...run, phase: 'ready', clear: true } : run, sessions),
    ask: q && asking(shown.state, q),
    part: [...new Set(run.items.map((i) => i.slot))].indexOf(item.slot),
    minutes: Math.max(1, Math.round(toGo(run) / 60)),
    after: run.items.slice(run.n + 1).find((i) => i.ex.id !== item.ex.id)?.ex,
    pause,
    goOn: change((n) => n),
    go: () => { const r = at.current.live.run, n = go(r); play('start'); say(news(r, n)); set(put(n)) },
    wait: () => set(put(stay(at.current.live.run))),
    answer: (yes) => {
      wakeSound()
      const n = answer(at.current, yes)
      if (!n.live.run.over && n.live.run.phase !== 'work') say(news(null, n.live.run))
      set(n)
    },
    back: change(goBack),
    skip: change((n) => put(skip(n.live.run))),
    easier: change(makeEasier),
    harder: paused && canHarder(shown) ? change(harder) : undefined,
    notHere: (need) => on(notHere(at.current, need)),
    way: (id, w) => on(chooseWay(at.current, id, w)),
    hurts: (spot, sudden) => on(itHurts(at.current, spot, sudden)),
    leave: () => { hush(); onLeave(at.current) },
  }
}
