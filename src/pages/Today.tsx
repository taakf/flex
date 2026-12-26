import { useRef } from 'react'
import { ChevronDown } from 'lucide-react'
import type { Flex } from '@/app/useFlex'
import { alsoOf, coverOf, doseOf, needLine, PLACE, QUIET, rowsOf } from '@/app/words'
import { askQuiet, exerciseOf, pains } from '@/engine/plan'
import { toGo } from '@/engine/run'
import { dayName } from '@/lib/day'
import { Main, Pic, Round } from '@/ui/bits'
import { Go, Tune } from '@/ui/icons'
import { pictureOf } from '@/ui/photos'
import { ahead, dim, useScene } from '@/ui/Room'
import { useSize } from '@/ui/size'
import { LINE, lowOf } from '@/ui/Tabs'
import { Week } from '@/ui/Week'
import { cn } from 'cn'

/* The first page: what comes today, how long it takes, and one button. What it consists of lies below and is pulled up over her. */

interface Props {
  flex: Flex
  short: boolean
  onStretch: (id: string) => void
  onSheet: () => void
  onHurts: () => void
}

export function Today({ flex, short, onStretch, onSheet, onHurts }: Props) {
  const s = useSize(), { live, done, state, today } = flex, box = useRef<HTMLDivElement>(null)
  const plan = live?.plan ?? (short && !done ? flex.short : flex.plan), { session } = plan, bed = plan.place === 'bed'
  const ex = coverOf(session, plan.items) ?? exerciseOf(state, session.hero), rows = rowsOf(live ? live.run.items.slice(live.run.n) : plan.items)
  useScene({ id: pictureOf(ex.id, bed), high: true })

  const left = live ? Math.max(1, Math.round(toGo(live.run) / 60)) : plan.minutes, needs = live || done || short ? [] : flex.needs.filter((x) => !flex.missing.includes(x))
  const over = askQuiet(state, today), hurt = pains(state)[0]
  const [line, act] = live ? ['You stopped halfway.', undefined] as const : done ? [`Tomorrow: ${session.title.toLowerCase()}, ${plan.minutes} minutes`, undefined] as const
    : over ? [QUIET[over.spot], onHurts] as const : hurt ? [`${PLACE[hurt.spot]} rests until ${dayName(hurt.until, today)}`, onHurts] as const
      : needs.length ? [needLine(needs), onSheet] as const
        : [plan.light ? 'One easy round of everything' : plan.sore ? 'Soft where you are sore' : plan.early ? 'Easy on your back this early' : alsoOf(session, plan.items), undefined] as const

  const foot = lowOf(s.sb) + LINE + 8 + 60, title = done ? 'Done for today' : session.title
  const scrolled = () => {
    const e = box.current!, y = Math.max(e.scrollTop, 0)
    e.parentElement!.style.setProperty('--o', `${Math.min(y / 70, 1)}`)
    dim(s.land ? 0 : Math.min(y / 260, 1) * 0.86)
  }
  return (
    <div className="absolute inset-0 [--o:0]" data-screen="today" data-session={session.id} data-ex={ex.id} data-where={flex.place} data-state={live ? 'left' : done ? 'done' : 'ready'}>
      <div ref={box} className="scroll" onScroll={scrolled} style={{ left: s.bx, right: 'auto', width: s.bw }}>
        <div className="flex flex-col justify-end px-6" style={{ minHeight: s.H - foot - 26, paddingTop: s.st + 8 }}>
          <Week state={state} today={today} className="mb-[18px]" />
          <h1 className={title.length > 13 ? 't44' : 't64'}>{title}</h1>
          <button type="button" data-do="line" className="press mt-[10px] flex min-h-[22px] items-center gap-1 text-left text-ink2 before:absolute before:-inset-y-3 before:inset-x-0 before:content-[''] relative" onClick={act ?? (() => box.current!.scrollTo({ top: s.H * 0.5, behavior: 'smooth' }))}>
            <span className="text-balance">{line}</span><span className={cn('grid size-5 place-items-center text-ink3', act && 'text-[15px]')}>{act ? <Go /> : <ChevronDown size={18} strokeWidth={2.2} />}</span>
          </button>
        </div>
        {/* it comes out of the dark when one pulls it up */}
        <ul className="px-6 pt-9 opacity-(--o)" style={{ paddingBottom: foot + 40 }}>
          {rows.map((r) => (
            <li key={r.key}>
              <button type="button" data-row={r.ex.id} className="press flex w-full items-center gap-4 py-[7px]" onPointerDown={() => ahead([pictureOf(r.ex.id, bed)])} onClick={() => onStretch(r.ex.id)}>
                <Pic id={pictureOf(r.ex.id, bed)} className="h-[84px] w-28" /><span className="min-w-0 flex-1"><b className="block font-semibold text-balance">{r.ex.name}</b><span className="tn block pt-0.5 text-ink2">{doseOf(r)}</span></span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <i className="shade-top opacity-(--o)" style={s.land ? { width: s.bw + s.bx } : undefined} />
      <i className="shade-low opacity-(--o)" style={{ height: foot + 70, ...(s.land ? { width: s.bw + s.bx } : {}) }} />
      <div className="absolute flex gap-3" style={{ left: s.bx + 24, width: s.bw - 48, bottom: foot - 60 }}>
        <Main data-do={live ? 'goon' : 'start'} quiet={done} right={`${left} min`} onClick={() => (live ? flex.goOn() : flex.start(short && !done))}>{live ? 'Go on' : done ? 'Do it now' : 'Start'}</Main>
        <Round label="Change today" data-do="sheet" className="size-[60px]! text-[22px]!" onClick={onSheet}><Tune /></Round>
      </div>
    </div>
  )
}
