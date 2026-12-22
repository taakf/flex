import { motion } from 'motion/react'
import { Ellipsis, Share, SquarePlus } from 'lucide-react'
import { Title } from '@/components/Title'

const steps = [
  { icon: Ellipsis, then: Share, text: 'Tap Share' },
  { icon: SquarePlus, text: 'Add to Home Screen', hint: 'Not there? Tap More, bottom right.' },
  { text: 'Tap Add' },
]

/** In Safari on the iPhone: Flex lives on the home screen, where it works offline and keeps its data. */
export function Install({ onHere }: { onHere: () => void }) {
  return (
    <motion.div className="px-safe absolute inset-0 flex flex-col side:grid side:grid-cols-2 side:grid-rows-1 side:gap-x-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      {/* the picture gives way on a small phone, the steps never do */}
      <div className="pt-safe flex min-h-0 flex-1 items-center justify-center">
        <img src={`${import.meta.env.BASE_URL}icon-512.png`} alt="" className="max-h-full min-h-0 w-full max-w-[min(70vw,34vh)] object-contain" />
      </div>
      <div className="side:min-h-0 side:overflow-y-auto side:pt-4">
      <Title>Put Flex on your home screen</Title>
      <ol className="mt-[min(1.75rem,3vh)] space-y-[min(1rem,1.8vh)]">
        {steps.map((s, i) => (
          <li key={s.text} className="flex items-center gap-4 text-xl font-medium">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-lamp-2">{i + 1}</span>
            <span className="flex-1">{s.text}{s.hint && <span className="block text-[1.0625rem] leading-snug font-normal text-ash">{s.hint}</span>}</span>
            {s.icon && <s.icon size={26} className="text-ash" />}
            {s.then && <s.then size={26} className="text-ash" />}
          </li>
        ))}
      </ol>
      <p className="mt-[min(1.5rem,2.5vh)] text-[1.0625rem] text-ash">Then open it from there.</p>
      <div className="pb-safe pt-[max(0.25rem,8vh-3rem)]">
        <button className="press h-12 w-full text-[1.0625rem] font-medium text-ash" onClick={onHere}>Use it here instead</button>
      </div>
      </div>
    </motion.div>
  )
}