import { cn } from 'cn'
import { Ellipsis, Share, SquarePlus } from 'lucide-react'
import { Main, Pic, Word } from '@/ui/bits'
import { Page } from '@/ui/Page'
import { LIGHT } from '@/ui/photos'
import { Awake } from '@/ui/Question'
import { Stage } from '@/ui/Stage'
import { useSize } from '@/ui/size'

/* The two pages that are seen only once: put it on the home screen, and before the very first session. */

const STEPS = [{ text: 'Tap Share', signs: [Ellipsis, Share] }, { text: 'Tap Add to Home Screen', hint: 'Not there? Tap More first.', signs: [SquarePlus] }, { text: 'Tap Add, then open Flex from there', signs: [] }]
export function Install({ onHere }: { onHere: () => void }) {
  const s = useSize()
  return (
    <Page name="Put Flex on your home screen" place="install" wide={s.land} left={<p className="wordmark flex-1">flex.</p>}>
      <div data-screen="install" className={s.land ? 'grid grid-cols-2 items-start gap-x-8' : ''}>
        <Pic id="split" large eager className="h-[230px] rounded-[24px]!" />
        <div>
          <h1 className={cn('t-display', !s.land && 'mt-6')}>Put Flex on your home screen</h1>
          <ol className="set mt-3">{STEPS.map((x, i) => <li key={x.text} className="gap-4!"><span aria-hidden className="tn grid size-7 flex-none place-items-center rounded-full bg-accent text-[14px] font-semibold text-on-accent">{i + 1}</span><span className="t-strong flex-1">{x.text}{x.hint && <span className="t-label block text-muted">{x.hint}</span>}</span><span className="flex gap-3">{x.signs.map((I, j) => <I key={j} size={24} strokeWidth={1.75} />)}</span></li>)}</ol>
          <Word data-do="here" className="mt-3" onClick={onHere}>Use it here instead</Word>
          <p className="t-label text-muted">What you train in Safari stays in Safari.</p>
        </div>
      </div>
    </Page>
  )
}

/** Before the very first session: what the colour means, when to stop, and whether the phone should speak. The answer starts it. */
export function Intro({ onStart, onBack }: { onStart: (speak: boolean) => void; onBack: () => void }) {
  const s = useSize()
  return (
    <Page name="Before you start" place="intro" onBack={onBack} wide={s.land} foot={<Awake time={0.7} flow><div className={cn('grid gap-2', s.land && 'grid-cols-2')}><Main data-do="speak" onClick={() => onStart(true)}>Start with voice</Main><Main quiet data-do="silent" onClick={() => onStart(false)}>Start with sounds only</Main></div></Awake>}>
      <div data-screen="intro" className={s.land ? 'grid grid-cols-2 items-start gap-x-8' : 'pb-16'}>
        <div className="relative overflow-hidden rounded-[24px] bg-tint" style={{ height: s.land ? Math.max(s.H - 170, 150) : Math.min(s.H * (s.H < 740 ? 0.29 : 0.38), 330) }}><Stage scene={{ id: LIGHT, lit: 1 }} /></div>
        <div>
          <h1 className={cn('t-display', !s.land && 'mt-5')}>The colour shows where to feel it.</h1>
          <p className="t-section mt-3 font-medium!">A medium pull is enough.<br />Sharp pain or tingling? Stop.</p>
          <p className="mt-2 text-muted">Tap her to pause.</p>
        </div>
      </div>
    </Page>
  )
}
