"use client"

import { useEffect, useRef, useState } from "react"
import {
  type ScheduleClass,
  type WeekDayInfo,
  WEEK_DAYS,
  getClassTimeRange,
  hexToRgba,
} from "@/lib/schedule"
import type { AgendaTarefaItem } from "@/components/today-agenda"
import { Ban, CheckCircle2, CheckSquare, ChevronDown, ChevronUp, MapPin } from "lucide-react"

interface MobileWeekAccordionProps {
  classes: ScheduleClass[]
  weekDates: WeekDayInfo[]
  tarefasVincendas?: AgendaTarefaItem[]
  onSelect: (cls: ScheduleClass) => void
  onSelectTask?: (tarefa: AgendaTarefaItem) => void
}

const CONTEXT_ACCENT_COLORS: Record<string, string> = {
  ACADEMICO: "#059669", // Emerald UnB
  PROFISSIONAL: "#6366F1", // Indigo
  PESSOAL: "#F43F5E", // Rose / Rosa
}

export function MobileWeekAccordion({
  classes,
  weekDates,
  tarefasVincendas = [],
  onSelect,
  onSelectTask,
}: MobileWeekAccordionProps) {
  const daysToDisplay = weekDates || [
    { key: "DOM", date: "01/03", fullDate: "2026-03-01", isToday: false },
    { key: "SEG", date: "02/03", fullDate: "2026-03-02", isToday: false },
    { key: "TER", date: "03/03", fullDate: "2026-03-03", isToday: false },
    { key: "QUA", date: "04/03", fullDate: "2026-03-04", isToday: true },
    { key: "QUI", date: "05/03", fullDate: "2026-03-05", isToday: false },
    { key: "SEX", date: "06/03", fullDate: "2026-03-06", isToday: false },
    { key: "SAB", date: "07/03", fullDate: "2026-03-07", isToday: false },
  ]

  // Estado do card expandido: se contiver o dia de HOJE, apenas o dia de hoje abre por padrão. Nas outras semanas, TUDO FECHADO!
  const [expandedDay, setExpandedDay] = useState<string | null>(null)
  const todayCardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const todayItem = daysToDisplay.find((d) => d.isToday)
    if (todayItem) {
      setExpandedDay(todayItem.key)
      // Scroll suave automático até o card do dia de hoje
      setTimeout(() => {
        todayCardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
      }, 150)
    } else {
      // Nas outras semanas, tudo começa FECHADO
      setExpandedDay(null)
    }
  }, [weekDates])

  const toggleDay = (key: string) => {
    setExpandedDay((prev) => (prev === key ? null : key))
  }

  return (
    <div className="flex flex-col gap-3 w-full">
      {daysToDisplay.map((d) => {
        const dayInfo = WEEK_DAYS.find((w) => w.key === d.key)!
        const dayClasses = classes
          .filter((c) => c.day === d.key)
          .sort((a, b) => a.startSlot - b.startSlot)

        // Filtrar tarefas que vencem nesta data específica (incluindo concluídas no dia)
        const dayTasks = tarefasVincendas.filter((t) => {
          if (!t.data_limite) return false
          const tDate = t.data_limite.split("T")[0]
          return tDate === d.fullDate
        })

        const isExpanded = expandedDay === d.key
        const totalItems = dayClasses.length + dayTasks.length

        return (
          <div
            key={d.key}
            ref={d.isToday ? todayCardRef : null}
            className={`overflow-hidden rounded-xl border transition-[transform,opacity] ${
              d.isToday
                ? "border-primary/40 bg-card/95 shadow-[0_0_15px_rgba(0,102,51,0.15)]"
                : "border-border bg-card/80"
            }`}
          >
            {/* Cabeçalho Clicável do Card do Dia */}
            <button
              type="button"
              onClick={() => toggleDay(d.key)}
              className="flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-muted/40"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex size-9 items-center justify-center rounded-lg text-xs font-bold ${
                    d.isToday
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {d.date.split("/")[0]}
                </div>

                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-foreground">
                      {dayInfo.label}
                    </span>
                    {d.isToday && (
                      <span className="rounded-full bg-primary/20 px-2 py-0.5 text-xs font-bold text-primary">
                        HOJE
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {d.date} • {dayClasses.length} {dayClasses.length === 1 ? "aula" : "aulas"}
                    {dayTasks.length > 0 ? ` • ${dayTasks.length} ${dayTasks.length === 1 ? "tarefa" : "tarefas"}` : ""}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  {isExpanded ? "Ocultar" : "Ver dia"}
                </span>
                {isExpanded ? (
                  <ChevronUp className="size-4 text-muted-foreground" />
                ) : (
                  <ChevronDown className="size-4 text-muted-foreground" />
                )}
              </div>
            </button>

            {/* Conteúdo Expandido com Aulas e Tarefas do Dia */}
            {isExpanded && (
              <div className="border-t border-border/50 bg-muted/10 p-3 flex flex-col gap-3">
                {totalItems === 0 ? (
                  <div className="flex items-center justify-center py-6 text-xs text-muted-foreground">
                    Nenhum compromisso ou tarefa agendada para este dia.
                  </div>
                ) : (
                  <>
                    {/* Seção 1: Aulas do Dia */}
                    {dayClasses.length > 0 && (
                      <div className="flex flex-col gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground pl-1">
                          Aulas ({dayClasses.length})
                        </span>
                        {dayClasses.map((cls) => {
                          const dimmed = cls.status !== "normal"
                          return (
                            <button
                              key={cls.id}
                              type="button"
                              onClick={() => onSelect(cls)}
                              style={{
                                backgroundColor: hexToRgba(cls.color, dimmed ? 0.04 : 0.1),
                                borderColor: hexToRgba(cls.color, dimmed ? 0.15 : 0.4),
                              }}
                              className={`group relative flex w-full items-center justify-between rounded-lg border p-3 text-left transition-[transform,opacity] active:opacity-90 ${
                                dimmed ? "opacity-50" : ""
                              }`}
                            >
                              {/* Barra lateral colorida */}
                              <span
                                className="absolute inset-y-0 left-0 w-1 rounded-l-lg"
                                style={{ backgroundColor: cls.color }}
                                aria-hidden
                              />

                              <div className="flex flex-col gap-1 pl-2 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-bold text-foreground truncate">
                                    {cls.acronym} — {cls.name}
                                  </span>
                                  {cls.status === "cancelada" && (
                                    <span className="inline-flex items-center gap-1 rounded bg-red-500/20 px-1.5 py-0.5 text-xs font-bold text-red-400">
                                      <Ban className="size-3" /> Cancelado
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                  <div className="flex items-center gap-1">
                                    <MapPin className="size-3" />
                                    <span>{cls.room}</span>
                                  </div>
                                  <span>•</span>
                                  <span>{getClassTimeRange(cls)}</span>
                                </div>
                              </div>

                              {cls.status === "normal" && (
                                <span
                                  className="shrink-0 rounded-full px-2 py-0.5 text-xs font-bold"
                                  style={{
                                    backgroundColor: hexToRgba(
                                      cls.remainingClasses <= 2 ? "#ef4444" : cls.color,
                                      0.2
                                    ),
                                    color: cls.remainingClasses <= 2 ? "#f87171" : cls.color,
                                  }}
                                >
                                  Restam {cls.remainingClasses}
                                </span>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    )}

                    {/* Seção 2: Tarefas do Dia (incluindo tarefas concluídas no dia) */}
                    {dayTasks.length > 0 && (
                      <div className="flex flex-col gap-2 pt-1 border-t border-border/50">
                        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground pl-1">
                          Tarefas do Dia ({dayTasks.length})
                        </span>
                        {dayTasks.map((tarefa) => {
                          const contextColor = CONTEXT_ACCENT_COLORS[tarefa.contexto] || "#F43F5E"
                          const isDone = tarefa.concluida

                          return (
                            <button
                              key={tarefa.id}
                              type="button"
                              onClick={() => onSelectTask && onSelectTask(tarefa)}
                              className={`relative flex items-center justify-between gap-3 p-3 pl-4 rounded-lg border border-border bg-card/90 hover:bg-card text-left transition-[transform,opacity] cursor-pointer ${
                                isDone ? "opacity-60" : ""
                              }`}
                            >
                              <span
                                className="absolute inset-y-0 left-0 w-1 rounded-l-lg"
                                style={{ backgroundColor: contextColor }}
                                aria-hidden
                              />
                              <div className="flex items-center gap-2 min-w-0 pl-1">
                                {isDone ? (
                                  <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0" />
                                ) : (
                                  <CheckSquare className="size-3.5 text-muted-foreground shrink-0" />
                                )}
                                <span className={`text-xs font-semibold text-foreground truncate ${isDone ? "line-through text-muted-foreground" : ""}`}>
                                  {tarefa.titulo}
                                </span>
                              </div>
                              <span className="text-xs font-bold px-2 py-0.5 rounded bg-muted text-muted-foreground shrink-0 border border-border/50">
                                {isDone ? "Concluída" : `Score ${tarefa.score_urgencia}`}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
