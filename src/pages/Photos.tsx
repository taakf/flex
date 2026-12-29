import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { cn } from 'cn'
import { changeOf, ENOUGH, isFoot, marksOf, measureOf, nextIn, POSES, posesOf, titleOf, unitOf, type Marks, type Pose } from '@/engine/photo'
import type { Goal } from '@/engine/types'
import { dropPhoto, keyOf, markPhoto, pictureData, useAlbum, usePicture, type Photo } from '@/lib/album'
import { dateName, dayName } from '@/lib/day'
import { Cap, Main, Round, Seg, Word } from '@/ui/bits'
import { fresh } from '@/ui/ease'
import { frameOf, wordsOf } from '@/ui/Frame'
import { Back } from '@/ui/icons'
import { Over } from '@/ui/Over'
import { useScene } from '@/ui/Room'
import { Slides } from '@/ui/Slides'
import { useSize } from '@/ui/size'

/* Then and now: what no number of a ladder shows. On the page of a goal the first photo beside the newest one; behind it all of them, and what can be measured. */

const numberOf = (p: Photo) => { const n = p.marks && measureOf(p.pose, p.marks); return n === undefined ? undefined : `${n}${unitOf(p.pose)}` }
const change = (a: Photo, b: Photo) => { const x = a.marks && measureOf(a.pose, a.marks), y = b.marks && measureOf(b.pose, b.marks); return x === undefined || y === undefined ? undefined : changeOf(a.pose, x, y) }

function Shot({ p, className }: { p: Photo; className?: string }) { return <img src={usePicture(p)} alt={titleOf(p)} draggable={false} className={cn('pic aspect-[4/3] w-full', className)} /> }

/** On the page of a goal: at the top when there is something to see, at the end when there is nothing yet. */
export function Album({ at, goal, today, asked, onLook, onPhoto }: { at: 'top' | 'end'; goal: string; today: string; /** the next one is waiting for its hold */ asked: boolean; onLook: (of: string) => void; onPhoto: (g: Goal, /** not next time after all */ off?: boolean) => void }) {
  const all = useAlbum(), poses = posesOf(goal), mine = (all ?? []).filter((p) => poses.includes(p.pose)), there = poses.filter((x) => mine.some((p) => p.pose === x)), [on, setOn] = useState<Pose>()
  if (!all || !poses.length || (at === 'top') !== !!mine.length) return null
  const g = goal as Goal, split = g === 'front' || g === 'middle', pose = on && there.includes(on) ? on : there[0], keys = [...new Set(mine.filter((p) => p.pose === pose).map(keyOf))].toSorted()
  const button = asked ? <div data-asked className="flex items-center justify-between gap-3"><p>Comes at your next {g} split</p><Word data-do="photo-off" className="min-w-12 text-ink2" onClick={() => onPhoto(g, true)}>Cancel</Word></div>
    : <Main quiet data-do="new-photo" onClick={() => onPhoto(g)}>{mine.length ? 'New photo' : split ? 'Take one next time' : 'Take the first ones'}</Main>
  return (
    <section data-album={goal} className={at === 'top' ? 'mt-6' : 'mt-10'}>
      <h2 className="t22">Your photos</h2>
      {!mine.length && <p className="mt-1 mb-4 text-pretty text-ink2">Then and now, side by side. They stay on this phone.</p>}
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
      {isFoot(a.pose) && <span className="mb-1.5 block font-semibold">{a.foot === 'left' ? 'Left foot' : 'Right foot'}</span>}
      <span className="grid grid-cols-2 gap-2">
        {[a, b].map((p, i) => p ? <span key={p.id} className="min-w-0"><Shot p={p} /><span className="tn mt-1.5 flex justify-between gap-2 text-ink2"><span className="truncate">{dateName(p.d, today)}</span>{numberOf(p) && <b className="font-semibold text-ink">{numberOf(p)}</b>}</span></span>
          : <span key={i} className="pic grid aspect-[4/3] w-full place-items-center px-3 text-center text-balance text-ink2">{wait > 0 ? `The next one in ${wait > 13 ? `${Math.round(wait / 7)} weeks` : `${wait} ${wait > 1 ? 'days' : 'day'}`}` : 'Time for the next one'}</span>)}
      </span>
      {grew && <span className="mt-1 block font-semibold text-acc">{grew}</span>}
    </button>
  )
}

/** All photos of one position: the first above, and the one that was chosen below it. */
export function Look({ of, today, onBack }: { of: string; today: string; onBack: () => void }) {
  const s = useSize(), album = useAlbum(), row = (album ?? []).filter((p) => keyOf(p) === of), [id, setId] = useState<string>(), [sure, setSure] = useState(false), [dots, setDots] = useState(false), [plays, setPlays] = useState(false), [note, setNote] = useState<string>()
  const a = row[0], b = row.find((p) => p.id === id) ?? row.at(-1), two = !!a && !!b && a.id !== b.id, gone = !!album && !row.length
  useScene({ high: true })
  useEffect(() => { if (gone) onBack() }, [gone]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!a || !b) return null
  const grew = two && change(a, b), pick = (x: string) => { setSure(false); setPlays(false); setId(x) }, film = plays && row.length >= ENOUGH, name = titleOf(a)
  if (dots) return <Measure photos={two ? [a, b] : [a]} today={today} onDone={() => setDots(false)} />
  return (
    <Over name={name} place={`look${of}`} lift={s.land ? 0 : s.by + 34 * s.k - s.st - 60} onBack={onBack}>
      <div data-look={of}>
        <h1 className="t28">{name}</h1>
        {grew && <p className="mt-0.5 font-semibold text-acc" data-change>{grew}</p>}
        {film ? <Slides all={row} today={today} /> : (two ? [a, b] : [b]).map((p) => <figure key={p === a ? 'then' : 'now'} className="mt-4"><Shot p={p} /><figcaption className="tn mt-1.5 flex justify-between text-ink2"><span>{two && p === a ? `First, ${dateName(p.d, today)}` : dateName(p.d, today)}</span>{numberOf(p) && <b className="text-[19px] font-semibold text-ink">{numberOf(p)}</b>}</figcaption></figure>)}
        {row.length > 1 && <div className="strip -mx-6 mt-4 flex gap-2 overflow-x-auto px-6 py-1" role="radiogroup" aria-label="All photos">{row.map((p) => <button key={p.id} type="button" role="radio" aria-checked={p === b} aria-label={dateName(p.d, today)} data-shot={p.d} className="press flex-none rounded-[12px]" onClick={() => pick(p.id)}><img src={p.thumb} alt="" draggable={false} className={cn('pic h-[54px] w-[72px] rounded-[12px]!', p === b && 'outline-2 outline-offset-2 outline-ink')} /></button>)}</div>}
        {row.length >= ENOUGH && <Main quiet data-do="film" className="mt-4" onClick={() => { setSure(false); setPlays(!film) }}>{film ? 'First and last' : `Play all ${row.length}`}</Main>}
        <div className="mt-6 flex gap-2">{POSES[a.pose].dots && <Cap data-do="measure" onClick={() => setDots(true)}>{numberOf(b) ? 'Measure again' : 'Measure'}</Cap>}<Cap data-do="share" onClick={() => void share(two ? [a, b] : [b], today).then((ok) => { if (!ok) setNote('That did not work.') })}>Share</Cap></div>
        {note && <p className="mt-3 text-ink2" role="status">{note}</p>}
        <p className="mt-6 text-pretty text-ink2">Your photos are only on this phone. Removing Flex from it deletes them.</p>
        <Word data-do="drop" className={cn('mt-1', sure ? 'text-pain' : 'text-ink2')} onClick={() => { if (!sure) { setSure(true); return } setSure(false); setId(undefined); void dropPhoto(b.id).catch(() => setNote('That did not work.')) }}>{sure ? `Delete ${dayName(b.d, today)} for good?` : 'Delete this photo'}</Word>
      </div>
    </Over>
  )
}

/** Three dots on each of the two, one after the other. */
function Measure({ photos, today, onDone }: { photos: Photo[]; today: string; onDone: () => void }) {
  const s = useSize(), [n, setN] = useState(0), p = photos[n], info = POSES[p.pose], [set, setSet] = useState<Record<string, Marks>>({})
  // the second one begins where the dots of the first one lie: both were taken alike
  const now = set[p.id] ?? p.marks ?? set[photos[0].id] ?? photos[0].marks ?? marksOf(p)!, last = n === photos.length - 1
  // dots that nobody has put anywhere say nothing about this photo
  const sure = !!(set[p.id] ?? p.marks)
  const back = () => (n ? setN(n - 1) : onDone()), title = <h1 className={s.land ? 't22' : 't28'}>{info.dots}</h1>, picture = <AnimatePresence mode="wait" initial={false}><motion.div key={p.id} {...fresh(0.04)}><Dots p={p} marks={now} onMarks={(m) => setSet({ ...set, [p.id]: m })} /></motion.div></AnimatePresence>
  const number = <><div className="flex items-baseline justify-between gap-4"><span className="text-ink2">{dateName(p.d, today)}</span><b className="t44 tn" data-number>{sure ? `${measureOf(p.pose, now)}${unitOf(p.pose)}` : '–'}</b></div><p className="mt-1 text-pretty text-ink2">{info.means}</p></>
  const go = <Main data-do="measured" disabled={!sure} onClick={() => { markPhoto(p.id, now); if (last) onDone(); else setN(n + 1) }}>{last ? 'Done' : 'Next photo'}</Main>
  // on its side all of it is seen at once: the words on the left, the picture where she stands otherwise
  if (s.land) return (
    <section aria-label="Measure" data-measure={p.id} className="absolute inset-0">
      <div className="absolute" style={wordsOf(s)}>{title}<div className="mt-2">{number}</div></div>
      <div className="absolute" style={frameOf(s)}>{picture}</div>
      <div className="absolute" style={{ left: s.bx + 24, width: s.bw - 48, bottom: Math.max(s.sb, 20) }}>{go}</div>
      <Round label="Back" data-do="back" className="absolute" style={{ left: s.bx + 24, top: s.st + 1 }} onClick={back}><Back /></Round>
    </section>
  )
  return <Over name="Measure" lift={s.by + 34 * s.k - s.st - 60} onBack={back}><div data-measure={p.id}>{title}<div className="mt-4">{picture}</div><div className="mt-4 mb-6">{number}</div>{go}</div></Over>
}

/** So much larger is what lies under the finger. */
const CLOSER = 2.6, GLASS = 116
/** The dots follow the finger, wherever on the picture it lies: so it never covers what it points at. */
function Dots({ p, marks, onMarks }: { p: Photo; marks: Marks; onMarks: (m: Marks) => void }) {
  const src = usePicture(p), box = useRef<HTMLDivElement>(null), held = useRef<{ i: number; x: number; y: number; at: [number, number] } | undefined>(undefined), [i, setI] = useState<number>()
  const size = () => box.current!.getBoundingClientRect(), [wide, setWide] = useState(0)
  const down = (e: PointerEvent<HTMLDivElement>) => {
    const b = size(), far = marks.map(([x, y]) => Math.hypot(b.left + x * b.width - e.clientX, b.top + y * b.height - e.clientY)), k = far.indexOf(Math.min(...far))
    e.currentTarget.setPointerCapture(e.pointerId)
    held.current = { i: k, x: e.clientX, y: e.clientY, at: marks[k] }
    setWide(b.width)
    setI(k)
  }
  const move = (e: PointerEvent) => {
    const h = held.current
    if (!h) return
    const b = size(), to = (v: number) => Math.min(Math.max(v, 0), 1)
    onMarks(marks.map((m, k) => (k === h.i ? [to(h.at[0] + (e.clientX - h.x) / b.width), to(h.at[1] + (e.clientY - h.y) / b.height)] : m)) as Marks)
  }
  // touched and left where it is: that is an answer, too
  const up = () => { if (held.current) onMarks(marks); held.current = undefined; setI(undefined) }
  const [a, m, c] = marks.map(([x, y]) => `${x * 400} ${y * 300}`), arch = p.pose === 'arch', high = wide * 0.75
  return (
    <div ref={box} className="relative aspect-[4/3] w-full touch-none" data-dots onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <img src={src} alt="" draggable={false} className="pic size-full" />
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
    x.fillStyle = '#0b0908'
    x.fillRect(0, 0, c.width, c.height)
    x.textBaseline = 'middle'
    for (const [i, p] of photos.entries()) {
      const b = await createImageBitmap(await pictureData(p.id)), at = i * (W + 12), n = numberOf(p)
      x.drawImage(b, at, 0, W, H)
      b.close()
      x.fillStyle = '#f8f3ed'
      x.font = '500 44px -apple-system, system-ui, sans-serif'
      x.fillText(dateName(p.d, today), at + 28, H + low / 2)
      if (n) { x.font = '700 48px -apple-system, system-ui, sans-serif'; x.fillText(n, at + W - 28 - x.measureText(n).width, H + low / 2) }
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
