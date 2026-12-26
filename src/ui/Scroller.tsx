import type { ReactNode } from 'react'
import { cn } from 'cn'
import { useSize } from './size'

/** A page to scroll with her at its head: upright she scrolls away with it, on its side she stays beside the words. */
export function Scroller({ her, top, under, children, className, low = 124 }: { her?: ReactNode; /** stays in its place above everything */ top?: ReactNode; /** a button lies over its upper left corner */ under?: boolean; children: ReactNode; className?: string; /** room for what lies over the end of it */ low?: number }) {
  const s = useSize()
  if (s.land && her) return (
    <>
      {her}
      <div className={cn('scroll', className)} style={{ left: s.sl, right: s.W - s.fx - 24, paddingTop: s.st + (under ? 56 : 8), paddingBottom: s.sb + low - 20 }}>{top && <div className="-mx-5 mb-2">{top}</div>}<div className="px-1">{children}</div></div>
    </>
  )
  return (
    <div className={cn('scroll', className)}>
      <div className="relative" style={{ paddingTop: her ? s.H * 0.492 + 17 : s.st + 7, paddingBottom: s.sb + low }}>
        {her}
        {top && <div className="absolute inset-x-0" style={{ top: s.st + 3 }}>{top}</div>}
        <div className="relative" style={{ paddingLeft: Math.max(s.sl, 24), paddingRight: Math.max(s.sr, 24) }}>{children}</div>
      </div>
    </div>
  )
}
