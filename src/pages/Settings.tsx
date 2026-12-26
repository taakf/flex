import { useRef, useState, type ReactNode } from 'react'
import { shareCopy, type Flex } from '@/app/useFlex'
import { pains } from '@/engine/plan'
import type { Kit } from '@/engine/types'
import { play } from '@/lib/sound'
import { say } from '@/lib/voice'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { Switch } from '@/components/ui/switch'
import { Round } from '@/ui/bits'
import { Close, Go } from '@/ui/icons'
import { useSize } from '@/ui/size'

/* Settings: a sheet over the first page, with switches like the phone's own. Down with a finger, and it is gone. */

const KITS: [Kit, string][] = [['blocks', 'Two yoga blocks'], ['machine', 'Split machine']]

export function Settings({ flex, open, onOpen, onHurts }: { flex: Flex; open: boolean; onOpen: (yes: boolean) => void; onHurts: () => void }) {
  const { state } = flex, input = useRef<HTMLInputElement>(null), s = useSize()
  const [said, setSaid] = useState('')
  const sounds = state.sound !== 'off', hurt = pains(state).length > 0
  return (
    <Drawer open={open} onOpenChange={(x: boolean) => { onOpen(x); if (!x) setSaid('') }}>
      <DrawerContent data-page="settings" className="[--drawer-bleed-background:transparent] [--drawer-content-max-height:none]! [--drawer-inset:8px] sheet rounded-[46px]! border-0! after:hidden" style={{ maxHeight: s.H - s.st - 16, ...(s.land ? { left: '50%', right: 'auto', width: 420, marginLeft: -210 } : {}) }}>
        <i aria-hidden className="mx-auto mt-[10px] block h-[5px] w-9 flex-none rounded-[3px] bg-ink3" />
        <div className="flex flex-none items-center justify-between pr-4 pl-6"><DrawerTitle className="t2" style={{ fontSize: 24 }}>Settings</DrawerTitle><Round label="Close" data-do="shut" onClick={() => onOpen(false)}><Close /></Round></div>
        <DrawerDescription className="sr-only">Voice, sounds, what is at home, and your progress</DrawerDescription>
        <div className="sideways grid min-h-0 gap-3 overflow-y-auto px-4 pt-3 pb-6 text-[17px]">
          <div>
            <div className="set">
              <Row name="Voice"><Switch size="ios" checked={!!state.voice} data-switch="voice" aria-label="Voice" onCheckedChange={(on: boolean) => { flex.setVoice(on); if (on) say('Switch sides') }} /></Row>
              <Row name="Sounds"><Switch size="ios" checked={sounds} data-switch="sounds" aria-label="Sounds" onCheckedChange={(on: boolean) => { flex.setSound(on ? 'on' : 'off'); if (on) play('start') }} /></Row>
              <Row name="Keep my music playing"><Switch size="ios" checked={state.sound === 'music'} disabled={!sounds} data-switch="music" aria-label="Keep my music playing" onCheckedChange={(on: boolean) => { flex.setSound(on ? 'music' : 'on'); play('start') }} /></Row>
            </div>
            <p className="s13 mt-2 px-4 text-ink2">{!sounds ? 'Everything is quiet.' : state.sound === 'music' ? 'Then nothing is heard in silent mode.' : 'Heard in silent mode too, except in bed.'}</p>
          </div>
          <div>
            <p className="s13 mb-2 px-4 text-ink2">At home I have</p>
            <div className="set">{KITS.map(([k, t]) => <Row key={k} name={t}><Switch size="ios" checked={state.kit.includes(k)} data-switch={k} aria-label={t} onCheckedChange={(on: boolean) => flex.setKit(k, on)} /></Row>)}</div>
          </div>
          <div className="set">
            <Link name="Something hurts or is sore" go data-do="hurts" onClick={onHurts}>{hurt ? 'Resting' : state.sore === flex.today ? 'Soft today' : ''}</Link>
          </div>
          <div>
            <div className="set">
              <Link name="Save a copy of my progress" data-do="save" onClick={() => void shareCopy().then((ok) => { if (ok) { flex.copied(); setSaid('Saved.') } })} />
              <Link name="Load a copy" data-do="load" onClick={() => input.current?.click()} />
            </div>
            <p aria-live="polite" className="s13 mt-2 min-h-[18px] px-4 text-ink2">{said}</p>
            <input ref={input} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void file.text().then((t) => setSaid(flex.load(t) ? 'Your progress is back.' : 'This file is not from Flex.')) }} />
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}

const Row = ({ name, children }: { name: string; children: ReactNode }) => <div><span>{name}</span>{children}</div>
const Link = ({ name, children, go, ...p }: { name: string; children?: ReactNode; go?: boolean; onClick: () => void; [k: `data-${string}`]: unknown }) =>
  <button type="button" className="press" {...p}><span>{name}</span><span className="flex items-center gap-1 text-ink2">{children}{go && <span className="text-[15px] text-ink3"><Go /></span>}</span></button>
