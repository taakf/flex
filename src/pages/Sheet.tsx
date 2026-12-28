import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Download, Upload } from 'lucide-react'
import { shareCopy, type Flex } from '@/app/useFlex'
import { THING } from '@/app/things'
import { pains } from '@/engine/plan'
import type { Kit, Pace } from '@/engine/types'
import { isMorning } from '@/lib/day'
import { useAlbum } from '@/lib/album'
import { play } from '@/lib/sound'
import { say } from '@/lib/voice'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { Switch } from '@/components/ui/switch'
import { Round, Seg } from '@/ui/bits'
import { fresh } from '@/ui/ease'
import { ahead } from '@/ui/Room'
import { Back, Close, Go } from '@/ui/icons'
import { colourOf, COLOURS } from '@/ui/rooms'
import { useSize } from '@/ui/size'

/* The one sheet of the app: first what is different today, and behind it the settings. Down with a finger, and it is gone. */

const PACES: [Pace | 'usual', string][] = [['short', 'Short'], ['usual', 'Normal'], ['long', 'Long']]
const KITS: [Kit, string][] = [['machine', 'Split machine']]

interface Props { flex: Flex; open: boolean; onOpen: (yes: boolean) => void; onHurts: () => void; /** in Safari: how it gets onto the home screen */ onInstall?: () => void }

export function Sheet({ flex, open, onOpen, onHurts, onInstall }: Props) {
  const s = useSize(), [page, setPage] = useState<'today' | 'settings'>('today'), box = useRef<HTMLDivElement>(null)
  // closed: the next time it begins with today again
  useEffect(() => { if (open) return ahead(['body']); const t = setTimeout(() => setPage('today'), 300); return () => clearTimeout(t) }, [open])
  // the sheet is as high as what is in it, and grows there: a height that is a number can move
  const [inner, setInner] = useState<HTMLDivElement | null>(null), [high, setHigh] = useState<number>()
  useLayoutEffect(() => { if (!inner) return; const see = () => setHigh(Math.min(box.current!.offsetTop + inner.offsetHeight + 36, s.H - s.st - 16)); see(); const o = new ResizeObserver(see); o.observe(inner); return () => o.disconnect() }, [inner, s])
  return (
    <Drawer open={open} onOpenChange={onOpen}>
      <DrawerContent data-page={page === 'today' ? 'sheet' : 'settings'} className="[--drawer-bleed-background:transparent] [--drawer-content-max-height:none]! [--drawer-inset:8px] sheet rounded-[47px]! border-0! after:hidden" style={{ maxHeight: s.H - s.st - 16, ...(high ? { height: high } : {}), ...(s.land ? { left: '50%', right: 'auto', width: 420, marginLeft: -210 } : {}) }}>
        <i aria-hidden className="mx-auto mt-[9px] block h-[5px] w-9 flex-none rounded-full bg-fill2" />
        <div className="flex flex-none items-center justify-between px-6 pt-[10px] pb-2"><DrawerTitle render={<h2 />} style={{ fontSize: 28, lineHeight: '34px', fontWeight: 700, letterSpacing: '-0.018em' }}><AnimatePresence mode="wait" initial={false}><motion.span key={page} className="flex items-center gap-3" {...fresh(0.02, 0.2)}>{page === 'settings' && <Round label="Back" data-do="sheet-back" onClick={() => setPage('today')}><Back /></Round>}{page === 'today' ? 'Today' : 'Settings'}</motion.span></AnimatePresence></DrawerTitle><Round label="Close" data-do="shut" onClick={() => onOpen(false)}><Close /></Round></div>
        <DrawerDescription className="sr-only">Where, what is here, and the settings</DrawerDescription>
        <div ref={box} className="soft min-h-0 overflow-y-auto px-6 pt-2 pb-7 text-[17px] leading-[22px] [scrollbar-width:none]">
          {/* each page begins at its top, wherever the one before was */}
          <AnimatePresence mode="wait" initial={false} onExitComplete={() => { if (box.current) box.current.scrollTop = 0 }}>
            <motion.div key={page} ref={setInner} {...fresh(0.02, 0.2)}>{page === 'today' ? <Now flex={flex} onHurts={onHurts} onSettings={() => setPage('settings')} onEnd={() => onOpen(false)} /> : <Settings flex={flex} onInstall={onInstall} />}</motion.div>
          </AnimatePresence>
        </div>
      </DrawerContent>
    </Drawer>
  )
}

/** What is different today. */
function Now({ flex, onHurts, onSettings, onEnd }: { flex: Flex; onHurts: () => void; onSettings: () => void; onEnd: () => void }) {
  const { state, live, done, place, today } = flex, free = !live && !done, morning = isMorning(flex.now), early = morning && !state.up?.match(`always|${today}`), [sure, setSure] = useState(false)
  const places: ['floor' | 'bed', string][] = [['floor', 'On the floor'], ['bed', 'In bed']], here = free && place !== 'bed' && !!flex.plan.items.length
  return (
    <>
      {free && !!flex.plan.items.length && <Seg name="Where" all={places} on={place === 'bed' ? 'bed' : 'floor'} onPick={(x) => flex.setPlace(x === 'bed' ? 'bed' : state.place ?? 'anywhere')} />}
      <div className={free ? 'set mt-3' : 'set'}>
        {/* the back is stiff and full of water in the first hour: what bends it far waits until then */}
        {free && morning && <Row name="Just got up"><Switch size="ios" checked={early} data-do="early" aria-label="Just got up" onCheckedChange={(on: boolean) => flex.early(on)} /></Row>}
        {live && <Link name={sure ? 'Tap again to end it' : 'End today’s session here'} data-do={sure ? 'drop-sure' : 'drop'} onClick={() => { if (sure) { flex.drop(); onEnd() } else setSure(true) }} />}
        <Link name="Something hurts or is sore" go data-do="hurts" onClick={onHurts}>{pains(state).length ? 'Resting' : state.sore === today ? 'Soft today' : ''}</Link>
      </div>
      {/* what changes from day to day stands first; what one has at home is said once */}
      {here && <div className="mt-6" data-needs><p className="text-ink2">What do you have?</p><div className="set">{flex.needs.map((n) => <Row key={n} name={THING[n]}><Switch size="ios" checked={!flex.missing.includes(n)} data-need={n} aria-label={THING[n]} onCheckedChange={(on: boolean) => flex.notHere(n, !on)} /></Row>)}{KITS.map(([k, t]) => <Row key={k} name={t}><Switch size="ios" checked={place === 'home' && state.kit.includes(k)} data-switch={k} aria-label={t} onCheckedChange={(on: boolean) => flex.setKit(k, on)} /></Row>)}</div></div>}
      <div className="set mt-3"><Link name="Settings" go data-do="settings" onClick={onSettings} /></div>
    </>
  )
}

function Settings({ flex, onInstall }: { flex: Flex; onInstall?: () => void }) {
  const { state } = flex, album = useAlbum(), input = useRef<HTMLInputElement>(null), [said, setSaid] = useState(''), [file, setFile] = useState<string>(), sounds = state.sound !== 'off'
  return (
    <>
      <div className="set">
        <div role="radiogroup" aria-label="Room"><span>Room</span><span className="-mr-2 flex">{COLOURS.map((c) => <button key={c.id} type="button" role="radio" aria-checked={c === colourOf(state.room)} aria-label={c.name} data-room={c.id} className="press grid size-11 place-items-center" onClick={() => flex.setRoom(c.id)}><i className="paint" style={{ background: c.dot }} /></button>)}</span></div>
        <Row name="Show her on a bed"><Switch size="ios" checked={!!state.linen} data-switch="linen" aria-label="Show her on a bed" onCheckedChange={flex.setLinen} /></Row>
        <Row name="Voice"><Switch size="ios" checked={!!state.voice} data-switch="voice" aria-label="Voice" onCheckedChange={(on: boolean) => { flex.setVoice(on); if (on) say('Switch sides') }} /></Row>
        <Row name="Sounds" note={!sounds || state.music ? undefined : 'Also when your iPhone is silent'}><Switch size="ios" checked={sounds} data-switch="sounds" aria-label="Sounds" onCheckedChange={(on: boolean) => { flex.setSound(on); if (on) play('start') }} /></Row>
        {(sounds || state.voice) && <Row name="Keep my music playing" note={state.music ? 'In silent mode you hear nothing then' : undefined}><Switch size="ios" checked={!!state.music} data-switch="music" aria-label="Keep my music playing" onCheckedChange={(on: boolean) => { flex.setMusic(on); play('start') }} /></Row>}
      </div>
      <div className="mt-5" data-pace={state.pace ?? 'usual'}><p className="mb-2 text-ink2">Time to get into position</p><Seg name="Time to get into position" all={PACES} on={state.pace ?? 'usual'} onPick={(x) => flex.setPace(x === 'usual' ? undefined : x)} /></div>
      <h3 className="t22 mt-7">My progress</h3>
      <div className="set mt-1">
        <Link name="Save a copy" data-do="save" onClick={() => void shareCopy().then((ok) => { if (ok) flex.copied(); setSaid(ok ? 'Saved.' : 'Not saved.') })}><Upload size={20} strokeWidth={1.9} /></Link>
        {file === undefined ? <Link name="Load a copy" data-do="load" onClick={() => input.current?.click()}><Download size={20} strokeWidth={1.9} /></Link> : <Link name="Replace my progress with this copy" data-do="load-sure" onClick={() => { setSaid(flex.load(file) ? 'Your progress is back.' : 'This file is not from Flex.'); setFile(undefined) }} />}
      </div>
      <p aria-live="polite" className="s13 mt-1 min-h-[18px] text-ink2">{file !== undefined ? 'What is on this phone now is lost then.' : said || (album?.length ? 'Without your photos: they stay on this phone.' : '')}</p>
      <input ref={input} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void f.text().then((t) => { setSaid(''); setFile(t) }) }} />
      {onInstall && <div className="set mt-3"><Link name="Put Flex on your home screen" go data-do="install" onClick={onInstall} /></div>}
    </>
  )
}

const Row = ({ name, note, children }: { name: string; note?: string; children: ReactNode }) => <div><span className={note ? 'py-2' : ''}>{name}{note && <span className="s13 block text-ink2">{note}</span>}</span>{children}</div>
const Link = ({ name, children, go, ...p }: { name: string; children?: ReactNode; go?: boolean; onClick: () => void; [k: `data-${string}`]: unknown }) =>
  <button type="button" className="press" {...p}><span>{name}</span><span className="flex items-center gap-1 text-ink2">{children}{go && <span className="text-[16px] text-ink3"><Go /></span>}</span></button>
