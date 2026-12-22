import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { Stage } from '@/stage/Stage'
import { loadFigure } from '@/stage/figure'
import { play, sleepSound, wakeSound } from '@/lib/sound'
import { hush, news, say } from '@/lib/voice'
import { keepAwake } from '@/lib/wake'
import { advance, again, beatNow, go, LEAD, left, skip, type Run } from '@/engine/run'
import { clock } from '@/lib/words'
import { Digits } from '@/components/Digits'
import { Phrases } from '@/components/Phrases'

interface Props {
  start: Run
  /** "Tap to pause" stays on the screen during the first sessions */
  hint: boolean
  canEase: (r: Run) => boolean
  ease: (r: Run) => Run
  save: (r: Run) => void
  onOver: (r: Run) => void
  onEnd: (r: Run) => void
}

const speed = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('speed') ?? 1) : 1

export function Player({ start, hint, canEase, ease, save, onOver, onEnd }: Props) {
  const run = useRef(start)
  const [view, setView] = useState(start)
  const [paused, setPaused] = useState(false)
  const heat = useRef(0.35)
  const over = useRef(onOver)
  const store = useRef(save)
  useEffect(() => { over.current = onOver; store.current = save })

  const set = useCallback((r: Run, keep = true) => {
    run.current = r
    setView(r)
    if (r.over) over.current(r)
    else if (keep) store.current(r)
  }, [])

  // one clock for the whole session
  useEffect(() => {
    if (paused) return
    let raf = 0
    let last = performance.now()
    let kept = last
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1) * speed
      last = now
      const before = run.current
      const { run: r, sound } = advance(before, dt)
      run.current = r
      if (sound) play(sound)
      say(news(before, r))
      if (r.over) { setView(r); over.current(r); return }
      raf = requestAnimationFrame(tick)
      heat.current = r.phase === 'ready' ? 0.35 : 0.35 + 0.65 * Math.min(r.t / r.items[r.n].seconds, 1)
      if (r.n !== before.n || r.phase !== before.phase || left(r) !== left(before) || Math.ceil(r.lead) !== Math.ceil(before.lead) || beatNow(r) !== beatNow(before)) setView(r)
      if (r.n !== before.n || now - kept > 5000) { kept = now; store.current(r) }
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [paused])

  const pause = useCallback(() => {
    if (run.current.over) return
    setPaused(true)
    hush()
    store.current(run.current)
  }, [])

  const goOn = (r: Run) => {
    wakeSound()
    if (r !== run.current && r.phase === 'ready' && !r.over) say(news(null, r))
    set(r)
    setPaused(false)
  }

  useEffect(() => { keepAwake(!paused); return () => keepAwake(false) }, [paused])
  useEffect(() => { if (run.current.phase === 'ready') say(news(null, run.current)) }, [])
  useEffect(() => {
    // leaving or locking the phone pauses. The sound is let go: iPhones can leave an interrupted one silent for good; "Continue" starts a new one.
    const hide = () => { if (document.visibilityState === 'hidden') { pause(); sleepSound() } }
    document.addEventListener('visibilitychange', hide)
    addEventListener('pagehide', pause)
    return () => { document.removeEventListener('visibilitychange', hide); removeEventListener('pagehide', pause) }
  }, [pause])

  const { items, n } = view
  const item = items[n]
  useEffect(() => {
    // have the next pictures ready before they are needed
    const soon = new Set(items.slice(n + 1).map((i) => i.ex.id))
    soon.delete(item.ex.id)
    for (const id of [...soon].slice(0, 1)) void loadFigure(id).catch(() => {})
  }, [n, items, item.ex.id])

  const bars = useMemo(() => {
    const total = items[items.length - 1].group + 1
    return Array.from({ length: total }, (_, g) => {
      const mine = items.map((it, i) => (it.group === g ? i : -1)).filter((i) => i >= 0)
      return mine.filter((i) => i < n).length / mine.length
    })
  }, [items, n])

  const working = view.phase === 'work'
  const easing = working && !item.ex.tempo && item.move > 0
  const moving = easing && view.t < item.move
  const beat = beatNow(view)
  // the second time on the same side the position is known: then there is something to imagine instead, where that helps
  const known = items.slice(0, n).some((x) => x.ex.id === item.ex.id && x.side === item.side)
  const calm = working && !paused && known && item.ex.mind ? item.ex.mind : item.ex.cue
  const said = paused ? calm : beat ? beat.text : moving ? 'Slowly in and out' : easing && view.t < item.move + 5 ? 'Now stay' : calm
  const side = item.side ? (items.find((i) => i.track === item.track && i.group === item.group && i.side)?.side === item.side ? 'First side' : 'Other side') : ''
  // "Hold 30 seconds", "Keep moving", or only the time when it is a bit of both
  const what = item.ex.tempo ? 'Keep moving' : `${item.move > 0 ? '' : 'Hold '}${clock(item.seconds)}`
  // the first time: what to do when something hurts, or why something that is no stretch is here
  const note = item.ex.risk ?? item.ex.why?.replace(/^./, (x) => x.toUpperCase()).concat('.')
  const seconds = left(view)

  return (
    <motion.div className="absolute inset-0 flex flex-col side:grid side:grid-cols-2 side:grid-rows-[auto_minmax(0,1fr)] side:gap-x-6 side:px-safe" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
      onClick={() => { if (!paused) pause() }}>
      <header className="pt-safe relative z-10 px-6 side:static side:col-start-2 side:px-0">
        <div className="flex h-6 items-center gap-1.5" role="img" aria-label={`${item.group + 1} of ${bars.length}`}>
          {bars.map((b, i) => (
            <span key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-lamp-2">
              <span className="block h-full origin-left rounded-full bg-ivory transition-transform duration-500" style={{ transform: `scaleX(${i === item.group ? Math.max(b, 0.08) : b})` }} />
            </span>
          ))}
        </div>
        {paused && (
          <button className="press absolute top-full left-3 z-10 grid size-12 place-items-center text-ivory side:top-3 side:left-[max(env(safe-area-inset-left),0.75rem)]" onClick={(e) => { e.stopPropagation(); onEnd(run.current) }} aria-label="End session"><X size={26} /></button>
        )}
      </header>

      <div className="relative mx-auto aspect-square w-full figure-fit shrink-0 side:col-start-1 side:row-start-1 side:row-span-2 side:aspect-auto side:h-full side:max-w-none">
        <AnimatePresence initial={false}>
          <motion.div key={`${item.ex.id}${item.side ?? ''}`} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <Stage id={item.ex.id} mirror={item.side === 'right'} heat={heat} label={`${item.ex.name}. ${item.ex.cue}`} className="size-full"
              mode={paused || !working ? 'show' : item.ex.tempo || moving ? 'reps' : 'hold'} tempo={item.ex.tempo ?? 4} stay={item.ex.stay} />
          </motion.div>
        </AnimatePresence>
      </div>

      <section className="flex min-h-0 flex-1 flex-col items-center px-6 text-center side:col-start-2 side:overflow-y-auto side:px-0 side:pt-3">
        <h1 className="wide shrink-0 text-[1.75rem] side:text-2xl leading-tight font-semibold tracking-[-0.01em]">{item.ex.name}</h1>
        <p className={`mt-1.5 min-h-[2.75em] shrink-0 text-[1.25rem] leading-snug text-balance transition-colors duration-300 side:min-h-0 ${said !== calm || !working || paused ? 'text-ivory' : 'text-ash'}`} aria-live="polite"><Phrases text={said} /></p>

        <div className="pb-safe flex w-full flex-1 flex-col items-center justify-end">
          {paused ? (
            <>
              <div className="mb-auto space-y-2 pt-3 pb-2 text-[1.0625rem] leading-snug text-ash">
                <p>{[side, working ? `${seconds} seconds left` : ''].filter(Boolean).join(', ')}</p>
                {item.ex.risk && <p className="text-balance text-ivory"><Phrases text={item.ex.risk} /></p>}
              </div>
              <button className="press h-16 w-full shrink-0 rounded-full bg-ivory text-xl font-semibold text-night side:mt-2 side:h-14" onClick={() => goOn(working ? { ...run.current, lead: LEAD } : run.current)}>Continue</button>
              <div className="mt-2 grid w-full shrink-0 auto-cols-fr grid-flow-col text-[1.0625rem] font-medium text-ivory side:mt-0">
                <button className="press h-14" onClick={() => goOn(again(run.current))}>Again</button>
                {canEase(view) ? <button className="press h-14" onClick={() => goOn(ease(run.current))}>Easier</button> : null}
                <button className="press h-14" onClick={() => goOn(skip(run.current))}>Skip</button>
              </div>
            </>
          ) : !working ? (
            <>
              <div className="mb-auto space-y-2 pt-3 pb-2 text-[1.0625rem] leading-snug text-ash">
                <p>{side ? `${side}, ${what.toLowerCase()}` : what}</p>
                {item.fresh && note && <p className="text-balance"><Phrases text={note} /></p>}
              </div>
              <button className="press relative h-16 w-full shrink-0 overflow-hidden rounded-full bg-lamp-2 text-xl font-semibold text-ivory" onClick={(e) => { e.stopPropagation(); play('start'); set(go(run.current)) }}>
                <span key={`${n}`} className="absolute inset-0 origin-left bg-ivory/16" style={{ transform: `scaleX(${Math.min(view.t / item.ready, 1)})`, transition: 'transform 1s linear' }} />
                <span className="relative">I’m ready</span>
              </button>
              <div className="h-16 shrink-0 side:h-3" />
            </>
          ) : (
            <div className="flex w-full flex-1 flex-col items-center justify-center">
              <p className="h-7 text-[1.0625rem] text-ash">{beat?.sound === 'press' ? 'Half your strength, 10 seconds' : side}</p>
              <div role="timer" aria-label={`${seconds} seconds left`} className={`timer leading-none font-semibold transition-opacity duration-300 ${view.lead > 0 ? 'opacity-35' : ''}`}>
                <Digits value={view.lead > 0 ? Math.ceil(view.lead) : seconds} wide={view.t / item.seconds} />
              </div>
              <p className={`h-6 text-[1.0625rem] text-ash transition-opacity duration-500 ${hint ? '' : 'opacity-0'}`}>Tap to pause</p>
            </div>
          )}
        </div>
      </section>
    </motion.div>
  )
}