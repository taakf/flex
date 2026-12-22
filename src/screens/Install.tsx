import { motion } from 'motion/react'
import { Ellipsis, Share, SquarePlus } from 'lucide-react'
import { Title } from '@/components/Title'

const steps = [
  { icon: Ellipsis, then: Share, text: 'Tap Share' },
  { icon: SquarePlus, text: 'Add to Home Screen' },
  { text: 'Tap Add' },
]

/** In Safari on the iPhone: Flex lives on the home screen, where it works offline and keeps its data. */
export function Install({ onHere }: { onHere: () => void }) {
  return (
    <motion.div className="absolute inset-0 flex flex-col px-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <img src={`${import.meta.env.BASE_URL}icon-512.png`} alt="" className="pt-safe mx-auto mt-6 w-full max-w-[min(70vw,34vh)] object-contain" />
      <Title>Put Flex on your home screen</Title>
      <ol className="mt-7 space-y-4">
        {steps.map((s, i) => (
          <li key={s.text} className="flex items-center gap-4 text-xl font-medium">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-lamp-2">{i + 1}</span>
            <span className="flex-1">{s.text}</span>
            {s.icon && <s.icon size={26} className="text-ash" />}
            {s.then && <s.then size={26} className="text-ash" />}
          </li>
        ))}
      </ol>
      <p className="mt-6 text-[1.0625rem] text-ash">Then open it from there.</p>
      <div className="pb-safe mt-auto pt-3">
        <button className="press h-12 w-full text-[1.0625rem] font-medium text-ash" onClick={onHere}>Use it here instead</button>
      </div>
    </motion.div>
  )
}