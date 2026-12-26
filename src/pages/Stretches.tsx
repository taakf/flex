import { useState } from 'react'
import { homeOf, mayDo, single } from '@/engine/single'
import { EX } from '@/engine/exercises'
import { levelOf, nextRung, question, rungOf, trains } from '@/engine/plan'
import { GOALS, TRACKS } from '@/engine/program'
import type { State } from '@/engine/types'
import { NEEDS, stepName, whatFor } from '@/engine/view'
import { capital, CATALOGUE, muscleOf, small } from '@/app/words'
import { Cap, Main, Pic } from '@/ui/bits'
import { List } from '@/ui/List'
import { Over } from '@/ui/Over'
import { drawn } from '@/ui/photos'
import { ahead, openFrom, useScene } from '@/ui/Room'
import { useSize } from '@/ui/size'
import { cn } from 'cn'

/* Every stretch there is, under the goal it is for; and one of them, large, with how it is done. */

export function Stretches({ onStretch }: { onStretch: (id: string) => void }) {
  const s = useSize()
  return (
    <List name="stretches" cover>
      <div className="px-6" style={{ paddingTop: s.st + 4, ...(s.land ? { paddingLeft: s.sl + 24, paddingRight: s.sr + 24 } : {}) }}>
        <h1 className="t34">Stretches</h1>
        {GOALS.map((g) => {
          const ids = CATALOGUE.find((c) => c.goal === g.id)!.ids.filter(drawn)
          return ids.length > 0 && (
            <section key={g.id} data-goal={g.id} className="pt-6">
              <h2 className="t22 sticky z-1 -mx-6 bg-linear-to-t from-transparent to-bg to-[14px] px-6 pt-[6px] pb-4" style={{ top: s.st - 1 }}>{g.title}</h2>
              <div className={cn('grid items-start gap-x-3 gap-y-6', s.land ? 'grid-cols-4' : 'grid-cols-2')}>
                {ids.map((id) => (
                  <button key={id} type="button" data-ex={id} className="press min-w-0 text-left" onPointerDown={() => ahead([id])} onClick={(e) => { openFrom(e.currentTarget.querySelector<HTMLElement>('.pic'), id); onStretch(id) }}>
                    <Pic id={id} className="aspect-[4/3] h-auto w-full" />
                    <b className="mt-[9px] block font-semibold text-balance">{EX[id].name}</b>{stepOf(id) && <span className="block text-ink2">{stepOf(id)}</span>}
                  </button>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </List>
  )
}

/** Steps of a split have the same name: then the step is said, too. Nothing else is. */
const twice = (id: string) => CATALOGUE.some((c) => c.ids.some((x) => x !== id && drawn(x) && EX[x].name === EX[id].name))
const stepOf = (id: string) => { const h = twice(id) ? homeOf(id) : undefined, s = h && stepName(h.track, EX[id]); return s !== EX[id].name ? s : undefined }

const end = (x: string) => (/[.?!]$/.test(x) ? x : `${x}.`)
/** 1:30 a side */
const long = (id: string) => { const items = single(id), one = items.filter((i) => !i.side).reduce((t, i) => t + i.seconds, 0); return `${Math.floor(one / 60)}:${String(one % 60).padStart(2, '0')}${items.some((i) => i.side) ? ' a side' : ''}` }

export function Stretch({ id, state, grown, onBack, onDo, onLevel }: { id: string; state: State; grown?: boolean; onBack: () => void; onDo: () => void; onLevel: (track: string, lv: number) => void }) {
  const ex = EX[id], may = mayDo(state, id), home = homeOf(id)
  useScene({ id, lit: 0.85, high: true })
  // what is said twice, once on the way in and once in the hold, stands here only once
  const same = ex.how.toLowerCase().includes(ex.hold.toLowerCase().replace(/[.,]$/, ''))
  const more = [same ? undefined : ex.hold, ex.mind ?? ex.deeper, ex.feel, ex.out && `Then ${small(ex.out)}`].filter((x): x is string => !!x)
  return (
    <Over name={ex.name} grown={grown} onBack={onBack} foot={may ? <Main data-do="alone" right={long(id)} onClick={onDo}>Start</Main> : undefined}>
      <div data-ex={id}>
        <h1 className="t34">{ex.name}</h1>
        <p className="mt-1 text-ink2">{home ? whatFor(ex, home.track) : muscleOf(ex)}</p>
        <p className="t22 mt-6">{end(capital(ex.how))}</p>
        {more.map((t) => <p key={t} className="mt-3 text-pretty">{end(capital(t))}</p>)}
        {ex.risk && <p className="mt-3 text-pretty text-ink2" data-risk>{ex.risk}</p>}
        {ex.need && <p className="mt-3 text-ink2">You need {NEEDS[ex.need]}.</p>}
        {!may && home?.lv !== undefined && levelOf(state, home.track) < home.lv && <p className="mt-3 text-ink2" data-later>Comes later. You are on step {Math.max(levelOf(state, home.track), 0) + 1} of {TRACKS[home.track].levels.length}.</p>}
        {home?.lv !== undefined && <Place state={state} track={home.track} lv={home.lv} onLevel={onLevel} />}
      </div>
    </Over>
  )
}

/** Where it stands on its ladder, and the one thing one can do about it. */
function Place({ state, track, lv, onLevel }: { state: State; track: string; lv: number; onLevel: (track: string, lv: number) => void }) {
  const { levels } = TRACKS[track], on = trains(state, track), now = on ? levelOf(state, track) : -1, next = on ? nextRung(state, track) : 0, more = rungOf(state, track) - levelOf(state, track)
  const [sure, setSure] = useState(false)
  const q = on ? question(state, track) : undefined, top = lv === levels.length - 1 && !!levels[lv].higher
  const missing = (levels[lv].needs ?? []).find(([t, min]) => levelOf(state, t) < min)
  const mine = lv === now, coming = lv === next && !mine && !!q && q.next === levels[lv].ex, title = mine ? 'Your step now' : coming ? 'Your next step' : lv < now ? 'You are past this step' : undefined
  if (!title && !missing) return null
  return (
    <div className="mt-9" data-place={mine ? 'now' : lv < now ? 'ok' : lv === next ? 'next' : 'far'}>
      {title && <h2 className="t22">{title}</h2>}
      {missing && <p className="mt-1 text-ink2">First: {small(stepName(missing[0], EX[TRACKS[missing[0]].levels[missing[1]].ex]))}</p>}
      {mine && top && more > 0 && <p className="mt-1 text-ink2">{more + 1} folded towels under each leg</p>}
      {mine && top && (more > 0 || q?.kind === 'higher') && (
        <div className="mt-4 flex gap-[10px]">
          {more > 0 && <Cap data-do="lower" onClick={() => onLevel(track, rungOf(state, track) - 1)}>One lower</Cap>}
          {q?.kind === 'higher' && <Cap data-do="higher" onClick={() => onLevel(track, rungOf(state, track) + 1)}>One more towel</Cap>}
        </div>
      )}
      {coming && (
        <>
          <p className="mt-1">{q.kind === 'choice' ? levels[lv].choice : q.ready}</p>
          <div className="mt-4 flex"><Cap data-do="up" onClick={() => onLevel(track, lv)}>{q.kind === 'choice' ? 'Add it' : 'Yes, move up'}</Cap></div>
        </>
      )}
      {lv < now && <div className="mt-4 flex">{sure ? <Cap data-do="down-sure" onClick={() => { setSure(false); onLevel(track, lv) }}>Yes, train this one again</Cap> : <Cap data-do="down" onClick={() => setSure(true)}>Go back to it</Cap>}</div>}
    </div>
  )
}
