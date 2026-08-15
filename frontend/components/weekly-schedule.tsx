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
const TIME_COL_WIDTH = 52 // px largura fixa da coluna de horas
const MIN_DAY_COL_WIDTH = 110 // px largura minima confortavel para cada dia (evita que o texto fique achatado)
const HEADER_HEIGHT = 56 // px altura exata do cabecalho

export function WeeklySchedule({
  classes,
  weekDates,
  onSelect,
}: WeeklyScheduleProps) {
  // Ignorar Domingo por padrão no Módulo Acadêmico da UnB (aulas apenas de Seg a Sáb)
  const allDates = (weekDates || [
    { key: "SEG", date: "02/03", fullDate: "2026-03-02", isToday: false },
    { key: "TER", date: "03/03", fullDate: "2026-03-03", isToday: false },
    { key: "QUA", date: "04/03", fullDate: "2026-03-04", isToday: true },
    { key: "QUI", date: "05/03", fullDate: "2026-03-05", isToday: false },
    { key: "SEX", date: "06/03", fullDate: "2026-03-06", isToday: false },
    { key: "SAB", date: "07/03", fullDate: "2026-03-07", isToday: false },
  ]).filter((d) => d.key !== "DOM")

  // Filtro de dias: Seg..Sex (5 dias úteis) vs Seg..Sáb (6 dias com sábado)
  // Por padrão abre apenas Seg..Sex (5d) se não houver aulas no sábado
  const hasSaturdayClasses = classes.some((c) => c.day === "SAB")
  const [showSaturday, setShowSaturday] = useState<boolean>(hasSaturdayClasses)

  useEffect(() => {
    setShowSaturday(classes.some((c) => c.day === "SAB"))
  }, [classes])

  const displayDates = showSaturday ? allDates : allDates.filter((d) => d.key !== "SAB")
  const numCols = displayDates.length

  // Horário "AGORA"
  const [nowPos, setNowPos] = useState(getNowSlotPosition())
  const headerScrollRef = useRef<HTMLDivElement>(null)
  const gridScrollRef = useRef<HTMLDivElement>(null)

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

  const hasToday = displayDates.some((d) => d.isToday)

  // Cálculo preciso de sobreposição de aulas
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

  // Largura total da matriz (garante min-width de 110px por coluna no celular para não achatar)
  const gridMinWidth = numCols * MIN_DAY_COL_WIDTH

  return (
    <div className="relative flex flex-col gap-2 rounded-xl border border-border bg-card p-2 shadow-sm">
      {/* BARRA DE CONTROLE DE DIAS DA GRADE (SEG-SEX OU SEG-SÁB) */}
      <div className="flex items-center justify-between border-b border-border pb-2 px-1 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-foreground">Grade Semanal UnB</span>
          <span className="text-[11px] text-muted-foreground hidden sm:inline">
            (Semestral)
          </span>
        </div>

        <div className="flex items-center gap-1 bg-muted/30 p-0.5 rounded-lg border border-border">
          <button
            type="button"
            onClick={() => setShowSaturday(false)}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
              !showSaturday
                ? "bg-primary text-primary-foreground font-bold shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Seg a Sex (5d)
          </button>
          <button
            type="button"
            onClick={() => setShowSaturday(true)}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
              showSaturday
                ? "bg-primary text-primary-foreground font-bold shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Seg a Sáb (6d)
          </button>
        </div>
      </div>

      {/* ÁREA DA MATRIZ DA GRADE COM ROLAGEM HORIZONTAL SUAVE NO MOBILE */}
      <div className="relative overflow-hidden rounded-lg border border-border/50 bg-card">
        {/* 1. CABEÇALHO STICKY DOS DIAS */}
        <div className="sticky top-0 z-30 flex border-b border-border bg-card/95 backdrop-blur-md overflow-hidden">
          {/* Canto superior esquerdo alinhado */}
          <div
            className="shrink-0 border-r border-border bg-card flex items-center justify-center text-[10px] font-bold text-muted-foreground uppercase"
            style={{ width: TIME_COL_WIDTH, height: HEADER_HEIGHT }}
          >
            Hora
          </div>

          {/* Faixa dos Dias da Semana */}
          <div ref={headerScrollRef} className="flex-1 overflow-hidden no-scrollbar">
            <div
              className="grid"
              style={{
                gridTemplateColumns: `repeat(${numCols}, minmax(${MIN_DAY_COL_WIDTH}px, 1fr))`,
                minWidth: `${gridMinWidth}px`,
              }}
            >
              {displayDates.map((d) => {
                const dayInfo = WEEK_DAYS.find((w) => w.key === d.key)!
                return (
                  <div
                    key={d.key}
                    style={{ height: HEADER_HEIGHT }}
                    className={`flex flex-col items-center justify-center px-1 text-center border-r border-border/50 last:border-r-0 ${
                      d.isToday ? "bg-primary/10" : "bg-card"
                    }`}
                  >
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        d.isToday ? "text-primary font-extrabold" : "text-muted-foreground"
                      }`}
                    >
                      {dayInfo.short}
                    </span>
                    <span
                      className={`mt-0.5 flex size-5 items-center justify-center rounded-full text-[11px] font-bold ${
                        d.isToday ? "bg-primary text-primary-foreground" : "text-foreground"
                      }`}
                    >
                      {d.date.split("/")[0]}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* 2. CORPO DA MATRIZ */}
        <div className="flex">
          {/* Coluna de horários à esquerda */}
          <div className="shrink-0 flex flex-col border-r border-border bg-card">
            {TIME_SLOTS.map((time) => (
              <div
                key={time}
                className="flex items-start justify-center pt-1 text-[10px] tabular-nums font-semibold text-muted-foreground border-b border-border/50"
                style={{ height: ROW_HEIGHT, width: TIME_COL_WIDTH }}
              >
                {time}
              </div>
            ))}
          </div>

          {/* Matriz dos Dias (com scroll horizontal suave e colunas nítidas min 110px) */}
          <div
            ref={gridScrollRef}
            onScroll={handleGridScroll}
            className="flex-1 overflow-x-auto no-scrollbar"
          >
            <div
              className="relative"
              style={{
                minWidth: `${gridMinWidth}px`,
              }}
            >
              {/* Linhas das células da matriz */}
              <div
                className="relative grid"
                style={{
                  gridTemplateColumns: `repeat(${numCols}, minmax(${MIN_DAY_COL_WIDTH}px, 1fr))`,
                }}
              >
                {TIME_SLOTS.map((time) =>
                  displayDates.map((d) => (
                    <div
                      key={`${d.key}-${time}`}
                      className={`relative border-b border-border/50 border-r border-border/50 last:border-r-0 ${
                        d.isToday ? "bg-primary/[0.03]" : ""
                      }`}
                      style={{ height: ROW_HEIGHT }}
                    />
                  ))
                )}

                {/* Cards das Matérias / Aulas */}
                {classes.map((cls) => {
                  const dayIndex = displayDates.findIndex((d) => d.key === cls.day)
                  if (dayIndex < 0) return null

                  const overlapInfo = classOverlapMap[cls.id] || { index: 0, total: 1 }
                  const overlapCount = overlapInfo.total
                  const overlapIdx = overlapInfo.index

                  const colWidthPct = 100 / numCols
                  const cardWidthPct = colWidthPct / overlapCount
                  const baseLeftPct = colWidthPct * dayIndex
                  const offsetPct = cardWidthPct * overlapIdx

                  return (
                    <div
                      key={cls.id}
                      className="absolute z-10 p-0.5 overflow-hidden transition-all"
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

                {/* Linha AGORA Dinâmica */}
                {hasToday && nowPos.isWithinSchedule && nowTop >= 0 && (
                  <div
                    className="pointer-events-none absolute z-25 flex items-center left-0 right-0"
                    style={{ top: nowTop }}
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
    </div>
  )
}
