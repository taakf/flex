import { cn } from 'cn'
import { Ellipsis, Share, SquarePlus } from 'lucide-react'
import { Main, Round, Word } from '@/ui/bits'
import { Back } from '@/ui/icons'
import { Awake, Low, Top } from '@/ui/Question'
import { useScene } from '@/ui/Room'
import { LIGHT } from '@/ui/photos'
import { useSize } from '@/ui/size'

/* The two pages that are seen only once: put it on the home screen, and before the very first session. */

export function Install({ onHere }: { onHere: () => void }) {
  const s = useSize(), flat = s.H < 400, steps = [{ text: 'Tap Share', signs: [Ellipsis, Share] }, { text: 'Tap Add to Home Screen', hint: 'Not there? Tap More first.', signs: [SquarePlus] }, { text: 'Tap Add, then open Flex from there', signs: [] }]
  useScene({ id: 'split', high: true })
  return (
    <div className="absolute inset-0" data-screen="install">
      <Low>
        <h1 className={flat ? 't22' : 't34'}>Put Flex on your home screen</h1>
        <ol className={flat ? 'mt-2' : 'mt-5'}>
          {steps.map((x, i) => (
            <li key={x.text} className={cn('flex items-center gap-4', flat ? 'min-h-10 py-1' : 'min-h-13 py-2')}>
              <em className="tn w-4 flex-none text-[22px] font-light text-ink2 not-italic">{i + 1}</em>
              <span className="flex-1 font-semibold">{x.text}{x.hint && <span className="s13 block font-normal text-ink2">{x.hint}</span>}</span>
              <span className="flex gap-3">{x.signs.map((I, j) => <I key={j} size={24} strokeWidth={1.7} />)}</span>
            </li>
          ))}
        </ol>
        <Word data-do="here" className="mt-2 text-ink2" onClick={onHere}>Use it here instead</Word>
        <p className="s13 text-ink2">What you train in Safari stays in Safari.</p>
      </Low>
    </div>
  )
}

/** Before the very first session: what the light means, when to stop, and whether the phone should speak. The answer starts it. */
export function Intro({ onStart, onBack }: { onStart: (speak: boolean) => void; onBack: () => void }) {
  const s = useSize(), tiny = !s.land && (s.W < 350 || s.H < 600), small = tiny || (s.land ? s.W < 700 : s.H < 700)
  // the first stretch there is: nothing lies in front of the light, and with it the session begins
  useScene({ id: LIGHT, lit: 1, high: true, poster: true, ring: 0 })
  return (
    <div className="absolute inset-0" data-screen="intro">
      <Round label="Back" data-do="close" className="absolute" style={{ left: s.bx + 24, top: s.st + 1 }} onClick={onBack}><Back /></Round>
      <Top bar>
        <h1 className={s.land || tiny ? 't28' : 't34'} style={tiny ? { fontSize: 24, lineHeight: '28px' } : undefined}>The light shows where to feel it</h1>
        <p className={cn(small ? 'mt-1 font-medium' : 't22 mt-2')}>A medium pull is enough.<br />Sharp pain or tingling? Stop.{(s.land || s.H >= 600) && <><br /><span className="text-ink2">Tap anywhere to pause.</span></>}</p>
      </Top>
      <Awake time={0.9}><Low>
        <Main data-do="speak" onClick={() => onStart(true)}>Start with voice</Main>
        <Main quiet data-do="silent" className="mt-[10px]" onClick={() => onStart(false)}>Start with sounds only</Main>
      </Low></Awake>
    </div>
  )
}
