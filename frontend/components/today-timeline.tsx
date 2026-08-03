"use client"

import { useEffect, useState } from "react"
import { type ScheduleClass, TIME_SLOTS, getNowSlotPosition } from "@/lib/schedule"
import { ClassCell } from "@/components/class-cell"
import { CalendarDays } from "lucide-react"

interface TodayTimelineProps {
  classes: ScheduleClass[]
  onSelect: (cls: ScheduleClass) => void
  isToday?: boolean
}

export function TodayTimeline({ classes, onSelect, isToday = true }: TodayTimelineProps) {
  const sorted = [...classes].sort((a, b) => a.startSlot - b.startSlot)

  const [nowPos, setNowPos] = useState(getNowSlotPosition())

  useEffect(() => {
    setNowPos(getNowSlotPosition())
    const interval = setInterval(() => {
      setNowPos(getNowSlotPosition())
    }, 60000)
    return () => clearInterval(interval)
  }, [])

  if (sorted.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-white/10 bg-card px-6 py-16 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-muted">
          <CalendarDays className="size-6 text-muted-foreground" aria-hidden />
        </div>
        <p className="text-sm font-medium text-foreground">
          {isToday ? "Nenhuma aula hoje" : "Nenhuma aula neste dia"}
        </p>
        <p className="text-xs text-muted-foreground">Sem compromissos acadêmicos agendados.</p>
      </div>
    )
  }

  const currentSlot = isToday && nowPos.isWithinSchedule ? nowPos.slotIndex : -1

  return (
    <ol className="relative flex flex-col gap-4 pl-6">
      {/* linha vertical do timeline */}
      <span className="absolute left-[7px] top-2 bottom-2 w-px bg-white/10" aria-hidden />

      {sorted.map((cls) => {
        const isPast = currentSlot >= 0 && cls.startSlot + cls.span <= currentSlot
        const isNow = currentSlot >= 0 && cls.startSlot <= currentSlot && cls.startSlot + cls.span > currentSlot
        return (
          <li key={cls.id} className="relative">
            {/* ponto do timeline */}
            <span
              className={`absolute -left-[22px] top-2 flex size-4 items-center justify-center rounded-full border-2 ${
                isNow
                  ? "border-red-500 bg-red-500"
                  : isPast
                    ? "border-white/20 bg-muted"
                    : "border-primary bg-card"
              }`}
              aria-hidden
            >
              {isNow && <span className="absolute inline-flex size-4 animate-ping rounded-full bg-red-500 opacity-75" />}
            </span>

            <div className="mb-1 flex items-center gap-2 text-xs font-medium tabular-nums text-muted-foreground">
              {TIME_SLOTS[cls.startSlot]}
              {isNow && (
                <span className="rounded-full bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-red-400">
                  AGORA
                </span>
              )}
            </div>

            <div className={isPast ? "opacity-60" : ""}>
              <ClassCell cls={cls} onClick={onSelect} variant="timeline" />
            </div>
          </li>
        )
      })}
    </ol>
  )
}
