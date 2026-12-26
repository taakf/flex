import { useState } from 'react'
import { homeOf, mayDo } from '@/engine/single'
import { EX } from '@/engine/exercises'
import { levelOf, nextRung, question, rungOf, trains } from '@/engine/plan'
import { GOALS, TRACKS } from '@/engine/program'
import type { State } from '@/engine/types'
import { stepName, whatFor } from '@/engine/view'
import { CATALOGUE, muscleOf } from '@/app/words'
import { THING } from '@/app/things'
import { Main, Pill } from '@/ui/bits'
import { Film } from '@/ui/Film'
import { Play } from '@/ui/icons'
import { card, drawn } from '@/ui/photos'
import { Push } from '@/ui/Push'
import { Scroller } from '@/ui/Scroller'
import { useSize } from '@/ui/size'
import { cn } from 'cn'

/* Every stretch there is, by goal; and one of them, large, with how it is done. */

const SHORT: Record<string, string> = { front: 'Front split', middle: 'Middle split', knot: 'Behind the back', hips: 'Behind the head', feet: 'Feet', fold: 'Fold', back: 'Backbends' }

export function Stretches({ goal, onGoal, onStretch }: { goal: string; onGoal: (id: string) => void; onStretch: (id: string) => void }) {
  const s = useSize(), shown = CATALOGUE.filter((c) => goal === 'all' || c.goal === goal).flatMap((c) => c.ids).filter(drawn)
  return (
    <Scroller>
      <div data-page="stretches">
        <h1 className="t0">Stretches</h1>
        <div className="sideways mt-[14px] gap-2" style={{ marginInline: -24, paddingInline: 24 }} role="radiogroup" aria-label="Goal">
          {[['all', 'All'], ...GOALS.map((g) => [g.id, SHORT[g.id]])].map(([id, text]) => <button key={id} type="button" role="radio" aria-checked={id === goal} data-on={id === goal || undefined} data-chip={id} className="press chip" onClick={(e) => { onGoal(id); e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }) }}>{text}</button>)}
        </div>
        <div className={cn('mt-[18px] grid items-start gap-x-3 gap-y-5', s.land ? 'grid-cols-4' : 'grid-cols-2')}>
          {shown.map((id, i) => (
            <button key={id} type="button" data-ex={id} className="press tile min-w-0" onClick={() => onStretch(id)}>
              <img src={card(id)} alt="" draggable={false} loading={i > 7 ? 'lazy' : undefined} decoding="async" className="block aspect-[1/1.08] w-full rounded-[20px] bg-[#1a1512] object-cover" />
              <b className="s15 mt-[9px] block font-[560]">{EX[id].name}</b><span className="s13 block text-ink2">{stepOf(id) ?? muscleOf(EX[id])}</span>
            </button>
          ))}
        </div>
      </div>
    </Scroller>
  )
}

/** Two steps of a split have the same name: then the step says more than the muscle. */
const twice = (id: string) => CATALOGUE.some((c) => c.ids.some((x) => x !== id && drawn(x) && EX[x].name === EX[id].name))
const stepOf = (id: string) => { const h = twice(id) ? homeOf(id) : undefined, s = h && stepName(h.track, EX[id]); return s !== EX[id].name ? s : undefined }

const capital = (x: string) => x.replace(/^./, (c) => c.toUpperCase()), end = (x: string) => (/[.?!]$/.test(x) ? x : `${x}.`)

export function Stretch({ id, state, onBack, onDo, onLevel }: { id: string; state: State; onBack: () => void; onDo: () => void; onLevel: (track: string, lv: number) => void }) {
  const ex = EX[id], may = mayDo(state, id), home = homeOf(id)
  // what is said twice, once on the way in and once in the hold, stands here only once
  const same = ex.how.toLowerCase().includes(ex.hold.toLowerCase().replace(/[.,]$/, ''))
  const steps = [ex.how, same ? undefined : ex.hold, ex.mind ?? ex.deeper, ex.out && `Then: ${ex.out.replace(/^./, (c) => c.toLowerCase())}`].filter((x): x is string => !!x)
  return (
    <Push name={ex.name} onBack={onBack} foot={may ? <Main data-do="alone" onClick={onDo}><Play />Do it now</Main> : undefined}>
      <Scroller her={<Film id={id} lit mode="show" label={ex.name} />} under low={may ? 90 : 30}>
        <div data-ex={id}>
          <h1 className="t1" style={{ fontSize: 34 }}>{ex.name}</h1>
          <p className="mt-1 text-ink2">{ex.feel ? end(ex.feel) : home ? `${whatFor(ex, home.track)}.` : muscleOf(ex)}</p>
          <ol className="mt-5">
            {steps.map((t, i) => <li key={t} className="flex gap-[14px] py-[11px]"><em className="tn grid size-[26px] flex-none place-items-center rounded-full bg-fill2 text-[14px] leading-none font-[620] not-italic">{i + 1}</em><p className="pt-0.5">{end(capital(t))}</p></li>)}
          </ol>
          {ex.need && <p className="s15 mt-3 text-ink2">You need: {THING[ex.need].toLowerCase()}.</p>}
          {ex.risk && <p className="s15 mt-3 rounded-[20px] bg-fill px-[17px] py-[15px] leading-[21px]" data-risk>{ex.risk}</p>}
          {home?.lv !== undefined && <Place state={state} track={home.track} lv={home.lv} onLevel={onLevel} />}
        </div>
      </Scroller>
    </Push>
  )
}

/** Where it stands on its ladder, and the one thing one can do about it. */
function Place({ state, track, lv, onLevel }: { state: State; track: string; lv: number; onLevel: (track: string, lv: number) => void }) {
  const { levels, goal } = TRACKS[track], on = trains(state, track), now = on ? levelOf(state, track) : -1, next = on ? nextRung(state, track) : 0, more = rungOf(state, track) - levelOf(state, track)
  const [sure, setSure] = useState(false)
  const q = on ? question(state, track) : undefined, top = lv === levels.length - 1 && !!levels[lv].higher
  const missing = (levels[lv].needs ?? []).find(([t, min]) => levelOf(state, t) < min)
  const title = lv === now ? 'Your step now' : lv < now ? 'You are past this step' : lv === next && on ? 'Your next step' : `Step ${lv + 1} of ${levels.length}`
  return (
    <div className="mt-3 rounded-[20px] bg-fill px-[17px] py-[15px]" data-place={lv === now ? 'now' : lv < now ? 'ok' : lv === next ? 'next' : 'far'}>
      <p className={cn('font-[560]', lv === now && 'text-acc')}>{title}</p>
      <p className="s15 mt-0.5 text-ink2">For the {goal.replace(/^the /, '')}{missing ? `. First: ${stepName(missing[0], EX[TRACKS[missing[0]].levels[missing[1]].ex]).replace(/^./, (c) => c.toLowerCase())}` : ''}</p>
      {lv === now && top && more > 0 && <p className="mt-2">{more + 1} layers under each leg</p>}
      {lv === now && top && (more > 0 || q?.kind === 'higher') && (
        <div className="mt-3 flex gap-2">
          {more > 0 && <Pill data-do="lower" onClick={() => onLevel(track, rungOf(state, track) - 1)}>One lower</Pill>}
          {q?.kind === 'higher' && <Pill data-do="higher" onClick={() => onLevel(track, rungOf(state, track) + 1)}>One higher</Pill>}
        </div>
      )}
      {lv === next && lv !== now && q && q.next === levels[lv].ex && (
        <>
          <p className="s13 mt-3 text-ink2">{q.kind === 'choice' ? 'Good to know' : 'You are ready when this is true'}</p>
          <p className="mt-0.5">{q.kind === 'choice' ? levels[lv].choice : q.ready}</p>
          <Pill data-do="up" className="mt-3" onClick={() => onLevel(track, lv)}>{q.kind === 'choice' ? 'Add it' : 'It is true, move up'}</Pill>
        </>
      )}
      {lv < now && (sure ? <Pill data-do="down-sure" className="mt-3" onClick={() => { setSure(false); onLevel(track, lv) }}>Yes, train this one again</Pill> : <Pill data-do="down" className="mt-3" onClick={() => setSure(true)}>Go back to it</Pill>)}
    </div>
  )
}
