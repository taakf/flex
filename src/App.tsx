import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { useFlex } from '@/app/useFlex'
import { pains } from '@/engine/plan'
import { Done } from '@/pages/Done'
import { Goal, Goals } from '@/pages/Goals'
import { Hurts } from '@/pages/Hurts'
import { Player } from '@/pages/Player'
import { Install, Intro, Stalled } from '@/pages/Rare'
import { Settings } from '@/pages/Settings'
import { Stretch, Stretches } from '@/pages/Stretches'
import { Today } from '@/pages/Today'
import { SOFT } from '@/ui/ease'
import { useSize } from '@/ui/size'
import { Tabs, type Tab } from '@/ui/Tabs'

type Nav = Navigator & { standalone?: boolean }
/** Safari on the iPhone, not opened from the home screen. */
const inTab = (navigator as Nav).standalone === false && /iPhone|iPod/.test(navigator.userAgent)

/** Pages that lie on top of one another; the last one is seen. */
type Open = { page: 'goal' | 'stretch'; id: string } | { page: 'stalled'; id: string } | { page: 'hurts'; id: '' }

export default function App() {
  useSize()
  const [here, setHere] = useState(!inTab)
  const [tab, setTab] = useState<Tab>('today')
  const [open, setOpen] = useState<Open[]>([])
  const [sheet, setSheet] = useState(false)
  const [short, setShort] = useState(false)
  const [filter, setFilter] = useState('all')
  const flex = useFlex(here, tab === 'today' && !open.length && !sheet)
  const { state, screen, live, today, solo } = flex
  const quiet = state.sound === 'off' && !state.voice

  // in bed everything but the words is black, and they are low
  const night = (screen === 'play' && live?.plan.place === 'bed') || (screen !== 'play' && !solo && flex.place === 'bed')
  useEffect(() => {
    document.documentElement.classList.toggle('night', night)
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', night ? '#000000' : '#0b0908')
  }, [night])

  // the second half of a double tap would land on whatever the first half brought up
  const last = useRef({ t: 0, x: -100, y: 0 }), shown = useRef(0)
  useLayoutEffect(() => { shown.current = performance.now() }, [screen, open.length, flex.intro, here, solo])
  const oneTap = (e: MouseEvent) => {
    const l = last.current
    // detail 0: a key, not a finger
    if (e.detail > 0 && Math.abs(e.timeStamp - Math.max(l.t, shown.current)) < 350 && Math.hypot(e.clientX - l.x, e.clientY - l.y) < 40) e.stopPropagation()
    else last.current = { t: e.timeStamp, x: e.clientX, y: e.clientY }
  }

  const push = (o: Open) => setOpen((x) => [...x, o]), back = () => setOpen((x) => x.slice(0, -1))
  const home = !here || screen !== 'today' || flex.intro || solo ? undefined : tab
  const full = !here ? <Install key="install" onHere={() => setHere(true)} />
    : solo ? <Player key={`solo${solo.start}`} start={{ state, live: solo }} place="anywhere" solo quiet={quiet} onQuiet={flex.mute} keep={flex.keep} onOver={flex.leaveAlone} onLeave={flex.leaveAlone} onHurts={(spot, sudden) => { flex.hurts(spot, sudden); flex.leaveAlone({ state, live: solo }); setOpen([{ page: 'hurts', id: '' }]) }} />
      : screen === 'play' && live ? <Player key={`play${live.start}`} start={{ state, live }} place={live.plan.place} quiet={quiet} onQuiet={flex.mute} keep={flex.keep} onOver={flex.finish} onLeave={flex.leave} />
        : screen === 'done' && flex.ended ? <Done key="done" flex={flex} onClose={(read) => { setTab('today'); setOpen([]); flex.close(read) }} />
          : flex.intro ? <Intro key="intro" onStart={flex.introduced} onBack={flex.leaveIntro} /> : undefined

  return (
    <MotionConfig reducedMotion="user">
      <main className="fixed inset-0 overflow-hidden bg-bg text-ink" onClickCapture={oneTap}>
        {home && (
          <motion.div className="absolute inset-0" animate={{ x: open.length ? '-24%' : 0, opacity: open.length ? 0.4 : 1 }} transition={{ type: 'spring', duration: 0.5, bounce: 0 }} inert={open.length > 0}>
            <AnimatePresence initial={false}>
              <motion.div key={home} className="absolute inset-0 bg-bg" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.24 } }} exit={{ opacity: 0, transition: { duration: 0.1, delay: 0.14 } }}>
                {home === 'today' ? <Today flex={flex} short={short} onShort={setShort} onStretch={(id) => push({ page: 'stretch', id })} onSettings={() => setSheet(true)} onStalled={(id) => push({ page: 'stalled', id })} />
                  : home === 'goals' ? <Goals state={state} onGoal={(id) => push({ page: 'goal', id })} />
                    : <Stretches goal={filter} onGoal={setFilter} onStretch={(id) => push({ page: 'stretch', id })} />}
              </motion.div>
            </AnimatePresence>
            <Tabs at={home} onGo={setTab} />
          </motion.div>
        )}
        <AnimatePresence>
          {home && open.map((o, i) => (
            o.page === 'goal' ? <Goal key={`${i}${o.id}`} state={state} goal={o.id} onBack={back} onStretch={(id) => push({ page: 'stretch', id })} />
              : o.page === 'stretch' ? <Stretch key={`${i}${o.id}`} id={o.id} state={state} onBack={back} onDo={() => flex.alone(o.id)} onLevel={flex.choose} />
                : (
                  <motion.div key={`${i}${o.page}`} className="absolute inset-0 z-20" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.24 }}>
                    {o.page === 'stalled' ? <Stalled state={state} track={o.id} onPick={flex.stalled} onBack={back} />
                      : <Hurts hurt={pains(state)} sore={state.sore === today} soreAt={state.soreAt} onBack={back} onPick={flex.hurts} onSore={flex.sore} onGone={(spot) => flex.quiet(true, spot)} />}
                  </motion.div>
                )
          ))}
        </AnimatePresence>
        <AnimatePresence initial={false}>
          {full && <motion.div key={full.key} className="absolute inset-0 z-30" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.36, ease: SOFT } }} exit={{ opacity: 0, transition: { duration: 0.24 } }}>{full}</motion.div>}
        </AnimatePresence>
        <Settings flex={flex} open={sheet && !!home} onOpen={setSheet} onHurts={() => { setSheet(false); push({ page: 'hurts', id: '' }) }} />
      </main>
    </MotionConfig>
  )
}
