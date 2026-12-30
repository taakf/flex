import { AnimatePresence, motion } from 'motion/react'
import { useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { MotionConfig } from 'motion/react'
import { LookIs, roomOf, useApply } from '@/app/look'
import { useFlex } from '@/app/useFlex'
import { daysTrained, pains, settle } from '@/engine/plan'
import type { Goal as Aim } from '@/engine/types'
import { Camera } from '@/pages/Camera'
import { Change } from '@/pages/Change'
import { Done, Just } from '@/pages/Done'
import { Hurts } from '@/pages/Hurts'
import { Look, Shots } from '@/pages/Photos'
import { Player } from '@/pages/Player'
import { Goal, History, Milestones, Progress, Review } from '@/pages/Progress'
import { Install, Intro } from '@/pages/Rare'
import { Settings } from '@/pages/Settings'
import { Stretch, Stretches } from '@/pages/Stretches'
import { DayPage, PlanPage, Today } from '@/pages/Today'
import { glide, SOFT } from '@/ui/ease'
import { Nav, type Tab } from '@/ui/Nav'
import { Layer, Seen } from '@/ui/Page'

/* Four pages with the bar at the foot, over them the pages one opens from there, and over everything what fills the whole phone: a session, its end, and the two pages that are seen once. */

type Phone = Navigator & { standalone?: boolean }
/** Safari on the iPhone, not opened from the home screen. */
const inTab = (navigator as Phone).standalone === false && /iPhone|iPod/.test(navigator.userAgent)
/** Said once, and not asked again: it stays in Safari. In the settings the way to the home screen is still there. */
const STAYS = 'flex.here'
const stays = (() => { try { return !!localStorage.getItem(STAYS) } catch { return false } })()

/** Pages that were opened from others; the last one is seen. */
interface Open { page: 'goal' | 'stretch' | 'hurts' | 'camera' | 'look' | 'plan' | 'day' | 'history' | 'marks' | 'review' | 'photos'; id?: string; /** which one it is, counted: the same page opened again while it still leaves is a new one */ k?: number }
let opened = 0

/** One stretch on its own is not kept: a session that was left in the middle still waits there. */
const nothing = () => {}
const full = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, pointerEvents: 'none' as const }, transition: { duration: 0.24, ease: SOFT } }

export default function App() {
  const [here, setHere] = useState(!inTab || stays)
  const [tab, setTab] = useState<Tab>('today')
  const [open, setOpen] = useState<Open[]>([])
  const [sheet, setSheet] = useState(false)
  /** one stretch on its own was done to its end */
  const [just, setJust] = useState(false)
  const flex = useFlex(here, tab === 'today' && !open.length && !sheet)
  const { state, screen, live, today, solo } = flex
  const quiet = state.sound === 'off' && !state.voice

  // in bed at night it is dark, whatever was chosen; in the afternoon a bed is only a bed
  const hour = flex.now.getHours(), night = (hour >= 21 || hour < 6) && ((screen === 'play' && live?.plan.place === 'bed') || (screen !== 'play' && !solo && flex.place === 'bed'))
  const look = useApply(state, night)

  // the second half of a double tap would land on whatever the first half brought up
  const last = useRef({ t: 0, x: -100, y: 0, keys: false }), shown = useRef(0)
  useLayoutEffect(() => { shown.current = performance.now() }, [screen, open.length, flex.intro, here, solo])
  const oneTap = (e: MouseEvent) => {
    const l = last.current, keys = !!(e.target as Element).closest('.keys')
    // detail 0: a key, not a finger. The keys of a session may be tapped as fast as one likes, one after the other
    if (e.detail > 0 && !(keys && l.keys) && Math.abs(e.timeStamp - Math.max(l.t, shown.current)) < 350 && Math.hypot(e.clientX - l.x, e.clientY - l.y) < 40) e.stopPropagation()
    else last.current = { t: e.timeStamp, x: e.clientX, y: e.clientY, keys }
  }

  const push = (page: Open['page'], id?: string) => setOpen((x) => [...x, { page, id, k: ++opened }])
  /** Back from this page, once: while it leaves it may still say so itself, and that must not close the one below it. */
  const backFrom = (o: Open) => () => setOpen((x) => (x.includes(o) ? x.slice(0, x.indexOf(o)) : x))
  const stretch = (id: string) => push('stretch', id), goal = (id: string) => push('goal', id)
  /** true: to say where one is sore. false: to say that something hurts. Nothing: what is known already */
  const hurts = (sore?: boolean) => { setSheet(false); push('hurts', sore === undefined ? undefined : sore ? 'sore' : 'pain') }
  /** taking a photo: a split has its hold in a session, everything else is taken right here */
  const photo = (id: Aim, off?: boolean) => { if (id === 'front' || id === 'middle') flex.photo(id, off ? 'off' : 'now'); else push('camera', id) }
  const ways = { onPlan: () => push('plan'), onChange: () => setSheet(true), onHurts: () => hurts(), onHistory: (day?: string) => push('history', day), onDay: (d: string) => push('day', d), onSettings: () => setTab('settings'), onMarks: () => push('marks') }

  const plays = !!solo || (screen === 'play' && !!live)
  // one stretch on its own began on its page: there one is again afterwards
  const over: [string, ReactNode] | undefined = !here ? ['install', <Install onHere={() => { try { localStorage.setItem(STAYS, '1') } catch { /* full, or private */ } setHere(true) }} />]
    : solo ? [`solo${solo.start}`, <Player start={{ state, live: solo }} flex={flex} place="anywhere" solo quiet={quiet} onQuiet={flex.mute} keep={nothing} onOver={(x) => { setJust(true); flex.leaveAlone(x) }} onLeave={flex.leaveAlone} onHurts={(spot, kind) => { flex.hurts(spot, kind); flex.leaveAlone({ state, live: solo }); setTab('today'); setOpen([{ page: 'hurts' }]) }} />]
      : just ? ['just', <Just onClose={() => setJust(false)} />]
        : screen === 'play' && live ? [`play${flex.turn}`, <Player start={{ state, live }} flex={flex} place={live.plan.place} first={!daysTrained(state)} quiet={quiet} onQuiet={flex.mute} keep={flex.keep} onOver={flex.finish} onLeave={(n) => { setOpen([]); setTab('today'); flex.leave(n) }} />]
          : screen === 'done' && flex.ended ? ['done', <Done flex={flex} onPhoto={(id) => { flex.close(); setTab('progress'); setOpen([{ page: 'goal', id }, { page: 'camera', id }]) }} onClose={(read) => { setTab('today'); setOpen([]); flex.close(read) }} />]
            : flex.intro ? ['intro', <Intro onStart={flex.introduced} onBack={flex.leaveIntro} />] : undefined

  // after a long break every step is a little lower: the pages about the steps show what the next session will do, and not where one was
  const steps = useMemo(() => settle(state, today), [state, today])
  const page = (o: Open) => { const { page: p, id } = o, back = backFrom(o); return p === 'goal' ? <Goal state={steps} goal={id!} today={today} onBack={back} onStretch={stretch} onLook={(x) => push('look', x)} onPhoto={photo} />
    : p === 'camera' ? <Camera goal={id as Aim} onClose={back} />
      : p === 'look' ? <Look of={id!} today={today} onBack={back} />
        : p === 'photos' ? <Shots state={state} today={today} onBack={back} onLook={(x) => push('look', x)} onPhoto={photo} />
          : p === 'stretch' ? <Stretch id={id!} state={steps} onBack={back} onDo={() => flex.alone(id!)} onLevel={flex.choose} onOut={flex.takeOut} />
            : p === 'plan' ? <PlanPage flex={flex} onBack={back} onStretch={stretch} onStart={() => { if (live) flex.goOn(); else flex.start(false) }} />
              : p === 'day' ? <DayPage flex={flex} d={id!} onBack={back} onStretch={stretch} />
                : p === 'history' ? <History flex={flex} from={id} onBack={back} onReview={() => push('review')} onPlan={ways.onPlan} onDay={ways.onDay} />
                : p === 'marks' ? <Milestones flex={flex} onBack={back} />
                  : p === 'review' ? <Review flex={flex} onBack={back} />
                    : <Hurts soft={id === 'sore'} pain={id === 'pain'} hurt={pains(state)} sore={state.sore === today} soreAt={state.sore === today ? state.soreAt : undefined} onBack={back} onPick={flex.hurts} onSore={flex.sore} onGone={(spot, yes) => flex.quiet(yes, spot)} onWrong={flex.notHurt} /> }

  // what lies under a session is not drawn: it is there again when that goes
  const [away, setAway] = useState(false), covers = !!over
  useLayoutEffect(() => { if (!covers) { setAway(false); return } const t = setTimeout(() => setAway(true), 320); return () => clearTimeout(t) }, [covers])
  const dark = plays ? roomOf(look).dark : look.dark
  return (
    <MotionConfig reducedMotion="user"><LookIs value={look}>
      <main className="fixed inset-0 overflow-hidden bg-canvas text-ink" onClickCapture={oneTap}>
        <Seen value={!covers}><div className="absolute inset-0" inert={covers} style={{ visibility: away ? 'hidden' : undefined }}>
          <Layer covered={open.length} z={0}>
            <AnimatePresence initial={false}>
              <motion.div key={tab} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, pointerEvents: 'none' }} transition={{ duration: 0.18, ease: SOFT }}>
                {tab === 'today' ? <Today flex={flex} {...ways} /> : tab === 'progress' ? <Progress flex={{ ...flex, state: steps }} onGoal={goal} onHistory={() => push('history')} onPhotos={() => push('photos')} onMarks={() => push('marks')} onReview={() => push('review')} />
                  : tab === 'stretches' ? <Stretches state={steps} onStretch={stretch} onSteps={goal} /> : <Settings flex={flex} onInstall={inTab ? () => setHere(false) : undefined} />}
              </motion.div>
            </AnimatePresence>
            <Nav at={tab} onGo={(t) => { if (t !== tab) setTab(t); else document.querySelector('[data-root]')?.parentElement?.scrollTo({ top: 0, behavior: glide() }) }} />
          </Layer>
          <AnimatePresence initial={false}>{open.map((o, i) => <Layer key={`${i}${o.page}${o.id ?? ''}.${o.k ?? ''}`} covered={open.length - 1 - i} z={i + 1} onBack={backFrom(o)}>{page(o)}</Layer>)}</AnimatePresence>
        </div></Seen>
        <AnimatePresence initial={false}>{over && <motion.div key={over[0]} className="absolute inset-0 z-50" {...full}>{over[1]}</motion.div>}</AnimatePresence>
        <i aria-hidden className="strip-top" data-tone={dark ? 'none' : 'black'} />
        <Change flex={flex} open={sheet && !covers && !open.length} onOpen={setSheet} onHurts={hurts} />
      </main>
    </LookIs></MotionConfig>
  )
}
