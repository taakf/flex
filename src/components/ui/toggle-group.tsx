import { Toggle as TogglePrimitive } from '@base-ui/react/toggle'
import { ToggleGroup as ToggleGroupPrimitive } from '@base-ui/react/toggle-group'
import { cn } from 'cn'

/* A choice is a row of words: the chosen one stands on a line, the others are quiet. */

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
      <span className="relative inline-block group-data-pressed/word:after:absolute group-data-pressed/word:after:inset-x-0 group-data-pressed/word:after:top-[calc(24.5px+.6em)] group-data-pressed/word:after:h-[1.5px] group-data-pressed/word:after:bg-current">{children}</span>
    </TogglePrimitive>
  )
}

export { ToggleGroup, ToggleGroupItem }
