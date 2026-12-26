import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useFlex } from '@/app/useFlex'
import { nextRung, pains, type Question } from '@/engine/plan'
import { asking } from '@/engine/view'
import type { SoundMode } from '@/engine/types'
import { Ground } from '@/look/Ground'
import { Hero } from '@/look/Hero'
import { readInk } from '@/look/geo'
import { Tabs, type Tab } from '@/look/Tabs'
import { Ask } from '@/screens/Ask'
import { Done } from '@/screens/Done'
import { Hurts } from '@/screens/Hurts'
import { Install } from '@/screens/Install'
import { Intro } from '@/screens/Intro'
import { Ladder } from '@/screens/Ladder'
import { List } from '@/screens/List'
import { Player } from '@/screens/Player'
import { Progress } from '@/screens/Progress'
import { Settings } from '@/screens/Settings'
import { Stalled } from '@/screens/Stalled'
import { Today } from '@/screens/Today'

type Nav = Navigator & { standalone?: boolean }
/** Safari on the iPhone, not opened from the home screen. */
const inTab = (navigator as Nav).standalone === false && /iPhone|iPod/.test(navigator.userAgent)

type At = 'today' | 'list' | 'progress' | 'ladder' | 'next' | 'hurts' | 'settings' | 'stalled'

/** Every word is placed by its size, so nothing is drawn before the typeface is there. */
function useType() {
  const [ready, set] = useState(false)
  useEffect(() => {
    let on = true
    const go = () => { if (on) { readInk(); set(true) } }
    const late = setTimeout(go, 2500)
    void Promise.all([document.fonts.load('560 40px Commissioner'), document.fonts.load('430 20px Commissioner')]).then(go, go)
    return () => { on = false; clearTimeout(late) }
  }, [])
  return ready
}

export default function App() {
  const ready = useType()
  return ready ? <Pages /> : null
}

function Pages() {
  const [here, setHere] = useState(!inTab)
  const [at, setAt] = useState<At>('today')
  const flex = useFlex(here, at === 'today')
  const { state, screen, live, today } = flex
  const [short, setShort] = useState(false)
  const [goal, setGoal] = useState('front')
  const [q, setQ] = useState<Question>()
  const [stall, setStall] = useState('front')
  /** the page "It hurts" has asked its second question: one thing at a time, so the bar steps aside */
  const [asks, setAsks] = useState(false)
  const loud = useRef<SoundMode>('on')
  useEffect(() => { if (state.sound !== 'off') loud.current = state.sound }, [state.sound])

  // in bed everything but the figure is black, and so is the edge of the phone
  const night = (screen === 'play' && live?.plan.place === 'bed') || (screen === 'done' && flex.place === 'bed')
  useEffect(() => {
    document.documentElement.classList.toggle('night', night)
    document.documentElement.dataset.room = state.room ?? 'blue'
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--page').trim())
  }, [night, state.room])

  // the second half of a double tap would land on whatever the first half brought up
  const last = useRef({ t: 0, x: -100, y: 0 }), shown = useRef(0)
  useLayoutEffect(() => { shown.current = performance.now() }, [screen, at, flex.intro, here])
  const oneTap = (e: MouseEvent) => {
    const l = last.current
    // detail 0: a key, not a finger
    if (e.detail > 0 && Math.abs(e.timeStamp - Math.max(l.t, shown.current)) < 400 && Math.hypot(e.clientX - l.x, e.clientY - l.y) < 40) e.stopPropagation()
    else last.current = { t: e.timeStamp, x: e.clientX, y: e.clientY }
  }

  const home = () => setAt('today')
  const page = !here ? <Install key="install" onHere={() => setHere(true)} />
    : screen === 'play' && live ? (
      <motion.div key={`play${live.start}`} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.22, delay: 0.12 } }} exit={{ opacity: 0, transition: { duration: 0.12 } }}>
        <Player start={{ state, live }} place={live.plan.place} sound={state.sound} voice={!!state.voice}
          onSound={() => flex.setSound(state.sound === 'off' ? loud.current : 'off')} onVoice={() => flex.setVoice(!state.voice)}
          keep={flex.keep} onOver={flex.finish} onLeave={flex.leave} />
      </motion.div>
    ) : screen === 'done' && flex.ended ? <Done key="done" flex={flex} onClose={flex.close} />
      : flex.intro ? <Intro key="intro" onStart={flex.introduced} onBack={flex.leaveIntro} />
        : at === 'list' ? <List key="list" plan={live?.plan ?? (short ? flex.short : flex.plan)} onBack={home} />
          : at === 'progress' ? <Progress key="progress" state={state} onBack={home} onGoal={(id) => { setGoal(id); setAt('ladder') }} />
            : at === 'ladder' ? <Ladder key="ladder" state={state} goal={goal} onBack={() => setAt('progress')} onLevel={flex.choose} onNext={(x) => { setQ(x); setAt('next') }} />
              : at === 'next' && q ? <Ask key="next" ask={asking(state, q)} bed={false} onAnswer={(yes) => { const to = nextRung(state, q.track); if (yes && to !== undefined) flex.choose(q.track, to); setAt('ladder') }} />
                : at === 'settings' ? <Settings key="settings" flex={flex} onBack={home} />
                  : at === 'stalled' ? <Stalled key="stalled" state={state} track={stall} onPick={flex.stalled} onBack={home} />
                    : at === 'hurts' ? <Hurts key="hurts" tabbed onAsk={setAsks} hurt={pains(state)} sore={state.sore === today} soreAt={state.soreAt} onBack={home} onPick={flex.hurts} onSore={flex.sore} onGone={(spot) => flex.quiet(true, spot)} onUndo={flex.notHurt} />
                      : <Today key="today" flex={flex} short={short} onShort={setShort} go={(to) => { if (to === 'stalled' && flex.small?.kind === 'stall') setStall(flex.small.track); setAt(to) }} />

  const main = here && screen !== 'play' && screen !== 'done' && !flex.intro && !(at === 'hurts' && asks)
  const tab = main && (['today', 'list', 'progress', 'hurts', 'settings'] as string[]).includes(at) ? (at as Tab) : undefined

  return (
    <main className="fixed inset-0 overflow-hidden bg-page text-ink" onClickCapture={oneTap}>
      <Ground><Hero><AnimatePresence initial={false}>{page}</AnimatePresence><Tabs at={tab} dot={!!state.hurt || state.sore === today} onGo={setAt} /></Hero></Ground>
    </main>
  )
}
