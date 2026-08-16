"use client"

import * as React from "react"
import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { SmartClassCell, type SmartScheduleClass } from "@/components/smart-class-cell"
import { TIME_SLOTS, getNowSlotPosition } from "@/lib/schedule"
import { getTodayLocalDateString } from "@/lib/tasks"

export interface AgendaAulaItem {
  disciplina_id: string
  disciplina_nome: string
  sigla?: string | null
  professor?: string | null
  cor?: string
  sala?: string | null
  horario_inicio: string
  dia_semana: string
  start_slot: number
  span: number
  aulas_restantes: number
  status?: string
  note?: string
  cancellation_id?: string
  tem_prova: boolean
  prova_info?: {
    id: string
    nome: string
    peso: number
    nota_obtida?: number | null
    nota_alvo_ss?: number | null
    nota_alvo_ms?: number | null
    nota_alvo_mm?: number | null
  } | null

}

export interface AgendaTarefaItem {
  id: string
  titulo: string
  contexto: string
  data_limite: string
  score_urgencia: number
  esta_atrasada?: boolean
  vence_hoje: boolean
  vence_amanha: boolean
  concluida: boolean
}

interface TodayAgendaProps {
  aulasHoje: AgendaAulaItem[]
  tarefasVincendas: AgendaTarefaItem[]
  dataReferenciaFormatted: string
  selectedDateIso?: string
  isToday?: boolean
  loading?: boolean
  isInitialLoading?: boolean
  onNavigateDay?: (delta: number) => void
  onResetToday?: () => void
  onSelectAula?: (aula: AgendaAulaItem) => void
  onSelectTask?: (tarefa: AgendaTarefaItem) => void
}

export interface SmartScheduleClassWithOrig extends SmartScheduleClass {
  origAula: AgendaAulaItem
}

function formatFriendlyDate(dateStr?: string, dateIso?: string): string {
  if (dateIso) {
    const parts = dateIso.split("-")
    if (parts.length === 3) {
      const year = Number(parts[0])
      const month = Number(parts[1])
      const day = Number(parts[2])
      if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
        const d = new Date(year, month - 1, day)
        const weekdays = [
          "Domingo",
          "Segunda-feira",
          "Terça-feira",
          "Quarta-feira",
          "Quinta-feira",
          "Sexta-feira",
          "Sábado",
        ]
        const weekday = weekdays[d.getDay()] || ""
        const dayFmt = String(day).padStart(2, "0")
        const monthFmt = String(month).padStart(2, "0")
        return `${weekday} (${dayFmt}/${monthFmt})`
      }
    }
  }
  if (!dateStr || dateStr === "Hoje") return "Hoje"
  return dateStr
}

export function TodayAgenda({
  aulasHoje,
  tarefasVincendas,
  dataReferenciaFormatted,
  selectedDateIso,
  isToday = true,
  loading = false,
  isInitialLoading = false,
  onNavigateDay,
  onResetToday,
  onSelectAula,
  onSelectTask,
}: TodayAgendaProps) {
  const [isTasksOpen, setIsTasksOpen] = React.useState(false)
  const [nowPos, setNowPos] = React.useState(() => getNowSlotPosition())

  React.useEffect(() => {
    const interval = setInterval(() => {
      setNowPos(getNowSlotPosition())
    }, 60000)
    return () => clearInterval(interval)
  }, [])

  const friendlyDate = formatFriendlyDate(dataReferenciaFormatted, selectedDateIso)

  const targetDateIso = selectedDateIso || getTodayLocalDateString()
  const isSelectedToday = targetDateIso === getTodayLocalDateString()

  const tomorrowIso = React.useMemo(() => {
    const parts = targetDateIso.split("-")
    if (parts.length !== 3) return ""
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
    d.setDate(d.getDate() + 1)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${y}-${m}-${day}`
  }, [targetDateIso])

  // Filtrar apenas as tarefas correspondentes ao dia selecionado, amanhã ou atrasadas pendentes
  const tarefasDoDia = React.useMemo(() => {
    return tarefasVincendas.filter((t) => {
      if (!t.data_limite) return false
      const taskDate = t.data_limite.split("T")[0]

      // Tarefas pendentes cujo prazo já venceu em relação à data atualmente selecionada
      const isPastDue = !t.concluida && (t.esta_atrasada || taskDate < targetDateIso)
      if (isPastDue) return true

      // Tarefas que vencem na data selecionada ou no dia seguinte
      if (taskDate === targetDateIso || taskDate === tomorrowIso) return true

      return false
    })
  }, [tarefasVincendas, targetDateIso, tomorrowIso])

  // Filtrar apenas tarefas pendentes do dia para o contador
  const tarefasPendentes = React.useMemo(() => {
    return tarefasDoDia.filter((t) => !t.concluida)
  }, [tarefasDoDia])

  const countAtrasadas = tarefasPendentes.filter((t) => t.esta_atrasada).length

  // Mapear e ordenar aulas de hoje preservando vinculo exato com a origAula
  const sortedClasses: SmartScheduleClassWithOrig[] = React.useMemo(() => {
    return [...aulasHoje]
      .sort((a, b) => (a.start_slot ?? 6) - (b.start_slot ?? 6))
      .map((item, idx) => ({
        id: `today-aula-${idx}`,
        disciplineId: item.disciplina_id,
        acronym: item.sigla || item.disciplina_nome.slice(0, 4).toUpperCase(),
        name: item.disciplina_nome,
        room: item.sala || "UnB Campus",
        color: item.cor || "#006633",
        day: item.dia_semana as any,
        startSlot: typeof item.start_slot === "number" ? item.start_slot : 6,
        span: item.span || 2,
        remainingClasses: typeof item.aulas_restantes === "number" ? item.aulas_restantes : 3,
        status: (item.status as any) || "normal",
        note: item.note || undefined,
        cancellationId: item.cancellation_id || undefined,
        temProva: item.tem_prova,
        provaInfo: item.prova_info
          ? {
              id: item.prova_info.id,
              nome: item.prova_info.nome,
              peso: item.prova_info.peso,
              notaObtida: item.prova_info.nota_obtida,
              notaAlvoSs: item.prova_info.nota_alvo_ss,
              notaAlvoMs: item.prova_info.nota_alvo_ms,
              notaAlvoMm: item.prova_info.nota_alvo_mm,
            }

          : null,
        origAula: item,
      }))
  }, [aulasHoje])

  const currentSlot = nowPos.isWithinSchedule ? nowPos.slotIndex : -1

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Bloco 1: Aulas de Hoje (Timeline com a cor original do fundo dos cards) */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-card/60 border border-border shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
              <BookOpen className="size-5" />
            </div>
            <div className="flex flex-col truncate">
              <h2 className="text-base font-bold tracking-tight text-foreground leading-tight truncate">
                {isToday ? "Aulas de Hoje" : "Aulas"}
              </h2>
              <p className="text-xs text-muted-foreground font-medium truncate">
                {friendlyDate} • {sortedClasses.length} {sortedClasses.length === 1 ? "aula" : "aulas"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-xl border border-border shrink-0">
            <Button
              variant="ghost"
              size="icon"
              className="size-8 rounded-lg text-muted-foreground hover:text-foreground"
              onClick={() => onNavigateDay && onNavigateDay(-1)}
              title="Dia anterior"
            >
              <ChevronLeft className="size-4" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="size-8 rounded-lg text-muted-foreground hover:text-foreground"
              onClick={() => onNavigateDay && onNavigateDay(+1)}
              title="Próximo dia"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>

        {sortedClasses.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-6 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted/40">
              <CalendarDays className="size-6 text-muted-foreground" aria-hidden />
            </div>
            <p className="text-sm font-medium text-foreground">Nenhuma aula hoje</p>
            <p className="text-xs text-muted-foreground">Sem compromissos acadêmicos agendados.</p>
          </div>
        ) : (
          <ol className="relative flex flex-col gap-5 pl-6 mt-1">
            {/* Linha vertical continua do timeline */}
            <span className="absolute left-[7px] top-2 bottom-2 w-px bg-border" aria-hidden />

            {sortedClasses.map((cls) => {
              const todayIso = getTodayLocalDateString()
              const isFutureDay = selectedDateIso ? selectedDateIso > todayIso : !isToday
              const isPastDay = selectedDateIso ? selectedDateIso < todayIso : false

              const isPast = isToday
                ? currentSlot >= 0 && cls.startSlot + cls.span <= currentSlot
                : isPastDay

              const isNow = isToday
                ? currentSlot >= 0 &&
                  cls.startSlot <= currentSlot &&
                  cls.startSlot + cls.span > currentSlot
                : false

              return (
                <li key={cls.id} className="relative">
                  {/* Ponto do timeline */}
                  <span
                    className={`absolute -left-[22px] top-2 flex size-4 items-center justify-center rounded-full border-2 ${
                      isNow
                        ? "border-red-500 bg-red-500"
                        : isPast
                        ? "border-border bg-muted"
                        : "border-primary bg-card"
                    }`}
                    aria-hidden
                  >
                    {isNow && (
                      <span className="absolute inline-flex size-4 animate-ping rounded-full bg-red-500 opacity-75" />
                    )}
                  </span>

                  {/* Rotulo do Horario */}
                  <div className="mb-1.5 flex items-center gap-2 text-xs font-bold tabular-nums text-muted-foreground">
                    {TIME_SLOTS[cls.startSlot] || cls.acronym}
                    {isNow && (
                      <span className="rounded-full bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-red-400">
                        AGORA
                      </span>
                    )}
                  </div>

                  {/* Card com a cor de fundo original e suporte completo a cancelamento */}
                  <div className={isPast ? "opacity-60" : ""}>
                    <SmartClassCell
                      cls={cls}
                      variant="timeline"
                      onClick={() => onSelectAula && onSelectAula(cls.origAula)}
                    />
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </section>

      {/* Bloco 2: Bandeja Retrátil Minimalista de Tarefas (Cabeçalho com layout fixo sem shift) */}
      <section className="flex flex-col gap-2">
        {/* Cabeçalho Retrátil com altura e estrutura estáveis */}
        <button
          type="button"
          onClick={() => setIsTasksOpen((prev) => !prev)}
          className="flex items-center justify-between w-full h-12 py-2 px-1 text-left hover:opacity-80 transition-opacity"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-500 shrink-0">
              <AlertTriangle className="size-4" />
            </div>
            <div className="flex items-center gap-2 truncate">
              <h2 className="text-base font-bold tracking-tight text-foreground truncate">
                Tarefas do Dia
              </h2>
              {countAtrasadas > 0 && (
                <span className="shrink-0 text-[10px] font-bold text-rose-400 bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 rounded-full">
                  {countAtrasadas} {countAtrasadas === 1 ? "atrasada" : "atrasadas"}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground border border-border">
              {tarefasPendentes.length}
            </span>
            <div className="text-muted-foreground flex items-center justify-center size-5">
              {isTasksOpen ? (
                <ChevronUp className="size-4" />
              ) : (
                <ChevronDown className="size-4" />
              )}
            </div>
          </div>
        </button>


        {/* Conteúdo Expansível da Bandeja com Cards parecidos aos das matérias */}
        {isTasksOpen && (
          <div className="flex flex-col gap-2.5 pt-1">
            {tarefasDoDia.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-6 text-center rounded-xl border border-dashed border-border">
                <CheckCircle2 className="size-7 text-emerald-500/60 mb-2" />
                <p className="text-sm font-medium text-muted-foreground">
                  Nenhuma tarefa agendada para este dia!
                </p>
              </div>
            ) : (
              tarefasDoDia.map((tarefa) => {
                const contextColors: Record<string, string> = {
                  ACADEMICO: "#059669",
                  PROFISSIONAL: "#6366F1",
                  PESSOAL: "#F43F5E",
                }
                const accentColor = contextColors[tarefa.contexto] || "#6366F1"
                const isDone = tarefa.concluida

                const taskDate = tarefa.data_limite ? tarefa.data_limite.split("T")[0] : ""
                const isDueOnTarget = taskDate === targetDateIso
                const isDueTomorrow = taskDate === tomorrowIso
                const isPastDue = !isDone && (tarefa.esta_atrasada || (taskDate !== "" && taskDate < targetDateIso))

                const badgeStyle = isDone
                  ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                  : isPastDue
                  ? "bg-rose-500/15 text-rose-400 border-rose-500/30"
                  : isDueOnTarget
                  ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                  : "bg-sky-500/15 text-sky-400 border-sky-500/30"

                const scoreColor =
                  tarefa.score_urgencia > 30
                    ? "text-rose-400 bg-rose-500/10 border-rose-500/20"
                    : tarefa.score_urgencia >= 5
                    ? "text-amber-400 bg-amber-500/10 border-amber-500/20"
                    : "text-sky-400 bg-sky-500/10 border-sky-500/20"

                return (
                  <div
                    key={tarefa.id}
                    onClick={() => onSelectTask && onSelectTask(tarefa)}
                    className={`relative flex items-center justify-between gap-3 p-3.5 pl-4 rounded-xl border border-border bg-card/80 hover:bg-card transition-all cursor-pointer ${
                      isDone ? "opacity-60" : ""
                    }`}
                  >
                    {/* Barra lateral colorida de urgência (igual às matérias) */}
                    <span
                      className="absolute inset-y-0 left-0 w-1.5 rounded-l-xl"
                      style={{ backgroundColor: accentColor }}
                      aria-hidden
                    />

                    <div className="flex items-center gap-3 min-w-0 pl-1">
                      <span
                        className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${badgeStyle}`}
                      >
                        {isDone
                          ? "CONCLUÍDA"
                          : isPastDue
                          ? "ATRASADA"
                          : isDueOnTarget
                          ? "HOJE"
                          : isDueTomorrow
                          ? "AMANHÃ"
                          : "VINCENDA"}
                      </span>
                      <span className={`text-sm font-semibold text-foreground truncate ${isDone ? "line-through text-muted-foreground" : ""}`}>
                        {tarefa.titulo}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${scoreColor}`}
                      >
                        Score: {tarefa.score_urgencia}
                      </span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        )}
      </section>
    </div>
  )
}
