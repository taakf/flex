import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { cn } from 'cn'
import type { Flex } from '@/app/useFlex'
import { FAR, wordsOf } from '@/app/ahead'
import { insightOf } from '@/app/brief'
import { agoOf, allOf, begunOn, calendarOf, dayOf, firstOf, lastOf, lengthOf, marksOf, monthFrom, monthOf, reachedOn, stepsIn, stepTitle, streakOf, sumOf, tagsOf, titleOf, weekOf } from '@/app/journal'
import { capital, small, standOf } from '@/app/words'
import { depthName, depthOf, depths, reaches } from '@/engine/depth'
import { EX } from '@/engine/exercises'
import { exerciseOf, lastPart, levelOf, nextRung, pains, piecesOf, rungOf, trains, wayOf, whereOf } from '@/engine/plan'
import { GOALS, TRACKS } from '@/engine/program'
import { stepAt } from '@/engine/steps'
import type { Goal as Aim, LogEntry, State } from '@/engine/types'
import { stepName } from '@/engine/view'
import { useAlbum } from '@/lib/album'
import { addDays, dateName, dayName, monthName } from '@/lib/day'
import { Badge, Fact, Pic, Round, Row, Seg, Steps, Word } from '@/ui/bits'
import { DepthCard } from '@/ui/Depth'
import { SOFT } from '@/ui/ease'
import { Aim as Target, Back, Bars, Cal, Camera, Down, Go, Tick } from '@/ui/icons'
import { Cols, Page } from '@/ui/Page'
import { drawn } from '@/ui/photos'
import { useSize } from '@/ui/size'
import { Album } from './Photos'

/* Where it all leads, and how far one is: days and sessions, the four goals, what was reached, and every day that was trained. Only what really happened stands here. */

/** Of a goal the picture where it ends, or, while there is none of that, the last of its steps there is one of. */
export const pictureFor = (g: (typeof GOALS)[number]) => [g.picture, ...g.way.flatMap((t) => TRACKS[t].levels.map((l) => l.ex)).reverse()].find(drawn)!

export interface Ways { onGoal: (id: string) => void; onHistory: () => void; onPhotos: () => void; onMarks: () => void; onReview: () => void }

export function Progress({ flex: { state, today }, ...go }: { flex: Flex } & Ways) {
  const s = useSize(), streak = streakOf(state, today), all = allOf(state), album = useAlbum(), tip = insightOf(state, today), week = weekOf(state, today, today), now = sumOf(state, week[0].d, week[6].d), last = marksOf(state).all[0]
  return (
    <Page root name="Progress" wide={s.land} right={<Round label="Calendar" data-do="history" onClick={go.onHistory}><Cal /></Round>}>
      <div data-screen="progress">
        <h1 className="t-display">Your journey.</h1>
        <Cols className="mt-4">
          <div>
            <div className="card flex items-end justify-between bg-accent! p-5! text-on-accent" data-streak={streak}>
              <span><b className="t-display tn block">{streak} {streak === 1 ? 'day' : 'days'}</b><span className="t-label">Current streak</span></span>
              <span className="text-right"><b className="t-metric block">{all.sessions}</b><span className="t-label">{all.sessions === 1 ? 'Session' : 'Sessions'}</span></span>
            </div>
            {tip && <div className="card tint mt-2" data-insight={tip.kind}><b className="t-strong block">{tip.title}</b><p className="t-label mt-1 text-pretty">{tip.text}</p></div>}
            <h2 className="t-section mt-7 mb-1">Your goals</h2>
            <div className="grid gap-2 pt-2">
              {GOALS.map((g) => (
                <button key={g.id} type="button" data-goal={g.id} className="press card flex items-center gap-4 p-[10px]! pr-4! text-left" onClick={() => go.onGoal(g.id)}>
                  <Pic id={pictureFor(g)} className="h-[66px] w-[104px]" />
                  <span className="min-w-0 flex-1"><b className="t-strong block">{g.title}</b><span className="t-label tn block text-pretty text-muted">{standOf(state, g.id)}</span><Steps all={piecesOf(state, g.id)} part={lastPart(state, g.id)} className="mt-2" /></span>
                </button>
              ))}
            </div>
          </div>
          <div className={s.land ? '-mt-[10px]' : 'mt-4'}>
            <Row data-do="photos" pic={<Badge><Camera /></Badge>} title="Progress photos" sub={album?.length ? `${album.length} ${album.length === 1 ? 'photo' : 'photos'}, only on this phone` : 'Then and now, side by side'} onClick={go.onPhotos} />
            <Row data-do="marks" pic={<Badge><Target /></Badge>} title="Milestones" sub={last ? `${last.title}, ${agoOf(last.d!, today)}` : 'Your first one comes with your first session'} onClick={go.onMarks} />
            <Row data-do="review" pic={<Badge><Bars /></Badge>} title="Week and month" sub={now.sessions ? `This week: ${now.sessions} ${now.sessions === 1 ? 'session' : 'sessions'}, ${lengthOf(now.minutes)}` : 'What you trained, week by week'} onClick={go.onReview} />
          </div>
        </Cols>
      </div>
    </Page>
  )
}

// ── one goal ─────────────────────────────────────────────────────────────────

export function Goal({ state, goal, today, onBack, onStretch, onLook, onPhoto }: { state: State; goal: string; today: string; onBack: () => void; onStretch: (id: string) => void; /** the photos of one position */ onLook: (of: string) => void; onPhoto: (goal: Aim, off?: boolean) => void }) {
  const g = GOALS.find((x) => x.id === goal)!, [reached, all] = wayOf(state, goal), s = useSize(), low = depths(state, goal), close = goal === 'knot' ? reaches(state) : []
  const album = (at: 'top' | 'end') => <Album at={at} goal={goal} today={today} asked={state.photo?.[goal as Aim] === 'now'} onLook={onLook} onPhoto={onPhoto} />
  return (
    <Page name={g.title} place={`goal ${goal}`} onBack={onBack} wide={s.land}>
      <Cols data-goal={goal}>
        <div>
          <h1 className="t-display">{g.title}</h1>
          <p className="tn mt-1 text-muted">{g.way.length > 1 ? standOf(state, goal) : reached < all || !lastPart(state, goal) ? `You are on step ${Math.max(reached, 1)} of ${all}` : `Now: ${small(standOf(state, goal))}`}</p>
          <Pic id={pictureFor(g)} large eager className="mt-4 h-[210px] rounded-[24px]!" data-end />
          <Steps all={piecesOf(state, goal)} part={lastPart(state, goal)} className="mt-4 h-[6px]!" />
          {g.is && <p className="mt-4 text-pretty">{g.is}</p>}
          {low.length > 0 && <DepthCard all={low} today={today} />}
          {close.length > 0 && <DepthCard all={close} today={today} reach />}
          {album('top')}
        </div>
        <div>
          {g.way.map((t, i) => <Path key={t} state={state} track={t} today={today} title={g.way.length > 1 ? TRACKS[t].title : 'Your path'} first={s.land && !i} onStretch={onStretch} />)}
          {g.help.length > 0 && <h2 className="t-section mt-9 mb-1">Also helps</h2>}
          {g.help.map((t) => { const ex = exerciseOf(state, t); return <Row key={t} data-rung={ex.id} pic={<Pic id={ex.id} className="h-[60px] w-[88px]" />} title={capital(stepName(t, ex))} sub={TRACKS[t].levels.length > 1 ? `Step ${levelOf(state, t) + 1} of ${TRACKS[t].levels.length}` : undefined} onClick={() => onStretch(ex.id)} /> })}
          {album('end')}
        </div>
      </Cols>
    </Page>
  )
}

type Is = 'ok' | 'now' | 'next' | 'far'
/** One ladder as a path: what is behind one, folded, then where one is, what comes next and what comes later. */
function Path({ state, track, today, title, first, onStretch }: { state: State; track: string; today: string; title: string; first?: boolean; onStretch: (id: string) => void }) {
  const { levels } = TRACKS[track], on = trains(state, track), /* a ladder that is over leaves the sessions: then all of it is behind one */ now = on ? levelOf(state, track) : state.tracks[track] ? levelOf(state, track) + 1 : -1, next = on ? nextRung(state, track) : now < 0 ? 0 : undefined, [open, setOpen] = useState(false)
  // on the last step it is the height that grows, or the heels come closer
  const more = on ? rungOf(state, track) - now : 0, stands = levels[now]?.higher ? small(whereOf(track, more)) : undefined
  const row = (i: number) => {
    const is: Is = i === now ? 'now' : i < now ? 'ok' : i === next ? 'next' : 'far', d = is === 'now' && state.tracks[track]?.since ? state.tracks[track].since : is === 'ok' || is === 'now' ? reachedOn(state, track, stepAt(track, i)) : undefined
    const sub = is === 'now' ? `You are here${stands ? `, ${stands}` : ''}${d ? `, since ${dateName(d, today).replaceAll(' ', '\u00a0')}` : ''}` : is === 'ok' ? (d ? `Reached ${dateName(d, today)}` : 'Done') : is === 'next' ? 'Next' : 'Later'
    return <Rung key={levels[i].ex} id={levels[i].ex} is={is} end={i === levels.length - 1} name={capital(stepName(track, EX[levels[i].ex]))} sub={sub} onClick={() => onStretch(levels[i].ex)} />
  }
  return (
    <section className={first ? '' : 'mt-9'} data-path={track}>
      <h2 className="t-section mb-2">{title}</h2>
      {now > 0 && (
        <>
          <button type="button" data-do="behind" aria-expanded={open} className="press word gap-3" onClick={() => setOpen(!open)}><span aria-hidden className="grid size-7 place-items-center rounded-full bg-accent text-[15px] text-on-accent"><Tick /></span>{now} {now > 1 ? 'steps' : 'step'} done<motion.span className="text-[18px]" animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.25, ease: SOFT }}><Down /></motion.span></button>
          <AnimatePresence initial={false}>{open && <motion.ol className="overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: SOFT }}>{levels.flatMap((_, i) => (i < now ? [row(i)] : []))}</motion.ol>}</AnimatePresence>
        </>
      )}
      <ol>{levels.flatMap((_, i) => (i >= Math.max(now, 0) ? [row(i)] : []))}</ol>
    </section>
  )
}

function Rung({ id, name, sub, is, end, onClick }: { id: string; name: string; sub: string; is: Is; end: boolean; onClick: () => void }) {
  return (
    <li className="relative pl-[42px]">
      {!end && <i aria-hidden className={cn('absolute top-1/2 left-[13px] h-full w-[2px]', is === 'ok' ? 'bg-accent' : 'bg-line')} />}
      <span aria-hidden className={cn('absolute top-1/2 left-0 z-1 grid size-7 -translate-y-1/2 place-items-center rounded-full text-[15px]', is === 'ok' ? 'bg-accent text-on-accent' : is === 'now' ? 'bg-inverse text-on-inverse shadow-[0_0_0_4px_var(--canvas)]' : 'bg-canvas shadow-[inset_0_0_0_2px_var(--line)]')}>{is === 'ok' ? <Tick /> : is === 'now' ? <i className="size-[9px] rounded-full bg-accent" /> : null}</span>
      <button type="button" data-rung={id} data-is={is} aria-current={is === 'now' ? 'step' : undefined} className={cn('press flex w-full items-center gap-[14px] rounded-[16px] p-2 text-left', is === 'now' && 'bg-tint')} onClick={onClick}>
        <Pic id={id} className={cn('h-[60px] w-[88px]', is === 'now' && 'bg-canvas!')} /><span className="min-w-0 flex-1"><b className="t-strong block text-balance">{name}</b><span className={cn('t-label tn block', is !== 'now' && 'text-muted')}>{sub}</span></span>
      </button>
    </li>
  )
}

// ── what was reached ─────────────────────────────────────────────────────────

export function Milestones({ flex: { state, today }, onBack }: { flex: Flex; onBack: () => void }) {
  const { all, next } = marksOf(state)
  return (
    <Page name="Milestones" onBack={onBack}>
      <div data-screen="marks">
        <h1 className="t-display">Milestones</h1>
        {next && <div className="card tint mt-4 flex items-center gap-[14px]" data-mark={next.id} data-next><Badge tone="inverse" className="h-[52px]! w-[72px]!"><Target /></Badge><span className="min-w-0"><b className="t-strong block">{next.title}</b><span className="t-label tn block text-muted">{next.sub}</span></span></div>}
        {all.length ? <ol className="mt-3">{all.map((x) => <li key={`${x.id}${x.d}`} data-mark={x.id} className="border-t border-line first:border-0"><Fact pic={x.ex ? <Pic id={x.ex} className="h-[52px] w-[72px]" /> : <Badge tone="accent" className="h-[52px]! w-[72px]!"><Tick /></Badge>} title={x.title} sub={[dateName(x.d!, today, true), x.sub].filter(Boolean).join('. ')} /></li>)}</ol>
          : <p className="mt-5 text-pretty text-muted">New steps, days trained and your first flat split will appear here, each with its day.</p>}
      </div>
    </Page>
  )
}

// ── every day that was trained ───────────────────────────────────────────────

/** How low the split got that day, if it was said. */
const lowOf = (e: LogEntry) => { const x = depthOf(e); return x && `${depthName(x.cm)}${x.turned ? ', hips turned' : ''}` }

export function Sessions({ list, today }: { list: LogEntry[]; today: string }) {
  return <ol>{list.map((e, i) => { const low = lowOf(e); return <li key={`${e.d}${i}`} data-log={e.d} className="border-t border-line first:border-0"><Fact pic={<Badge tone="accent"><Tick /></Badge>} title={titleOf(e)} sub={<>{[dateName(e.d, today, true), ...tagsOf(e)].join(', ')}{low && <><br />{capital(low)}</>}</>} /></li> })}</ol>
}

/** Back and forth between months or weeks. */
const Turn = ({ title, onBack, onOn }: { title: ReactNode; onBack?: () => void; onOn?: () => void }) => (
  <div className="flex items-center justify-between"><Round label="Earlier" data-do="earlier" className="-ml-[11px]" disabled={!onBack} style={{ opacity: onBack ? 1 : 0.25 }} onClick={onBack}><Back /></Round><h2 className="t-section tn" aria-live="polite">{title}</h2><Round label="Later" data-do="later" className="-mr-[11px]" disabled={!onOn} style={{ opacity: onOn ? 1 : 0.25 }} onClick={onOn}><Go /></Round></div>
)

export function History({ flex, from, onBack, onReview, onPlan, onDay }: { flex: Flex; /** the day that was tapped */ from?: string; onBack: () => void; onReview: () => void; /** the session of today */ onPlan: () => void; /** the one of a coming day */ onDay: (d: string) => void }) {
  const { state, today } = flex, words = wordsOf(flex, (flex.live?.plan ?? flex.plan).session.id), most = monthOf(addDays(today, FAR))
  const now = monthOf(today), first = monthOf(begunOn(state) ?? today), [month, setMonth] = useState(from ? monthOf(from) : now), [day, setDay] = useState<string | undefined>(from)
  const list = state.log.filter((e) => (day ? e.d === day : monthOf(e.d) === month)).toReversed(), sum = sumOf(state, firstOf(month), lastOf(month)), turn = (n: number) => { setDay(undefined); setMonth(monthFrom(month, n)) }
  const rested = calendarOf(month).flat().some((d) => d && state.rested?.includes(d))
  return (
    <Page name="Calendar" onBack={onBack}>
      <div data-screen="history" data-month={month}>
        <h1 className="t-display">Calendar</h1>
        <div className="mt-3"><Turn title={monthName(month, monthOf(today).slice(0, 4) !== month.slice(0, 4))} onBack={month > first ? () => turn(-1) : undefined} onOn={month < most ? () => turn(1) : undefined} /></div>
        <div aria-hidden className="t-cap mt-2 grid grid-cols-7 gap-[6px] text-center text-muted">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => <span key={i}>{x}</span>)}</div>
        <div className="mt-2 grid gap-[6px]">
          {calendarOf(month).map((w, k) => <div key={k} className="grid grid-cols-7 gap-[6px]">{w.map((d, i) => { if (!d) return <i key={i} />; const x = dayOf(state, d, today), word = words[d]; return x.is === 'done' ? <button key={i} type="button" data-day={d} data-is={x.is} aria-pressed={day === d} aria-label={`${dayName(d, today)}, ${word} split, ${x.minutes} minutes`} className={cn('press rounded-[10px]', day === d && 'outline-2 outline-offset-2 outline-ink')} onClick={() => setDay(day === d ? undefined : d)}><Cell d={d} word={word} done now={d === today} /></button>
            : (x.is === 'ahead' || x.is === 'today') && word ? <button key={i} type="button" data-day={d} data-is={x.is} data-do="day" aria-label={`${dayName(d, today)}, ${word} split, ${x.is === 'today' ? 'today' : 'to come'}`} className="press rounded-[10px]" onClick={() => (x.is === 'today' ? onPlan() : onDay(d))}><Cell d={d} word={word} now={d === today} /></button>
              : <span key={i} data-day={d} data-is={x.is}><Cell d={d} rest={x.is === 'rest'} now={d === today} /></span> })}</div>)}
        </div>
        {month >= now && <p data-tap className="t-label mt-3 text-pretty text-muted">{pains(state).length ? '' : 'Every day also trains the knot and your feet. '}Tap a day to see its session.</p>}
        {rested && <p className="t-label mt-3 text-muted">– means: rested because of pain. Your streak goes on.</p>}
        {(month <= now || day) && <><div className="mt-7 flex items-baseline justify-between gap-3"><h2 className="t-section">{day ? dayName(day, today) : sum.sessions ? `${sum.sessions} ${sum.sessions === 1 ? 'session' : 'sessions'}` : 'Sessions'}</h2>{!day && sum.sessions > 0 && <span className="t-label tn text-muted">{lengthOf(sum.minutes)}</span>}{day && <Word data-do="all-days" className="-my-3" onClick={() => setDay(undefined)}>Whole month</Word>}</div>
        {list.length ? <Sessions list={list} today={today} /> : <p className="mt-2 text-muted">{state.log.length ? 'No session in this month.' : 'Your sessions will appear here.'}</p>}</>}
        {state.log.length > 0 && <Row data-do="review" pic={<Badge><Bars /></Badge>} title="Week and month" sub="Minutes and days at a glance" className={month > now ? 'mt-5' : 'border-t border-line'} onClick={onReview} />}
      </div>
    </Page>
  )
}
/** One day of the month: its number, and below it which split it is about. */
const Cell = ({ d, word, done, rest, now }: { d: string; word?: string; done?: boolean; rest?: boolean; now?: boolean }) => <span aria-hidden className={cn('tn grid h-[50px] w-full content-center justify-items-center rounded-[10px] text-[15px] leading-[19px] font-medium', done ? 'bg-accent font-semibold text-on-accent' : word ? 'bg-surface' : 'text-muted', now && 'shadow-[inset_0_0_0_1.5px_var(--focus)]')}>{rest ? '–' : Number(d.slice(8))}{word && <span className={cn('week-word', !done && 'text-muted')}>{word}</span>}</span>

// ── a week, a month ──────────────────────────────────────────────────────────

interface Part { name: string; says: string; minutes: number; ahead: boolean }
export function Review({ flex: { state, today }, onBack }: { flex: Flex; onBack: () => void }) {
  const [by, setBy] = useState<'week' | 'month'>('week'), [n, setN] = useState(0)
  const month = monthFrom(monthOf(today), -n), days = weekOf(state, addDays(today, -7 * n), today), [from, to] = by === 'week' ? [days[0].d, days[6].d] : [firstOf(month), lastOf(month)], begun = begunOn(state) ?? today
  const sum = sumOf(state, from, to), was = by === 'week' ? sumOf(state, addDays(from, -7), addDays(to, -7)) : sumOf(state, firstOf(monthFrom(month, -1)), lastOf(monthFrom(month, -1))), steps = stepsIn(state, from, to)
  const parts: Part[] = by === 'week' ? days.map((x, i) => ({ name: 'MTWTFSS'[i], says: dayName(x.d, today), minutes: x.minutes, ahead: x.d > today }))
    : calendarOf(month).map((w) => { const d = w.filter((x) => !!x) as string[], a = d[0], z = d.at(-1)!; return { name: a === z ? `${Number(a.slice(8))}` : `${Number(a.slice(8))}–${Number(z.slice(8))}`, says: `${Number(a.slice(8))}${a === z ? '' : ` to ${Number(z.slice(8))}`} ${monthName(month)}`, minutes: sumOf(state, a, z).minutes, ahead: a > today } })
  const title = by === 'week' ? (n === 0 ? 'This week' : n === 1 ? 'Last week' : `${dateName(from, today)} to ${dateName(to, today)}`) : monthName(month, month.slice(0, 4) !== today.slice(0, 4))
  return (
    <Page name="Week and month" onBack={onBack}>
      <div data-screen="review" data-by={by} data-from={from}>
        <h1 className="t-display">Week and month</h1>
        <Seg name="Week or month" className="mt-4" all={[['week', 'Week'], ['month', 'Month']]} on={by} onPick={(x) => { setBy(x); setN(0) }} />
        <div className="mt-3"><Turn title={title} onBack={from > begun ? () => setN(n + 1) : undefined} onOn={n > 0 ? () => setN(n - 1) : undefined} /></div>
        <div className="mt-2 grid grid-cols-3 gap-2">{([[sum.sessions, sum.sessions === 1 ? 'session' : 'sessions'], [sum.minutes, 'minutes'], [sum.days, sum.days === 1 ? 'day' : 'days']] as [number, string][]).map(([k, t], i) => <div key={i} className={cn('tile', !i && 'accent')}><span className="t-metric">{k}</span><span className="t-cap">{t}</span></div>)}</div>
        <Chart parts={parts} title={`Minutes, ${small(title)}`} />
        {was.sessions > 0 && <p className="t-label tn mt-4 text-muted">The {by} before: {was.sessions} {was.sessions === 1 ? 'session' : 'sessions'}, {lengthOf(was.minutes)}.</p>}
        {steps.length > 0 && <><h2 className="t-section mt-8 mb-1">New steps</h2>{steps.toReversed().map((x) => <Fact key={`${x.t}${x.ex}`} pic={<Pic id={x.ex.split('+')[0]} className="h-[52px] w-[72px]" />} title={stepTitle(x.t, x.ex)} sub={`${dateName(x.d, today)}, for ${TRACKS[x.t].goal}`} />)}</>}
        {!sum.sessions && <p className="mt-5 text-muted">Nothing trained in this {by}.</p>}
      </div>
    </Page>
  )
}

/** Minutes as bars, each with its number; whoever does not see them hears a table. */
function Chart({ parts, title }: { parts: Part[]; title: string }) {
  const most = Math.max(...parts.map((x) => x.minutes), 20)
  return (
    <figure className="card mt-2 px-4 pt-5 pb-3" data-chart>
      <div aria-hidden className="flex h-[150px] items-end gap-[6px]">
        {parts.map((x, i) => <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-[6px]" data-minutes={x.minutes}>{x.minutes > 0 && <span className="t-cap tn">{x.minutes}</span>}<motion.i className={cn('w-full max-w-[34px] origin-bottom rounded-[6px]', x.minutes ? 'bg-focus' : 'bg-track')} style={{ height: x.minutes ? `${Math.max((x.minutes / most) * 76, 5)}%` : 4, opacity: x.ahead ? 0.5 : 1 }} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.45, delay: i * 0.03, ease: SOFT }} /></div>)}
      </div>
      <div aria-hidden className="mt-2 flex gap-[6px]">{parts.map((x, i) => <span key={i} className="t-cap tn min-w-0 flex-1 text-center text-muted">{x.name}</span>)}</div>
      <table className="sr-only"><caption>{title}</caption><tbody>{parts.map((x, i) => <tr key={i}><th scope="row">{x.says}</th><td>{x.minutes} minutes</td></tr>)}</tbody></table>
    </figure>
  )
}
