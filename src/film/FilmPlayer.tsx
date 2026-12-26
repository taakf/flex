/* FilmPlayer: she, filmed, in a room of any colour. Needs nothing but React and the other files of this folder.
   1. import { FilmPlayer } from '@/film/FilmPlayer'; import films from '@/film/films.json'
   2. <FilmPlayer film={films.bridge} want="in" room="#4b5b7d" label="Bridge" />   It fills the width it is given; the page behind it is the room.
   3. want: "start" she waits | "in" goes in, then holds | "hold" is there at once | "out" leaves, then waits | "show" all of it, again and again.
      Change it at any moment, she never jumps. onArrive tells "hold" and "start" when she gets there.
   4. room = colour of the mat. Her real shadow stays on it. mirror = the other side. paused = everything stands still.
   5. glow = how much the working muscle lights up, 0 to 1, a number or a ref that is read for every picture (no rendering).
   6. holdFor = seconds the hold will last: it comes round exactly at the end, so she leaves without a hurry.
   7. Offline: await keepFilms([today, tomorrow]) from './store' while there is internet. No service worker needed.
   8. Reduced motion, or a phone whose decoder is missing or silent: she stands in the position, the muscle still lights up,
      and onArrive comes after the same time as in the film. Force it with still.
   9. film.body and film.go say where she is in the picture (shares), to lay words around her. small(film) is a picture for lists.
   10. New film: python scripts/film.py ID --film ALL.mp4 --masks FOLDER --parts 160,128,129   (see there) */
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { light, type Light } from './light'
import { depthAt, first, partAt, total, type Want } from './order'
import { canPlay, Reel } from './reel'
import { loadPictures, loadTape, type Film, type Reels } from './store'

export type { Want } from './order'
export type { Film } from './store'

export interface FilmPlayerProps {
  film: Film
  want: Want
  room: string
  label: string
  mirror?: boolean
  paused?: boolean
  glow?: number | RefObject<number>
  holdFor?: number
  still?: boolean
  onArrive?: (at: 'hold' | 'start') => void
  className?: string
  style?: CSSProperties
}

/** seconds in which one moment melts into another one that looks nearly the same */
const MELT = 0.24
const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const FULL: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%' }

export function FilmPlayer({ film: f, want, room, label, mirror, paused, glow = 0, holdFor, still: asStill = calm() || !canPlay(), onArrive, className, style }: FilmPlayerProps) {
  const place = useRef<HTMLDivElement>(null), stands = useRef<HTMLDivElement>(null), lit = useRef<HTMLImageElement>(null), reel = useRef<Reel>(undefined)
  const [got, setGot] = useState<{ of: Film; p: Reels }>(), p = got?.of === f ? got.p : undefined
  const [from] = useState(want), [dead, setDead] = useState<Film>(), still = asStill || dead === f
  const live = useRef({ want, paused, glow, onArrive, holdFor })
  useEffect(() => {
    const l = live.current
    if (l.holdFor !== holdFor) reel.current?.last(holdFor)
    live.current = { want, paused, glow, onArrive, holdFor }
    reel.current?.change(want)
  })

  useEffect(() => {
    let on = true
    loadPictures(f).then((x) => { if (on) setGot({ of: f, p: x }) }, () => { /* never loaded, and no network */ })
    return () => { on = false }
  }, [f])

  // she stands: the picture of the position, and over it the same one with the muscle lit
  useEffect(() => {
    if (!still) return
    let raf = 0, last = performance.now(), gone = 0, on = live.current.want, told = false
    const tick = (now = last) => {
      raf = requestAnimationFrame(tick)
      const l = live.current, g = l.glow
      if (l.want !== on) { on = l.want; gone = 0; told = false }
      if (!l.paused) gone += Math.min((now - last) / 1000, 0.1)
      last = now
      if (!told && (on === 'in' || on === 'out') && gone >= (on === 'in' ? f.in : f.out) / f.fps) { told = true; l.onArrive?.(on === 'in' ? 'hold' : 'start') }
      if (lit.current) lit.current.style.opacity = String(typeof g === 'number' ? g : g.current)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [f, still])

  useEffect(() => {
    const box = place.current, behind = stands.current
    if (still || !box || !behind) return
    let stop = false, raf = 0, last = 0, melt = 1, shown = false, before = -1
    const paper = () => { const c = document.createElement('canvas'); Object.assign(c.style, FULL, { opacity: '0' }); return c }
    let canvas: HTMLCanvasElement | undefined, chip: Light | undefined, asked = 0, rest = 0
    // a phone that is busy can refuse the chip for a moment, or take it away in the background: ask again, not without end
    const ask = () => {
      const c = paper(), got = light(c, f)
      asked++
      if (!got) return
      canvas?.remove()
      box.append(c)
      canvas = c
      chip = got
    }
    const give = (why: string) => { box.dataset.trouble = why; setDead(f) }
    ask()
    const tick = (now: number) => {
      if (stop) return
      raf = requestAnimationFrame(tick)
      const r = reel.current, l = live.current, dt = Math.min((now - last) / 1000, 0.1)
      last = now
      if (!r) return
      if (!chip || !canvas || chip.lost()) {
        chip = undefined
        behind.style.opacity = '1'
        shown = false
        rest += dt
        if (rest < 0.4) return
        rest = 0
        if (asked > 6) { give('no chip'); return }
        ask()
        if (!chip || !canvas) return
      }
      const due = l.paused && shown ? undefined : r.tick(dt)
      if (r.trouble) box.dataset.trouble = r.trouble
      if (r.dead) { setDead(f); return }
      if (due) {
        if (due.cut && shown) melt = 0
        asked = 0
        chip.show(due.frame, !!due.cut)
        due.frame.close()
        canvas.dataset.src = String(due.src)
        canvas.dataset.late = String(r.late)
        if (partAt(f, due.src) === 'hold' && before >= 0 && partAt(f, before) !== 'hold') l.onArrive?.('hold')
        if (due.src === total(f) - 1) l.onArrive?.('start')
        before = due.src
      }
      if (!shown && !due) return
      melt = Math.min(melt + dt / MELT, 1)
      const g = typeof l.glow === 'number' ? l.glow : l.glow.current
      chip.draw(melt * melt * (3 - 2 * melt), depthAt(f, r.at) ** 3 * Math.min(Math.max(g, 0), 1))
      if (!shown) { shown = true; canvas.style.opacity = '1'; behind.style.opacity = '0' }
    }
    loadTape(f).then((tape) => {
      if (stop) return
      const l = live.current
      reel.current = new Reel(tape, f, first(f, l.want), l.want)
      reel.current.last(l.holdFor)
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }, (e) => { if (!stop) give(`film: ${e}`) }) // never loaded, and no network: she stands in the position
    return () => {
      stop = true
      cancelAnimationFrame(raf)
      reel.current?.close()
      reel.current = undefined
      behind.style.opacity = '1'
      canvas?.remove()
      chip?.close()
    }
  }, [f, still])

  // what stands there until the film runs, and when it never does: where she begins
  const waits = !still && (from === 'start' || from === 'in' || from === 'show'), mask = p && `url("${p.mat}")`
  return (
    <div ref={place} role="img" aria-label={label} data-film={f.id} className={className} style={{ position: 'relative', width: '100%', aspectRatio: `${f.size[0]} / ${f.size[1]}`, transform: mirror ? 'scaleX(-1)' : undefined, ...style }}>
      {/* the mat is grey in the file and gets its colour here */}
      {p && <i aria-hidden style={{ ...FULL, backgroundColor: room, backgroundImage: mask, backgroundSize: '100% 100%', backgroundBlendMode: 'multiply', maskImage: mask, maskSize: '100% 100%', WebkitMaskImage: mask, WebkitMaskSize: '100% 100%' }} />}
      <div ref={stands} style={FULL}>
        {p && <img src={waits ? p.start : p.still} alt="" draggable={false} style={FULL} />}
        {p?.lit && !waits && <img ref={lit} src={p.lit} alt="" draggable={false} style={{ ...FULL, opacity: 0 }} />}
      </div>
    </div>
  )
}
