import { Ellipsis, Share, SquarePlus } from 'lucide-react'
import { fit, put, useGeo } from '@/look/geo'
import { Broken, Door, titleTop } from '@/look/bits'
import { Page } from '@/look/Page'

const STEPS = [
  { icons: [Ellipsis, Share], text: 'Tap Share' },
  { icons: [SquarePlus], text: 'Add to Home Screen', hint: 'Not there? Tap More, bottom right.' },
  { icons: [], text: 'Tap Add' },
]

/** In Safari on the iPhone: Flex lives on the home screen, where it works offline and keeps its data. */
export function Install({ onHere }: { onHere: () => void }) {
  const g = useGeo(), k = g.k, head = fit('Put Flex on your home screen', { width: g.W - 2 * g.m, size: g.lg, voice: 'cut' }), foot = titleTop(g) + head.lines.length * head.size * 0.97
  const row = g.small ? 50 : 58 * k, list = 3 * row + 26 + g.tx * 1.4 + 26 * k, top = g.H - g.low - list, h = top - foot - (g.small ? 10 : 34 * k)
  return (
    <Page g={g} name="install" floor={top - (g.small ? 10 : 22 * k) - 42 * k} hero={h > 70 ? put('splitfloor', { x: 14, w: g.W - 28, bottom: top - (g.small ? 10 : 22 * k), h, of: 'end' }) : undefined}>
      <h1 className="cut absolute whitespace-nowrap" style={{ left: g.m, top: titleTop(g), fontSize: head.size, lineHeight: 0.97 }}><Broken lines={head.lines} /></h1>
      <ol className="absolute" style={{ left: g.m, right: g.m, top, fontSize: g.tx, lineHeight: 1.2 }}>
        {STEPS.map((s, i) => (
          <li key={s.text} className="flex items-baseline" style={{ minHeight: row }}>
            <span className="cut shrink-0" style={{ width: 34 * k }}>{i + 1}</span>
            <span className="min-w-0 flex-1">{s.text}{s.hint && <span className="block text-quiet" style={{ fontSize: g.sm }}>{s.hint}</span>}</span>
            <span className="flex shrink-0 self-start text-ink" style={{ gap: 12 * k }}>{s.icons.map((I, j) => <I key={j} size={g.tx * 1.1} strokeWidth={1.6} />)}</span>
          </li>
        ))}
        <li className="list-none text-quiet" style={{ paddingLeft: 34 * k, marginTop: 8 }}>Then open it from there.</li>
      </ol>
      <Door g={g} label="Use it here instead" quiet name="here" onClick={onHere} />
    </Page>
  )
}
