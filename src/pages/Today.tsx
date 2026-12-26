import { AnimatePresence, motion } from 'motion/react'
import { shareCopy, type Flex } from '@/app/useFlex'
import { THING } from '@/app/things'
import { alsoOf, coverOf, doseOf, QUIET, rowsOf } from '@/app/words'
import { exerciseOf } from '@/engine/plan'
import { toGo } from '@/engine/run'
import type { Need, Place } from '@/engine/types'
import { Main, Pill, Round, Seg, Thumb } from '@/ui/bits'
import { Bed, Close, Dawn, House, Play, Tick, Tune } from '@/ui/icons'
import { SOFT } from '@/ui/ease'
import { Film } from '@/ui/Film'
import { pictureOf } from '@/ui/photos'
import { Scroller } from '@/ui/Scroller'
import { Week } from '@/ui/Week'
import { isMorning } from '@/lib/day'
import { cn } from 'cn'

/* The first page: what comes today, how long, and one button. Everything else is below it. */

interface Props {
  flex: Flex
  short: boolean
  onShort: (yes: boolean) => void
  onStretch: (id: string) => void
  onSettings: () => void
  onStalled: (track: string) => void
}

export function Today({ flex, short, onShort, onStretch, onSettings, onStalled }: Props) {
  const { live, done, state } = flex
  const plan = live?.plan ?? (short && !done ? flex.short : flex.plan), { session } = plan, bed = plan.place === 'bed'
  const ex = coverOf(session, plan.items) ?? exerciseOf(state, session.hero)
  const left = live ? Math.max(1, Math.round(toGo(live.run) / 60)) : plan.minutes, mins = (n: number) => `${n} ${n > 1 ? 'minutes' : 'minute'}`
  const rows = rowsOf(live ? live.run.items.slice(live.run.n) : plan.items)
  const sub = live ? `${mins(left)} left` : done ? `Tomorrow, ${mins(plan.minutes)}` : plan.light ? 'One easy round of everything' : plan.sore ? 'Soft where you are sore' : plan.early ? 'Easy on your back this early' : alsoOf(session, plan.items)
  const needs = live || done || short ? [] : flex.needs
  const morning = isMorning(flex.now), early = morning && !state.up?.match(`always|${flex.today}`)
  return (
    <Scroller her={<Film id={pictureOf(ex.id, bed)} label={ex.name} />} top={<div className="flex items-start justify-between pr-5 pl-6"><Week state={state} today={flex.today} className="pt-[3px]" /><Round label="Settings" glass data-do="settings" onClick={onSettings}><Tune /></Round></div>}>
      <div data-screen="today" data-session={session.id} data-ex={ex.id} data-where={flex.place} data-state={live ? 'left' : done ? 'done' : 'ready'}>
        {done && <p className="mb-1 flex items-center gap-2 text-acc"><span className="text-[17px]"><Tick /></span>Done for today</p>}
        <h1 className="t1">{session.title}</h1>
        <p className="mt-[5px] min-h-[22px] text-ink2">{sub}</p>

        <Small flex={flex} onStalled={onStalled} />

        {!live && !done && (
          <div className="sideways -mx-6 mt-[18px] gap-2 px-6">
            <Seg name="How long" all={[['full', `${flex.plan.minutes} min`], ['short', `${flex.short.minutes} min`]]} on={short ? 'short' : 'full'} onPick={(x) => onShort(x === 'short')} />
            <Where place={flex.place} kit={state.kit.length > 0 || flex.place === 'home'} morning={morning} onPick={flex.setPlace} />
            {/* the back is stiff and full of water in the first hour: what bends it far waits until then */}
            {morning && <Pill glass on={early} data-do="early" className="flex-none" onClick={() => flex.early(!early)}><Dawn />Just up</Pill>}
          </div>
        )}
        <Main data-do={live ? 'goon' : 'start'} aria-label={live ? `Go on, ${mins(left)} left` : done ? 'Do it now' : `Start, ${mins(plan.minutes)}`} quiet={done} className={live || done ? 'mt-[18px]' : 'mt-[14px]'} onClick={() => (live ? flex.goOn() : flex.start(short && !done))}><Play />{live ? 'Go on' : done ? 'Do it now' : 'Start'}</Main>
        {live && <button type="button" data-do="drop" className="press s15 mt-1 block h-11 w-full text-center font-medium text-ink2" onClick={flex.drop}>End it here</button>}

        {needs.length > 0 && (
          <div className="mt-5" data-needs>
            <p className="s13 text-ink2">Have this ready, or tap what is not here</p>
            <div className="mt-2 flex flex-wrap gap-2">{needs.map((n) => <Thing key={n} need={n} gone={flex.missing.includes(n)} onGone={(x) => flex.notHere(n, x)} />)}</div>
          </div>
        )}

        <ul className="mt-5">
          {rows.map((r) => (
            <li key={r.key} className="border-t-[0.5px] first:border-t-0">
              <button type="button" data-row={r.ex.id} className="press flex w-full items-center gap-[14px] py-2" onClick={() => onStretch(r.ex.id)}>
                <Thumb id={pictureOf(r.ex.id, bed)} /><span className="flex-1">{r.ex.name}</span><span className="s15 tn text-right text-ink2">{doseOf(r)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Scroller>
  )
}

/** Where: anywhere is the rule, the two others are one tap. The name stands on the one that is on. */
function Where({ place, kit, morning, onPick }: { place: Place; kit: boolean; morning: boolean; onPick: (p: Place) => void }) {
  const all = [...(kit ? [['home', 'At home', House] as const] : []), ['bed', 'In bed', Bed] as const]
  return all.map(([id, text, Sign]) => {
    const on = place === id, named = (!kit && !morning) || on
    return <Pill key={id} glass on={on} aria-label={text} data-place={id} className={cn('flex-none', !named && 'w-11 px-0')} onClick={() => onPick(on ? 'anywhere' : id)}><Sign />{named && text}</Pill>
  })
}

const Thing = ({ need, gone, onGone }: { need: Need; gone: boolean; onGone: (gone: boolean) => void }) => (
  <button type="button" data-need={need} aria-pressed={!gone} className={cn('press chip flex items-center gap-[7px]', gone && 'text-ink3 line-through decoration-1')} onClick={() => onGone(!gone)}>
    <span className={cn('text-[15px]', !gone && 'text-acc')}>{gone ? <Close /> : <Tick />}</span>{THING[need]}
  </button>
)

/** One small question, now and then. */
function Small({ flex, onStalled }: { flex: Flex; onStalled: (track: string) => void }) {
  const { small, live, done } = flex, q = live || done ? undefined : small
  const [text, yes, no] = !q ? [] : q.kind === 'quiet' ? [QUIET[q.spot], ['Yes', () => flex.quiet(true)], ['Not yet', () => flex.quiet(false)]] as const
    : q.kind === 'sit' ? ['Does sitting hurt high up under your butt?', ['Yes', () => flex.hurts('sitbone', false)], ['No', flex.sits]] as const
      : q.kind === 'up' ? ['Are you up for an hour before you train?', ['Yes', () => flex.early(false, true)], ['No', () => flex.early(true, true)]] as const
      : q.kind === 'copy' ? ['Save a copy of your progress?', ['Save', () => void shareCopy().then((ok) => { if (ok) flex.copied() })], ['Not now', flex.copied]] as const
        : ['Six weeks on this step is normal. More help?', ['Yes', () => onStalled(q.track)], ['No', () => flex.stalled('unsure')]] as const
  return (
    <AnimatePresence initial={false}>
      {q && yes && no && (
        <motion.div key={q.kind} className="overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.36, ease: SOFT }}>
          <div className="mt-[14px] flex items-center gap-[6px] rounded-[26px] bg-fill py-[7px] pr-[7px] pl-4" data-small={q.kind}>
            <p className="s15 min-w-0 flex-1 pr-1 font-medium text-balance">{text}</p>
            <Pill data-do="no" className="px-[14px]" onClick={no[1]}>{no[0]}</Pill><Pill data-do="yes" className="px-[14px]" onClick={yes[1]}>{yes[0]}</Pill>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
