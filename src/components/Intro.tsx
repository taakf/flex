import { Phrases } from '@/components/Phrases'
import { Drawer, DrawerContent, DrawerTitle } from '@/components/ui/drawer'

const LINES = ['A strong pull is right.', 'Pinching or tingling: stop.', 'Breathe out, sink a little.', 'Not as deep as the picture? That is fine.', 'Have a pillow ready.']

/** Shown before the first session only. */
export function Intro({ open, onOpenChange, onGo }: { open: boolean; onOpenChange: (o: boolean) => void; onGo: () => void }) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <div className="min-h-0 overflow-y-auto px-6 pt-8 side:pt-6" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 24px)' }}>
          <DrawerTitle className="sr-only">Before you start</DrawerTitle>
          <ul className="space-y-4 text-2xl leading-tight font-semibold side:space-y-2.5 side:text-xl">
            {LINES.map((l) => <li key={l}><Phrases text={l} /></li>)}
          </ul>
          <button className="press mt-9 h-16 w-full rounded-full side:mt-5 side:h-14 bg-ivory text-xl font-semibold text-night" onClick={onGo}>Start</button>
        </div>
      </DrawerContent>
    </Drawer>
  )
}