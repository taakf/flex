import { Drawer, DrawerContent, DrawerTitle } from '@/components/ui/drawer'

/** Shown before the first session only. */
export function Intro({ open, onOpenChange, onGo }: { open: boolean; onOpenChange: (o: boolean) => void; onGo: () => void }) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <div className="px-6 pt-8" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 24px)' }}>
          <DrawerTitle className="sr-only">Before you start</DrawerTitle>
          <ul className="space-y-4 text-[1.75rem] leading-tight font-semibold text-balance">
            <li>A strong pull is right. Pinching or tingling is not.</li>
            <li>Breathe out, sink a little.</li>
            <li>The picture is the goal, not today.</li>
            <li>Keep a pillow for your knees.</li>
          </ul>
          <button className="press mt-9 h-16 w-full rounded-full bg-ivory text-xl font-semibold text-night" onClick={onGo}>Start</button>
        </div>
      </DrawerContent>
    </Drawer>
  )
}