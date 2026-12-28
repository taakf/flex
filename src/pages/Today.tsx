import { useEffect, useRef, type ReactNode } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import type { Flex } from '@/app/useFlex'
import { backOf, countOf, coverOf, doseOf, QUIET, restOf, rowsOf } from '@/app/words'
import { WITH } from '@/app/things'
import { askQuiet, exerciseOf, pains } from '@/engine/plan'
import { SESSIONS } from '@/engine/program'
import { toGo } from '@/engine/run'
import { tomorrow } from '@/engine/session'
import { unread } from '@/engine/store'
import { Cap, Main, Pic, Round } from '@/ui/bits'
import { glide } from '@/ui/ease'
import { Go, Tune } from '@/ui/icons'
import { LIGHT, pictureOf } from '@/ui/photos'
import { ahead, useDim, useScene } from '@/ui/Room'
import { morph } from '@/ui/morph'
import { lowOf, TABS, useSize } from '@/ui/size'
import { cn } from 'cn'

/* The first page is a poster: on the wall what comes today, on the floor she, behind her the half circle, still dark, and one button. What it consists of is pulled up over her:
   then the title is small, and the room is dark. */

/** a line of words one can tap: higher than it looks */
const LINE = "press relative flex min-h-[22px] items-center gap-1 text-left before:absolute before:inset-x-0 before:-inset-y-[11px] before:content-[''] not-first:mt-[22px]"

/** Words with a sign right after the last one: the two never stand on different lines. */
function Tail({ text, children }: { text: string; children: ReactNode }) {
  const n = text.lastIndexOf(' ') + 1
  return <span className="text-balance">{text.slice(0, n)}<span className="whitespace-nowrap">{text.slice(n)}<span className="ml-1 inline-flex align-[-3px] text-ink2">{children}</span></span></span>
}

interface Props {
  flex: Flex
  onStretch: (id: string) => void
  onSheet: () => void
  onHurts: () => void
}

export function Today({ flex, onStretch, onSheet, onHurts }: Props) {
  const s = useSize(), dim = useDim(), { live, done, state, today } = flex, box = useRef<HTMLDivElement>(null)
  const plan = live?.plan ?? flex.plan, { session } = plan, bed = plan.place === 'bed'
  // when the day is done she stays in what was done: a lit half circle never stands around what is still to come
  const was = done && !live ? SESSIONS.find((x) => x.id === state.log.at(-1)?.s) : undefined
  const soft = plan.light || plan.sore, ex = was ? exerciseOf(state, was.hero) : (soft ? plan.items[0]?.ex : coverOf(session, plan.items)) ?? exerciseOf(state, session.hero), rows = rowsOf(live ? live.run.items.slice(live.run.n) : plan.items)
  /** so much hurts that nothing is left */
  const none = !live && !plan.items.length, plainly = !none && !live && !done
  const left = live ? Math.max(1, Math.round(toGo(live.run) / 60)) : plan.minutes, share = live ? Math.min(Math.max(1 - left / plan.minutes, 0.04), 1) : done ? 1 : 0
  useScene({ id: none ? 'body' : pictureOf(ex.id, bed), high: true, poster: true, ring: none ? undefined : share, sun: share, bed: bed && !none })
  // the first two are there before one starts, and before the very first session the page about the light
  const first = (state.told.includes('intro') ? [] : [LIGHT]).concat(plan.items.slice(0, 1).concat(plan.items.find((i) => i.ex.id !== plan.items[0]?.ex.id) ?? []).map((i) => pictureOf(i.ex.id, bed))).join(' ')
  useEffect(() => { ahead(first.split(' ')) }, [first])

  const needs = live || done ? [] : flex.needs.filter((x) => !flex.missing.includes(x))
  const over = askQuiet(state, today), hurt = pains(state)[0]
  /** always what the list is, and the way to it */
  const line = none ? 'Too much hurts to stretch today.' : live ? `${Math.max(plan.minutes - left, 0)} of ${plan.minutes} min done` : done ? `Tomorrow: ${tomorrow(state, today, flex.now.getHours()).title.toLowerCase()}` : countOf(rows, needs, bed)
  /** and only when something is different today */
  const [note, act] = !plainly ? [] : unread && !state.log.length ? ['Your progress could not be read', onSheet] as const : over ? [QUIET[over.spot], onHurts] as const : hurt ? [restOf(hurt, today), onHurts] as const
    : plan.light ? [backOf(state, today) ?? 'One easy round of everything'] as const : plan.sore ? ['Soft where you are sore', onHurts] as const : plan.early ? ['Easy on your back this early', onSheet] as const : []

  /** a bad day has a short way: it stands beside the whole one, and one tap begins it. On the narrowest pages the three stand closer */
  const other = plainly && flex.short.items.length ? flex.short.minutes : undefined, narrow = s.bw < 350, tight = s.bw < 386, tiny = s.bw < 300

  const foot = lowOf(s.sb) + TABS + 8 + 60, title = none ? 'Rest day' : done ? 'Done for today' : session.title
  // pulled up, the list begins below the small title; before that it lies unseen a little lower
  const head = s.st + 72, full = Math.min(300, s.H * 0.36), down = useRef(false), rest = useRef<ReturnType<typeof setTimeout>>(undefined), last = useRef(0)
  /** where a tap sent it: a phone that stutters on the way still ends there */
  const goal = useRef<number>(undefined)
  const pullTo = (y: number) => { if (none) return; goal.current = y; box.current!.scrollTo({ top: y, behavior: glide() }) }
  /** either she or the list: nothing stays halfway */
  const settle = () => { clearTimeout(rest.current); rest.current = setTimeout(() => { const y = box.current?.scrollTop ?? 0; const to = goal.current; goal.current = undefined; if (!down.current && y > 1 && y < full - 1) pullTo(to ?? (y > full * (last.current > 0 ? 0.2 : 0.8) ? full : 0)) }, 90) }
  const before = useRef(0)
  const scrolled = () => {
    const e = box.current!, y = Math.max(e.scrollTop, 0), page = e.parentElement!
    if (y !== before.current) last.current = y - before.current
    before.current = y
    page.style.setProperty('--o', `${Math.min(y / (full * 0.7), 1)}`)
    page.toggleAttribute('data-up', y > full * 0.35)
    dim(s.land ? 0 : Math.min(y / (full * 0.8), 1))
    settle()
  }
  useEffect(() => () => clearTimeout(rest.current), [])
  return (
    <div className="group absolute inset-0 [--o:0]" data-screen="today" data-session={session.id} data-ex={ex.id} data-where={flex.place} data-state={live ? 'left' : done ? 'done' : 'ready'}>
      {/* a tap on her shows what comes, too */}
      <div ref={box} className="scroll" onClick={(e) => { if (!(e.target as Element).closest('button') && !box.current!.scrollTop) pullTo(full) }} onScroll={scrolled} onTouchStart={() => { down.current = true; goal.current = undefined }} onTouchEnd={() => { down.current = false; settle() }} onTouchCancel={() => { down.current = false; settle() }} style={{ left: s.bx, right: 'auto', width: s.bw }}>
        {/* it comes out of the dark when one pulls it up */}
        <ul className="pointer-events-none px-6 opacity-(--o) group-data-up:pointer-events-auto" style={{ marginTop: head + full, minHeight: none ? 0 : s.H - head, paddingBottom: foot + 40 }}>
          {rows.map((r) => (
            <li key={r.key}>
              <button type="button" data-row={r.ex.id} className="press flex w-full items-center gap-4 py-[6px]" onPointerDown={() => ahead([pictureOf(r.ex.id, bed)])} onClick={() => onStretch(r.ex.id)}>
                <Pic id={pictureOf(r.ex.id, bed)} className="h-[72px] w-24" /><span className="min-w-0 flex-1"><b className="block font-semibold text-balance">{r.ex.name}</b><span className="tn block pt-0.5 text-ink2">{doseOf(r)}{r.ex.need && !bed ? `, ${WITH[r.ex.need]}` : ''}</span></span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <i className="shade-top opacity-(--o)" style={s.land ? { width: s.bw + s.bx } : undefined} />
      <i className="shade-low opacity-(--o)" style={{ height: foot + 70, ...(s.land ? { width: s.bw + s.bx } : {}) }} />
      <div className="behind pointer-events-none absolute" style={{ left: s.bx + 24, width: s.bw - 48, top: s.st - 2 }}>
        <h1 className="t64 ml-0! origin-top-left" style={{ transform: 'translate(calc(-0.055em * (1 - var(--o) * 0.47)), calc(var(--o) * 8.5px)) scale(calc(1 - var(--o) * 0.47))' }}>{title}</h1>
        <div className="mt-3 opacity-[calc(1-var(--o)*2)] group-data-up:pointer-events-none *:pointer-events-auto group-data-up:*:pointer-events-none">
          {none ? <p>{line}</p> : <button type="button" data-do="line" className={LINE} onClick={() => pullTo(full)}><Tail text={line}><ChevronDown size={18} strokeWidth={2.2} /></Tail></button>}
          {note && (act ? <button type="button" data-do="note" className={cn(LINE, 'text-ink2')} onClick={act}><Tail text={note}><span className="flex h-[18px] items-center text-[15px]"><Go /></span></Tail></button> : <p className="mt-3 text-balance text-ink2">{note}</p>)}
        </div>
        <Round label="Back to the picture" data-do="down" className="pointer-events-none absolute top-[3px] right-0 opacity-(--o) group-data-up:pointer-events-auto" onClick={() => pullTo(0)}><ChevronUp size={22} strokeWidth={2.2} /></Round>
      </div>
      <div className={cn('absolute flex', narrow ? 'gap-2' : 'gap-3')} style={{ left: s.bx + 24, width: s.bw - 48, bottom: foot - 60 }}>
        {none ? <Main data-do="rests" quiet onClick={onHurts}>Something is OK again</Main>
          // done: nothing asks for more, but one can
          : done ? <Main data-do="start" quiet right={`${left} min`} onClick={() => flex.start(false)}>{s.W < 350 ? 'Do it now' : `${session.title} now`}</Main>
          : <Main data-do={live ? 'goon' : 'start'} className={!other ? undefined : narrow ? 'gap-2! px-[14px]! text-[17px]!' : tight ? 'gap-2! px-5!' : undefined} right={tiny && other ? undefined : `${left} min`} onClick={(e) => { morph(e.currentTarget); if (live) flex.goOn(); else flex.start(false) }}>{live ? 'Go on' : 'Start'}</Main>}
        {other && <Cap data-do="short" aria-label={`Short on time? ${other} minutes`} className={cn('tn flex-none! leading-[21px]', narrow ? 'px-3! text-[17px]!' : 'px-[18px]!')} onClick={() => flex.start(true)}><span className="s13 -mt-px block font-medium text-ink2">Short</span>{other} min</Cap>}
        <Round label="Change today" data-do="sheet" className="size-[60px]! bg-fill2 text-[22px]!" onClick={onSheet}><Tune /></Round>
      </div>
    </div>
  )
}
