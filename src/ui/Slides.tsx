import { useEffect, useState } from 'react'
import { cn } from 'cn'
import { fits, measureOf, unitOf } from '@/engine/photo'
import { usePicture, type Photo } from '@/lib/album'
import { dateName } from '@/lib/day'

/* All photos of one position, one melting into the next: months in a few seconds. Where the dots are set the body stays in its place, and only what changed moves. */

/** Only the ones around it are there, and the first and the last for playing it again: a hundred large photos at once are too much for a phone. */
const near = (k: number, i: number, n: number) => k === 0 || k === n - 1 || (k >= i - 1 && k <= i + 2)
/** Milliseconds for one photo. */
const ONE = 1100
/** `on`: it was its turn already. It stays below the next one, so that nothing gets dark between two of them. */
const One = ({ p, on, fit }: { p: Photo; on: boolean; fit: { k: number; x: number; y: number } }) =>
  <img src={usePicture(p)} alt="" draggable={false} data-on={on || undefined} className="absolute inset-0 size-full object-cover" style={{ opacity: on ? 1 : 0, transition: 'opacity 500ms ease', transformOrigin: '0 0', transform: `translate(${(fit.x * 100).toFixed(2)}%, ${(fit.y * 100).toFixed(2)}%) scale(${fit.k.toFixed(4)})` }} />

export function Slides({ all, today }: { all: Photo[]; today: string }) {
  // one of them may be deleted while it plays
  const [on, setI] = useState(0), i = Math.min(on, all.length - 1), p = all[i], place = fits(p.pose, all.map((x) => x.marks)), n = p.marks && measureOf(p.pose, p.marks), last = i === all.length - 1
  useEffect(() => { if (last) return; const t = setTimeout(() => setI(i + 1), i ? ONE : ONE + 400); return () => clearTimeout(t) }, [i, last])
  return (
    <figure className="mt-4" data-film={last ? 'over' : 'plays'}>
      <button type="button" aria-label="Play again" className="shot relative block aspect-[4/3] w-full overflow-hidden" onClick={() => setI(0)}>{all.map((x, k) => near(k, i, all.length) && <One key={x.id} p={x} on={k <= i} fit={place[k]} />)}</button>
      <span aria-hidden className="mt-2.5 flex gap-1">{all.map((x, k) => <i key={x.id} className={cn('h-[3px] flex-1 rounded-full transition-colors duration-300', k <= i ? 'bg-focus' : 'bg-track')} />)}</span>
      <figcaption className="tn mt-1.5 flex justify-between text-muted" aria-live="polite"><span>{i ? dateName(p.d, today) : `First, ${dateName(p.d, today)}`}</span>{n !== undefined && <b className="t-section text-ink">{n}{unitOf(p.pose)}</b>}</figcaption>
    </figure>
  )
}
