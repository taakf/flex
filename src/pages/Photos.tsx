import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { cn } from 'cn'
import { changeOf, ENOUGH, fits, isFoot, marksOf, measureOf, nextIn, POSES, posesOf, titleOf, unitOf, type Marks, type Pose } from '@/engine/photo'
import { pictureFor } from './Progress'
import { GOALS } from '@/engine/program'
import type { Goal, State } from '@/engine/types'
import { dropPhoto, keyOf, markPhoto, pictureData, useAlbum, usePicture, type Photo } from '@/lib/album'
import { dateName, dayName } from '@/lib/day'
import { Cap, Main, Pic, Row, Seg, Word } from '@/ui/bits'
import { fresh } from '@/ui/ease'
import { Page } from '@/ui/Page'
import { Slides } from '@/ui/Slides'
import { useSize } from '@/ui/size'

/* Then and now: what no number of a ladder shows. On the page of a goal the first photo beside the newest one; behind it all of them, and what can be measured. */

const numberOf = (p: Photo) => { const n = p.marks && measureOf(p.pose, p.marks); return n === undefined ? undefined : `${n}${unitOf(p.pose)}` }
const change = (a: Photo, b: Photo) => { const x = a.marks && measureOf(a.pose, a.marks), y = b.marks && measureOf(b.pose, b.marks); return x === undefined || y === undefined ? undefined : changeOf(a.pose, x, y) }

function Shot({ p, className }: { p: Photo; className?: string }) { return <img src={usePicture(p)} alt={titleOf(p)} draggable={false} className={cn('shot aspect-[4/3] w-full object-cover', className)} /> }

/** The photos of all goals, one goal after the other. */
export function Shots({ state, today, onBack, ...go }: { state: State; today: string; onBack: () => void; onLook: (of: string) => void; onPhoto: (g: Goal, off?: boolean) => void }) {
  const album = useAlbum(), when = (g: string) => (state.photo?.[g as Goal] === 'now' ? `Comes at your next ${g} split` : g === 'front' || g === 'middle' ? `In your next ${g} split` : g === 'feet' ? 'Point, flex and standing, any time' : 'Sitting, any time')
  return (
    <Page name="Progress photos" title="Then and now" onBack={onBack}>
      <div data-screen="photos">
        <h1 className="t-display">Then and now.</h1>
        <p className="mt-2 text-pretty text-muted">The same position every four weeks. Your photos stay on this phone.</p>
        {album && !album.length ? <section className="mt-5">
          <Pic id="splitlow" large eager className="h-[190px] rounded-[24px]!" />
          <h2 className="t-section mt-5 mb-1">Take the first photos</h2>
          {GOALS.map((g) => { const asked = state.photo?.[g.id as Goal] === 'now'; return <Row key={g.id} data-do={asked ? 'photo-off' : 'new-photo'} data-album={g.id} go={!asked} pic={<Pic id={pictureFor(g)} className="h-[60px] w-[88px]" />} title={g.title} sub={when(g.id)} right={asked ? <span className="t-label font-semibold text-muted">Cancel</span> : undefined} onClick={() => go.onPhoto(g.id as Goal, asked)} /> })}
        </section> : GOALS.map((g) => <Album key={g.id} at="all" title={g.title} goal={g.id} today={today} asked={state.photo?.[g.id as Goal] === 'now'} {...go} />)}
      </div>
    </Page>
  )
}

/** On the page of a goal: at the top when there is something to see, at the end when there is nothing yet. */
export function Album({ at, goal, title = 'Your photos', today, asked, onLook, onPhoto }: { at: 'top' | 'end' | 'all'; title?: string; goal: string; today: string; /** the next one is waiting for its hold */ asked: boolean; onLook: (of: string) => void; onPhoto: (g: Goal, /** not next time after all */ off?: boolean) => void }) {
  const all = useAlbum(), poses = posesOf(goal), mine = (all ?? []).filter((p) => poses.includes(p.pose)), there = poses.filter((x) => mine.some((p) => p.pose === x)), [on, setOn] = useState<Pose>()
  if (!all || !poses.length || (at !== 'all' && (at === 'top') !== !!mine.length)) return null
  const g = goal as Goal, split = g === 'front' || g === 'middle', pose = on && there.includes(on) ? on : there[0], keys = [...new Set(mine.filter((p) => p.pose === pose).map(keyOf))].toSorted()
  const button = asked ? <div data-asked className="card tint flex items-center justify-between gap-3 py-1!"><p className="t-label">Comes at your next {g} split</p><Word data-do="photo-off" onClick={() => onPhoto(g, true)}>Cancel</Word></div>
    : <Main quiet data-do="new-photo" onClick={() => onPhoto(g)}>{split ? `Photo in your next ${g} split` : mine.length ? 'New photo' : poses.length > 1 ? 'Take the first photos' : 'Take the first photo'}</Main>
  return (
    <section data-album={goal} className="mt-9">
      <h2 className="t-section">{title}</h2>
      {!mine.length && <p className="mt-1 mb-3 text-pretty text-muted">{at === 'all' ? 'No photo yet.' : 'Then and now, side by side. They stay on this phone.'}</p>}
      {there.length > 1 && <Seg name="Position" className="mt-3" all={there.map((x): [Pose, string] => [x, goal === 'front' ? (x === 'frontleft' ? 'Left in front' : 'Right in front') : POSES[x].name])} on={pose} onPick={setOn} />}
      {keys.map((k) => { const row = mine.filter((p) => keyOf(p) === k); return <Pair key={k} row={row} today={today} onClick={() => onLook(k)} /> })}
      <div className={mine.length ? 'mt-4' : ''}>{button}</div>
    </section>
  )
}

function Pair({ row, today, onClick }: { row: Photo[]; today: string; onClick: () => void }) {
  const a = row[0], b = row.length > 1 ? row.at(-1)! : undefined, wait = nextIn(a.d, today), grew = b && change(a, b)
  return (
    <button type="button" data-pair={keyOf(a)} className="press mt-3 block w-full text-left" onClick={onClick}>
      {isFoot(a.pose) && <span className="t-strong mb-1.5 block">{a.foot === 'left' ? 'Left foot' : 'Right foot'}</span>}
      <span className="grid grid-cols-2 gap-2">
        {[a, b].map((p, i) => p ? <span key={p.id} className="min-w-0"><Shot p={p} /><span className="t-label tn mt-1.5 flex justify-between gap-2 text-muted"><span className="truncate">{dateName(p.d, today)}</span>{numberOf(p) && <b className="font-semibold text-ink">{numberOf(p)}</b>}</span></span>
          : <span key={i} className="t-label shot grid aspect-[4/3] w-full place-items-center px-3 text-center text-balance text-muted">{wait > 0 ? `The next one in ${wait > 13 ? `${Math.round(wait / 7)} weeks` : `${wait} ${wait > 1 ? 'days' : 'day'}`}` : 'Time for the next one'}</span>)}
      </span>
      {grew && <span className="t-strong mt-1 block text-focus">{grew}</span>}
    </button>
  )
}

/** All photos of one position: the first beside the one that was chosen, one over the other with a line to pull, or all of them as a short film. */
export function Look({ of, today, onBack }: { of: string; today: string; onBack: () => void }) {
  const s = useSize(), album = useAlbum(), row = (album ?? []).filter((p) => keyOf(p) === of), [id, setId] = useState<string>(), [sure, setSure] = useState(false), [dots, setDots] = useState(false), [way, setWay] = useState<'both' | 'line' | 'film'>('both'), [note, setNote] = useState<string>()
  const a = row[0], b = row.find((p) => p.id === id) ?? row.at(-1), two = !!a && !!b && a.id !== b.id, gone = !!album && !row.length
  useEffect(() => { if (gone) onBack() }, [gone]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!a || !b) return null
  const many = row.length >= ENOUGH, is = way === 'film' && many ? 'film' : way === 'line' && two ? 'line' : 'both', name = titleOf(a), grew = two && is !== 'film' && change(a, b)
  if (dots) return <Measure photos={two ? [a, b] : [a]} today={today} onDone={() => setDots(false)} />
  const pick = (x: string) => { setSure(false); if (is === 'film') setWay('both'); setId(x) }
  return (
    <Page name={name} place={`look${of}`} onBack={onBack} wide={s.land}>
      <div data-look={of} data-way={is} className={s.land ? 'grid grid-cols-[1.25fr_1fr] items-start gap-x-8' : ''}>
        <div>
          <h1 className="t-display">{name}</h1>
          {grew && <p className="t-strong mt-1 text-focus" data-change>{grew}</p>}
          {row.length > 1 && <Seg name="View" className="mt-4" all={[['both', 'Side by side'], ['line', 'Slider'], ...(many ? [['film', 'Film'] as ['film', string]] : [])]} on={is} onPick={(x) => { setSure(false); if (x !== 'film' && !two) setId(undefined); setWay(x) }} />}
          {is === 'film' ? <Slides all={row} today={today} /> : is === 'line' ? <Slider a={a} b={b} today={today} /> : (
            <div className={cn('mt-4', two && s.land && 'grid grid-cols-2 gap-2')}>{(two ? [a, b] : [b]).map((p, i) => <figure key={p === a ? 'then' : 'now'} className={cn(i > 0 && !s.land && 'mt-4')}><Shot p={p} /><Says p={p} today={today} first={two && p === a} /></figure>)}</div>
          )}
        </div>
        <div className={s.land ? 'pt-2' : ''}>
          {row.length > 1 && <div className="slide mt-4 flex gap-2 px-(--gut) py-[5px]" style={{ marginInline: 'calc(var(--gut) * -1)' }} role="radiogroup" aria-label="All photos">{row.map((p) => <button key={p.id} type="button" role="radio" aria-checked={p === b && is !== 'film'} aria-label={dateName(p.d, today)} data-shot={p.d} className="press flex-none rounded-[12px]" onClick={() => pick(p.id)}><img src={p.thumb} alt="" draggable={false} className={cn('shot h-[54px] w-[72px] rounded-[12px]! object-cover', p === b && is !== 'film' && 'outline-2 outline-offset-2 outline-focus')} /></button>)}</div>}
          <div className="mt-5 grid grid-cols-2 gap-2">{POSES[a.pose].dots && <Cap data-do="measure" onClick={() => setDots(true)}>{numberOf(b) ? 'Measure again' : 'Measure'}</Cap>}<Cap data-do="share" onClick={() => void share(two ? [a, b] : [b], today).then((ok) => { if (!ok) setNote('That did not work.') })}>Share</Cap></div>
          {note && <p className="mt-3 text-muted" role="status">{note}</p>}
          <p className="t-label mt-6 text-pretty text-muted">Your photos are only on this phone. Removing Flex from it deletes them.</p>
          {/* which one is "this photo" while all of them go by? */}
          {is !== 'film' && <Word data-do="drop" className={cn('mt-1', sure && 'text-danger!')} onClick={() => { if (!sure) { setSure(true); return } setSure(false); setId(undefined); void dropPhoto(b.id).catch(() => setNote('That did not work.')) }}>{sure ? `Delete ${dayName(b.d, today)} for good?` : 'Delete this photo'}</Word>}
        </div>
      </div>
    </Page>
  )
}

/** Below a photo: its day, and its number. */
const Says = ({ p, today, first }: { p: Photo; today: string; first?: boolean }) => <figcaption className="tn mt-1.5 flex justify-between text-muted"><span>{first ? `First, ${dateName(p.d, today)}` : dateName(p.d, today)}</span>{numberOf(p) && <b className="t-section text-ink">{numberOf(p)}</b>}</figcaption>

/** Two photos on one place: left of the line the first one, right of it the new one. Where the dots are set the body stays in its place. */
function Slider({ a, b, today }: { a: Photo; b: Photo; today: string }) {
  const box = useRef<HTMLDivElement>(null), [at, setAt] = useState(50), [fa, fb] = fits(a.pose, [a.marks, b.marks]), was = usePicture(a), now = usePicture(b)
  const to = (e: PointerEvent) => { const r = box.current!.getBoundingClientRect(); setAt(Math.min(Math.max(((e.clientX - r.left) / r.width) * 100, 0), 100)) }
  const lay = (f: typeof fa) => ({ transformOrigin: '0 0', transform: `translate(${(f.x * 100).toFixed(2)}%, ${(f.y * 100).toFixed(2)}%) scale(${f.k.toFixed(4)})` })
  return (
    <figure className="mt-4">
      <div ref={box} data-slider={Math.round(at)} className="shot relative aspect-[4/3] w-full touch-pan-y overflow-hidden" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); to(e) }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) to(e) }}>
        <img src={now} alt={`${titleOf(b)}, ${dateName(b.d, today)}`} draggable={false} className="absolute inset-0 size-full object-cover" style={lay(fb)} />
        <span className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }}><img src={was} alt={`${titleOf(a)}, ${dateName(a.d, today)}`} draggable={false} className="absolute inset-0 size-full object-cover" style={lay(fa)} /></span>
        <i aria-hidden className="absolute inset-y-0 w-[2px] -translate-x-1/2 bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.25)]" style={{ left: `${at}%` }} />
        <input type="range" min="0" max="100" value={Math.round(at)} aria-label="Between then and now" className="knob" style={{ '--at': `${at}%` } as object} onChange={(e) => setAt(Number(e.target.value))} />
      </div>
      <figcaption className="tn mt-1.5 flex justify-between gap-4 text-muted"><span>First, {dateName(a.d, today)}{numberOf(a) && <b className="ml-2 font-semibold text-ink">{numberOf(a)}</b>}</span><span className="text-right">{numberOf(b) && <b className="mr-2 font-semibold text-ink">{numberOf(b)}</b>}{dateName(b.d, today)}</span></figcaption>
    </figure>
  )
}

/** Three dots on each of the two, one after the other. */
function Measure({ photos, today, onDone }: { photos: Photo[]; today: string; onDone: () => void }) {
  const s = useSize(), [n, setN] = useState(0), p = photos[n], info = POSES[p.pose], [set, setSet] = useState<Record<string, Marks>>({})
  // the second one begins where the dots of the first one lie: both were taken alike
  const now = set[p.id] ?? p.marks ?? set[photos[0].id] ?? photos[0].marks ?? marksOf(p)!, last = n === photos.length - 1
  // dots that nobody has put anywhere say nothing about this photo
  const sure = !!(set[p.id] ?? p.marks)
  const back = () => (n ? setN(n - 1) : onDone())
  return (
    <Page name="Measure" place={`measure${p.id}`} onBack={back} inner wide={s.land} foot={s.land ? undefined : <Go />}>
      <div data-measure={p.id} className={s.land ? 'grid grid-cols-2 items-start gap-x-8' : ''}>
        <div className={s.land ? 'order-2' : ''}>
          {!s.land && <h1 className="t-title mb-4">{info.dots}</h1>}
          <AnimatePresence mode="wait" initial={false}><motion.div key={p.id} {...fresh(0.04)}><Dots p={p} marks={now} onMarks={(m) => setSet({ ...set, [p.id]: m })} /></motion.div></AnimatePresence>
        </div>
        <div>
          {s.land && <h1 className="t-title">{info.dots}</h1>}
          <div className="mt-4 flex items-baseline justify-between gap-4"><span className="text-muted">{dateName(p.d, today)}</span><b className="t-display tn" data-number>{sure ? `${measureOf(p.pose, now)}${unitOf(p.pose)}` : '–'}</b></div>
          <p className="mt-1 text-pretty text-muted">{info.means}</p>
          {s.land && <div className="mt-5"><Go /></div>}
        </div>
      </div>
    </Page>
  )
  function Go() { return <Main data-do="measured" disabled={!sure} onClick={() => { markPhoto(p.id, now); if (last) onDone(); else setN(n + 1) }}>{last ? 'Done' : 'Next photo'}</Main> }
}

/** So much larger is what lies under the finger. */
const CLOSER = 2.6, GLASS = 116
/** The dots follow the finger, wherever on the picture it lies: so it never covers what it points at. */
function Dots({ p, marks, onMarks }: { p: Photo; marks: Marks; onMarks: (m: Marks) => void }) {
  const src = usePicture(p), box = useRef<HTMLDivElement>(null), held = useRef<{ i: number; x: number; y: number; at: [number, number] } | undefined>(undefined), [i, setI] = useState<number>(), newest = useRef(marks)
  const size = () => box.current!.getBoundingClientRect(), [wide, setWide] = useState(0)
  const down = (e: PointerEvent<HTMLDivElement>) => {
    const b = size(), far = marks.map(([x, y]) => Math.hypot(b.left + x * b.width - e.clientX, b.top + y * b.height - e.clientY)), k = far.indexOf(Math.min(...far))
    e.currentTarget.setPointerCapture(e.pointerId)
    held.current = { i: k, x: e.clientX, y: e.clientY, at: marks[k] }
    newest.current = marks
    setWide(b.width)
    setI(k)
  }
  const move = (e: PointerEvent) => {
    const h = held.current
    if (!h) return
    const b = size(), to = (v: number) => Math.min(Math.max(v, 0), 1)
    // kept here, too: the finger can be gone before this is drawn
    newest.current = newest.current.map((m, k) => (k === h.i ? [to(h.at[0] + (e.clientX - h.x) / b.width), to(h.at[1] + (e.clientY - h.y) / b.height)] : m)) as Marks
    onMarks(newest.current)
  }
  // touched and left where it is: that is an answer, too
  const up = () => { if (held.current) onMarks(newest.current); held.current = undefined; setI(undefined) }
  const [a, m, c] = marks.map(([x, y]) => `${x * 400} ${y * 300}`), arch = p.pose === 'arch', high = wide * 0.75
  return (
    <div ref={box} className="relative aspect-[4/3] w-full touch-none" data-dots onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <img src={src} alt="" draggable={false} className="shot size-full object-cover" />
      <svg aria-hidden viewBox="0 0 400 300" className="dots">{['under', ''].map((k) => <path key={k} className={k} d={arch ? `M${a}L${c}M${a}L${m}L${c}` : `M${a}L${m}L${c}`} />)}</svg>
      {marks.map(([x, y], k) => <i key={k} data-dot={k} className="dot" data-on={k === i || undefined} style={{ left: `${x * 100}%`, top: `${y * 100}%` }} />)}
      {i !== undefined && wide > 0 && <i aria-hidden className="glass" style={{ width: GLASS, height: GLASS, left: Math.min(Math.max(marks[i][0] * wide - GLASS / 2, 0), wide - GLASS), top: marks[i][1] * high > GLASS + 34 ? marks[i][1] * high - GLASS - 34 : marks[i][1] * high + 34, backgroundImage: `url(${src})`, backgroundSize: `${wide * CLOSER}px ${high * CLOSER}px`, backgroundPosition: `${GLASS / 2 - marks[i][0] * wide * CLOSER}px ${GLASS / 2 - marks[i][1] * high * CLOSER}px` }} />}
    </div>
  )
}

/** One picture of it, for whoever should see it: side by side, with the days and the numbers. */
async function share(photos: Photo[], today: string): Promise<boolean> {
  try {
    const W = 1200, H = 900, low = 96, c = document.createElement('canvas'), x = c.getContext('2d')!
    c.width = W * photos.length + 12 * (photos.length - 1)
    c.height = H + low
    x.fillStyle = '#111313'
    x.fillRect(0, 0, c.width, c.height)
    x.textBaseline = 'middle'
    for (const [i, p] of photos.entries()) {
      const b = await createImageBitmap(await pictureData(p.id)), at = i * (W + 12), n = numberOf(p)
      x.drawImage(b, at, 0, W, H)
      b.close()
      x.fillStyle = '#ffffff'
      x.font = '500 44px Inter, -apple-system, system-ui, sans-serif'
      x.fillText(dateName(p.d, today), at + 28, H + low / 2)
      if (n) { x.font = '600 48px Inter, -apple-system, system-ui, sans-serif'; x.fillText(n, at + W - 28 - x.measureText(n).width, H + low / 2) }
    }
    const blob = await new Promise<Blob | null>((r) => { c.toBlob(r, 'image/jpeg', 0.9) })
    if (!blob) return false
    const file = new File([blob], `flex-${photos[0].pose}.jpg`, { type: 'image/jpeg' })
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }) } catch (e) { return (e as Error).name === 'AbortError' } return true }
    const l = document.createElement('a')
    l.href = URL.createObjectURL(file)
    l.download = file.name
    l.click()
    setTimeout(() => URL.revokeObjectURL(l.href), 1000)
    return true
  } catch { return false }
}
