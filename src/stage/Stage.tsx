import { useEffect, useRef } from 'react'
import { drawFrame, loadFigure, small, type Figure } from './figure'

export type StageMode =
  | 'show'   // moves in and out of the position, to explain it
  | 'hold'   // goes in and stays; the muscle warms up with `heat`
  | 'reps'   // moves at the pace of the exercise

interface Props {
  id: string
  mirror?: boolean
  mode: StageMode
  /** 0 to 1: how far into the hold. Read every frame, so it does not re-render React. */
  heat?: React.RefObject<number>
  /** seconds for one repetition, and how many of them it stays at the end */
  tempo?: number
  stay?: number
  /** begin in the end position (a picture that is only looked at) */
  settled?: boolean
  label: string
  className?: string
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const soft = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(Math.max(t, 0), 1))
const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** wait, in, stay, out: 5.8 seconds */
const SHOW = 5.8
function showAt(s: number) {
  const x = s % SHOW
  if (x < 0.7) return 0
  if (x < 2.6) return ease((x - 0.7) / 1.9)
  if (x < 4.5) return 1
  return 1 - ease((x - 4.5) / 1.3)
}

function repAt(s: number, tempo: number, stay: number) {
  const x = s % tempo
  const way = (tempo - stay) / 2
  if (x < way) return soft(x / way)
  if (x < way + stay) return 1
  return 1 - soft((x - way - stay) / way)
}

export function Stage({ id, mirror, mode, heat, tempo = 4, stay = 0, settled, label, className }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const warm = useRef<HTMLImageElement>(null)
  const hot = useRef<HTMLImageElement>(null)
  const first = useRef<HTMLImageElement>(null)
  const live = useRef({ mode, tempo, stay, since: 0, clock: 0, pose: settled ? 1 : 0 })

  useEffect(() => {
    const l = live.current
    if (l.mode !== mode) { l.mode = mode; l.since = l.clock }
    l.tempo = tempo
    l.stay = stay
  }, [mode, tempo, stay])

  useEffect(() => {
    let raf = 0
    let stop = false
    let last = performance.now()
    let shown = ''
    const l = live.current
    l.pose = settled ? 1 : 0
    l.since = l.clock - (settled ? 2.6 : 0)
    const c = canvas.current!
    const w = warm.current!
    const m = hot.current!
    const f0 = first.current!
    const g = c.getContext('2d', { alpha: false })!
    const size = 780
    c.width = c.height = size
    let fig: Figure | null = null

    const tick = (now: number) => {
      if (stop) return
      raf = requestAnimationFrame(tick)
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      if (!fig) return
      l.clock += dt
      const s = l.clock - l.since
      const want = calm || l.mode === 'hold' ? 1 : l.mode === 'show' ? showAt(s) : repAt(s, l.tempo, l.stay)
      // never jump: when the mode changes, the body moves there
      const step = dt * (l.mode === 'hold' ? 0.75 : 1.9)
      l.pose += Math.min(Math.max(want - l.pose, -step), step)
      const end = l.pose >= 0.998
      const key = end ? 'end' : l.pose.toFixed(4)
      if (!end && key !== shown) drawFrame(g, fig.sheets, l.pose, size)
      if (end !== (shown === 'end') || shown === '') {
        c.style.opacity = end ? '0' : '1'
        w.style.opacity = end ? '1' : '0'
        f0.style.opacity = '0'
      }
      shown = key
      // the working muscle: grows through the hold and breathes about 11 times a minute
      const h = heat?.current ?? 0.55
      const breath = calm ? 0 : Math.sin((l.clock / 5.4) * Math.PI * 2) * 0.12
      m.style.opacity = end ? String(Math.min(Math.max(h + breath, 0), 1)) : '0'
    }

    loadFigure(id).then((f) => {
      if (stop) return
      fig = f
      // unpack every sheet now, not in the middle of the first movement
      for (const s of f.sheets) g.drawImage(s, 0, 0, 1, 1, 0, 0, 1, 1)
      w.src = f.warm.src
      m.src = f.hot.src
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }).catch(() => { /* never loaded and no network: the small picture and the words still guide */ })
    return () => { stop = true; cancelAnimationFrame(raf) }
  }, [id, heat, settled])

  return (
    <div className={className} role="img" aria-label={label}>
      <div className="relative size-full" style={mirror ? { transform: 'scaleX(-1)' } : undefined}>
        <img ref={first} src={small(id)} alt="" className="absolute inset-0 size-full object-contain" draggable={false} onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />
        <img ref={warm} alt="" className="absolute inset-0 size-full object-contain opacity-0" draggable={false} />
        <img ref={hot} alt="" className="absolute inset-0 size-full object-contain opacity-0" draggable={false} />
        <canvas ref={canvas} className="absolute inset-0 size-full object-contain opacity-0" />
      </div>
    </div>
  )
}