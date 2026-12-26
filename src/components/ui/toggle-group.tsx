import { Toggle as TogglePrimitive } from '@base-ui/react/toggle'
import { ToggleGroup as ToggleGroupPrimitive } from '@base-ui/react/toggle-group'
import { cn } from 'cn'

/* A choice is a row of words: the chosen ones carry a tick, the others are quiet. */

function ToggleGroup({ className, ...props }: ToggleGroupPrimitive.Props) {
  return <ToggleGroupPrimitive data-slot="toggle-group" className={cn('flex data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-start', className)} {...props} />
}

function ToggleGroupItem({ className, children, ...props }: TogglePrimitive.Props) {
  return (
    <TogglePrimitive
      data-slot="toggle-group-item"
      className={cn('group/word press inline-block min-w-11 text-left leading-[44px] whitespace-nowrap text-quiet data-pressed:text-ink', className)}
      {...props}
    >
      <span className="flex items-center gap-2.5">{children}</span>
    </TogglePrimitive>
  )
}

export { ToggleGroup, ToggleGroupItem }
