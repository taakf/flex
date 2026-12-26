import { trackOf } from '@/app/words'
import { EX } from '@/engine/exercises'
import { daysTrained, exerciseOf, levelOf, nextRung, trains, wayOf } from '@/engine/plan'
import { GOALS, TRACKS } from '@/engine/program'
import type { State } from '@/engine/types'
import { stepName } from '@/engine/view'
import { Arc } from '@/ui/Arc'
import { Thumb } from '@/ui/bits'
import { Film } from '@/ui/Film'
import { Tick } from '@/ui/icons'
import { boxOf, card, drawn, large } from '@/ui/photos'
import { Push } from '@/ui/Push'
import { Scroller } from '@/ui/Scroller'
import { useSize } from '@/ui/size'
import { cn } from 'cn'

/* Where it all leads: seven goals, each with one mark for every step, and behind each its steps from the first to the last. */

/** Of a tall photograph the part she is in: its middle stands in the middle of a wide card. */
const at = (id: string) => { const [, t, , b] = boxOf(id); return `50% ${Math.round(((t + b) / 2) * 100 + 8)}%` }

/** What the card of a goal shows: where it ends, or, while there is no picture of that, the last of its steps there is one of. */
const pictureFor = (g: (typeof GOALS)[number]) => [g.picture, ...g.way.flatMap((t) => TRACKS[t].levels.map((l) => l.ex)).reverse()].find(drawn)

/** How far the arc of a goal is lit: the same arc everywhere, however many steps there are. */
const share = (step: number, all: number, marks: number) => Math.round((step / all) * marks)

export function Goals({ state, onGoal }: { state: State; onGoal: (id: string) => void }) {
  const s = useSize(), days = daysTrained(state)
  return (
    <Scroller>
      <div data-page="goals">
        <div className="flex items-baseline justify-between"><h1 className="t0">Goals</h1>{days > 0 && <p className="s15 text-ink2">{days} {days > 1 ? 'days' : 'day'} trained</p>}</div>
        <div className={cn('mt-4 grid gap-[10px]', s.land ? 'grid-cols-3' : 'grid-cols-2')}>
          {GOALS.map((g, i) => {
            const [reached, all] = wayOf(state, g.id), step = Math.max(reached, 1), wide = !i && !s.land, pic = pictureFor(g)
            return (
              <button key={g.id} type="button" data-goal={g.id} aria-label={`${g.title}, step ${step} of ${all}`} className={cn('press card', wide && 'col-span-2')} style={{ height: wide ? 238 : 188 }} onClick={() => onGoal(g.id)}>
                {pic && <img src={wide ? large(pic) : card(pic)} alt="" draggable={false} loading={i > 4 ? 'lazy' : undefined} style={wide ? { objectPosition: at(pic) } : undefined} />}
                <span className="in">
                  {/* on a small card the name has the whole width: beside the arc it would run over her */}
                  <span className="min-w-0 flex-1"><b className={cn('block leading-[21px] font-[620] tracking-[-0.014em]', !wide && 'mr-[-46px] text-balance')}>{g.title}</b><span className={cn('s13 text-ink2', !wide && 'block pt-[5px]')}>Step {step} of {all}</span></span>
                  <Arc n={wide ? 25 : 15} on={share(step, all, wide ? 25 : 15)} r={wide ? 36 : 18} len={wide ? 10 : 6} w={wide ? 2.2 : 1.8} className="mb-0.5" />
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </Scroller>
  )
}

export function Goal({ state, goal, onBack, onStretch }: { state: State; goal: string; onBack: () => void; onStretch: (id: string) => void }) {
  const o = GOALS.find((x) => x.id === goal)!, now = exerciseOf(state, trackOf(state, goal)), [reached, all] = wayOf(state, goal)
  return (
    <Push name={o.title} onBack={onBack}>
      <Scroller her={<Film id={now.id} label={now.name} />} under low={30}>
        <div data-goal={goal}>
          <div className="flex items-end justify-between gap-3"><div><h1 className="t1" style={{ fontSize: 36 }}>{o.title}</h1><p className="mt-[3px] text-ink2">Step {Math.max(reached, 1)} of {all}</p></div><Arc n={31} on={share(Math.max(reached, 1), all, 31)} r={48} len={12} w={2.2} className="mb-1" /></div>
          {o.way.map((t, i) => <Steps key={t} state={state} track={t} title={i ? TRACKS[t].title : undefined} onStretch={onStretch} />)}
          {o.help.length > 0 && <p className="mt-8 text-ink2">Helps on the way</p>}
          {o.help.map((t) => <Steps key={t} state={state} track={t} title={o.help.length > 1 ? TRACKS[t].title : undefined} onStretch={onStretch} />)}
        </div>
      </Scroller>
    </Push>
  )
}

/** One ladder: what is behind one, the step one is on, what is ahead. */
function Steps({ state, track, title, onStretch }: { state: State; track: string; title?: string; onStretch: (id: string) => void }) {
  const { levels } = TRACKS[track], on = trains(state, track), now = on ? levelOf(state, track) : -1, next = on ? nextRung(state, track) : 0
  return (
    <div className="mt-4">
      {title && <p className="s13 mt-5 mb-1 text-ink2">{title}</p>}
      <ol>
        {levels.map((l, i) => {
          const is = i === now ? 'now' : i < now ? 'ok' : 'far'
          return (
            <li key={l.ex}>
              <button type="button" data-rung={l.ex} data-is={is} aria-current={i === now ? 'step' : undefined} className={cn('press flex w-full items-center gap-[14px]', is === 'now' ? '-mx-3 my-1 w-[calc(100%+24px)] rounded-[22px] bg-fill px-3 py-[10px]' : 'py-[9px]')} onClick={() => onStretch(l.ex)}>
                <em className={cn('s15 tn grid w-[22px] place-items-center not-italic', is === 'now' ? 'font-semibold text-acc' : 'text-ink3')}>{is === 'ok' ? <span className="text-[17px] text-ink2"><Tick /></span> : i + 1}</em>
                <Thumb id={l.ex} className={is === 'far' ? 'opacity-60' : ''} />
                <span className="min-w-0 flex-1"><span className={cn('block', is === 'far' && 'text-ink2')}>{stepName(track, EX[l.ex])}</span>{i === next && i !== now && <span className="s13 text-ink3">Next</span>}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
