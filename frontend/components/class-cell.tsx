"use client"

import { type ScheduleClass, getClassTimeRange, hexToRgba } from "@/lib/schedule"
import { Ban, CalendarOff, MapPin } from "lucide-react"

interface ClassCellProps {
  cls: ScheduleClass
  onClick: (cls: ScheduleClass) => void
  variant?: "grid" | "timeline"
}

export function ClassCell({ cls, onClick, variant = "grid" }: ClassCellProps) {
  const dimmed = cls.status !== "normal"
  const isTimeline = variant === "timeline"

  return (
    <button
      type="button"
      onClick={() => onClick(cls)}
      style={{
        backgroundColor: hexToRgba(cls.color, dimmed ? 0.04 : 0.1),
        borderColor: hexToRgba(cls.color, dimmed ? 0.15 : 0.4),
        boxShadow: dimmed ? "none" : `0 0 14px ${hexToRgba(cls.color, 0.2)}`,
      }}
      className={`shell-touch group relative flex h-full w-full flex-col gap-1 overflow-hidden rounded-lg border p-2 text-left transition-[transform,opacity] active:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        dimmed ? "opacity-40" : ""
      } ${isTimeline ? "min-h-20" : ""}`}
    >
      {/* barra lateral colorida */}
      <span
        className="absolute inset-y-0 left-0 w-1 rounded-l-lg"
        style={{ backgroundColor: cls.color }}
        aria-hidden
      />

      <div className="flex items-center justify-between gap-1 pl-1.5 min-w-0">
        <span className="text-xs font-bold tracking-tight text-foreground truncate">{cls.acronym}</span>
        {cls.status === "cancelada" && <Ban className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />}
        {cls.status === "feriado" && <CalendarOff className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />}
      </div>

      <div className="flex items-center gap-1 pl-1.5 text-xs text-muted-foreground min-w-0">
        <MapPin className="size-3 shrink-0" aria-hidden />
        <span className="truncate">{cls.room}</span>
      </div>

      {isTimeline && <span className="pl-1.5 text-xs text-muted-foreground">{getClassTimeRange(cls)}</span>}

      {cls.status === "normal" ? (
        <span
          className="mt-auto ml-1.5 inline-flex max-w-[calc(100%-6px)] items-center rounded-full px-1.5 py-0.5 text-xs font-medium truncate"
          style={{
            backgroundColor: hexToRgba(cls.remainingClasses <= 2 ? "#ef4444" : cls.color, 0.15),
            color: cls.remainingClasses <= 2 ? "var(--destructive)" : "var(--foreground)",
          }}
        >
          Restam {cls.remainingClasses} aulas
        </span>
      ) : (
        <span className="mt-auto ml-1.5 inline-flex w-fit items-center rounded-full bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
          {cls.note ?? (cls.status === "feriado" ? "Feriado" : "Aula cancelada")}
        </span>
      )}
    </button>
  )
}
