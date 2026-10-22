"use client"

import * as React from "react"
import { Select as SelectPrimitive } from "@base-ui/react/select"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

// Supply labels before the popup mounts, so saved IDs never appear as labels.
function collectItems(children: React.ReactNode): { value: string; label: React.ReactNode }[] {
  return React.Children.toArray(children).flatMap(child => {
    if (!React.isValidElement<{ value?: string; children?: React.ReactNode }>(child)) return []
    if (child.type === SelectItem) return [{ value: child.props.value!, label: child.props.children }]
    return collectItems(child.props.children)
  })
}

export function Select({ value, onValueChange, children }: {
  value: string
  onValueChange: (value: string) => void
  children: React.ReactNode
}) {
  return <SelectPrimitive.Root value={value || null} items={collectItems(children)}
    onValueChange={next => { if (next !== null) onValueChange(next) }}>
    {children}
  </SelectPrimitive.Root>
}

export function SelectTrigger({ children, className, ...props }: React.ComponentProps<"button">) {
  return <SelectPrimitive.Trigger {...props} className={cn(
    "inline-flex min-h-11 h-11 w-full items-center justify-between gap-2 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus:outline-none focus:ring-1 focus:ring-ring", className)}>
    {children}<SelectPrimitive.Icon><ChevronDown className="size-4 opacity-50" /></SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
}

export function SelectValue({ placeholder }: { placeholder?: string }) {
  return <SelectPrimitive.Value placeholder={placeholder} />
}

export function SelectContent({ children, className }: { children: React.ReactNode; className?: string }) {
  return <SelectPrimitive.Portal><SelectPrimitive.Positioner className="z-50" sideOffset={4} alignItemWithTrigger={false}>
    <SelectPrimitive.Popup className={cn("max-h-[var(--available-height)] min-w-[var(--anchor-width)] overflow-y-auto rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md", className)}>
      {children}
    </SelectPrimitive.Popup>
  </SelectPrimitive.Positioner></SelectPrimitive.Portal>
}

export function SelectGroup({ children }: { children: React.ReactNode }) {
  return <SelectPrimitive.Group>{children}</SelectPrimitive.Group>
}

export function SelectItem({ value, children }: { value: string; children: React.ReactNode }) {
  return <SelectPrimitive.Item value={value} className="relative flex min-h-11 w-full cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors data-highlighted:bg-accent data-highlighted:text-accent-foreground data-selected:font-semibold">
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
}
