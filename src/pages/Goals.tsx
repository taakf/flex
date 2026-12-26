import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown } from 'lucide-react'
import { EX } from '@/engine/exercises'
import { daysTrained, exerciseOf, levelOf, nextRung, trains, wayOf } from '@/engine/plan'
import { GOALS, TRACKS } from '@/engine/program'
import type { State } from '@/engine/types'
import { stepName } from '@/engine/view'
import { capital } from '@/app/words'
import { Painted, Pic } from '@/ui/bits'
import { SOFT } from '@/ui/ease'
import { List } from '@/ui/List'
import { Over } from '@/ui/Over'
import { boxOf, drawn } from '@/ui/photos'
import { ahead, openFrom, useScene } from '@/ui/Room'
import { useSize } from '@/ui/size'
import { LINE, lowOf } from '@/ui/Tabs'
import { cn } from 'cn'

/* Where it all leads: seven goals, one large picture each, and how far one is. Behind each: where one stands, what comes next, what is done. */

/** Of a goal the picture where it ends, or, while there is none of that, the last of its steps there is one of. */
export const pictureFor = (g: (typeof GOALS)[number]) => [g.picture, ...g.way.flatMap((t) => TRACKS[t].levels.map((l) => l.ex)).reverse()].find(drawn)!
/** How much of the photograph is seen: from a little above her head to a little below the floor. The feet are the goal of one of them. */
const topOf = (goal: string, id: string) => (goal === 'feet' ? 0.4 : Math.max(boxOf(id)[1] - 0.05, 0.02)), LOW = 0.8

const Steps = ({ step, all, className }: { step: number; all: number; className?: string }) => <span className={cn('tn font-light', className)}>{step}<span className="text-ink3">/{all}</span></span>

export function Goals({ state, onGoal }: { state: State; onGoal: (id: string) => void }) {
  const s = useSize(), days = daysTrained(state), W = s.land ? (s.W - 4) / 3 : s.W
  return (
    <List name="goals">
      <div className={s.land ? 'grid grid-cols-3 gap-0.5' : ''} style={s.land ? { paddingTop: s.st + 52 } : undefined}>
        {GOALS.map((g, i) => {
          const [reached, all] = wayOf(state, g.id), id = pictureFor(g), top = s.land ? LOW - 0.52 : topOf(g.id, id)
          return (
            <button key={g.id} type="button" data-goal={g.id} aria-label={`${g.title}, step ${Math.max(reached, 1)} of ${all}`} className={cn('relative block w-full text-left', i && !s.land && 'mt-0.5')} style={{ height: (LOW - top) * 1.5 * W }}
              onPointerDown={() => ahead([id])} onClick={(e) => { openFrom(e.currentTarget.querySelector<HTMLElement>('.tall'), id, true); onGoal(g.id) }}>
              <span className="tall absolute inset-0 overflow-hidden" data-top={top}><Painted id={id} rows={[top, LOW]} alt="" draggable={false} loading={i > 2 ? 'lazy' : undefined} decoding="async" className="absolute left-0 w-full" style={{ top: -top * 1.5 * W }} /></span>
              {/* while the end of a picture lies under the three words, its title waits above them */}
              <span className="absolute inset-0 flex flex-col justify-end overflow-clip" style={{ paddingTop: (LOW - top) * 1.5 * W * 0.36 }}>
                <span className="sticky block" style={s.land ? undefined : { bottom: lowOf(s.sb) + LINE + 42 }}>
                  <i className="absolute inset-x-0 -top-[100px] h-[400px]" style={{ background: 'linear-gradient(transparent, color-mix(in srgb, var(--bg) 85%, transparent) 150px)' }} />
                  <span className={cn('relative flex items-end justify-between', s.land ? 'gap-2 px-4 pb-3' : 'gap-4 px-6 pb-4')}><span className={s.land ? 't22' : 't28'}>{g.title}</span><Steps step={Math.max(reached, 1)} all={all} className={s.land ? 'text-[22px] leading-7' : 'text-[28px] leading-[34px]'} /></span>
                </span>
              </span>
            </button>
          )
        })}
      </div>
      <i className={cn('pointer-events-none absolute inset-x-0 top-0 bg-linear-to-b to-transparent', s.bar ? 'from-bg' : 'from-bg/75')} style={{ height: s.st + 110 }} />
      <div className="absolute inset-x-6 flex items-baseline justify-between" style={{ top: s.st + 4, ...(s.land ? { left: s.sl + 4 } : {}) }}><h1 className="t34">Goals</h1>{days > 0 && <p className="text-ink2">{days} {days > 1 ? 'days' : 'day'}</p>}</div>
    </List>
  )
}

export function Goal({ state, goal, grown, onBack, onStretch }: { state: State; goal: string; grown?: boolean; onBack: () => void; onStretch: (id: string) => void }) {
  const g = GOALS.find((x) => x.id === goal)!, [reached, all] = wayOf(state, goal)
  useScene({ id: pictureFor(g), high: true })
  return (
    <Over name={g.title} grown={grown} onBack={onBack}>
      <div data-goal={goal}>
        <div className="flex items-end justify-between gap-4"><h1 className="t34">{g.title}</h1><Steps step={Math.max(reached, 1)} all={all} className="text-[34px] leading-10" /></div>
        {g.way.map((t) => <Ladder key={t} state={state} track={t} title={g.way.length > 1 ? TRACKS[t].title : undefined} onStretch={onStretch} />)}
        {g.help.length > 0 && <h2 className="t22 mt-10 mb-2">Helps on the way</h2>}
        {g.help.map((t) => { const ex = exerciseOf(state, t); return <Row key={t} id={ex.id} name={capital(stepName(t, ex))} sub={`Step ${levelOf(state, t) + 1} of ${TRACKS[t].levels.length}`} onClick={() => onStretch(ex.id)} /> })}
      </div>
    </Over>
  )
}

function Row({ id, name, sub, is, onClick }: { id: string; name: string; sub?: string; is?: string; onClick: () => void }) {
  return (
    <button type="button" data-rung={id} data-is={is} aria-current={is === 'now' ? 'step' : undefined} className="press flex w-full items-center gap-4 py-2 text-left" onPointerDown={() => ahead([id])} onClick={onClick}>
      <Pic id={id} className="h-24 w-32" /><span className="min-w-0 flex-1"><b className="block font-semibold text-balance">{name}</b>{sub && <span className={cn('block pt-0.5', is === 'now' ? 'text-acc' : 'text-ink2')}>{sub}</span>}</span>
    </button>
  )
}

/** One ladder: the step one is on, what comes after it, and, folded, what is behind one. */
function Ladder({ state, track, title, onStretch }: { state: State; track: string; title?: string; onStretch: (id: string) => void }) {
  const { levels } = TRACKS[track], on = trains(state, track), now = on ? levelOf(state, track) : -1, next = on ? nextRung(state, track) : 0, [open, setOpen] = useState(false)
  const row = (i: number) => <li key={levels[i].ex}><Row id={levels[i].ex} is={i === now ? 'now' : i < now ? 'ok' : 'far'} name={capital(stepName(track, EX[levels[i].ex]))} sub={i === now ? 'Now' : i === next ? 'Next' : undefined} onClick={() => onStretch(levels[i].ex)} /></li>
  return (
    <div className="mt-5">
      {title && <h2 className="t22 mt-9 mb-2">{title}</h2>}
      <ol>{levels.flatMap((_, i) => (i >= Math.max(now, 0) ? [row(i)] : []))}</ol>
      {now > 0 && (
        <>
          <button type="button" data-do="behind" aria-expanded={open} className="press mt-1 flex h-12 items-center gap-1 text-ink2" onClick={() => setOpen(!open)}>{now} {now > 1 ? 'steps' : 'step'} behind you<motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.25, ease: SOFT }}><ChevronDown size={18} strokeWidth={2.2} /></motion.span></button>
          <AnimatePresence initial={false}>{open && <motion.ol className="overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: SOFT }}>{levels.flatMap((_, i) => (i < now ? [row(i)] : [])).reverse()}</motion.ol>}</AnimatePresence>
        </>
      )}
    </div>
  )
}
