import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from 'cn'
import { COLOURS, roomOf, useLook, WALLS } from '@/app/look'
import { shareCopy, type Flex } from '@/app/useFlex'
import type { Card, Look, Pace, Theme, Wall, Who } from '@/engine/types'
import { useAlbum } from '@/lib/album'
import { within } from '@/lib/offline'
import { momentsOfSound, play, sleepSound, wakeSound } from '@/lib/sound'
import { say } from '@/lib/voice'
import { her, WOMEN, type Woman } from '@/stage/women'
import { Switch } from '@/components/ui/switch'
import { Seg } from '@/ui/bits'
import { Go, Load, Pause, Play, Tick, Up } from '@/ui/icons'
import { Cols, Page } from '@/ui/Page'
import { cutFile, offered, pictureOf, portraitOf } from '@/ui/photos'
import { useSize } from '@/ui/size'
import { Line } from './Change'

/* How it looks and how it sounds. Everything counts at once, also in a session that waits, and nothing here changes what one trains. */

const THEMES: [Theme | 'phone', string][] = [['phone', 'Like iPhone'], ['light', 'Light'], ['dark', 'Dark']]
const VIEWS: [Look | 'usual', string][] = [['usual', 'Standard'], ['focus', 'Focus'], ['distance', 'Distance']]
const VIEW_SAYS: Record<Look | 'usual', string> = { usual: 'Everything on one page.', focus: 'She is larger, with less around her.', distance: 'Clock and instruction as large as they go.' }
const PACES: [Pace | 'usual', string][] = [['short', 'Short'], ['usual', 'Normal'], ['long', 'Long']]
const TALKS: ['all' | 'brief' | 'off', string][] = [['all', 'Detailed'], ['brief', 'Essential'], ['off', 'Off']]
const TALK_SAYS = { all: 'What to do, how it should feel, and tips on the way.', brief: 'Only what to do, when, and what to watch out for.', off: 'Everything is also shown on screen.' }
const CARDS: [Card | 'week', string][] = [['week', 'This week'], ['minutes', 'Minutes'], ['steps', 'Milestones'], ['history', 'Last sessions'], ['none', 'Nothing']]

export function Settings({ flex, onInstall }: { flex: Flex; onInstall?: () => void }) {
  const { state } = flex, s = useSize(), album = useAlbum(), input = useRef<HTMLInputElement>(null), [said, setSaid] = useState(''), [file, setFile] = useState<string>(), sounds = state.sound !== 'off', talk = !state.voice ? 'off' : state.brief ? 'brief' : 'all', [hears, setHears] = useState(false)
  // whoever listened here gets the speaker back for their own music
  useEffect(() => () => sleepSound(1200), [])
  return (
    <Page root name="Settings" wide={s.land}>
      <h1 className="t-display">Make it yours.</h1>
      <Cols className="mt-4">
        <div>
          {/* it stays in sight while one chooses */}
          <div className={s.land ? undefined : 'stays'}><Sample flex={flex} /></div>
          <Instructor flex={flex} />
          <Part title="Look">
            <Seg name="Light or dark" all={THEMES} on={state.theme ?? 'phone'} onPick={(x) => flex.set({ theme: x === 'phone' ? undefined : x })} />
            <div role="radiogroup" aria-label="Color" className="swatches mt-3 grid grid-cols-4 gap-x-2 gap-y-3">
              {COLOURS.map((c) => { const on = c.id === (state.colour ?? 'mint'); return <button key={c.id} type="button" role="radio" aria-checked={on} aria-label={c.name} data-colour={c.id} className="press grid justify-items-center gap-[6px]" onClick={() => flex.set({ colour: c.id === 'mint' ? undefined : c.id })}><i className={cn('swatch', on && 'on')} style={{ background: c.dot }}>{on && <Tick />}</i><span className={cn('t-cap text-center', !on && 'text-muted')}>{c.name}</span></button> })}
            </div>
          </Part>
          <Part title="Training page">
            <Seg name="View" all={VIEWS} on={state.view ?? 'usual'} onPick={(x) => flex.set({ view: x === 'usual' ? undefined : x })} />
            <p className="t-label mt-2 text-muted">{VIEW_SAYS[state.view ?? 'usual']}</p>
            <h3 className="t-label mt-4 mb-2 text-muted">Room</h3>
            <Rooms at={state.wall} onPick={(wall) => flex.set({ wall })} />
            <div className="set mt-2"><Line name="Show her on a bed"><Switch size="ios" checked={!!state.linen} data-switch="linen" aria-label="Show her on a bed" onCheckedChange={flex.setLinen} /></Line></div>
            <h3 className="t-label mt-3 mb-2 text-muted">Time to get into position</h3>
            <div data-pace={state.pace ?? 'usual'}><Seg name="Time to get into position" all={PACES} on={state.pace ?? 'usual'} onPick={(x) => flex.setPace(x === 'usual' ? undefined : x)} /></div>
          </Part>
        </div>
        <div>
          <Part title="Voice and sounds">
            <h3 className="t-label mb-2 text-muted">How much Eve says</h3>
            <Seg name="How much Eve says" all={TALKS} on={talk} onPick={(x) => { flex.setVoice(x !== 'off'); if (x !== 'off') { flex.set({ brief: x === 'brief' || undefined }); say('Switch sides') } }} />
            <p className="t-label mt-2 text-muted">{TALK_SAYS[talk]}</p>
            <div className="set mt-1">
              <Line name="Sounds" note={!sounds || state.music ? undefined : flex.place === 'bed' ? 'In bed your silent switch counts' : 'Also when your iPhone is silent'}><Switch size="ios" checked={sounds} data-switch="sounds" aria-label="Sounds" onCheckedChange={(on: boolean) => { flex.setSound(on); if (on) play('start') }} /></Line>
              {(sounds || state.voice) && <Line name="Keep my music playing" note={state.music ? 'In silent mode you hear nothing then' : undefined}><Switch size="ios" checked={!!state.music} data-switch="music" aria-label="Keep my music playing" onCheckedChange={(on: boolean) => { flex.setMusic(on); play('start') }} /></Line>}
              {sounds && <button type="button" aria-expanded={hears} data-do="hear" className="press" onClick={() => setHears(!hears)}><span>What each sound means</span><span className={cn('text-[18px] text-muted transition-transform duration-200', hears && 'rotate-90')}><Go /></span></button>}
            </div>
            {sounds && hears && <div className="grid grid-cols-2 gap-2 pb-2">{momentsOfSound.map(([id, text]) => <button key={id} type="button" data-hear={id} className="press second justify-start!" onClick={() => { wakeSound(); play(id) }}><span className="text-[15px]"><Play /></span>{text}</button>)}</div>}
          </Part>
          <Part title="Show on Today">
            <div role="radiogroup" aria-label="Show on Today" className="flex flex-wrap gap-2">{CARDS.map(([id, text]) => <button key={id} type="button" role="radio" aria-checked={id === (state.card ?? 'week')} data-card={id} className="press second" onClick={() => flex.set({ card: id === 'week' ? undefined : id })}>{text}</button>)}</div>
          </Part>
          <Part title="My progress">
            <div className="set -mt-2">
              <Link name="Save a copy" data-do="save" onClick={() => void shareCopy().then((ok) => { if (ok) flex.copied(); setSaid(ok ? 'Saved.' : 'Not saved.') })}><Up /></Link>
              {file === undefined ? <Link name="Load a copy" data-do="load" onClick={() => input.current?.click()}><Load /></Link> : <Link name="Replace my progress with this copy" data-do="load-sure" onClick={() => { setSaid(flex.load(file) ? 'Your progress is back.' : 'This file is not from Flex.'); setFile(undefined) }} />}
              {onInstall && <Link name="Put Flex on your home screen" data-do="install" onClick={onInstall}><Go /></Link>}
            </div>
            <p aria-live="polite" className="t-label mt-1 min-h-5 text-pretty text-muted">{file !== undefined ? 'What is on this phone now is lost then.' : said || (album?.length ? 'A copy has no photos: they stay on this phone.' : 'Everything you do stays on this phone.')}</p>
            <input ref={input} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void f.text().then((t) => { setSaid(''); setFile(t) }) }} />
          </Part>
        </div>
      </Cols>
    </Page>
  )
}

const Part = ({ title, children }: { title: string; children: ReactNode }) => <section className="part"><h2 className="t-section mb-3">{title}</h2>{children}</section>
const Link = ({ name, children, ...p }: { name: string; children?: ReactNode; onClick: () => void; [k: `data-${string}`]: unknown }) => <button type="button" className="press" {...p}><span>{name}</span><span className="text-[20px] text-muted">{children}</span></button>

/** Who shows the stretches: only where there is somebody to choose between. */
function Instructor({ flex }: { flex: Flex }) {
  const all = offered(), [asks, setAsks] = useState<Who>(), [no, setNo] = useState(false), taps = useRef(0), at = asks ?? her().id
  if (all.length < 2) return null
  const pick = async (w: Woman) => {
    const tap = ++taps.current, same = w.id === her().id
    setNo(false)
    setAsks(same ? undefined : w.id)
    if (same) return
    const yes = await within(w, flex.state)
    // only the last tap counts
    if (tap !== taps.current) return
    setAsks(undefined)
    if (yes) flex.set({ who: w.id === WOMEN[0].id ? undefined : w.id }); else setNo(true)
  }
  return (
    <Part title="Instructor">
      <div role="radiogroup" aria-label="Instructor" className="grid gap-3" style={{ gridTemplateColumns: `repeat(${Math.min(all.length, 3)}, 1fr)` }}>
        {all.map((w) => { const on = w.id === at; return <button key={w.id} type="button" role="radio" aria-checked={on} data-who={w.id} className="press min-w-0" onClick={() => void pick(w)}><span className={cn('portrait', on && 'on')}><img className="cut" src={portraitOf(w)} alt="" draggable={false} />{on && <i><Tick /></i>}</span><span className={cn('t-strong mt-[10px] block truncate text-center', !on && 'text-muted')}>{w.name}</span></button> })}
      </div>
      <p aria-live="polite" className="t-label text-muted not-empty:mt-2">{no && 'Needs internet the first time.'}</p>
    </Part>
  )
}

/** In the pause of a session: what the page shows and how it looks. */
export function Display({ flex }: { flex: Flex }) {
  const { state } = flex, talk = !state.voice ? 'off' : state.brief ? 'brief' : 'all'
  return (
    <div className="pb-3">
      <Seg name="View" className="mt-2" all={VIEWS} on={state.view ?? 'usual'} onPick={(x) => flex.set({ view: x === 'usual' ? undefined : x })} />
      <p className="t-label mt-2 text-muted">{VIEW_SAYS[state.view ?? 'usual']}</p>
      <h3 className="t-label mt-5 mb-2 text-muted">Room</h3>
      <Rooms at={state.wall} onPick={(wall) => flex.set({ wall })} />
      <div className="set mt-2"><Line name="Show her on a bed"><Switch size="ios" checked={!!state.linen} data-switch="linen" aria-label="Show her on a bed" onCheckedChange={flex.setLinen} /></Line></div>
      <h3 className="t-label mt-3 mb-2 text-muted">How much Eve says</h3>
      <Seg name="How much Eve says" all={TALKS} on={talk} onPick={(x) => { flex.setVoice(x !== 'off'); if (x !== 'off') flex.set({ brief: x === 'brief' || undefined }) }} />
      <p className="t-label mt-2 text-muted">{TALK_SAYS[talk]}</p>
    </div>
  )
}

/** The ground of the training page: that of the colour, or one of four rooms. */
function Rooms({ at, onPick }: { at?: Wall; onPick: (w?: Wall) => void }) {
  return (
    <div role="radiogroup" aria-label="Room" className="swatches grid grid-cols-5 gap-2">
      {[undefined, ...WALLS].map((w) => { const on = w?.id === at; return <button key={w?.id ?? 'colour'} type="button" role="radio" aria-checked={on} aria-label={w?.name ?? 'Like my color'} data-wall={w?.id ?? 'colour'} className="press grid justify-items-center gap-[6px]" onClick={() => onPick(w?.id)}><i className={cn('swatch wall', on && 'on', w?.dark && 'text-white')} style={{ background: w?.dot ?? 'var(--room)' }}>{on && <Tick />}</i><span className={cn('t-cap text-center text-balance', !on && 'text-muted')}>{w?.name ?? 'My color'}</span></button> })}
    </div>
  )
}

/** The training page, small: what is chosen below shows itself here at once. */
function Sample({ flex: { state } }: { flex: Flex }) {
  const look = useLook(), { dark, wall } = roomOf(look), view = state.view
  return (
    <div aria-hidden className="training sample" data-theme={dark ? 'dark' : 'light'} data-room={wall} data-view={view} data-linen={state.linen || undefined}>
      <img key={her().id} className="cut" src={cutFile(pictureOf('lungelong', state.linen))} alt="" draggable={false} />
      <div className="absolute inset-x-4 bottom-4"><p className="t-strong pb-2">Low lunge</p><div className="clock"><i className="fill" style={{ transform: 'scaleX(0.7)' }} /><span className="digits text-on-accent">42</span><span className="square"><Pause /></span></div></div>
    </div>
  )
}
