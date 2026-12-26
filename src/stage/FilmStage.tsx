import { useEffect, useRef, type CSSProperties } from 'react'
import { filmOf, loadTape, matFile } from './film'
import { large, small } from './figure'
import { light } from './light'
import { breath } from './move'
import { canPlay, Reel } from './reel'
import { poseOf } from './score'
import type { StageProps } from './Stage'

const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
/** seconds in which one moment melts into another one that looks nearly the same */
const MELT = 0.24

/** Her mat: grey in the file, here it gets the colour of the room. */
export function Mat({ id, style, className }: { id: string; style?: CSSProperties; className?: string }) {
  const url = `url("${matFile(id)}")`
  return <i aria-hidden className={className} style={{ ...style, backgroundColor: 'var(--moss)', backgroundImage: url, backgroundSize: '100% 100%', backgroundBlendMode: 'multiply', maskImage: url, maskSize: '100% 100%', WebkitMaskImage: url, WebkitMaskSize: '100% 100%' }} />
}

/** She, filmed. The still picture is there at once; the film takes over as soon as its first picture is unpacked. */
export function FilmStage({ id, mirror, mode, heat, settled, onPose, label, className, style, children }: StageProps) {
  const f = filmOf(id)!, place = useRef<HTMLDivElement>(null), still = useRef<HTMLImageElement>(null)
  const reel = useRef<Reel>(undefined), live = useRef({ mode, onPose })
  useEffect(() => {
    live.current = { mode, onPose }
    if (!calm) reel.current?.turn(mode)
  })

  useEffect(() => {
    if (!canPlay() || !place.current) return
    // reduced motion: she stands in the position, only the muscle lights up
    let stop = false, raf = 0, last = 0, clock = 0, melt = 1, first = true
    let canvas = document.createElement('canvas'), chip = light(canvas, f)
    const img = still.current!, box = place.current
    canvas.className = 'absolute inset-0 size-full opacity-0'
    const tick = (now: number) => {
      if (stop) return
      raf = requestAnimationFrame(tick)
      const r = reel.current, dt = Math.min((now - last) / 1000, 0.1)
      last = now
      if (!r || !chip) return
      if (chip.lost()) {
        // the phone took the chip away in the background
        const c = document.createElement('canvas')
        chip = light(c, f)
        c.className = canvas.className
        canvas.replaceWith(c)
        canvas = c
        img.style.opacity = '1'
        first = true
      }
      clock += dt
      const due = calm && !first ? undefined : r.tick(calm ? 1 / f.fps : dt)
      if (due) {
        if (due.cut && !first) melt = 0
        chip?.show(due.frame, !!due.cut)
        due.frame.close()
        live.current.onPose?.(poseOf(f, due.src))
      }
      if (first && !due) return
      melt = Math.min(melt + dt / MELT, 1)
      const m = live.current.mode, h = m === 'press' ? 1 : (heat?.current ?? 0.55) + (calm ? 0 : 0.1 - breath(clock) * 0.2)
      chip?.draw(melt * melt * (3 - 2 * melt), poseOf(f, r.at) ** 3 * Math.min(Math.max(h, 0), 1))
      if (due) { canvas.dataset.src = String(due.src); canvas.dataset.late = String(r.late) }
      if (first && due) { first = false; canvas.style.opacity = '1'; img.style.opacity = '0' }
    }
    if (chip) box.append(canvas)
    loadTape(id).then((tape) => {
      if (stop || !chip) return
      const m = live.current.mode
      reel.current = new Reel(tape, f, calm ? f.in : m === 'out' ? f.in + f.hold : settled ? f.in : 0, calm ? 'hold' : m)
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }).catch(() => { /* never loaded and no network: the still picture and the words still guide */ })
    return () => {
      stop = true
      cancelAnimationFrame(raf)
      reel.current?.close()
      reel.current = undefined
      img.style.opacity = '1'
      canvas.remove()
      chip?.close()
    }
  }, [id, f, heat, settled])

  const [x, y, w, h] = f.box
  return (
    <div className={className} style={style} role="img" aria-label={label}>
      <div className="relative aspect-square w-full" style={mirror ? { transform: 'scaleX(-1)' } : undefined}>
        <div ref={place} className="absolute" data-film={id} style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` }}>
          <Mat id={id} className="absolute inset-0" />
          <img ref={still} src={large(id)} alt="" className="absolute inset-0 size-full" draggable={false} style={{ backgroundImage: `url("${small(id)}")`, backgroundSize: '100% 100%' }} onLoad={(e) => { e.currentTarget.style.backgroundImage = 'none' }} />
        </div>
        {children}
      </div>
    </div>
  )
}
