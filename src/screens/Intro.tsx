import { fit, on, put, useGeo } from '@/look/geo'
import { Broken, Line, titleTop, Word } from '@/look/bits'
import { Page } from '@/look/Page'
import { Thread } from '@/look/Tie'

/* Once, before the very first session: what the orange means, when to stop, and whether the phone should speak. The answer starts the session. */

/** The orange muscle on this picture. */
const ID = 'splitfloor', PULL = [0.485, 0.49] as const

export function Intro({ onStart, onBack }: { onStart: (speak: boolean) => void; onBack: () => void }) {
  const g = useGeo(), k = g.k
  const head = fit('Orange is where it should pull.', { width: g.W - 2 * g.m, size: g.lg, voice: 'cut' }), top = titleTop(g), foot = top + head.lines.length * head.size * 0.97
  const field = g.H - g.sb - (g.small ? 92 : 116 * k), ask = field - (g.small ? 18 : 26 * k), facts = [fit('Pinching or tingling: stop.', { width: g.W - 2 * g.m, size: g.how, lines: 1 }), fit('Less deep is fine.', { width: g.W - 2 * g.m, size: g.how, lines: 1 })]
  const b = ask - g.md * 0.8 - (g.small ? 26 : 44 * k), mat = b - 2 * g.how * 1.2 - (g.small ? 6 : 16 * k)
  const p = put(ID, { x: 14, w: g.W - 28, bottom: mat - Math.max(0, (mat - foot - 250 * k) * 0.35), h: mat - foot - 10 * k, of: 'end' }), [x, y] = on(p, PULL)
  const half = (g.H - field - g.sb * 0.72) / 2 + g.lg * 0.35
  return (
    <Page g={g} name="intro" floor={p.T + (mat - p.T) - 42 * k} field={field} hero={p}>
      <h1 className="cut absolute whitespace-nowrap" style={{ left: g.m, top, fontSize: head.size, lineHeight: 0.97 }}><Broken lines={head.lines} /></h1>
      <svg className="pointer-events-none absolute inset-0 overflow-visible" width={g.W} height={g.H} aria-hidden><Thread d={`M${x} ${y}V${foot + 4 * k}`} /></svg>
      <Line b={b - g.how * 1.2} size={Math.min(...facts.map((f) => f.size))} left={g.m}>{facts[0].lines[0]}</Line>
      <Line b={b} size={Math.min(...facts.map((f) => f.size))} left={g.m}>{facts[1].lines[0]}</Line>
      <Line b={ask} size={g.md} left={g.m} voice="cut" lh={1}>Shall I speak?</Line>
      <div className="absolute" style={{ right: g.m, top: ask - g.sm * 0.34 - 22, fontSize: g.sm }}><Word quiet data-do="close" onClick={onBack}>Back</Word></div>
      {([['speak', 'Yes', true], ['silent', 'No', false]] as const).map(([name, t, yes], i) => (
        <button key={name} data-do={name} className="press absolute bottom-0" style={{ top: field, left: i ? g.W / 2 : 0, width: g.W / 2 }} onClick={() => onStart(yes)}>
          <Line as="span" b={half} size={g.lg} left={i ? 14 * k : g.m} lh={1} voice="cut">{t}</Line>
        </button>
      ))}
    </Page>
  )
}
