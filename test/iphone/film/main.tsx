import '@/index.css'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { filmOf } from '@/stage/film'
import { total } from '@/stage/score'
import { Stage, type StageMode } from '@/stage/Stage'

/* Plays the drawn film in every way a session does, reads which picture stands on the screen, and writes down what was wrong.
   The test on the simulated iPhone reads the line that begins with RESULT. */

const f = filmOf('bridge')!, end = f.in + f.hold, all = total(f)
const PARTS: [string, StageMode, number][] = [['in and hold', 'hold', (f.in + 2.5 * f.hold) / f.fps], ['press', 'press', 2], ['out', 'out', f.out / f.fps + 1.5], ['showing', 'show', all / f.fps + 1], ['turns round', 'hold', 3], ['out again', 'out', 6]]

function Test() {
  const [n, setN] = useState(0), [lines, setLines] = useState<string[]>([]), heat = useRef(0.5), [room, setRoom] = useState('blue')
  useEffect(() => { document.documentElement.dataset.room = room }, [room])
  useEffect(() => {
    let raf = 0, last = -1, at = performance.now(), seen = 0, slow = 0, worst = 0, odd: string[] = [], frames = 0
    const begun = performance.now(), first = n === 0
    const look = (now: number) => {
      raf = requestAnimationFrame(look)
      frames++
      const c = document.querySelector<HTMLCanvasElement>('[data-film] canvas'), v = Number(c?.dataset.src ?? -1)
      if (v < 0 || v === last) return
      const gap = now - at
      if (last >= 0) {
        // the pictures come in a row; back to the first of the hold, or of the film, is right, too
        const right = v === last + 1 || (last === end - 1 && v === f.in) || (last === all - 1 && v === 0) || (v > last && v - last <= 3)
        if (!right) odd.push(`${last}>${v}`)
        if (gap > 100) slow++
        worst = Math.max(worst, gap)
      }
      last = v; at = now; seen++
    }
    raf = requestAnimationFrame(look)
    // the app was in the background: that time does not count, but afterwards she has to move again
    let back = 0
    const seenAgain = () => { if (!document.hidden) { last = -1; back++ } }
    document.addEventListener('visibilitychange', seenAgain)
    const t = setTimeout(() => {
      const c = document.querySelector<HTMLCanvasElement>('[data-film] canvas'), s = (performance.now() - begun) / 1000
      const ok = seen > (first ? 30 : 5) && slow <= (first ? 3 : 2) && odd.length <= 1
      setLines((l) => [...l, `${ok ? 'ok' : 'BAD'} ${PARTS[n][0]}: ${seen} pictures in ${s.toFixed(1)} s, screen ${Math.round(frames / s)}/s, slow ${slow}, worst ${Math.round(worst)} ms, jumps ${odd.join(' ') || 'none'}, late ${c?.dataset.late}${c?.dataset.over ? ', over a canvas' : ''}${back ? ', was in the background' : ''}`])
      setRoom(['brown', 'burgundy', 'grey', 'blue'][n % 4])
      if (n + 1 < PARTS.length) setN(n + 1)
    }, PARTS[n][2] * 1000 + (first ? 2500 : 0))
    return () => { document.removeEventListener('visibilitychange', seenAgain); cancelAnimationFrame(raf); clearTimeout(t) }
  }, [n])
  const over = lines.length === PARTS.length, good = lines.every((l) => l.startsWith('ok'))
  return (
    <main className="fixed inset-0 overflow-hidden bg-page px-4 pt-16 text-ink">
      <Stage id="bridge" mode={PARTS[n][1]} heat={heat} mirror={n > 3} label="A drawn figure" />
      <p className="text-[17px]">{over ? `RESULT ${good ? 'good' : 'bad'}` : `Part ${n + 1}: ${PARTS[n][0]}`}</p>
      <p className="text-[12px] text-quiet">decoder {typeof VideoDecoder}, home screen {String((navigator as { standalone?: boolean }).standalone)}</p>
      {lines.map((l) => <p key={l} className="text-[12px] leading-[1.25]">{l}</p>)}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<Test />)
