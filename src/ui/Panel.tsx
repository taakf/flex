import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { Round } from './bits'
import { Close } from './icons'
import { useSize } from './size'

/* What comes up from the lower edge: as high as what is in it, down with a finger, and it is gone. */

export function Panel({ name, title, about, open, onOpen, onClosed, tall, children }: { name: string; title: ReactNode; /** said to whoever does not see it */ about: string; open: boolean; onOpen: (yes: boolean) => void; /** it is gone completely */ onClosed?: () => void; /** as high as the page */ tall?: boolean; children: ReactNode }) {
  const s = useSize(), box = useRef<HTMLDivElement>(null), [inner, setInner] = useState<HTMLDivElement | null>(null), [high, setHigh] = useState<number>(), most = s.H - s.st - 12
  // it grows with what is in it: a height that is a number can move
  useLayoutEffect(() => { if (!inner || tall) return; const see = () => setHigh(Math.min(box.current!.offsetTop + inner.offsetHeight + Math.max(s.sb, 20), most)); see(); const o = new ResizeObserver(see); o.observe(inner); return () => o.disconnect() }, [inner, tall, s, most])
  return (
    <Drawer open={open} onOpenChange={onOpen} onOpenChangeComplete={(yes) => { if (!yes) onClosed?.() }}>
      <DrawerContent data-page={name} className="sheet [--drawer-content-max-height:none]! border-0! after:hidden" style={{ maxHeight: most, height: tall ? most : high, ...(s.land ? { left: '50%', right: 'auto', width: 440, marginLeft: -220 } : {}) }}>
        <i aria-hidden className="handle" />
        <div className="flex flex-none items-center justify-between gap-3 pt-2 pr-3 pb-1 pl-5"><DrawerTitle render={<h2 />} className="min-w-0"><span className="t-title block">{title}</span></DrawerTitle><Round label="Close" data-do="shut" onClick={() => onOpen(false)}><Close /></Round></div>
        <DrawerDescription className="sr-only">{about}</DrawerDescription>
        <div ref={box} className="slide-y min-h-0 flex-1 px-5 pt-1" style={{ paddingBottom: Math.max(s.sb, 20) }}><div ref={setInner}>{children}</div></div>
      </DrawerContent>
    </Drawer>
  )
}
