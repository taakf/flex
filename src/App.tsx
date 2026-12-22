import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { AnimatePresence } from 'motion/react'
import { Today } from '@/screens/Today'
import { Player } from '@/screens/Player'
import { Done, type News } from '@/screens/Done'
import { Progress } from '@/screens/Progress'
import { Install } from '@/screens/Install'
import { List } from '@/components/List'
import { Settings } from '@/components/Settings'
import { Intro } from '@/components/Intro'
import { EX } from '@/engine/exercises'
import { TRACKS } from '@/engine/program'
import { daysTrained, easier, exerciseOf, finish, levelOf, notYet, offer, placeOf, placesDiffer, plan, setLevel, settle } from '@/engine/plan'
import { begin, didOf, LEAD, share, type Run } from '@/engine/run'
import { countLeft, readLive, saveLive, type Live } from '@/engine/live'
import { keepData, update, useStore } from '@/engine/store'
import type { State } from '@/engine/types'
import { dayKey, week } from '@/lib/day'
import { setSound, sleepSound, wakeSound } from '@/lib/sound'
import { hush, setVoice, wakeVoice } from '@/lib/voice'
import { warmUp } from '@/lib/offline'
import { mayUpdate } from '@/lib/update'

type Nav = Navigator & { standalone?: boolean }
/** Safari on the iPhone, not opened from the home screen. */
const inTab = (navigator as Nav).standalone === false && /iPhone|iPod/.test(navigator.userAgent)

interface Ended { days: number; week: string[]; today: string; trained: Set<string>; news?: News; before: State; track?: string }

export default function App() {
  const state = useStore()
  const [now, setNow] = useState(() => new Date())
  const [here, setHere] = useState(!inTab)
  const [screen, setScreen] = useState<'today' | 'play' | 'done'>('today')
  const [sheet, setSheet] = useState<'' | 'list' | 'settings' | 'intro'>('')
  const [progress, setProgress] = useState(false)
  const [live, setLive] = useState<Live | null>(() => readLive())
  const [ended, setEnded] = useState<Ended | null>(null)
  const wanted = useRef(false)

  const today = dayKey(now)
  const full = useMemo(() => plan(state, now), [state, now])
  const short = useMemo(() => plan(state, now, true), [state, now])
  const trained = useMemo(() => new Set(state.log.map((e) => e.d)), [state.log])
  const places = useMemo(() => placesDiffer(state, now), [state, now])

  useEffect(() => { setSound(state.sound) }, [state.sound])
  useEffect(() => { setVoice(!!state.voice) }, [state.voice])
  useEffect(() => { mayUpdate(screen === 'today' && !sheet && !progress) }, [screen, sheet, progress])
  useEffect(() => { if (here && screen === 'today') warmUp(state) }, [here, screen, state, now])

  // every minute, and whenever the app comes back to the front
  useEffect(() => {
    const look = () => {
      if (document.visibilityState !== 'visible') return
      if (countLeft()) { setLive(null); setScreen('today') }
      setNow(new Date())
    }
    document.addEventListener('visibilitychange', look)
    const id = setInterval(look, 60_000)
    return () => { document.removeEventListener('visibilitychange', look); clearInterval(id) }
  }, [])

  const start = (isShort: boolean, asked = false) => {
    wakeSound()
    wakeVoice()
    keepData()
    if (!asked && state.log.length === 0) { wanted.current = isShort; setSheet('intro'); return }
    const p = plan(state, new Date(), isShort)
    update((s) => settle(s, dayKey()))
    const l: Live = { plan: p, run: begin(p.items), start: Date.now(), at: Date.now() }
    setSheet('')
    setLive(l)
    saveLive(l)
    setScreen('play')
  }

  const keep = (run: Run) => {
    if (!live || !readLive()) return // already counted: the player that fades out must not write it back
    const l = { ...live, plan: { ...live.plan, items: run.items }, run, at: Date.now() }
    saveLive(l)
  }

  const save = (run: Run) => {
    if (!live) return
    if (share(run) === 0) { end(run); return }
    sleepSound(run.over ? 5500 : 200)
    saveLive(null)
    setLive(null)
    const when = new Date(live.start)
    const p = { ...live.plan, items: run.items }
    const did = didOf(run)
    const before = finish(state, p, did, when, Math.max(1, Math.round(run.total / 60)))
    const track = offer(before, p, did)
    let news: News | undefined
    if (track) {
      const { levels } = TRACKS[track]
      const lv = levelOf(before, track)
      news = { ex: EX[levels[lv + 1].ex], ready: levels[lv].ready }
    }
    update(() => before)
    const day = dayKey(when)
    setEnded({ days: daysTrained(before), week: week(day), today: day, trained: new Set(before.log.map((e) => e.d)), news, before, track })
    setScreen('done')
  }

  const end = (run: Run) => {
    if (share(run) >= 0.5) { save(run); return }
    sleepSound()
    hush()
    if (share(run) === 0) { saveLive(null); setLive(null) }
    else if (live) setLive({ ...live, plan: { ...live.plan, items: run.items }, run, at: Date.now() })
    setScreen('today')
  }

  const answer = (yes: boolean) => {
    if (!ended?.track) return
    const { before, track } = ended
    update((s) => ({ ...s, tracks: (yes ? setLevel(before, track, levelOf(before, track) + 1) : notYet(before, track)).tracks }))
  }

  // the second half of a double tap would land on whatever the first half brought up
  const last = useRef({ t: 0, x: -100, y: 0 })
  const shown = useRef(0)
  useLayoutEffect(() => { shown.current = performance.now() }, [screen])
  const oneTap = (e: MouseEvent) => {
    const l = last.current
    // detail 0: a key, not a finger
    if (e.detail > 0 && Math.abs(e.timeStamp - Math.max(l.t, shown.current)) < 400 && Math.hypot(e.clientX - l.x, e.clientY - l.y) < 40) e.stopPropagation()
    else last.current = { t: e.timeStamp, x: e.clientX, y: e.clientY }
  }

  return (
    <main className="fixed inset-0 mx-auto max-w-[30rem] overflow-hidden bg-night side:max-w-none" onClickCapture={oneTap}>
      <AnimatePresence initial={false}>
        {!here ? <Install key="install" onHere={() => setHere(true)} />
          : screen === 'play' && live ? (
            <Player key={`play${live.start}`} start={live.run} hint={state.log.length < 4}
              canEase={(r) => { const i = r.items[r.n], lv = levelOf(state, i.track); return lv > 0 && !live.plan.short && i.ex.id === TRACKS[i.track].levels[lv].ex }}
              ease={(r) => {
                const x = easier(state, { ...live.plan, items: r.items }, r.n, new Date(live.start))
                if (!x) return r
                update(() => x.state)
                return { ...r, items: x.items, phase: 'ready', t: 0, lead: 0 }
              }}
              save={keep} onOver={save} onEnd={end} />
          ) : screen === 'done' && ended ? (
            <Done key="done" {...ended} onAnswer={answer} onClose={() => setScreen('today')} />
          ) : (
            <Today key="today" plan={full} shortMinutes={short.minutes} hero={full.items.find((i) => i.track === full.session.hero)?.ex ?? exerciseOf(state, full.session.hero)}
              days={trained.size + (trained.has(today) ? 0 : 1)} week={week(today)} today={today} trained={trained} place={placeOf(state, today)} places={places} open={!!live}
              onPlace={(p) => update((s) => ({ ...s, bed: p === 'bed' ? today : undefined }))}
              onStart={(isShort) => start(live ? live.plan.short : isShort)} onContinue={() => { wakeSound(); wakeVoice(); setLive((l) => l && { ...l, run: { ...l.run, lead: l.run.phase === 'work' ? LEAD : 0 } }); setScreen('play') }}
              onProgress={() => setProgress(true)} onSettings={() => setSheet('settings')} onList={() => setSheet('list')} />
          )}
      </AnimatePresence>
      <AnimatePresence>
        {progress && <Progress key="progress" state={state} onBack={() => setProgress(false)} onLevel={(t, lv) => update((s) => setLevel(settle(s, today), t, lv))} />}
      </AnimatePresence>
      <List plan={full} open={sheet === 'list'} onOpenChange={(o) => setSheet(o ? 'list' : '')} />
      <Settings state={state} open={sheet === 'settings'} onOpenChange={(o) => setSheet(o ? 'settings' : '')} />
      <Intro open={sheet === 'intro'} onOpenChange={(o) => setSheet(o ? 'intro' : '')} onGo={() => start(wanted.current, true)} />
    </main>
  )
}