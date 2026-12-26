import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { FilmPlayer, type Film, type Want } from '../../../src/film/FilmPlayer'
import { total } from '../../../src/film/order'
import { keepFilms, loadTape } from '../../../src/film/store'
import { readTape } from '../../../src/film/tape'
import films from './films.json'

/* Plays a drawn film in every way an app can ask for, reads which picture stands on the screen, and writes down what was wrong.
   The test on the simulated iPhone reads the line that begins with RESULT. `?film=…` plays another one (for looking, on this computer). */

const all = films as unknown as Record<string, Film>, f = all[new URLSearchParams(location.search).get('film') ?? 'drawn'] ?? Object.values(all)[0]
const end = f.in + f.hold, last = total(f) - 1, s = (n: number) => n / f.fps, HOLD = 2.1 * s(f.hold)
interface Part { say: string; want: Want; time: number; room: string; mirror?: boolean; paused?: boolean; still?: boolean; offline?: boolean; /** where she has to be at the end */ ends?: (i: number) => boolean }
const PARTS: Part[] = [
  { say: 'waits', want: 'start', time: 2.5, room: '#4b5b7d', ends: (i) => i === 0 },
  { say: 'in and hold', want: 'in', time: s(f.in) + HOLD, room: '#4b5b7d', ends: (i) => i >= f.in && i < end },
  // the hold was told how long it lasts: she leaves within a moment
  { say: 'out', want: 'out', time: s(f.out) + 1.3, room: '#7a6150', ends: (i) => i === last },
  { say: 'show', want: 'show', time: s(last) - s(f.out) * 0.5, room: '#80495a', ends: (i) => i > end },
  { say: 'turns round', want: 'in', time: 1.2, room: '#80495a', mirror: true, ends: (i) => i < f.in },
  { say: 'and out again', want: 'out', time: s(f.out), room: '#62686e', mirror: true, ends: (i) => i === last },
  { say: 'stands still', want: 'show', time: 1.5, room: '#62686e', paused: true },
  { say: 'no internet', want: 'hold', time: 4, room: '#4b5b7d', offline: true, ends: (i) => i >= f.in && i < end },
  { say: 'reduced motion', want: 'show', time: 1.5, room: '#80495a', still: true },
]
const online = window.fetch

/** what this phone says about its decoders, and what they really give: ten pictures in, how many come out */
async function ways() {
  if (typeof VideoDecoder === 'undefined') return 'missing'
  const t = await loadTape(f), out: string[] = []
  for (const how of ['no-preference', 'prefer-hardware', 'prefer-software'] as const) {
    const c = { codec: t.codec, description: t.description, hardwareAcceleration: how }
    let n = 0, bad = '', said = '?'
    try {
      said = String((await VideoDecoder.isConfigSupported(c)).supported)
      const d = new VideoDecoder({ output: (x) => { n++; x.close() }, error: (e) => { bad = ` ${e}` } })
      d.configure(c)
      for (let i = 0; i < 10; i++) d.decode(new EncodedVideoChunk({ type: t.key[i] ? 'key' : 'delta', timestamp: i, data: t.data.subarray(t.at[i], t.at[i] + t.size[i]) }))
      await new Promise((r) => setTimeout(r, 1500))
      const early = n
      await Promise.race([d.flush().catch(() => {}), new Promise((r) => setTimeout(r, 1500))])
      bad = ` ${early} then ${n}${bad}`
      if (d.state !== 'closed') d.close()
    } catch (e) { bad += ` ${e}` }
    out.push(`${how} ${said}${bad}`)
  }
  // a small film of the plainest kind: does this phone decode anything at all?
  let plain = 0, bad = ''
  try {
    const s = readTape(await (await fetch(import.meta.env.BASE_URL + 'plain.mp4')).arrayBuffer()), d = new VideoDecoder({ output: (x) => { plain++; x.close() }, error: (e) => { bad = ` ${e}` } })
    d.configure({ codec: s.codec, description: s.description })
    for (let i = 0; i < 10; i++) d.decode(new EncodedVideoChunk({ type: s.key[i] ? 'key' : 'delta', timestamp: i, data: s.data.subarray(s.at[i], s.at[i] + s.size[i]) }))
    await new Promise((r) => setTimeout(r, 1500))
    if (d.state !== 'closed') d.close()
  } catch (e) { bad += ` ${e}` }
  return `${t.codec}: ${out.join(' | ')} | plain film ${plain}${bad}`
}

function Test() {
  const [n, setN] = useState(-1), [lines, setLines] = useState<string[]>([]), glow = useRef(0.6), came = useRef<string[]>([]), x = PARTS[Math.max(n, 0)]
  const [chips, setChips] = useState('')
  useEffect(() => { void ways().then(setChips) }, [])
  useEffect(() => { void keepFilms([f]).then(() => setN(0), (e) => setLines([`BAD fetch: ${e}`])) }, [])
  useEffect(() => {
    if (n < 0 || n >= PARTS.length) return
    let raf = 0, before = -1, at = performance.now(), seen = 0, slow = 0, worst = 0, frames = 0, back = 0
    const odd: string[] = [], begun = performance.now(), canvas = () => document.querySelector<HTMLCanvasElement>('[data-film] canvas')
    const look = (now: number) => {
      raf = requestAnimationFrame(look)
      frames++
      glow.current = 0.6 + Math.sin(now / 700) * 0.4
      const i = Number(canvas()?.dataset.src ?? -1)
      if (i < 0 || i === before) return
      if (before >= 0) {
        const right = (i > before && i - before <= Math.max(3, ((now - at) / 1000) * f.fps * 1.6 + 1)) || (before >= end - 3 && before < end && i >= f.in && i < f.in + 3) || (before >= last - 2 && i < 3)
        if (!right) odd.push(`${before}>${i}`)
        if (now - at > 110) slow++
        worst = Math.max(worst, now - at)
      }
      before = i; at = now; seen++
    }
    raf = requestAnimationFrame(look)
    // the app was in the background: that time does not count, but afterwards she has to move again
    const again = () => { if (!document.hidden) { before = -1; back++ } }
    document.addEventListener('visibilitychange', again)
    const t = setTimeout(() => {
      const i = Number(canvas()?.dataset.src ?? -1), took = (performance.now() - begun) / 1000, stands = x.paused || x.still || x.say === 'waits'
      const where = !x.ends || back > 0 || x.ends(i), moves = x.still ? !canvas() && document.querySelectorAll('[data-film] img').length === (f.glow ? 2 : 1) : stands ? seen <= 2 : seen > 15
      const trouble = document.querySelector<HTMLElement>('[data-film]')?.dataset.trouble
      const ok = where && moves && slow <= Math.max(2, seen * 0.05) && odd.length <= 1
      setLines((l) => [...l, `${ok ? 'ok' : 'BAD'} ${x.say}: ${seen} pictures in ${took.toFixed(1)} s, screen ${Math.round(frames / took)}/s, slow ${slow}, worst ${Math.round(worst)} ms, jumps ${odd.join(' ') || 'none'}, ends on ${i}${canvas()?.dataset.over ? ', over a canvas' : ''}${trouble ? `, trouble: ${trouble}` : ''}${back ? ', was in the background' : ''}`])
      if (PARTS[n + 1]?.offline) window.fetch = () => Promise.reject(new Error('no internet')); else window.fetch = online
      setN(n + 1)
    }, x.time * 1000)
    return () => { document.removeEventListener('visibilitychange', again); cancelAnimationFrame(raf); clearTimeout(t) }
  }, [n]) // eslint-disable-line react-hooks/exhaustive-deps
  if (n >= PARTS.length) {
    const good = lines.every((l) => l.startsWith('ok')) && came.current.includes('hold') && came.current.includes('start')
    return <main><p className="big">{`RESULT ${good ? 'good' : 'bad'}`}</p><p>{`arrived: ${came.current.join(' ')}`}</p><p>{`decoder ${chips}`}</p>{lines.map((l) => <p key={l}>{l}</p>)}<button onClick={() => { came.current = []; setLines([]); setN(0) }}>Again</button></main>
  }
  return (
    <main>
      {n >= 0 && <FilmPlayer key={x.offline || x.still ? n : 'one'} film={f} want={x.want} room={x.room} glow={glow} mirror={x.mirror} paused={x.paused} still={x.still ?? false} holdFor={HOLD} label="A drawn figure" onArrive={(w) => came.current.push(w)} />}
      <p className="big">{n < 0 ? 'Fetching' : `Part ${n + 1}: ${x.say}`}</p>
      <p>{`decoder ${chips}, home screen ${(navigator as { standalone?: boolean }).standalone}`}</p>
      {lines.map((l) => <p key={l}>{l}</p>)}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<Test />)
