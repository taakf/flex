import { useRef, useState, type ReactNode } from 'react'
import { shareCopy, type Flex } from '@/app/useFlex'
import type { Kit, SoundMode } from '@/engine/types'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { play } from '@/lib/sound'
import { say } from '@/lib/voice'
import { useGeo, type Geo } from '@/look/geo'
import { Door, Title, Word } from '@/look/bits'
import { Page } from '@/look/Page'

/* Two columns, a line under what is chosen. Nothing else. */

const SOUNDS: [SoundMode, string][] = [['on', 'On'], ['music', 'With my music'], ['off', 'Off']]
const HEARD: Record<SoundMode, string> = { on: 'Heard in silent mode too, except in bed.', music: 'Not heard in silent mode.', off: '' }
const KITS: [Kit, string][] = [['blocks', 'Two yoga blocks'], ['machine', 'Split machine']]

export function Settings({ flex, onBack }: { flex: Flex; onBack: () => void }) {
  const g = useGeo(), k = g.k, { state } = flex, input = useRef<HTMLInputElement>(null)
  const [said, setSaid] = useState('')
  const group = { orientation: 'vertical' as const, className: '-my-[calc((44px-1.2em)/2)]' }
  return (
    <Page g={g} name="settings" floor={g.H - g.low}>
      <Title g={g} lines={['Settings']} />
      <div className={g.read ? 'absolute' : 'absolute overflow-y-auto overscroll-contain'} style={{ left: g.m, right: g.m, top: g.st + g.lg + (g.small ? 6 : 28 * k), bottom: g.read ? undefined : g.low, paddingTop: 18 * k, fontSize: g.tx }}>
        <Part g={g} name="Sounds">
          <ToggleGroup {...group} aria-label="Sounds" value={[state.sound]} onValueChange={([v]) => { if (!v) return; flex.setSound(v as SoundMode); if (v !== 'off') play('start') }}>
            {SOUNDS.map(([v, t]) => <ToggleGroupItem key={v} value={v} data-do={`sound-${v}`}>{t}</ToggleGroupItem>)}
          </ToggleGroup>
          <p className="text-quiet" style={{ fontSize: g.sm, lineHeight: 1.2, minHeight: '1.2em', marginTop: 12 }}>{HEARD[state.sound]}</p>
        </Part>
        <Part g={g} name="Voice">
          <ToggleGroup {...group} aria-label="Voice" value={[state.voice ? 'on' : 'off']} onValueChange={([v]) => { if (!v) return; flex.setVoice(v === 'on'); if (v === 'on') say('Switch sides') }}>
            <ToggleGroupItem value="on" data-do="voice-on">On</ToggleGroupItem>
            <ToggleGroupItem value="off" data-do="voice-off">Off</ToggleGroupItem>
          </ToggleGroup>
        </Part>
        <Part g={g} name={<>At home<br />I have</>}>
          <ToggleGroup {...group} multiple aria-label="At home I have" value={state.kit} onValueChange={(v) => KITS.forEach(([id]) => { if (v.includes(id) !== state.kit.includes(id)) flex.setKit(id, v.includes(id)) })}>
            {KITS.map(([v, t]) => <ToggleGroupItem key={v} value={v} data-kit={v}>{t}</ToggleGroupItem>)}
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
      <Door g={g} label="Back" onClick={onBack} />
    </Page>
  )
}

const Part = ({ g, name, children }: { g: Geo; name: ReactNode; children: ReactNode }) => (
  <div className="flex items-baseline" style={{ marginBottom: g.small ? 20 : 34 * g.k }}>
    <p className="shrink-0 text-quiet" style={{ width: g.W * 0.33, lineHeight: 1.2 }}>{name}</p>
    <div className="min-w-0">{children}</div>
  </div>
)
