import { useEffect, useState } from 'react'
import type { Flex } from '@/app/useFlex'
import { briefOf, goalsOf, nextOf } from '@/app/brief'
import { agoOf, allOf, lengthOf, marksOf, monthOf, firstOf, lastOf, streakOf, sumOf, tagsOf, titleOf, weekOf } from '@/app/journal'
import { useMissing } from '@/app/check'
import { ahead, wordsOf } from '@/app/ahead'
import { countOf, coverOf, doseOf, nameOf, rowsOf, type Row as One } from '@/app/words'
import { WITH } from '@/app/things'
import { exerciseOf, pains, type Plan } from '@/engine/plan'
import { SESSIONS } from '@/engine/program'
import { toGo } from '@/engine/run'
import { addDays, dateName, fullDay, monthName } from '@/lib/day'
import { cn } from 'cn'
import { Badge, Cap, Fact, Main, Pic, Row, Tile } from '@/ui/bits'
import { Aim, Bolt, Cal, Go, Plan as Lines, Play, Tick, Tune } from '@/ui/icons'
import { Page } from '@/ui/Page'
import { her } from '@/stage/women'
import { cutFile, drawn, LIGHT, pictureOf } from '@/ui/photos'
import { soon, warm } from '@/ui/Stage'
import { useSize } from '@/ui/size'
import { Week } from '@/ui/Week'

/* The first page: what comes today, how long it takes, and one button. Below it what one may want to know, and nothing one has to. */

export interface Ways { onPlan: () => void; onChange: () => void; onHurts: () => void; onHistory: (day?: string) => void; /** the session of a coming day */ onDay: (d: string) => void; onSettings: () => void; onMarks: () => void }

/** What is on the page, with a session that waits, before one, and after it. */
function dayOf(flex: Flex) {
  const { live, done, state } = flex, plan = live?.plan ?? flex.plan, { session } = plan, bed = plan.place === 'bed'
  // when the day is done she stays in what was done
  const was = done && !live ? SESSIONS.find((x) => x.id === state.log.at(-1)?.s) : undefined, soft = plan.light || plan.sore
  const ex = was ? exerciseOf(state, was.hero) : (soft ? plan.items[0]?.ex : coverOf(session, plan.items)) ?? exerciseOf(state, session.hero)
  const rows = rowsOf(live ? live.run.items.slice(live.run.n) : plan.items), none = !live && !plan.items.length
  return { plan, session, name: nameOf(session, live ? live.run.items : plan.items), bed, ex, rows, none, picture: none ? 'body' : pictureOf(ex.id, bed), left: live ? Math.max(1, Math.round(toGo(live.run) / 60)) : plan.minutes, needs: live || done ? [] : flex.needs.filter((x) => !flex.missing.includes(x)) }
}

export function Today({ flex, ...go }: { flex: Flex } & Ways) {
  const s = useSize(), { live, done, state, today } = flex, { session, name, bed, rows, none, picture, left, needs, plan } = dayOf(flex)
  const plainly = !none && !live && !done, /* only where it really saves time */ short = plainly && flex.short.items.length && left - flex.short.minutes >= 4 ? flex.short.minutes : undefined
  // the first two are there before one starts, and before the very first session the page about the muscle
  const first = (state.told.includes('intro') ? [] : [LIGHT]).concat(plan.items.slice(0, 1).concat(plan.items.find((i) => i.ex.id !== plan.items[0]?.ex.id) ?? []).map((i) => pictureOf(i.ex.id, bed))).join(' ')
  useEffect(() => { soon(first.split(' ')) }, [first])
  useEffect(() => { const t = setTimeout(warm, 900); return () => clearTimeout(t) }, [])
  const brief = briefOf(flex), next = nextOf(flex), missing = useMissing(plan.items, bed), last = state.log.at(-1), streak = streakOf(state, today)
  const title = none ? 'Rest today' : done ? 'Done for today' : name
  const kicker = none ? 'Too much hurts to stretch' : live ? 'Pick up where you left off' : done ? titleOf(last!) : bed ? 'Today’s practice, in bed' : 'Today’s practice'
  const act = brief.act === 'hurts' ? go.onHurts : brief.act === 'settings' ? go.onSettings : go.onPlan

  const hero = (
    <button type="button" data-do="hero" aria-label={`${title}. ${kicker}`} className="press hero" onClick={none ? go.onHurts : go.onPlan}>
      <span className="t-label block text-muted">{kicker}</span><span className="t-display block">{title}.</span>
      {drawn(picture) && <img key={her().id} className="cut" src={cutFile(picture)} alt="" draggable={false} />}
    </button>
  )
  const tiles = (
    <div className="grid grid-cols-3 gap-2">
      {done ? <><Tile tone="inverse" n={state.log.filter((e) => e.d === today).reduce((n, e) => n + e.m, 0)} text="min today" /><Tile tone="accent" n={allOf(state).sessions} text={allOf(state).sessions === 1 ? 'session' : 'sessions'} /></>
        : <><Tile tone="inverse" n={none ? 0 : left} text={live ? 'min left' : 'min'} /><Tile tone="accent" n={rows.length} text={`${rows.length === 1 ? 'stretch' : 'stretches'}${live ? ' left' : ''}`} /></>}
      <Tile n={streak} text="day streak" data-streak={streak} />
    </div>
  )
  const keys = (
    <div className="grid gap-2">
      {none ? <Main data-do="rests" onClick={go.onHurts}>Something is OK again</Main>
        // done: nothing asks for more, but one can
        : done ? <Main data-do="start" quiet right={`${left} min`} onClick={() => flex.start(false)}>{name} now</Main>
          : <Main data-do={live ? 'goon' : 'start'} right={live ? `${left} min` : undefined} onClick={() => (live ? flex.goOn() : flex.start(false))}><span className="text-[17px]"><Play /></span>{live ? 'Go on' : 'Start session'}</Main>}
      {!done && <div className={cn('grid gap-2', short && 'grid-cols-2')}>
        {short !== undefined && <Cap data-do="short" onClick={() => flex.start(true)}><span className="text-[18px]"><Bolt /></span><span className="tn">{short} min version</span></Cap>}
        <Cap data-do="sheet" onClick={go.onChange}><span className="text-[18px]"><Tune /></span>Change today</Cap>
      </div>}
    </div>
  )
  const about = (
    <div className="mt-2">
      {missing && <p role="status" data-missing={missing} className="card t-label mb-2 bg-warn-bg text-warn">{missing === 'full' ? 'The storage of your phone is full: Flex cannot save your progress.' : 'You are offline, and some pictures of today are not on this phone yet. The words guide you.'}</p>}
      {done && brief.kind === 'done' ? <Row data-do="tomorrow" pic={<Pic id={pictureOf(exerciseOf(state, next.hero).id)} className="h-[60px] w-[88px]" />} title="Tomorrow" sub={next.title} onClick={() => go.onDay(addDays(today, 1))} /> : <button type="button" data-do="brief" data-brief={brief.kind} className="press card tint flex w-full items-center justify-between gap-3 text-left" onClick={act}>
        <span className="t-label min-w-0 text-pretty text-ink">{brief.text}</span><span className="t-label flex flex-none items-center gap-1 text-muted">{brief.act ? '' : live ? 'Plan' : 'Why?'}<span className="text-[16px]"><Go /></span></span>
      </button>}
      {done ? <Row data-do="sheet" className="border-t border-line" pic={<Badge><Tune /></Badge>} title="Change today" sub="Something hurts, or you train once more" onClick={go.onChange} /> : !none && <Row data-do="plan" className="mt-1" pic={<Badge><Lines /></Badge>} title="Session plan" sub={countOf(rows, needs, bed)} onClick={go.onPlan} />}
    </div>
  )
  return (
    <Page root name="Today" wide={s.land} left={<h1 className="wordmark flex-1">flex.</h1>} right={<button type="button" aria-label="Calendar" data-do="history" className="press icon-btn" onClick={() => go.onHistory()}><Cal /></button>}>
      <div data-screen="today" data-session={session.id} data-state={live ? 'left' : done ? 'done' : none ? 'none' : 'ready'} data-where={flex.place} className={s.land ? 'grid grid-cols-2 items-start gap-x-5' : ''}>
        <div><p className="t-label pb-[10px] text-muted">{fullDay(today)}</p>{hero}</div>
        <div className={s.land ? 'grid gap-2 pt-[30px]' : 'mt-2 grid gap-2'}>{tiles}{keys}</div>
        <div className={s.land ? 'col-span-2' : ''}>{about}<Own flex={flex} {...go} /></div>
      </div>
    </Page>
  )
}

/** The card one has chosen: the week, the minutes of the month, the last steps, or the last sessions. */
function Own({ flex, onHistory, onMarks, onPlan, onDay }: { flex: Flex } & Ways) {
  const { state, today } = flex
  const head = (title: string, more: string, go: () => void) => <div className="mt-6 mb-3 flex items-center justify-between"><h2 className="t-section">{title}</h2><button type="button" data-do="own" className="press word -my-3 gap-1" onClick={go}>{more}<span className="text-[16px]"><Go /></span></button></div>
  if (state.card === 'none') return null
  if (state.card === 'minutes') {
    const month = monthOf(today), x = sumOf(state, firstOf(month), lastOf(month))
    return <section data-own="minutes">{head(monthName(month), 'History', () => onHistory())}<div className="card tint flex items-end justify-between"><span><b className="t-metric block">{lengthOf(x.minutes)}</b><span className="t-label text-muted">trained this month</span></span><span className="t-label tn text-muted">{x.sessions} {x.sessions === 1 ? 'session' : 'sessions'}</span></div></section>
  }
  if (state.card === 'steps') {
    const { all, next } = marksOf(state), now = all[0]
    return <section data-own="steps">{head('Milestones', 'All', onMarks)}{now && <Fact pic={now.ex ? <Pic id={now.ex} className="h-12 w-16" /> : <Badge tone="accent"><Tick /></Badge>} title={now.title} sub={[now.sub, agoOf(now.d!, today)].filter(Boolean).join(', ')} />}{next && <Fact pic={<Badge><Aim /></Badge>} title={next.title} sub={next.sub} />}</section>
  }
  if (state.card === 'history') {
    const all = state.log.slice(-3).reverse()
    return <section data-own="history">{head('Last sessions', 'History', () => onHistory())}{all.length ? all.map((e, i) => <Fact key={`${e.d}${i}`} pic={<Badge tone="accent"><Tick /></Badge>} title={titleOf(e)} sub={`${dateName(e.d, today)}, ${tagsOf(e).join(', ')}`} />) : <p className="text-muted">Your sessions will appear here.</p>}</section>
  }
  return <section data-own="week">{head('This week', 'Calendar', () => onHistory())}<Week days={weekOf(state, today, today)} today={today} words={wordsOf(flex, (flex.live?.plan ?? flex.plan).session.id, 6)} onDay={(d, is) => (is === 'ahead' ? onDay(d) : is === 'today' ? onPlan() : onHistory(d))} /></section>
}

/** What the session is made of, and why. */
export function PlanPage({ flex, onBack, onStretch, onStart }: { flex: Flex; onBack: () => void; onStretch: (id: string) => void; onStart: () => void }) {
  const { live, done, state } = flex, { name, bed, rows, left, plan, needs } = dayOf(flex), brief = briefOf(flex), goals = goalsOf(live ? { ...plan, items: live.run.items } : plan), free = !live && !done
  return (
    <Page name={name} place="plan" onBack={onBack} foot={rows.length ? <Main data-do={live ? 'plan-goon' : 'plan-start'} quiet={done} right={`${left} min`} onClick={onStart}>{live ? 'Go on' : done ? `${name} now` : 'Start session'}</Main> : undefined}>
      <h1 className="t-display">{name}</h1>
      <p className="tn mt-1 text-muted">{done && 'Once more today: '}{left} min{live ? ' left' : ''}, {countOf(rows, free ? needs : [], bed)}</p>
      <section className="card tint mt-5" data-why>
        <h2 className="t-strong">Why this session?</h2>
        {!done && brief.why.map((x) => <p key={x} className="t-label mt-1 text-pretty">{x}</p>)}
        <Goals all={goals} minutes={!live} />
        {!pains(state).length && <p className="t-label mt-3 text-pretty text-muted">Front split and middle split take turns, day by day.</p>}
      </section>
      <h2 className="t-section mt-7 mb-1">{live ? 'Still to come' : 'In this order'}</h2>
      <Order rows={rows} bed={bed} onStretch={onStretch} />
    </Page>
  )
}

const Goals = ({ all, minutes }: { all: ReturnType<typeof goalsOf>; minutes: boolean }) => <dl className="mt-1">{all.map((g) => <div key={g.goal} className="pt-2" data-goal={g.goal}><dt className="t-label tn flex justify-between gap-3 font-semibold"><span>{g.text}</span>{minutes && <span>{g.minutes} min</span>}</dt><dd className="t-label text-pretty text-muted">{g.names.join(' · ')}</dd></div>)}</dl>
const Order = ({ rows, bed, onStretch }: { rows: One[]; bed: boolean; onStretch: (id: string) => void }) => <ol>{rows.map((r, i) => <li key={r.key}><Row data-row={r.ex.id} pic={<Pic id={pictureOf(r.ex.id, bed)} className="h-[60px] w-[88px]" />} title={r.ex.name} sub={`${doseOf(r)}${r.ex.need && !bed ? `, ${WITH[r.ex.need]}` : ''}`} right={<span aria-hidden className="t-cap tn text-muted">{i + 1}</span>} className="border-t border-line" onClick={() => onStretch(r.ex.id)} /></li>)}</ol>

/** The session of a coming day, as it stands now. */
export function DayPage({ flex, d, onBack, onStretch }: { flex: Flex; d: string; onBack: () => void; onStretch: (id: string) => void }) {
  // while the page is open midnight may come: then this day is today, and what stood here stays until one goes back
  const [plan] = useState<Plan | undefined>(() => ahead(flex).find((x) => x.d === d)?.plan)
  if (!plan?.items.length) return <Page name={fullDay(d)} place="day" onBack={onBack}><h1 className="t-display">{d === addDays(flex.today, 1) ? 'Tomorrow' : fullDay(d)}</h1><p className="mt-3 text-pretty text-muted">Nothing is planned for this day.</p></Page>
  const rows = rowsOf(plan.items), bed = plan.place === 'bed', name = nameOf(plan.session, plan.items), next = d === addDays(flex.today, 1)
  return (
    <Page name={name} place="day" onBack={onBack}>
      <div data-screen="day" data-day={d} data-session={plan.session.id}>
        <p className="t-label pb-[2px] text-muted">{next ? 'Tomorrow, ' : ''}{next ? fullDay(d).split(', ')[1] : fullDay(d)}</p>
        <h1 className="t-display">{name}</h1>
        <p className="tn mt-1 text-muted">{plan.minutes} min, {countOf(rows, plan.needs, bed)}</p>
        <section className="card tint mt-5"><h2 className="t-strong">What it trains</h2><Goals all={goalsOf(plan)} minutes /></section>
        <p data-as-now className="t-label mt-4 text-pretty text-muted">{plan.hurt ? 'What would hurt is left out here. It comes back when nothing hurts any more.' : 'This is the plan if you train every day. It changes with how your sessions go.'}</p>
        <h2 className="t-section mt-6 mb-1">In this order</h2>
        <Order rows={rows} bed={bed} onStretch={onStretch} />
      </div>
    </Page>
  )
}
