/** Big seconds. Every digit has its own fixed place, so nothing jumps, and the numbers grow wider as the hold goes on. */
export function Digits({ value, wide }: { value: number; wide: number }) {
  const w = Math.min(Math.max(wide, 0), 1)
  return (
    <span aria-hidden style={{ fontStretch: `${Math.round(76 + 48 * w)}%`, transition: 'font-stretch 1s linear' }}>
      {[...String(value)].map((d, i, all) => (
        <span key={all.length - i} className="inline-block text-center" style={{ width: `${0.462 + 0.301 * w}em`, transition: 'width 1s linear' }}>{d}</span>
      ))}
    </span>
  )
}