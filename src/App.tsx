import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { useFlex } from '@/app/useFlex'
import type { Goal as Aim } from '@/engine/types'
import { daysTrained, pains } from '@/engine/plan'
import { Camera } from '@/pages/Camera'
import { Done, Just } from '@/pages/Done'
import { Goal, Goals } from '@/pages/Goals'
import { Hurts } from '@/pages/Hurts'
import { Look } from '@/pages/Photos'
import { Player } from '@/pages/Player'
import { Install, Intro } from '@/pages/Rare'
import { Sheet } from '@/pages/Sheet'
import { Stretch, Stretches } from '@/pages/Stretches'
import { Today } from '@/pages/Today'
import { page } from '@/ui/ease'
import { Paint } from '@/ui/painted'
import { below, closeInto, Layer, Room, under } from '@/ui/Room'
import { colourOf } from '@/ui/rooms'
import { useSize } from '@/ui/size'
import { Tabs, type Tab } from '@/ui/Tabs'

/* Four layers, and never more: at the bottom the two lists, over them the room, in the room the words of one page, and at the lower edge the three
   words that lead from page to page. */

type Nav = Navigator & { standalone?: boolean }
/** Safari on the iPhone, not opened from the home screen. */
const inTab = (navigator as Nav).standalone === false && /iPhone|iPod/.test(navigator.userAgent)
/** Said once, and not asked again: it stays in Safari. In the settings the way to the home screen is still there. */
const STAYS = 'flex.here'
const stays = (() => { try { return !!localStorage.getItem(STAYS) } catch { return false } })()

/** Pages that were opened from others; the last one is seen. `grown`: it came out of a picture in a list. */
interface Open { page: 'goal' | 'stretch' | 'hurts' | 'camera' | 'look'; id: string; grown?: boolean }

/** One stretch on its own is not kept: a session that was left in the middle still waits there. */
const nothing = () => {}

export default function App() {
  const size = useSize()
  const [here, setHere] = useState(!inTab || stays)
  const [tab, setTab] = useState<Tab>('today')
  const [open, setOpen] = useState<Open[]>([])
  const [sheet, setSheet] = useState(false)
  /** one stretch on its own was done to its end */
  const [just, setJust] = useState(false)
  const flex = useFlex(here, tab === 'today' && !open.length && !sheet)
  const { state, screen, live, today, solo } = flex
  const quiet = state.sound === 'off' && !state.voice

  // in bed at night the lamp is low and the words are warm; in the afternoon a bed is only a bed
  const hour = flex.now.getHours(), night = (hour >= 21 || hour < 6) && ((screen === 'play' && live?.plan.place === 'bed') || (screen !== 'play' && !solo && flex.place === 'bed'))
  const colour = colourOf(state.room)
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('night', night)
    document.documentElement.dataset.room = colour.id
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', night ? '#000000' : colour.ground)
  }, [night, colour])

  // the second half of a double tap would land on whatever the first half brought up
  const last = useRef({ t: 0, x: -100, y: 0, keys: false }), shown = useRef(0)
  useLayoutEffect(() => { shown.current = performance.now() }, [screen, open.length, flex.intro, here, solo])
  const oneTap = (e: MouseEvent) => {
    const l = last.current, keys = !!(e.target as Element).closest('.keys')
    // detail 0: a key, not a finger. The keys of a session may be tapped as fast as one likes, one after the other
    if (e.detail > 0 && !(keys && l.keys) && Math.abs(e.timeStamp - Math.max(l.t, shown.current)) < 350 && Math.hypot(e.clientX - l.x, e.clientY - l.y) < 40) e.stopPropagation()
    else last.current = { t: e.timeStamp, x: e.clientX, y: e.clientY, keys }
  }

  const covered = open.length > 0
  useLayoutEffect(() => { below(!covered) }, [covered])
  const push = (o: Open) => setOpen((x) => [...x, o])
  const back = () => { if (open.at(-1)?.grown) closeInto(); setOpen((x) => x.slice(0, -1)) }
  const stretch = (id: string, grown?: boolean) => push({ page: 'stretch', id, grown })
  const home = !here || screen !== 'today' || flex.intro || solo || just ? undefined : tab
  // one stretch on its own began on its page: there one is again afterwards
  const full = !here ? <Install key="install" onHere={() => { try { localStorage.setItem(STAYS, '1') } catch { /* full, or private */ } setHere(true) }} />
    : solo ? <Player key={`solo${solo.start}`} start={{ state, live: solo }} place="anywhere" solo quiet={quiet} onQuiet={flex.mute} keep={nothing} onOver={(x) => { setJust(true); flex.leaveAlone(x) }} onLeave={flex.leaveAlone} onHurts={(spot, kind) => { flex.hurts(spot, kind); flex.leaveAlone({ state, live: solo }); setTab('today'); setOpen([{ page: 'hurts', id: '' }]) }} />
      : just ? <Just key="just" onClose={() => setJust(false)} />
      : screen === 'play' && live ? <Player key={`play${live.start}`} start={{ state, live }} place={live.plan.place} first={!daysTrained(state)} quiet={quiet} onQuiet={flex.mute} keep={flex.keep} onOver={flex.finish} onLeave={flex.leave} />
        : screen === 'done' && flex.ended ? <Done key="done" flex={flex} onPhoto={(id) => { flex.close(); setTab('goals'); setOpen([{ page: 'goal', id }, { page: 'camera', id }]) }} onClose={(read) => { setTab('today'); setOpen([]); flex.close(read) }} />
          : flex.intro ? <Intro key="intro" onStart={flex.introduced} onBack={flex.leaveIntro} /> : undefined

  return (
    <MotionConfig reducedMotion="user"><Paint value={colour}>
      <main data-sheet={(sheet && !!home) || undefined} className="fixed inset-0 overflow-hidden bg-bg text-ink" onClickCapture={oneTap}>
        <AnimatePresence initial={false}>
          {home && home !== 'today' && <motion.div key={home} className="absolute inset-0" inert={covered} {...page}><motion.div className="absolute inset-0" style={{ opacity: under }}>{home === 'goals' ? <Goals state={state} onGoal={(id) => push({ page: 'goal', id, grown: true })} /> : <Stretches state={state} onStretch={(id) => stretch(id, true)} onSteps={(id) => push({ page: 'goal', id, grown: true })} />}</motion.div></motion.div>}
        </AnimatePresence>
        <Room size={size} dark={night} bed={!!state.linen} colour={colour} />
        {size.bar && <i aria-hidden className="bar-fade" data-off={(home && home !== 'today' && !open.length) || undefined} />}
        <AnimatePresence initial={false}>
          {home === 'today' && <Layer key="today" on={!open.length}><Today flex={flex} onStretch={stretch} onSheet={() => setSheet(true)} onHurts={() => push({ page: 'hurts', id: '' })} /></Layer>}
          {home && open.map((o, i) => (
            <Layer key={`${i}${o.page}${o.id}`} on={i === open.length - 1}>
              {o.page === 'goal' ? <Goal state={state} goal={o.id} today={today} grown={o.grown} onBack={back} onStretch={stretch} onLook={(id) => push({ page: 'look', id })} onPhoto={(id, off) => (id === 'front' || id === 'middle' ? flex.photo(id, off ? 'later' : 'now') : push({ page: 'camera', id }))} />
                : o.page === 'camera' ? <Camera goal={o.id as Aim} onClose={back} />
                : o.page === 'look' ? <Look of={o.id} today={today} onBack={back} />
                : o.page === 'stretch' ? <Stretch id={o.id} state={state} grown={o.grown} onBack={back} onDo={() => flex.alone(o.id)} onLevel={flex.choose} onOut={flex.takeOut} />
                  : <Hurts hurt={pains(state)} sore={state.sore === today} soreAt={state.soreAt} onBack={back} onPick={flex.hurts} onSore={flex.sore} onGone={(spot, yes) => flex.quiet(yes, spot)} onWrong={flex.notHurt} />}
            </Layer>
          ))}
          {full && <Layer key={full.key}>{full}</Layer>}
        </AnimatePresence>
        <Tabs at={tab} off={!home || open.length > 0} onGo={setTab} />
        <Sheet flex={flex} open={sheet && !!home} onOpen={setSheet} onHurts={() => { setSheet(false); push({ page: 'hurts', id: '' }) }} onInstall={inTab ? () => { setSheet(false); setHere(false) } : undefined} />
      </main>
    </Paint></MotionConfig>
  )
}
