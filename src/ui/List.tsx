import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useSize } from './size'
import { LINE, lowOf } from './Tabs'

/** Where one was in each list: it is there again when one comes back. */
const places: Record<string, number> = {}

/** A page that is a list of pictures: it lies below the room, and its pictures can grow out of it. */
export function List({ name, cover, children }: { name: string; /** nothing is seen behind the clock of the phone */ cover?: boolean; children: ReactNode }) {
  const s = useSize(), box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { box.current!.scrollTop = places[name] ?? 0 }, [name])
  return (
    <div className="absolute inset-0 bg-bg" data-page={name}>
      <div ref={box} className="scroll" onScroll={(e) => { places[name] = e.currentTarget.scrollTop }}>
        <div className="relative" style={{ paddingBottom: lowOf(s.sb) + LINE + 40 }}>{children}</div>
      </div>
      {cover && <i className="absolute inset-x-0 top-0 bg-bg" style={{ height: s.st }} />}
      <i className="shade-low" style={{ height: lowOf(s.sb) + LINE + 60 }} />
    </div>
  )
}
