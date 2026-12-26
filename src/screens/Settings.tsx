import { useRef, useState, type ReactNode } from 'react'
import { Circle, CircleCheck } from 'lucide-react'
import { shareCopy, type Flex } from '@/app/useFlex'
import type { Kit, Room, SoundMode } from '@/engine/types'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { play } from '@/lib/sound'
import { say } from '@/lib/voice'
import { useGeo, type Geo } from '@/look/geo'
import { Choice, Door, Title, Word } from '@/look/bits'
import { Page } from '@/look/Page'

/* Two columns: what it is, and what can be chosen. */

const SOUNDS: [SoundMode, string][] = [['on', 'On'], ['music', 'With music'], ['off', 'Off']]
const HEARD: Record<SoundMode, string> = { on: 'Heard in silent mode too, except in bed.', music: 'Not heard in silent mode.', off: '' }
const ROOMS: [Room, string, string][] = [['blue', 'Blue', '#4b5b7d'], ['brown', 'Brown', '#7a6150'], ['burgundy', 'Burgundy', '#80495a'], ['grey', 'Grey', '#62686e']]
const KITS: [Kit, string][] = [['blocks', 'Two yoga blocks'], ['machine', 'Split machine']]

export function Settings({ flex, onBack }: { flex: Flex; onBack: () => void }) {
  const g = useGeo(), k = g.k, { state } = flex, input = useRef<HTMLInputElement>(null)
  // upright the five pages stand in the bar at the bottom; on its side the page scrolls and ends with the way back
  const low = g.read ? g.low : g.tabs
  const [said, setSaid] = useState('')
  const group = { orientation: 'vertical' as const, className: '-my-[calc((44px-1.2em)/2)]' }
  return (
    <Page g={g} name="settings" floor={g.H - low}>
      <Title g={g} lines={['Settings']} />
      <div className={g.read ? 'absolute' : 'absolute overflow-y-auto overscroll-contain'} style={{ left: g.m, right: g.m, top: g.st + g.lg + (g.small ? 6 : 28 * k), bottom: g.read ? undefined : low, paddingTop: 18 * k, fontSize: g.tx }}>
        <Part g={g} name="Room">
          <div role="radiogroup" aria-label="Room" className="-my-2.5 flex" style={{ gap: 6 * k, marginLeft: -5 }}>
            {ROOMS.map(([r, name, colour]) => (
              <button key={r} role="radio" aria-checked={(state.room ?? 'blue') === r} aria-label={name} data-room-pick={r} className="press grid size-11 place-items-center" onClick={() => flex.setRoom(r)}>
                <i className={`block size-[34px] rounded-full ${(state.room ?? 'blue') === r ? 'outline-2 outline-offset-[3px] outline-ink' : ''}`} style={{ background: colour }} />
              </button>
            ))}
          </div>
        </Part>
        <Part g={g} name="Sounds">
          <Few g={g}><Choice k={k} name="Sounds" pad={9} all={SOUNDS} on={state.sound} data="sound" onPick={(v) => { flex.setSound(v); if (v !== 'off') play('start') }} /></Few>
          <p className="text-quiet" style={{ fontSize: g.sm, lineHeight: 1.2, minHeight: '1.2em', marginTop: 12 }}>{HEARD[state.sound]}</p>
        </Part>
        <Part g={g} name="Voice">
          <Few g={g}><Choice k={k} name="Voice" all={[['on', 'On'], ['off', 'Off']]} on={state.voice ? 'on' : 'off'} data="voice" onPick={(v) => { flex.setVoice(v === 'on'); if (v === 'on') say('Switch sides') }} /></Few>
        </Part>
        <Part g={g} name={<>At home<br />I have</>}>
          <ToggleGroup {...group} multiple aria-label="At home I have" value={state.kit} onValueChange={(v) => KITS.forEach(([id]) => { if (v.includes(id) !== state.kit.includes(id)) flex.setKit(id, v.includes(id)) })}>
            {KITS.map(([v, t]) => <ToggleGroupItem key={v} value={v} data-kit={v}>{state.kit.includes(v) ? <CircleCheck aria-hidden size={g.tx} strokeWidth={1.8} /> : <Circle aria-hidden size={g.tx} strokeWidth={1.6} />}{t}</ToggleGroupItem>)}
          </ToggleGroup>
        </Part>
        <Part g={g} name={<>My<br />progress</>}>
          <div className={`flex flex-col items-start ${group.className}`}>
            <Word data-do="save" onClick={() => void shareCopy().then((ok) => { if (ok) { flex.copied(); setSaid('Saved.') } })}>Save a copy</Word>
            <Word data-do="load" onClick={() => input.current?.click()}>Load a copy</Word>
          </div>
          <p aria-live="polite" className="text-quiet" style={{ fontSize: g.sm, lineHeight: 1.2, minHeight: '1.2em', marginTop: 12 }}>{said}</p>
          <input ref={input} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void file.text().then((t) => setSaid(flex.load(t) ? 'Your progress is back.' : 'This file is not from Flex.')) }} />
        </Part>
      </div>
      {g.read && <Door g={g} label="Back" onClick={onBack} />}
    </Page>
  )
}

/** A choice stands on the line of its name. */
const Few = ({ g, children }: { g: Geo; children: ReactNode }) => <div className="-my-2 flex" style={{ fontSize: g.sm }}>{children}</div>

const Part = ({ g, name, children }: { g: Geo; name: ReactNode; children: ReactNode }) => (
  <div className="flex items-baseline" style={{ marginBottom: g.small ? 18 : 28 * g.k }}>
    <p className="shrink-0 text-quiet" style={{ width: g.W * 0.33, lineHeight: 1.2 }}>{name}</p>
    <div className="min-w-0">{children}</div>
  </div>
)
