import { useState, type ReactNode } from 'react'
import { cn } from 'cn'
import type { Flex } from '@/app/useFlex'
import { THING } from '@/app/things'
import { QUIET, restOf } from '@/app/words'
import { pains } from '@/engine/plan'
import type { Kit } from '@/engine/types'
import { isMorning } from '@/lib/day'
import { Switch } from '@/components/ui/switch'
import { Seg } from '@/ui/bits'
import { Go, Tick } from '@/ui/icons'
import { Panel } from '@/ui/Panel'

/* What is different today: how one feels, where one is, and what is there. Everything here changes only this one day, but the split machine, which one has or has not. */

const KITS: [Kit, string][] = [['machine', 'Split machine']]

export function Change({ flex, open, onOpen, onHurts }: { flex: Flex; open: boolean; onOpen: (yes: boolean) => void; onHurts: (sore?: boolean) => void }) {
  return <Panel name="sheet" title="Change today" about="How you feel, where you are and what you have" open={open} onOpen={onOpen}><Now flex={flex} onHurts={onHurts} onEnd={() => onOpen(false)} /></Panel>
}

/** One way to feel. The one that counts has a tick. */
const Feel = ({ title, sub, on, onClick, ...p }: { title: string; sub: string; on?: boolean; onClick: () => void; [k: `data-${string}`]: unknown }) => (
  <button type="button" aria-pressed={on} className="press feel" onClick={onClick} {...p}><span className="min-w-0 flex-1"><b className="t-strong block">{title}</b><span className={cn('t-label block text-pretty', !on && 'text-muted')}>{sub}</span></span><span className={cn('text-[18px]', !on && 'text-muted')}>{on ? <Tick /> : <Go />}</span></button>
)

function Now({ flex, onHurts, onEnd }: { flex: Flex; onHurts: (sore?: boolean) => void; onEnd: () => void }) {
  const { state, live, done, place, today } = flex, free = !live && !done, morning = isMorning(flex.now), early = morning && !state.up?.match(`always|${today}`), [sure, setSure] = useState(false)
  const hurt = pains(state)[0], sore = state.sore === today, places: ['floor' | 'bed', string][] = [['floor', 'On the floor'], ['bed', 'In bed']], some = !!flex.plan.items.length, here = free && place !== 'bed' && some
  return (
    <div className="pt-1 pb-2">
      <h3 className="t-label pb-2 text-muted">How do you feel?</h3>
      <div className="grid gap-2">
        {!hurt && <Feel data-do="ready" title="Ready to train" sub="Your plan as it is" on={!sore} onClick={() => { if (sore) flex.sore(false); else onEnd() }} />}
        <Feel data-do="sore" title="Sore" sub={sore ? 'Gentle today where you are sore' : 'What pulls hard there gets softer'} on={sore && !hurt} onClick={() => onHurts(true)} />
        <Feel data-do="hurts" title="Something hurts" sub={hurt ? (today >= hurt.until ? QUIET[hurt.spot] : restOf(hurt, today)) : 'What pulls there rests for some days'} on={!!hurt} onClick={() => onHurts()} />
        {free && !!flex.short.items.length && <Feel data-do="short-on" title="Short on time" sub={`${flex.short.minutes} minutes, starts right away`} onClick={() => { onEnd(); flex.start(true) }} />}
      </div>
      {free && some && <><h3 className="t-label pt-6 pb-2 text-muted">Where are you?</h3><Seg name="Where" all={places} on={place === 'bed' ? 'bed' : 'floor'} onPick={(x) => flex.setPlace(x === 'bed' ? 'bed' : state.place ?? 'anywhere')} /></>}
      {/* the back is stiff in the first hour: what bends it far waits until then */}
      {free && morning && <div className="set mt-2"><Line name="Just got up" note="Easy on your back for the first hour"><Switch size="ios" checked={early} data-do="early" aria-label="Just got up" onCheckedChange={(on: boolean) => flex.early(on)} /></Line></div>}
      {here && <div data-needs><h3 className="t-label pt-6 text-muted">What do you have?</h3><div className="set">{flex.needs.map((n) => <Line key={n} name={THING[n]}><Switch size="ios" checked={!flex.missing.includes(n)} data-need={n} aria-label={THING[n]} onCheckedChange={(on: boolean) => flex.notHere(n, !on)} /></Line>)}{KITS.map(([k, t]) => <Line key={k} name={t}><Switch size="ios" checked={place === 'home' && state.kit.includes(k)} data-switch={k} aria-label={t} onCheckedChange={(on: boolean) => flex.setKit(k, on)} /></Line>)}</div></div>}
      {live && <button type="button" data-do={sure ? 'drop-sure' : 'drop'} className={cn('press second mt-4 w-full', sure && 'danger')} onClick={() => { if (sure) { flex.drop(); onEnd() } else setSure(true) }}>{sure ? 'Tap again to end it' : 'End today’s session here'}</button>}
    </div>
  )
}

/** A line with a switch, or whatever stands at its end. */
export const Line = ({ name, note, children }: { name: string; note?: string; children: ReactNode }) => <div><span className="min-w-0">{name}{note && <span className="t-label block text-pretty text-muted">{note}</span>}</span>{children}</div>
