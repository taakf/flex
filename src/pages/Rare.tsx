import { Ellipsis, Share, SquarePlus } from 'lucide-react'
import { Main, Round, Word } from '@/ui/bits'
import { Back } from '@/ui/icons'
import { Low } from '@/ui/Question'
import { useScene } from '@/ui/Room'
import { useSize } from '@/ui/size'
import { cn } from 'cn'

/* The two pages that are seen only once: put it on the home screen, and before the very first session. */

export function Install({ onHere }: { onHere: () => void }) {
  const steps = [{ text: 'Tap Share', signs: [Ellipsis, Share] }, { text: 'Tap Add to Home Screen', hint: 'Not there? Tap More first.', signs: [SquarePlus] }, { text: 'Tap Add, then open Flex from there', signs: [] }]
  useScene({ id: 'split', high: true })
  return (
    <div className="absolute inset-0" data-screen="install">
      <Low>
        <h1 className="t34">Put Flex on your home screen</h1>
        <ol className="mt-5">
          {steps.map((x, i) => (
            <li key={x.text} className="flex min-h-13 items-center gap-4 py-2">
              <em className="tn w-4 flex-none text-[22px] font-light text-ink2 not-italic">{i + 1}</em>
              <span className="flex-1 font-semibold">{x.text}{x.hint && <span className="s13 block font-normal text-ink2">{x.hint}</span>}</span>
              <span className="flex gap-3">{x.signs.map((I, j) => <I key={j} size={24} strokeWidth={1.7} />)}</span>
            </li>
          ))}
        </ol>
        <Word data-do="here" className="mt-2 text-ink2" onClick={onHere}>Use it here instead</Word>
      </Low>
    </div>
  )
}

/** Before the very first session: what the light means, when to stop, and whether the phone should speak. The answer starts it. */
export function Intro({ onStart, onBack }: { onStart: (speak: boolean) => void; onBack: () => void }) {
  const s = useSize()
  useScene({ id: 'lungereach', lit: 1, high: true })
  return (
    <div className="absolute inset-0" data-screen="intro">
      <Round label="Back" data-do="close" className="absolute" style={{ left: Math.max(s.sl, 20), top: s.st + 1 }} onClick={onBack}><Back /></Round>
      <Low>
        <h1 className={s.land ? 't28' : 't34'}>The light shows where it should pull</h1>
        <p className={cn('text-ink2', s.land ? 'mt-2' : 'mt-3')}>Medium strong is enough.</p>
        <p className={cn('t22', s.land ? 'mt-3' : 'mt-5')}>Pinching or tingling: stop.</p>
        <Main data-do="speak" className={s.land ? 'mt-5' : 'mt-7'} onClick={() => onStart(true)}>Start with voice</Main>
        <Main quiet data-do="silent" className="mt-[10px]" onClick={() => onStart(false)}>Start silent</Main>
      </Low>
    </div>
  )
}
