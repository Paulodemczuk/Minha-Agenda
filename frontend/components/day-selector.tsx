"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { getTodayLocalDateString } from "@/lib/tasks"

export function DaySelector({ selectedDate, onSelectDate, onResetToday }: {
  selectedDate: string
  onSelectDate?: (date: string) => void
  onResetToday?: () => void
}) {
  const strip = React.useRef<HTMLDivElement>(null)
  const days = Array.from({ length: 15 }, (_, index) => {
    const date = new Date(`${selectedDate}T12:00:00`)
    date.setDate(date.getDate() + index - 7)
    const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
    return { date, iso }
  })
  React.useEffect(() => {
    const container = strip.current
    if (!container) return
    const centerSelected = () => {
      const selected = container.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
      if (selected) container.scrollLeft = selected.offsetLeft - container.clientWidth / 2 + selected.clientWidth / 2
    }
    centerSelected()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(centerSelected)
    observer.observe(container)
    return () => observer.disconnect()
  }, [selectedDate])

  return (
    <>
      <div className="flex items-center justify-between gap-2 border-b border-border/40 pb-3">
        <input type="date" aria-label="Escolher dia da agenda" value={selectedDate}
          onChange={event => { if (event.target.value) onSelectDate?.(event.target.value) }}
          className="min-h-11 min-w-0 rounded-xl bg-transparent px-0 text-sm tabular-nums focus-visible:outline-2 focus-visible:outline-ring" />
        <button type="button" onClick={onResetToday} className="shell-touch min-h-11 min-w-11 rounded-full bg-muted/60 px-4 text-xs font-medium active:scale-[0.97] active:opacity-90 transition-transform duration-150 ease-out focus-visible:outline-2 focus-visible:outline-ring">Hoje</button>
      </div>
      <div ref={strip} role="group" aria-label="Dias da agenda" className="day-dock relative flex snap-x snap-mandatory gap-1 overflow-x-auto overscroll-x-contain rounded-[22px] border border-border/50 bg-card/95 p-1.5 shadow-sm backdrop-blur-md">
        {days.map(({ date, iso }) => <button key={iso} type="button" aria-pressed={iso === selectedDate}
          aria-current={iso === getTodayLocalDateString() ? "date" : undefined}
          aria-label={date.toLocaleDateString("pt-BR", { dateStyle: "full" })} onClick={() => onSelectDate?.(iso)}
          className={cn("shell-touch flex min-h-12 min-w-11 shrink-0 snap-center flex-col items-center justify-center gap-0.5 rounded-2xl px-2 tabular-nums active:scale-[0.97] active:opacity-90 transition-transform duration-150 ease-out focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring", iso === selectedDate ? "bg-foreground text-background" : "text-muted-foreground")}>
          <span className="text-xs font-medium">{date.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")}</span>
          <span className="text-sm font-semibold">{date.getDate()}</span>
        </button>)}
      </div>
    </>
  )
}
