import * as React from "react"
import { cn } from "@/lib/utils"

export function TooltipProvider({ children }: { children: React.ReactNode; delayDuration?: number; delay?: number }) {
  return <>{children}</>
}

export function Tooltip({ children }: { children: React.ReactNode }) {
  return <div className="relative group/tooltip inline-block">{children}</div>
}

export function TooltipTrigger({ children, asChild, className }: { children: React.ReactNode; asChild?: boolean; className?: string; render?: React.ReactNode }) {
  return <div className={cn("inline-block", className)}>{children}</div>
}

export function TooltipContent({ children, className, side }: { children: React.ReactNode; className?: string; side?: "top" | "bottom" | "left" | "right" }) {
  return (
    <div
      className={cn(
        "absolute z-50 pointer-events-none hidden group-hover/tooltip:block rounded-md border border-border bg-popover px-3 py-1.5 text-xs text-popover-foreground shadow-md whitespace-normal max-w-xs transition-opacity duration-150",
        side === "left" ? "right-full top-1/2 -translate-y-1/2 mr-2" : "bottom-full left-1/2 -translate-x-1/2 mb-2",
        className
      )}
    >
      {children}
    </div>
  )
}
