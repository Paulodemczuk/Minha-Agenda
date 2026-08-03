"use client"

import { useEffect, useRef, useState } from "react"
import {
  type ScheduleClass,
  type WeekDayInfo,
  TIME_SLOTS,
  WEEK_DAYS,
  getNowSlotPosition,
} from "@/lib/schedule"
import { ClassCell } from "@/components/class-cell"

interface WeeklyScheduleProps {
  classes: ScheduleClass[]
  weekDates?: WeekDayInfo[]
  onSelect: (cls: ScheduleClass) => void
}

const ROW_HEIGHT = 68 // px por bloco de 50min
const TIME_COL_WIDTH = 60 // px
const HEADER_HEIGHT = 64 // px altura exata do cabecalho

export function WeeklySchedule({
  classes,
  weekDates,
  onSelect,
}: WeeklyScheduleProps) {
  const displayDates = weekDates || [
    { key: "DOM", date: "01/03", fullDate: "2026-03-01", isToday: false },
    { key: "SEG", date: "02/03", fullDate: "2026-03-02", isToday: false },
    { key: "TER", date: "03/03", fullDate: "2026-03-03", isToday: false },
    { key: "QUA", date: "04/03", fullDate: "2026-03-04", isToday: true },
    { key: "QUI", date: "05/03", fullDate: "2026-03-05", isToday: false },
    { key: "SEX", date: "06/03", fullDate: "2026-03-06", isToday: false },
    { key: "SAB", date: "07/03", fullDate: "2026-03-07", isToday: false },
  ]
  const hasToday = displayDates.some((d) => d.isToday)

  // Cálculo dinâmico do horário "AGORA" com atualização a cada minuto
  const [nowPos, setNowPos] = useState(getNowSlotPosition())
  const headerScrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setNowPos(getNowSlotPosition())
    const interval = setInterval(() => {
      setNowPos(getNowSlotPosition())
    }, 60000)
    return () => clearInterval(interval)
  }, [])

  const nowTop = nowPos.isWithinSchedule
    ? (nowPos.slotIndex + nowPos.fraction) * ROW_HEIGHT
    : -1

  // Cálculo preciso de sobreposição de intervalos no mesmo dia (evita empilhamento de cards de spans diferentes)
  const classOverlapMap: Record<string, { index: number; total: number }> = {}

  displayDates.forEach((d) => {
    const dayClasses = classes.filter((c) => c.day === d.key)
    dayClasses.forEach((cls) => {
      const overlapping = dayClasses
        .filter(
          (c) =>
            cls.startSlot < c.startSlot + c.span &&
            c.startSlot < cls.startSlot + cls.span
        )
        .sort((a, b) => a.startSlot - b.startSlot || a.id.localeCompare(b.id))

      const index = overlapping.findIndex((c) => c.id === cls.id)
      classOverlapMap[cls.id] = { index: Math.max(0, index), total: overlapping.length || 1 }
    })
  })

  // Sincronizar rolagem horizontal da grade com o cabeçalho dos dias
  const handleGridScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (headerScrollRef.current) {
      headerScrollRef.current.scrollLeft = e.currentTarget.scrollLeft
    }
  }

  return (
    <div className="relative rounded-xl border border-white/10 bg-card shadow-sm">
      {/* 1. CABEÇALHO STICKY NO TOPO DA TELA COM QUINAS SUPERIORES PERFEITAMENTE ARREDONDADAS */}
      <div className="sticky top-0 z-30 flex border-b border-white/10 bg-card/95 backdrop-blur-md rounded-t-xl overflow-hidden">
        {/* Canto superior esquerdo alinhado */}
        <div
          className="shrink-0 border-r border-white/10 bg-card rounded-tl-xl"
          style={{ width: TIME_COL_WIDTH, height: HEADER_HEIGHT }}
        />

        {/* Faixa dos 7 dias com quina superior direita perfeitamente arredondada */}
        <div ref={headerScrollRef} className="flex-1 overflow-hidden rounded-tr-xl">
          <div className="grid grid-cols-7 min-w-[780px]">
            {displayDates.map((d) => {
              const dayInfo = WEEK_DAYS.find((w) => w.key === d.key)!
              return (
                <div
                  key={d.key}
                  style={{ height: HEADER_HEIGHT }}
                  className={`flex flex-col items-center justify-center px-1 text-center ${
                    d.isToday ? "bg-white/[0.04]" : "bg-card"
                  }`}
                >
                  <div className="flex flex-col items-center gap-0.5">
                    <span
                      className={`text-[11px] font-semibold uppercase tracking-wide ${
                        d.isToday ? "text-primary" : "text-muted-foreground"
                      }`}
                    >
                      {dayInfo.short}
                    </span>
                    <span
                      className={`flex size-6 items-center justify-center rounded-full text-xs ${
                        d.isToday ? "bg-primary font-bold text-primary-foreground" : "text-foreground"
                      }`}
                    >
                      {d.date.split("/")[0]}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* 2. CORPO DA GRADE */}
      <div className="flex">
        {/* Coluna de horas à esquerda */}
        <div className="shrink-0 flex flex-col border-r border-white/10 bg-card rounded-bl-xl">
          {TIME_SLOTS.map((time) => (
            <div
              key={time}
              className="flex items-start justify-end px-2 pt-1 text-[11px] tabular-nums text-muted-foreground border-b border-white/5"
              style={{ height: ROW_HEIGHT, width: TIME_COL_WIDTH }}
            >
              {time}
            </div>
          ))}
        </div>

        {/* Matriz dos 7 dias scrollável horizontalmente */}
        <div
          onScroll={handleGridScroll}
          className="flex-1 overflow-x-auto scrollbar-thin rounded-br-xl"
        >
          <div className="relative min-w-[780px]">
            {/* Linhas das células da matriz */}
            <div className="relative grid grid-cols-7">
              {TIME_SLOTS.map((time) =>
                displayDates.map((d) => (
                  <div
                    key={`${d.key}-${time}`}
                    className={`relative border-b border-white/5 ${
                      d.isToday ? "bg-white/[0.02]" : ""
                    }`}
                    style={{ height: ROW_HEIGHT }}
                  />
                ))
              )}

              {/* Cards das matérias */}
              {classes.map((cls) => {
                const dayIndex = displayDates.findIndex((d) => d.key === cls.day)
                if (dayIndex < 0) return null

                const overlapInfo = classOverlapMap[cls.id] || { index: 0, total: 1 }
                const overlapCount = overlapInfo.total
                const overlapIdx = overlapInfo.index

                const cardWidthPct = 100 / 7 / overlapCount
                const baseLeftPct = (100 / 7) * dayIndex
                const offsetPct = cardWidthPct * overlapIdx

                return (
                  <div
                    key={cls.id}
                    className="absolute z-10 p-0.5 overflow-hidden"
                    style={{
                      left: `${baseLeftPct + offsetPct}%`,
                      width: `${cardWidthPct}%`,
                      top: cls.startSlot * ROW_HEIGHT,
                      height: cls.span * ROW_HEIGHT,
                    }}
                  >
                    <ClassCell cls={cls} onClick={onSelect} />
                  </div>
                )
              })}

              {/* Linha AGORA dinâmica */}
              {hasToday && nowPos.isWithinSchedule && nowTop >= 0 && (
                <div
                  className="pointer-events-none absolute z-25 flex items-center left-0 right-0"
                  style={{
                    top: nowTop,
                  }}
                  aria-hidden
                >
                  <span className="relative flex size-2 -translate-x-1/2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
                    <span className="relative inline-flex size-2 rounded-full bg-red-500" />
                  </span>
                  <span className="h-px w-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
