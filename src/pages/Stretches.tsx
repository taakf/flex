import { useEffect, useMemo, useRef, useState } from 'react'
import { cn } from 'cn'
import { homeOf, mayDo, single } from '@/engine/single'
import { EX } from '@/engine/exercises'
import { levelOf, nextRung, question, rungOf, trains, whereOf } from '@/engine/plan'
import { ALSO, GOALS, TRACKS } from '@/engine/program'
import type { State } from '@/engine/types'
import { asking, NEEDS, stepName, whatFor } from '@/engine/view'
import { capital, CATALOGUE, doseOf, muscleOf, small } from '@/app/words'
import { Cap, Main, Pic, Row } from '@/ui/bits'
import { glide } from '@/ui/ease'
import { How } from '@/ui/How'
import { Ask } from '@/ui/icons'
import { Cols, Page, Seen, useSeen } from '@/ui/Page'
import { drawn } from '@/ui/photos'
import { soon, Stage } from '@/ui/Stage'
import { walks } from '@/ui/Steps'
import { useSize } from '@/ui/size'
import { tourOf } from '@/stage/moment'
import { pictureFor } from './Progress'

/* Every stretch there is, under the goal it is for, and last the backbends, which are for none of them; and one of them, large, with how it is done. */

/** A split has eight steps with one name: in the list they are one picture, and behind it is the page with the steps. */
const SPLITS = ['front', 'middle']
const SECTIONS = [...GOALS, ALSO].flatMap((g) => {
  const steps = SPLITS.includes(g.id) ? TRACKS[g.id].levels.map((l) => l.ex) : [], ids = CATALOGUE.find((c) => c.goal === g.id)!.ids.filter((x) => drawn(x) && !steps.includes(x))
  return ids.length || steps.length ? [{ ...g, ids, steps: steps.length, cover: pictureFor(g) }] : []
})

const last = SECTIONS.find((g) => g.id === ALSO.id)

/** The names of the parts in one line that stays: a tap goes there, and the filled one is where one is. */
function Parts({ at, onGo }: { at: string; onGo: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { const e = box.current, b = e?.querySelector<HTMLElement>(`[data-part='${at}']`); if (e && b) e.scrollTo({ left: e.scrollLeft + b.getBoundingClientRect().left - e.getBoundingClientRect().left - 20, behavior: glide() }) }, [at])
  return <div ref={box} className="slide flex gap-2 px-(--gut)">{SECTIONS.map((g) => <button key={g.id} type="button" data-part={g.id} aria-current={g.id === at || undefined} className={cn('press t-label h-11 flex-none rounded-[14px] px-4 whitespace-nowrap', g.id === at ? 'bg-action font-semibold text-on-action' : 'bg-surface')} onClick={() => onGo(g.id)}>{g.title}</button>)}</div>
}

export function Stretches({ state, onStretch, onSteps }: { state: State; onStretch: (id: string) => void; onSteps: (goal: string) => void }) {
  const s = useSize(), [at, setAt] = useState(SECTIONS[0].id), box = useRef<HTMLDivElement>(null)
  const head = s.st + 116, parts = () => [...box.current!.querySelectorAll<HTMLElement>('section')], page = () => box.current!.closest<HTMLElement>('.scroll')!
  // the part whose title went past the line last
  useEffect(() => {
    const p = page(), look = () => setAt(p.scrollTop + p.clientHeight > p.scrollHeight - 4 ? SECTIONS.at(-1)!.id : parts().findLast((x) => x.getBoundingClientRect().top < head + 60)?.dataset.goal ?? SECTIONS[0].id)
    look()
    p.addEventListener('scroll', look, { passive: true })
    return () => p.removeEventListener('scroll', look)
  }, [head])
  const go = (id: string) => { const x = parts().find((e) => e.dataset.goal === id)!; page().scrollTo({ top: page().scrollTop + x.getBoundingClientRect().top - head + 8, behavior: glide() }) }
  return (
    <Page root name="Stretches" wide={s.land}>
      <h1 className="t-display">Every stretch.</h1>
      <div className="sticky z-2 bg-canvas py-3" style={{ top: s.st + 55, marginInline: 'calc(var(--gut) * -1)' }}><Parts at={at} onGo={go} /></div>
      <div ref={box} data-screen="stretches">
        {SECTIONS.map(({ id: goal, title, ids, steps, cover }, n) => (
          <section key={goal} data-goal={goal} className={n ? 'pt-9' : 'pt-2'}>
            {/* the first one stands right above, in the line that stays */}
            {n > 0 && <h2 className="t-section mb-3">{title}</h2>}
            {goal === last?.id && <p className="-mt-2 mb-4 text-pretty text-muted">{last.way.concat(last.help).some((t) => state.tracks[t]) ? 'Not part of your four goals. Open one to add it, or to take it out.' : 'Not part of your four goals. Open one to add it.'}</p>}
            {steps > 0 && <button type="button" data-steps={goal} className="press card tint mb-4 flex w-full items-center gap-4 p-[10px]! pr-4! text-left" onClick={() => onSteps(goal)}><Pic id={cover} className="h-[76px] w-[118px] bg-canvas!" /><span className="min-w-0"><b className="t-strong block">{title}</b><span className="t-label block text-muted">{steps} steps, one after the other</span></span></button>}
            <div className={cn('grid items-start gap-x-3 gap-y-5', s.land ? 'grid-cols-4' : 'grid-cols-2')}>
              {ids.map((id) => (
                <button key={id} type="button" data-ex={id} className="press min-w-0 text-left" onPointerDown={() => soon([id])} onClick={() => onStretch(id)}>
                  <Pic id={id} className="aspect-[4/3] w-full rounded-[16px]!" />
                  <b className="t-strong mt-2 block text-balance">{nameOf(id)}</b>{!mayDo(state, id) && <span className="t-label block text-muted" data-locked>Later</span>}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </Page>
  )
}

/** On the blocks a split has the name it always has. */
const nameOf = (id: string) => EX[id].name

/** Where arms and legs hold each other, one has to know the way out before one goes in. Everywhere else the session says it when it is time. */
const LOCKED = /^(free|arm off|wheel)/i

/** What is not there yet says when it comes, unless the part about its place on the ladder does. */
function laterOf(s: State, id: string): string | undefined {
  const home = homeOf(id)
  if (!home) return undefined
  const { track, lv } = home, { levels, extra } = TRACKS[track], on = trains(s, track), lacks = (t: string, min: number) => levelOf(s, t) < min
  if (extra && !on) return lv === undefined ? 'It comes along by itself once you add a backbend.' : undefined
  if (mayDo(s, id) || (lv !== undefined && (levels[lv].needs?.some(([t, min]) => lacks(t, min)) || (on && question(s, track)?.next === id)))) return undefined
  if (on) return `Comes later. Your step now: ${small(stepName(track, EX[levels[levelOf(s, track)].ex]))}.`
  const first = levels[0].needs?.find(([t, min]) => lacks(t, min))
  return first ? `Comes later, after: ${small(stepName(first[0], EX[TRACKS[first[0]].levels[first[1]].ex]))}.` : 'Comes later.'
}

const end = (x: string) => (/[.?!]$/.test(x) ? x : `${x}.`)

export function Stretch({ id, state, onBack, onDo, onLevel, onOut }: { id: string; state: State; onBack: () => void; onDo: () => void; onLevel: (track: string, lv: number, was?: State['tracks'][string]) => void; onOut: (track: string) => void }) {
  const ex = EX[id], may = mayDo(state, id), home = homeOf(id)
  const run = useMemo(() => tourOf(id), [id])
  const later = laterOf(state, id), s = useSize(), [reads, setReads] = useState(false), seen = useSeen()
  // large: how it is done. Below it, just as bright: what one needs, unless that was just said, what to watch out for, and how one gets out. Then where one feels it
  const said = (...xs: (string | false | undefined)[]) => xs.flatMap((x) => (x ? [end(capital(x))] : [])).join(' ')
  const thing = ex.need && NEEDS[ex.need].split(' ').at(-1)!, care = said(thing && !ex.how.toLowerCase().includes(thing) && `You need ${NEEDS[ex.need!]}`, ex.risk), out = said(ex.out && LOCKED.test(ex.out) && `Getting out: ${small(ex.out)}`), more = said(ex.feel)
  // eight steps share the name of a split: there the step says which one it is. Whatever has a name of its own says what it is for
  const step = home?.lv !== undefined && Object.values(EX).some((e) => e.id !== id && e.name === ex.name) ? stepName(home.track, ex) : undefined
  return (
    <Page name={ex.name} place={`stretch ${id}`} onBack={onBack} wide={s.land} foot={may ? <Main data-do="alone" right={doseOf({ items: single(id, state.pace), ex })} onClick={onDo}>Start</Main> : undefined}>
      <Cols data-ex={id}>
        <div className="relative h-[300px] overflow-hidden rounded-[24px] bg-tint" style={s.land ? { height: Math.min(s.H - s.st - 90, 300) } : undefined}><Seen value={seen && !(reads && walks(id))}><Stage scene={{ id, run, lit: 0.85, bed: !!state.linen }} /></Seen></div>
        <div className={s.land ? '' : 'mt-5'}>
          <h1 className="t-display">{ex.name}</h1>
          <p className="mt-1 text-muted">{step && step !== ex.name ? capital(step) : home && !ex.why && ex.name.toLowerCase().includes(TRACKS[home.track].goal.replace(/^(the|a) /, '')) ? (home.lv === undefined ? 'All the way down' : `Step ${home.lv + 1} of ${TRACKS[home.track].levels.length}`) : home ? whatFor(ex, home.track) : muscleOf(ex)}</p>
          <p className="t-section mt-5 text-pretty">{end(capital(ex.how))}</p>
          <Row data-do="how" className="card mt-4 px-4!" pic={<span className="text-[22px]"><Ask /></span>} title="How to do it" sub="Step by step, with what to feel and what goes wrong" onClick={() => setReads(true)} />
          {care && <p className="mt-4 text-pretty" data-risk={ex.risk ? '' : undefined}>{care}</p>}
          {out && <p className={cn(care ? 'mt-2' : 'mt-4', 'text-pretty')}>{out}</p>}
          {more && <p className={cn(care || out ? 'mt-2' : 'mt-4', 'text-pretty text-muted')}>{more}</p>}
          {later && <p className="mt-3 text-pretty text-muted" data-later>{later}</p>}
          {home?.lv !== undefined && <Place state={state} track={home.track} lv={home.lv} onLevel={onLevel} onOut={onOut} />}
        </div>
      </Cols>
      {/* the drawing shows the same leg in front as the photo above it */}
      <How ex={ex} side={ex.sides?.flip ? 'right' : undefined} open={reads} onOpen={setReads} />
    </Page>
  )
}

/** Where it stands on its ladder, and the one thing one can do about it. */
function Place({ state, track, lv, onLevel, onOut }: { state: State; track: string; lv: number; onLevel: (track: string, lv: number, was?: State['tracks'][string]) => void; onOut: (track: string) => void }) {
  const { levels } = TRACKS[track], on = trains(state, track), now = on ? levelOf(state, track) : -1, next = on ? nextRung(state, track) : 0, more = rungOf(state, track) - levelOf(state, track)
  const [sure, setSure] = useState(false), [went, setWent] = useState<State['tracks'][string]>()
  const q = on ? question(state, track) : undefined, top = lv === levels.length - 1 && !!levels[lv].higher
  const missing = (levels[lv].needs ?? []).find(([t, min]) => levelOf(state, t) < min)
  const mine = lv === now, coming = lv === next && !mine && !!q && q.next === levels[lv].ex, title = mine ? 'Your step now' : coming ? (q.kind === 'choice' ? levels[lv].choice : 'Ready for this step?') : lv < now ? 'You are past this step' : undefined
  // just now one went a step back from here: that can be taken back
  if (went && lv > now) return <div className="card tint mt-8 p-5!" data-place="went"><h2 className="t-section">One step back</h2><p className="mt-1 text-muted">Next time: {small(stepName(track, EX[levels[now].ex]))}</p><div className="mt-4 flex *:flex-1 *:bg-canvas!"><Cap data-do="undo" onClick={() => { setWent(undefined); onLevel(track, lv, went) }}>Undo</Cap></div></div>
  // what serves none of the goals: in by hand, from its first step on, and out again
  if (TRACKS[track].extra && !on) return (
    <div className="card tint mt-8 p-5!" data-place="out">
      <h2 className="t-section">Not in your sessions</h2>
      <p className="mt-1 text-pretty text-muted">Not part of your four goals. It makes each session longer.{lv > 0 && ` Your first step: ${small(stepName(track, EX[levels[0].ex]))}.`}</p>
      <div className="mt-4 flex *:flex-1 *:bg-canvas!"><Cap data-do="add" onClick={() => onLevel(track, 0)}>Add it</Cap></div>
    </div>
  )
  if (!title && !missing) return null
  return (
    <div className="card tint mt-8 p-5!" data-place={mine ? 'now' : lv < now ? 'ok' : lv === next ? 'next' : 'far'}>
      {title && <h2 className="t-section">{title}</h2>}
      {missing && <p className="mt-1 text-muted">First: {small(stepName(missing[0], EX[TRACKS[missing[0]].levels[missing[1]].ex]))}</p>}
      {mine && top && more > 0 && <p className="mt-1 text-muted">{whereOf(track, more)}</p>}
      {mine && top && (more > 0 || q?.kind === 'higher') && (
        <div className="mt-4 flex gap-2 *:flex-1 *:bg-canvas!">
          {more > 0 && <Cap data-do="lower" onClick={() => onLevel(track, rungOf(state, track) - 1)}>{levels[lv].higher!.less}</Cap>}
          {q?.kind === 'higher' && <Cap data-do="higher" onClick={() => onLevel(track, rungOf(state, track) + 1)}>{levels[lv].higher!.more}</Cap>}
        </div>
      )}
      {mine && lv > 0 && !more && <div className="mt-4 flex *:flex-1 *:bg-canvas!"><Cap data-do="easier" onClick={() => { setWent(state.tracks[track]); onLevel(track, lv - 1) }}>Too hard? One step back</Cap></div>}
      {mine && TRACKS[track].extra && <div className="mt-4 flex *:flex-1 *:bg-canvas!"><Cap data-do="out" onClick={() => onOut(track)}>Take it out of my sessions</Cap></div>}
      {coming && (
        <>
          {/* the question is about the step before this one: say so */}
          {q.kind !== 'choice' && <p className="mt-1 text-pretty">{asking(state, q).text}</p>}
          <Main data-do="up" className="mt-4" onClick={() => onLevel(track, lv)}>{q.kind === 'choice' ? 'Add it' : 'Yes, make it my step'}</Main>
        </>
      )}
      {lv < now && <div className="mt-4 flex *:flex-1 *:bg-canvas!">{sure ? <Cap data-do="down-sure" onClick={() => { setSure(false); onLevel(track, lv) }}>Yes, train this one again</Cap> : <Cap data-do="down" onClick={() => setSure(true)}>Go back to it</Cap>}</div>}
    </div>
  )
}
