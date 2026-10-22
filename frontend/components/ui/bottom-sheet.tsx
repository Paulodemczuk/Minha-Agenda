"use client"

import * as React from "react"
import { Drawer } from "@base-ui/react/drawer"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"

type BottomSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: React.ReactNode
  dismissible?: boolean
  id?: string
  className?: string
}

export function BottomSheet({ open, onOpenChange, title, description, children, dismissible = true, id, className }: BottomSheetProps) {
  const titleRef = React.useRef<HTMLHeadingElement>(null)
  const [viewport, setViewport] = React.useState<{ height: number; top: number } | null>(null)
  React.useEffect(() => {
    const visual = window.visualViewport
    if (!open || !visual) return
    const update = () => {
      // Pinch zoom must retain the browser's own panning behavior.
      if (visual.scale === 1) setViewport({ height: visual.height, top: visual.offsetTop })
    }
    update()
    visual.addEventListener("resize", update)
    visual.addEventListener("scroll", update)
    return () => {
      visual.removeEventListener("resize", update)
      visual.removeEventListener("scroll", update)
    }
  }, [open])
  return (
    <Drawer.Root open={open} swipeDirection="down" onOpenChange={(next, details) => {
      if (!next && !dismissible) { details.cancel(); return }
      onOpenChange(next)
    }}>
      <Drawer.Portal>
        <Drawer.Backdrop className="sheet-backdrop fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
        <Drawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center" style={viewport ? { height: viewport.height, top: viewport.top, bottom: "auto" } : undefined}>
          <Drawer.Popup id={id} initialFocus={titleRef}
            className={cn("sheet-popup relative flex max-h-[calc(100%-env(safe-area-inset-top,0px)-0.75rem)] w-full max-w-lg flex-col rounded-t-3xl border border-border/40 bg-card text-card-foreground shadow-xl outline-none", className)}>
            <div className="flex h-6 shrink-0 items-center justify-center" aria-hidden="true">
              <span className="h-1 w-9 rounded-full bg-muted-foreground/40" />
            </div>
            <div className="flex shrink-0 items-start gap-3 px-5 pb-4">
              <div className="min-w-0 flex-1">
                <Drawer.Title ref={titleRef} tabIndex={-1} className="text-lg font-semibold tracking-tight outline-none">{title}</Drawer.Title>
                {description && <Drawer.Description className="mt-1 text-sm text-muted-foreground">{description}</Drawer.Description>}
              </div>
              <Drawer.Close disabled={!dismissible} aria-label="Fechar painel"
                className="shell-touch flex size-11 shrink-0 items-center justify-center rounded-full bg-muted/50 text-muted-foreground active:scale-[0.97] active:opacity-90 transition-transform duration-150 ease-out focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40">
                <X className="size-5" aria-hidden="true" />
              </Drawer.Close>
            </div>
            <Drawer.Content className="sheet-content min-h-0 overflow-y-auto overscroll-contain px-5">{children}</Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
