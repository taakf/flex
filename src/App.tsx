import { useEffect, useMemo, useRef, useState } from 'react'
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
import { daysTrained, easier, exerciseOf, finish, levelOf, notYet, offer, placeOf, plan, setLevel, settle } from '@/engine/plan'
import { begin, didOf, share, type Run } from '@/engine/run'
import { readLive, saveLive, type Live } from '@/engine/live'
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

function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const look = () => { if (document.visibilityState === 'visible') setNow(new Date()) }
    document.addEventListener('visibilitychange', look)
    const id = setInterval(look, 60_000)
    return () => { document.removeEventListener('visibilitychange', look); clearInterval(id) }
  }, [])
  return now
}

interface Ended { days: number; week: string[]; today: string; trained: Set<string>; news?: News; before: State; track?: string }

export default function App() {
  const state = useStore()
  const now = useNow()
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

  useEffect(() => { setSound(state.sound) }, [state.sound])
  useEffect(() => { setVoice(!!state.voice) }, [state.voice])
  useEffect(() => { mayUpdate(screen === 'today' && !sheet && !progress) }, [screen, sheet, progress])
  useEffect(() => { if (here && screen === 'today') warmUp(state) }, [here, screen, state])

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
    if (!live) return
    const l = { ...live, plan: { ...live.plan, items: run.items }, run, at: Date.now() }
    saveLive(l)
  }

  const save = (run: Run) => {
    if (!live) return
    sleepSound()
    saveLive(null)
    setLive(null)
    const when = new Date(live.start)
    const p = { ...live.plan, items: run.items }
    const did = didOf(run)
    const before = finish(state, p, did, when, Math.max(1, Math.round(run.total / 60)))
    const track = offer(before, p, did)
    let news: News | undefined
    let after = before
    if (track) {
      const lv = levelOf(before, track)
      const next = TRACKS[track].levels[lv + 1]
      const sure = !!next.sure
      news = { ex: EX[next.ex], ready: TRACKS[track].levels[lv].ready, sure }
      if (!sure) after = setLevel(before, track, lv + 1)
    }
    update(() => after)
    const day = dayKey(when)
    setEnded({ days: daysTrained(after), week: week(day), today: day, trained: new Set(after.log.map((e) => e.d)), news, before, track })
    setScreen('done')
  }

  const end = (run: Run) => {
    if (share(run) >= 0.5) { save(run); return }
    sleepSound()
    hush()
    if (live) setLive({ ...live, plan: { ...live.plan, items: run.items }, run, at: Date.now() })
    setScreen('today')
  }

  const answer = (yes: boolean) => {
    if (!ended?.track) return
    const { before, track } = ended
    update((s) => ({ ...s, tracks: (yes ? setLevel(before, track, levelOf(before, track) + 1) : notYet(before, track)).tracks }))
  }

  return (
    <main className="fixed inset-0 mx-auto max-w-[30rem] overflow-hidden bg-night">
      <AnimatePresence initial={false}>
        {!here ? <Install key="install" onHere={() => setHere(true)} />
          : screen === 'play' && live ? (
            <Player key={`play${live.start}`} start={live.run} hint={state.log.length < 4}
              canEase={(r) => levelOf(state, r.items[r.n].track) > 0 && !live.plan.short}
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
            <Today key="today" plan={full} shortMinutes={short.minutes} hero={exerciseOf(state, full.session.hero)}
              days={trained.size + (trained.has(today) ? 0 : 1)} week={week(today)} today={today} trained={trained} place={placeOf(state, today)} open={!!live}
              onPlace={(place) => update((s) => ({ ...s, bed: place === 'bed' ? today : undefined }))}
              onStart={(isShort) => start(isShort)} onContinue={() => { wakeSound(); wakeVoice(); setScreen('play') }}
              onProgress={() => setProgress(true)} onSettings={() => setSheet('settings')} onList={() => setSheet('list')} />
          )}
      </AnimatePresence>
      <AnimatePresence>
        {progress && <Progress key="progress" state={state} onBack={() => setProgress(false)} onLevel={(t, lv) => update((s) => setLevel(s, t, lv))} />}
      </AnimatePresence>
      <List plan={full} open={sheet === 'list'} onOpenChange={(o) => setSheet(o ? 'list' : '')} />
      <Settings state={state} open={sheet === 'settings'} onOpenChange={(o) => setSheet(o ? 'settings' : '')} />
      <Intro open={sheet === 'intro'} onOpenChange={(o) => setSheet(o ? 'intro' : '')} onGo={() => start(wanted.current, true)} />
    </main>
  )
}