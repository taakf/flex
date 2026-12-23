import type { ReactNode } from 'react'
import type { Asking } from '@/engine/view'
import { pictureOf } from '@/stage/figure'
import { fit, matOf, put, useGeo, type Geo } from '@/look/geo'
import { Pic } from '@/look/Her'
import { Broken, Line, titleTop } from '@/look/bits'
import { Page } from '@/look/Page'
import { asFirst } from '@/look/hang'

/* The question of the day, right after its exercise; the clock stands. The new picture comes first, because "this" is the new one.
   Two halves, equally quiet: the upper one is yes, the lower one is not yet. */

interface Props { ask: Asking; bed: boolean; onAnswer: (yes: boolean) => void }

export function Ask(props: Props) {
  const g = useGeo(true)
  return g.land ? <Beside g={g} {...props} /> : <Above g={g} {...props} />
}

function Above({ g, ask, bed, onAnswer }: Props & { g: Geo }) {
  const k = g.k, w = g.W - 28, one = ask.ex.id === ask.now.id
  const head = fit(ask.head, { width: g.W - 2 * g.m, size: g.lg, voice: 'cut' })
  const top = titleTop(g) + head.lines.length * head.size * 0.97 + (g.small ? 4 : 10 * k)
  const no = g.sb + (g.small ? 62 : 84 * k), half = one ? g.H - no : (g.H + top) / 2 + (g.small ? 8 : 16 * k)
  const look = fit(ask.text, { width: g.W - 2 * g.m, size: g.sm, lines: 2 })
  const last = half - (g.small ? 12 : 20 * k), yes = last - look.lines.length * look.size * 1.25 - 2
  const next = pictureOf(ask.ex.id, bed), now = pictureOf(ask.now.id, bed), end = yes - g.tx * 1.02
  const p = put(next, { x: 14, w, bottom: end, h: end - top - 6, mirror: asFirst(ask.ex) })
  const low = g.H - g.sb - (g.small ? 18 : 24 * k), under = low - g.tx * 1.02
  const q = put(now, { x: 14, w, bottom: under, h: under - half - 10, max: p.s, mirror: asFirst(ask.now) })
  return (
    <Page g={g} name="ask" floor={half} data-ex={ask.ex.id}>
      <h1 className="cut absolute whitespace-nowrap" style={{ left: g.m, top: titleTop(g), fontSize: head.size, lineHeight: 0.97 }}><Broken lines={head.lines} /></h1>
      <Window from={top} to={half}><Pic p={{ ...p, T: p.T - top + Math.min(0, end - matOf(p)) }} alt={ask.ex.name} /></Window>
      <Line b={yes} size={g.tx} left={g.m}>{ask.yes}</Line>
      <Line b={yes} size={g.sm} right={g.m} quiet>{ask.title}</Line>
      <Line b={yes + look.size * 1.35} size={look.size} left={g.m} lh={1.25} quiet><Broken lines={look.lines} /></Line>
      {!one && <Window from={half} to={g.H}><Pic p={{ ...q, T: q.T - half }} alt={ask.now.name} /></Window>}
      <Line b={low} size={g.tx} left={g.m}>{ask.no}</Line>
      {!one && <Line b={low} size={g.sm} right={g.m} quiet>Now</Line>}
      <button data-do="yes" aria-label={`${ask.yes}. ${ask.text}`} className="absolute inset-x-0 active:bg-ink/5" style={{ top, height: half - top }} onClick={() => onAnswer(true)} />
      <button data-do="no" aria-label={ask.no} className="absolute inset-x-0 active:bg-ink/5" style={{ top: half, height: g.H - half }} onClick={() => onAnswer(false)} />
    </Page>
  )
}

/** A wall is higher than she is: it goes on behind the edge of her half, not over the words of the other one. */
const Window = ({ from, to, children }: { from: number; to: number; children: ReactNode }) => <div className="pointer-events-none absolute inset-x-0 overflow-hidden" style={{ top: from, height: to - from }}>{children}</div>

/** The phone lies on its side: the two halves stand side by side. */
function Beside({ g, ask, bed, onAnswer }: Props & { g: Geo }) {
  const mid = g.W / 2, one = ask.ex.id === ask.now.id, w = mid - g.m - 14, b = g.H - g.sb - 12
  const head = fit(ask.head, { width: w, size: g.lg, lines: 1, voice: 'cut' }), look = fit(ask.text, { width: w, size: g.sm, lines: 2 })
  const yes = b - look.lines.length * look.size * 1.25 - 2, top = titleTop(g) + head.size * 0.97 + 10 * g.k, end = yes - g.tx * 1.02
  const p = put(pictureOf(ask.ex.id, bed), { x: g.m, w, bottom: end, h: end - top, mirror: asFirst(ask.ex) })
  const q = put(pictureOf(ask.now.id, bed), { x: mid + 14, w: g.W - mid - 14 - g.sr, bottom: end, h: end - top, max: p.s, mirror: asFirst(ask.now) })
  return (
    <Page g={g} name="ask" data-ex={ask.ex.id}>
      <i className="absolute inset-y-0 right-0 bg-field" style={{ left: mid }} />
      <h1 className="cut absolute whitespace-nowrap" style={{ left: g.m, top: titleTop(g), fontSize: head.size, lineHeight: 0.97 }}><Broken lines={head.lines} /></h1>
      <Pic p={p} alt={ask.ex.name} />
      <Line b={yes} size={g.tx} left={g.m}>{ask.yes}</Line>
      <Line b={yes} size={g.sm} right={g.W - mid + 14} quiet>{ask.title}</Line>
      <Line b={yes + look.size * 1.35} size={look.size} left={g.m} lh={1.25} quiet><Broken lines={look.lines} /></Line>
      {!one && <Pic p={q} alt={ask.now.name} />}
      <Line b={yes} size={g.tx} left={mid + 20}>{ask.no}</Line>
      {!one && <Line b={yes} size={g.sm} right={g.sr} quiet>Now</Line>}
      <button data-do="yes" aria-label={`${ask.yes}. ${ask.text}`} className="absolute inset-y-0 left-0 active:bg-ink/5" style={{ width: mid }} onClick={() => onAnswer(true)} />
      <button data-do="no" aria-label={ask.no} className="absolute inset-y-0 right-0 active:bg-ink/5" style={{ left: mid }} onClick={() => onAnswer(false)} />
    </Page>
  )
}
