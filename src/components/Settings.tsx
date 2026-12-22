import { useRef, useState } from 'react'
import { Segmented } from '@/components/Segmented'
import { Drawer, DrawerContent, DrawerTitle } from '@/components/ui/drawer'
import { exportText, parse, update } from '@/engine/store'
import type { SoundMode, State } from '@/engine/types'
import { play, setSound, wakeSound } from '@/lib/sound'
import { say, setVoice, wakeVoice } from '@/lib/voice'

async function saveCopy() {
  const file = new File([exportText()], 'flex.json', { type: 'application/json' })
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] })
    return
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export function Settings({ state, open, onOpenChange }: { state: State; open: boolean; onOpenChange: (o: boolean) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [said, setSaid] = useState('')
  const sound = (m: SoundMode) => {
    update((s) => ({ ...s, sound: m }))
    setSound(m)
    if (m !== 'off') { wakeSound(); play('start') }
  }
  const voice = (v: 'on' | 'off') => {
    update((s) => ({ ...s, voice: v === 'on' }))
    setVoice(v === 'on')
    if (v === 'on') { wakeVoice(); say('Other side') }
  }
  const load = async (f?: File) => {
    const s = f ? parse(await f.text()) : null
    if (s) update(() => s)
    setSaid(s ? 'Your progress is back.' : 'This file is not from Flex.')
  }
  const row = 'press h-14 w-full rounded-full bg-lamp-2 text-[1.0625rem] font-medium'
  return (
    <Drawer open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setSaid('') }}>
      <DrawerContent>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-6 pt-6" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 24px)' }}>
          <DrawerTitle className="mb-3 text-xl font-semibold">Sound</DrawerTitle>
          <Segmented inSheet label="Sound" value={state.sound} onChange={sound} options={[['on', 'On'], ['music', 'With music'], ['off', 'Off']]} />
          <p className="mt-2 min-h-[1.5em] text-[1.0625rem] text-ash">{state.sound === 'music' ? 'Needs silent mode off.' : state.sound === 'on' ? 'Also heard in silent mode.' : ''}</p>

          <h2 className="mt-4 mb-3 text-xl font-semibold">Voice</h2>
          <Segmented inSheet label="Voice" value={state.voice ? 'on' : 'off'} onChange={voice} options={[['on', 'On'], ['off', 'Off']]} />
          <p className="mt-2 text-[1.0625rem] text-ash">Says the exercise and when to switch sides.</p>

          <h2 className="mt-6 mb-3 text-xl font-semibold">Your progress</h2>
          <div className="grid grid-cols-2 gap-3">
            <button className={row} onClick={() => void saveCopy().catch(() => {})}>Save a copy</button>
            <button className={row} onClick={() => input.current?.click()}>Load a copy</button>
          </div>
          <input ref={input} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { void load(e.target.files?.[0]); e.target.value = '' }} />
          <p className="mt-2 min-h-[1.5em] text-[1.0625rem] text-ash" aria-live="polite">{said || 'It is stored only on this phone.'}</p>
        </div>
      </DrawerContent>
    </Drawer>
  )
}