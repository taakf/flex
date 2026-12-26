import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown } from 'lucide-react'
import { EX } from '@/engine/exercises'
import { cmOf, exerciseOf, levelOf, nextRung, rungOf, trains, wayOf } from '@/engine/plan'
import { GOALS, TRACKS } from '@/engine/program'
import type { State } from '@/engine/types'
import { stepName } from '@/engine/view'
import { capital } from '@/app/words'
import { Painted, Pic } from '@/ui/bits'
import { SOFT } from '@/ui/ease'
import { List } from '@/ui/List'
import { Over } from '@/ui/Over'
import { boxOf, drawn, liftOf } from '@/ui/photos'
import { ahead, openFrom, useScene } from '@/ui/Room'
import { useSize } from '@/ui/size'
import { cn } from 'cn'

/* Where it all leads: seven goals, one large picture each, and how far one is. Behind each: where one stands, what comes next, what is done. */

/** Of a goal the picture where it ends, or, while there is none of that, the last of its steps there is one of. */
export const pictureFor = (g: (typeof GOALS)[number]) => [g.picture, ...g.way.flatMap((t) => TRACKS[t].levels.map((l) => l.ex)).reverse()].find(drawn)!
/** How much of the photograph is seen: from a little above her head to a little below her, where the floor is empty and dark. There stands the title: nothing ever lies on her. */
const topOf = (id: string) => Math.max(boxOf(id)[1] - 0.05, 0.02), lowOf = (id: string) => Math.min(Math.max(boxOf(id)[3], 0.735) + 0.095, 0.925)

/** The half circle of the session, small: one piece for every step, lit as far as one has got. With a full split it is full,
    and past that it goes on below the floor on both sides, like the legs. */
const DOWN = 0.24
function Steps({ step, all, flat = all, wide }: { step: number; all: number; flat?: number; wide: number }) {
  const w = wide / 11, r = (wide - w) / 2, gap = (w * 0.75) / r, one = Math.PI / flat, at = (a: number) => `${wide / 2 - r * Math.cos(a)} ${wide / 2 - r * Math.sin(a)}`
  const light = (i: number) => ({ stroke: i < step ? 'var(--acc)' : 'var(--ink)', strokeOpacity: i < step ? 1 : 0.3 })
  return <svg aria-hidden width={wide} height={wide / 2 + 1} fill="none" strokeWidth={w} className="shrink-0 overflow-visible">{Array.from({ length: flat }, (_, i) => <path key={i} d={`M${at(i * one + (i ? gap / 2 : 0))}A${r} ${r} 0 0 1 ${at((i + 1) * one - (i < flat - 1 ? gap / 2 : 0))}`} {...light(i)} />)}{Array.from({ length: all - flat }, (_, i) => <path key={`d${i}`} d={[[-(i + 1) * DOWN, -i * DOWN - gap], [Math.PI + i * DOWN + gap, Math.PI + (i + 1) * DOWN]].map(([a, z]) => `M${at(a)}A${r} ${r} 0 0 1 ${at(z)}`).join('')} {...light(flat + i)} />)}</svg>
}

/** How many steps it is to the full split; other goals have no floor to go through. */
const flatOf = (track: string) => { const i = TRACKS[track].levels.findIndex((l) => l.step === 'Full split'); return i < 0 ? undefined : i + 1 }

export function Goals({ state, onGoal }: { state: State; onGoal: (id: string) => void }) {
  const s = useSize(), W = s.land ? (s.W - s.sl - s.sr - 72) / 3 : s.W
  // on its side a whole row with its names is seen above the three words
  const share = Math.min(0.62, (s.H - s.st - s.sb - 178) / 1.5 / W)
  return (
    <List name="goals" cover>
      <h1 className="t34 px-6 pb-3" style={{ paddingTop: s.st + 4, ...(s.land ? { paddingLeft: s.sl + 24 } : {}) }}>Goals</h1>
      <div className={s.land ? 'grid grid-cols-3 gap-x-3 gap-y-4' : ''} style={s.land ? { paddingLeft: s.sl + 24, paddingRight: s.sr + 24 } : undefined}>
        {GOALS.map((g, i) => {
          const [reached, all] = wayOf(state, g.id), id = pictureFor(g), low = lowOf(id) - (s.land ? 0.06 : 0), top = s.land ? low - share : topOf(id), high = (low - top) * 1.5 * W
          return (
            <button key={g.id} type="button" data-goal={g.id} aria-label={`${g.title}, step ${Math.max(reached, 1)} of ${all}`} className={cn('relative block w-full text-left', i && !s.land && 'mt-1')} style={{ height: high + (s.land ? 36 : 0) }}
              onPointerDown={() => ahead([id])} onClick={(e) => { openFrom(e.currentTarget.querySelector<HTMLElement>('.tall'), id, true); onGoal(g.id) }}>
              <span className="tall absolute inset-x-0 top-0 overflow-hidden" style={{ height: high }} data-top={top}><Painted id={id} rows={[top, low]} alt="" draggable={false} loading={i > 2 ? 'lazy' : undefined} decoding="async" className="absolute left-0 w-full" style={{ top: -top * 1.5 * W }} /></span>
              {/* out of the dark and into it again: no edges */}
              <i className="absolute inset-x-0 -top-px h-[22%] bg-linear-to-b from-bg from-[2px] to-transparent" /><i className="absolute inset-x-0 h-[24%] bg-linear-to-t from-bg from-[2px] to-transparent" style={{ bottom: s.land ? 35 : -1 }} />
              <span className={cn('absolute inset-x-0 bottom-0 flex items-end justify-between', s.land ? 'gap-2 pb-1' : 'gap-4 px-6 pb-4')}><span className={s.land ? cn('font-semibold whitespace-nowrap', W < 200 && (W < 165 ? 'text-[13px] tracking-tight' : 'text-[15px]')) : 't28'}>{g.title}</span><span className={s.land ? 'pb-1' : 'pb-[7px]'}><Steps step={Math.max(reached, 1)} all={all} flat={flatOf(g.way[0])} wide={s.land ? 34 : 54} /></span></span>
            </button>
          )
        })}
      </div>
    </List>
  )
}

export function Goal({ state, goal, grown, onBack, onStretch }: { state: State; goal: string; grown?: boolean; onBack: () => void; onStretch: (id: string) => void }) {
  const g = GOALS.find((x) => x.id === goal)!, [reached, all] = wayOf(state, goal)
  const id = pictureFor(g), lift = liftOf(id, useSize())
  useScene({ id, high: true, lift })
  return (
    <Over name={g.title} grown={grown} lift={lift} onBack={onBack}>
      <div data-goal={goal}>
        <h1 className="t34">{g.title}</h1>
        <p className="tn mt-1 text-ink2">Step {Math.max(reached, 1)} of {all}</p>
        {g.way.map((t) => <Ladder key={t} state={state} track={t} title={g.way.length > 1 ? TRACKS[t].title : undefined} onStretch={onStretch} />)}
        {g.help.length > 0 && <h2 className="t22 mt-10 mb-2">Also helps</h2>}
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
  // on the last step of a split it is the height that grows
  const more = on ? rungOf(state, track) - now : 0, stands = levels[now]?.higher ? `Now, ${cmOf(more)} cm` : 'Now'
  const row = (i: number) => <li key={levels[i].ex}><Row id={levels[i].ex} is={i === now ? 'now' : i < now ? 'ok' : 'far'} name={capital(stepName(track, EX[levels[i].ex]))} sub={i === now ? stands : i === next ? 'Next' : undefined} onClick={() => onStretch(levels[i].ex)} /></li>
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
