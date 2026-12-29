import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown } from 'lucide-react'
import { EX } from '@/engine/exercises'
import { depths, reaches } from '@/engine/depth'
import { exerciseOf, lastPart, levelOf, nextRung, rungOf, trains, wayOf } from '@/engine/plan'
import { GOALS, TRACKS } from '@/engine/program'
import type { Goal as Aim, State } from '@/engine/types'
import { stepName } from '@/engine/view'
import { capital, small, standOf } from '@/app/words'
import { Painted, Pic } from '@/ui/bits'
import { DepthCard } from '@/ui/Depth'
import { SOFT } from '@/ui/ease'
import { List } from '@/ui/List'
import { Over } from '@/ui/Over'
import { boxOf, drawn, liftOf } from '@/ui/photos'
import { ahead, openFrom, useScene } from '@/ui/Room'
import { useSize } from '@/ui/size'
import { Album } from './Photos'
import { cn } from 'cn'

/* Where it all leads: four goals, one large picture each, and how far one is. Behind each: where one stands, what comes next, what is done. */

/** Of a goal the picture where it ends, or, while there is none of that, the last of its steps there is one of. */
export const pictureFor = (g: (typeof GOALS)[number]) => [g.picture, ...g.way.flatMap((t) => TRACKS[t].levels.map((l) => l.ex)).reverse()].find(drawn)!
/** How much of the photograph is seen: from a little above her head to a little below her, where the floor is empty and dark. There stands the title: nothing ever lies on her. */
const topOf = (id: string) => Math.max(boxOf(id)[1] - 0.05, 0.02), lowOf = (id: string) => Math.min(Math.max(boxOf(id)[3], 0.735) + 0.095, 0.925)

/** The half circle of the session, small: one piece for every step, lit as far as one has got; of the last one `part`, as long as the height still grows on it. */
function Steps({ step, all, part, wide }: { step: number; all: number; part: number; wide: number }) {
  const w = wide / 11, r = (wide - w) / 2, gap = (w * 0.75) / r, one = Math.PI / all, c = w * 0.24, at = (a: number, x: number) => `${wide / 2 - x * Math.cos(a)} ${wide / 2 - x * Math.sin(a)}`
  // each piece is drawn a little smaller, with a round line of its own colour around it: so its corners are as round as those of the large ones
  const piece = (i: number, much = 1) => { const a = i * one + (i ? gap / 2 : 0), b = a + ((i + 1) * one - (i < all - 1 ? gap / 2 : 0) - a) * Math.max(much, 0.16), o = r + w / 2 - c, n = r - w / 2 + c; return `M${at(a + c / o, o)}A${o} ${o} 0 0 1 ${at(b - c / o, o)}L${at(b - c / n, n)}A${n} ${n} 0 0 0 ${at(a + c / n, n)}Z` }
  const half = step >= all && part < 1, full = half ? all - 1 : step, color = (on: boolean) => ({ stroke: on ? 'var(--acc)' : 'var(--ink)', fill: on ? 'var(--acc)' : 'var(--ink)', opacity: on ? 1 : 0.3 })
  return <svg aria-hidden width={wide} height={wide / 2 + 1} strokeWidth={2 * c} strokeLinejoin="round" className="shrink-0 overflow-visible">{Array.from({ length: all }, (_, i) => <path key={i} d={piece(i)} {...color(i < full)} />)}{half && <path d={piece(all - 1, part)} {...color(true)} />}</svg>
}

export function Goals({ state, onGoal }: { state: State; onGoal: (id: string) => void }) {
  const s = useSize(), W = s.land ? (s.W - s.sl - s.sr - 84) / 4 : s.W
  return (
    <List name="goals" cover>
      <h1 className="t34 px-6 pb-3" style={{ paddingTop: s.st + 4, ...(s.land ? { paddingLeft: s.sl + 24 } : {}) }}>Goals</h1>
      <div className={s.land ? 'grid grid-cols-4 gap-x-3 gap-y-4' : ''} style={s.land ? { paddingLeft: s.sl + 24, paddingRight: s.sr + 24 } : undefined}>
        {GOALS.map((g, i) => {
          const [reached, all] = wayOf(state, g.id), id = pictureFor(g), step = Math.max(reached, 1), part = lastPart(state, g.id), low = Math.min(lowOf(id) + 0.015, 0.94), top = topOf(id) + 0.025, high = (low - top) * 1.5 * W
          // on its side the four stand in one row, as small as in the lists: each of them whole
          if (s.land) return (
            <button key={g.id} type="button" data-goal={g.id} aria-label={`${g.title}, ${small(standOf(state, g.id))}`} className="press min-w-0 text-left" onPointerDown={() => ahead([id])} onClick={(e) => { openFrom(e.currentTarget.querySelector<HTMLElement>('.pic'), id); onGoal(g.id) }}>
              <Pic id={id} className="aspect-[4/3] h-auto w-full" />
              <span className="mt-[9px] flex items-start justify-between gap-2"><span className="min-w-0"><b className={cn('block font-semibold whitespace-nowrap', W < 165 ? 'text-[13px] tracking-tight' : W < 200 && 'text-[15px]')}>{g.title}</b><span className="tn block text-ink2">{standOf(state, g.id, true)}</span></span><span className="pt-[3px]"><Steps step={step} all={all} part={part} wide={34} /></span></span>
            </button>
          )
          return (
            <button key={g.id} type="button" data-goal={g.id} aria-label={`${g.title}, ${small(standOf(state, g.id))}`} className={cn('relative block w-full text-left', i && 'mt-1')} style={{ height: high }}
              onPointerDown={() => ahead([id])} onClick={(e) => { openFrom(e.currentTarget.querySelector<HTMLElement>('.tall'), id, true); onGoal(g.id) }}>
              <span className="tall absolute inset-x-0 top-0 overflow-hidden" style={{ height: high }} data-top={top}><Painted id={id} rows={[top, low]} alt="" draggable={false} loading={i > 2 ? 'lazy' : undefined} decoding="async" className="absolute left-0 w-full" style={{ top: -top * 1.5 * W }} /></span>
              {/* out of the dark and into it again: no edges */}
              <i className="absolute inset-x-0 -top-px h-[22%] bg-linear-to-b from-bg from-[2px] to-transparent" /><i className="absolute inset-x-0 h-[24%] bg-linear-to-t from-bg from-[2px] to-transparent" style={{ bottom: -1 }} />
              <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 px-6 pb-4"><span className="t28">{g.title}<span className="tn block text-[17px] leading-[22px] font-normal tracking-normal text-ink2">{standOf(state, g.id)}</span></span><span className="pb-[7px]"><Steps step={step} all={all} part={part} wide={54} /></span></span>
            </button>
          )
        })}
      </div>
    </List>
  )
}

export function Goal({ state, goal, today, grown, onBack, onStretch, onLook, onPhoto }: { state: State; goal: string; today: string; grown?: boolean; onBack: () => void; onStretch: (id: string) => void; /** the photos of one position */ onLook: (of: string) => void; onPhoto: (goal: Aim, off?: boolean) => void }) {
  const album = (at: 'top' | 'end') => <Album at={at} goal={goal} today={today} asked={state.photo?.[goal as Aim] === 'now'} onLook={onLook} onPhoto={onPhoto} />
  const g = GOALS.find((x) => x.id === goal)!, [reached, all] = wayOf(state, goal)
  const s = useSize(), id = pictureFor(g), lift = liftOf(id, s), low = depths(state, goal), close = goal === 'knot' ? reaches(state) : []
  useScene({ id, high: true, lift })
  return (
    <Over name={g.title} grown={grown} lift={lift} onBack={onBack}>
      <div data-goal={goal}>
        <h1 className="t34">{g.title}</h1>
        <p className="tn mt-1 text-ink2">{reached < all || lastPart(state, goal) === 1 ? `You are on step ${Math.max(reached, 1)} of ${all}` : `Now: ${small(standOf(state, goal))}`}</p>
        {g.is && <p className="mt-4 text-pretty">{g.is}</p>}
        {low.length > 0 && <DepthCard all={low} today={today} w={s.bw - 48} />}
        {close.length > 0 && <DepthCard all={close} today={today} w={s.bw - 48} reach />}
        {album('top')}
        {g.way.map((t) => <Ladder key={t} state={state} track={t} title={g.way.length > 1 ? TRACKS[t].title : undefined} onStretch={onStretch} />)}
        {g.help.length > 0 && <h2 className="t22 mt-10 mb-2">Also helps</h2>}
        {g.help.map((t) => { const ex = exerciseOf(state, t); return <Row key={t} id={ex.id} name={capital(stepName(t, ex))} sub={TRACKS[t].levels.length > 1 ? `Step ${levelOf(state, t) + 1} of ${TRACKS[t].levels.length}` : undefined} onClick={() => onStretch(ex.id)} /> })}
        {album('end')}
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
  // on the last step it is the height that grows, or the heels come closer
  const more = on ? rungOf(state, track) - now : 0, stands = levels[now]?.higher ? `Now, ${levels[now].higher!.marks[more]}` : 'Now'
  const row = (i: number) => <li key={levels[i].ex}><Row id={levels[i].ex} is={i === now ? 'now' : i < now ? 'ok' : 'far'} name={capital(stepName(track, EX[levels[i].ex]))} sub={i === now ? stands : i === next ? 'Next' : undefined} onClick={() => onStretch(levels[i].ex)} /></li>
  return (
    <div className="mt-5">
      {title && <h2 className="t22 mt-9 mb-2">{title}</h2>}
      <ol>{levels.flatMap((_, i) => (i >= Math.max(now, 0) ? [row(i)] : []))}</ol>
      {now > 0 && (
        <>
          <button type="button" data-do="behind" aria-expanded={open} className="press mt-1 flex h-12 items-center gap-1 text-ink2" onClick={() => setOpen(!open)}>{now} {now > 1 ? 'steps' : 'step'} done<motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.25, ease: SOFT }}><ChevronDown size={18} strokeWidth={2.2} /></motion.span></button>
          <AnimatePresence initial={false}>{open && <motion.ol className="overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: SOFT }}>{levels.flatMap((_, i) => (i < now ? [row(i)] : [])).reverse()}</motion.ol>}</AnimatePresence>
        </>
      )}
    </div>
  )
}
