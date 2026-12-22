import { motion } from 'motion/react'
import { useId } from 'react'

/** Two or three choices next to each other, one of them on. */
export function Segmented<T extends string>({ value, options, onChange, label, inSheet }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string; inSheet?: boolean }) {
  const id = useId()
  return (
    <div role="radiogroup" aria-label={label} className={`flex rounded-full p-1 ${inSheet ? 'bg-night/70' : 'bg-lamp'}`}>
      {options.map(([v, text]) => (
        <button key={v} role="radio" aria-checked={v === value} onClick={() => onChange(v)}
          className={`press relative h-11 flex-1 px-4 text-[1.0625rem] font-medium whitespace-nowrap transition-colors duration-200 ${v === value ? 'text-ivory' : 'text-ash'}`}>
          {v === value && <motion.span layoutId={id} className="absolute inset-0 rounded-full bg-lamp-2" transition={{ type: 'spring', bounce: 0, duration: 0.3 }} />}
          <span className="relative">{text}</span>
        </button>
      ))}
    </div>
  )
}