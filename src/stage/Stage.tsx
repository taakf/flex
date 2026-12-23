import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { cell, drawFrame, loadFigure, metaOf, small, type Figure } from './figure'
import { LEAVES, pace, wanted, type StageMode } from './move'

export type { StageMode } from './move'

interface Props {
  id: string
  mirror?: boolean
  mode: StageMode
  /** 0 to 1: how far into the hold. Read every frame, so it does not re-render React. */
  heat?: RefObject<number>
  /** seconds for one repetition, and how many of them it stays at the end */
  tempo?: number
  stay?: number
  /** begin in the end position (a picture that is only looked at) */
  settled?: boolean
  /** told every time the body moves: 0 = start, 1 = end */
  onPose?: (t: number) => void
  label: string
  className?: string
  style?: CSSProperties
  /** drawn over her, in the square of the picture, and mirrored with her */
  children?: ReactNode
}

const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const percent = (b: number[]): CSSProperties => ({ left: `${b[0] * 100}%`, top: `${b[1] * 100}%`, width: `${b[2] * 100}%`, height: `${b[3] * 100}%` })

/** She stands on nothing: everything around her is see-through. The box is the square picture. */
export function Stage({ id, mirror, mode, heat, tempo, stay, settled, onPose, label, className, style, children }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const still = useRef<HTMLDivElement>(null)
  const warm = useRef<HTMLImageElement>(null)
  const hot = useRef<HTMLImageElement>(null)
  const first = useRef<HTMLImageElement>(null)
  const live = useRef({ mode, tempo, stay, since: 0, clock: 0, pose: settled || mode === 'out' ? 1 : 0, onPose })
  const meta = metaOf(id)

  useEffect(() => {
    const l = live.current
    // already in the position: the showing begins with getting out of it
    if (l.mode !== mode) { l.mode = mode; l.since = l.clock - (mode === 'show' && l.pose > 0.98 ? LEAVES : 0) }
    l.tempo = tempo
    l.stay = stay
    l.onPose = onPose
  })

  useEffect(() => {
    let raf = 0
    let stop = false
    let last = performance.now()
    let shown = ''
    const l = live.current
    l.pose = settled || l.mode === 'out' ? 1 : 0
    l.since = l.clock - (settled && l.mode === 'show' ? LEAVES - 1.5 : 0)
    const c = canvas.current!, st = still.current!, w = warm.current!, m = hot.current!, f0 = first.current!
    f0.style.opacity = '1'
    c.style.opacity = st.style.opacity = '0'
    const g = c.getContext('2d')!
    let fig: Figure | null = null
    let size = [0, 0]

    const tick = (now: number) => {
      if (stop) return
      raf = requestAnimationFrame(tick)
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      if (!fig) return
      l.clock += dt
      const want = calm && l.mode !== 'out' ? 1 : wanted(l.mode, l.clock - l.since, l.tempo, l.stay)
      const step = dt * pace(l.mode)
      const before = l.pose
      l.pose += Math.min(Math.max(want - l.pose, -step), step)
      const end = l.pose >= 0.998
      const key = end ? 'end' : l.pose.toFixed(4)
      if (!end && key !== shown) { const by = drawFrame(g, fig, l.pose, size[0], size[1]); if (by) c.dataset.by = by }
      if (end !== (shown === 'end') || shown === '') {
        c.style.opacity = end ? '0' : '1'
        st.style.opacity = end ? '1' : '0'
        f0.style.opacity = '0'
      }
      if (l.pose !== before || shown === '') l.onPose?.(l.pose)
      shown = key
      if (!end) return
      // the working muscle grows through the hold and breathes about 11 times a minute, and so does she; while it works it is fully lit
      const wave = calm ? 0 : Math.sin((l.clock / 5.4) * Math.PI * 2)
      const h = l.mode === 'press' ? 1 : (heat?.current ?? 0.55) + wave * 0.12
      w.style.opacity = String(1 - Math.min(Math.max(h, 0), 1))
      st.style.transform = l.mode === 'press' || calm ? '' : `scale(${(1 + (wave + 1) * 0.0022).toFixed(5)})`
    }

    loadFigure(id).then((f) => {
      if (stop) return
      fig = f
      size = cell(f)
      c.width = size[0]
      c.height = size[1]
      // unpack every sheet now, not in the middle of the first movement
      for (const s of f.sheets) g.drawImage(s, 0, 0, 1, 1, 0, 0, 1, 1)
      w.src = f.warm.src
      m.src = f.hot.src
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }).catch(() => { /* never loaded and no network: the small picture and the words still guide */ })
    return () => { stop = true; cancelAnimationFrame(raf) }
  }, [id, heat, settled])

  const box = percent(meta?.box ?? [0, 0, 1, 1])
  return (
    <div className={className} style={style} role="img" aria-label={label}>
      <div className="relative aspect-square w-full" style={mirror ? { transform: 'scaleX(-1)' } : undefined}>
        <img ref={first} src={small(id)} alt="" className="absolute" style={box} draggable={false} onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />
        <div ref={still} className="absolute opacity-0" style={{ ...box, transformOrigin: '50% 100%' }}>
          <img ref={hot} alt="" className="absolute inset-0 size-full" draggable={false} />
          <img ref={warm} alt="" className="absolute inset-0 size-full" draggable={false} />
        </div>
        <canvas ref={canvas} className="absolute opacity-0" style={box} />
        {children}
      </div>
    </div>
  )
}
