"use client"

import * as React from "react"
import { CalendarDays, CheckCircle2, MapPin } from "lucide-react"
import { TaskCard } from "@/components/task-card"
import { ContextBadge, DisciplineTag } from "@/components/task-badges"
import { DaySelector } from "@/components/day-selector"
import { TIME_SLOTS, getNowSlotPosition } from "@/lib/schedule"
import { getTodayLocalDateString, type Task } from "@/lib/tasks"
import { cn } from "@/lib/utils"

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
  falta_registrada?: boolean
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
  task?: Task
  disciplina_nome?: string
  disciplina_cor?: string
}

interface TodayAgendaProps {
  aulasHoje: AgendaAulaItem[]
  tarefasVincendas: AgendaTarefaItem[]
  dataReferenciaFormatted: string
  selectedDateIso?: string
  isToday?: boolean
  loading?: boolean
  isInitialLoading?: boolean
  unavailable?: boolean
  onSelectDate?: (date: string) => void
  onResetToday?: () => void
  onSelectAula?: (aula: AgendaAulaItem) => void
  onSelectTask?: (tarefa: AgendaTarefaItem) => void
  onToggleTask?: (id: string) => void | Promise<void>
  onEditTask?: (task: Task) => void
  onDeleteTask?: (id: string) => void | Promise<void>
}

export function TodayAgenda({ aulasHoje, tarefasVincendas, selectedDateIso, isToday = true,
  loading = false, isInitialLoading = false, unavailable = false, onSelectDate, onResetToday,
  onSelectAula, onSelectTask, onToggleTask, onEditTask, onDeleteTask }: TodayAgendaProps) {
  const date = selectedDateIso || getTodayLocalDateString()
  const [now, setNow] = React.useState(() => ({ ...getNowSlotPosition(), late: new Date().getHours() >= 23 }))
  React.useEffect(() => {
    const timer = setInterval(() => setNow({ ...getNowSlotPosition(), late: new Date().getHours() >= 23 }), 60_000)
    return () => clearInterval(timer)
  }, [])
  const classes = [...aulasHoje].sort((a, b) => a.start_slot - b.start_slot)
  const tomorrow = new Date(`${date}T12:00:00`)
  tomorrow.setDate(tomorrow.getDate() + 1)
  const tomorrowIso = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`
  const tasks = tarefasVincendas.filter(t => {
    const deadline = t.data_limite?.slice(0, 10)
    return deadline && (deadline === date || deadline === tomorrowIso || (!t.concluida && deadline < date))
  })
  const [expandedDate, setExpandedDate] = React.useState<string | null>(null)
  const groups = [
    { id: "overdue", label: "Atrasadas", items: tasks.filter(t => t.data_limite.slice(0, 10) < date) },
    { id: "selected", label: isToday ? "Hoje" : "Na data selecionada", items: tasks.filter(t => t.data_limite.slice(0, 10) === date) },
    { id: "tomorrow", label: "Amanhã", items: tasks.filter(t => t.data_limite.slice(0, 10) === tomorrowIso) },
  ]
  const nextClass = isToday && !now.late ? classes.find(a => a.status !== "cancelada" && a.start_slot > now.slotIndex) : undefined
  const pending = tasks.filter(t => !t.concluida).length

  return (
    <div className="daily-agenda flex min-w-0 flex-col gap-6 pb-20 md:pb-0">
      <DaySelector selectedDate={date} onSelectDate={onSelectDate} onResetToday={onResetToday} />
      {isInitialLoading ? <div role="status" className="space-y-3">
        <span className="text-sm text-muted-foreground">Carregando sua agenda…</span>
        <div className="h-28 rounded-3xl bg-card motion-safe:animate-pulse" />
        <div className="h-28 rounded-3xl bg-card motion-safe:animate-pulse" />
      </div> : unavailable ? null : <>
        {loading && <p role="status" className="text-xs text-muted-foreground">Atualizando agenda…</p>}
        <section aria-labelledby="daily-classes" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="daily-classes" className="text-base font-semibold tracking-tight">Suas aulas</h2>
            <span className="text-xs tabular-nums text-muted-foreground">{classes.length} {classes.length === 1 ? "aula" : "aulas"}</span>
          </div>
          {classes.length === 0 ? <div className="rounded-[22px] border border-border/40 bg-card/60 px-5 py-4">
            <CalendarDays className="mb-3 size-5 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm font-medium">Nenhuma aula neste dia</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Um espaço para estudar no seu ritmo.</p>
          </div> : <ol className="space-y-3">
            {classes.map((aula, index) => {
              const cancelled = aula.status === "cancelada"
              const live = isToday && !cancelled && now.isWithinSchedule && now.slotIndex >= aula.start_slot && now.slotIndex < aula.start_slot + aula.span
              const ended = isToday && (now.late || now.slotIndex >= aula.start_slot + aula.span)
              const upcoming = aula === nextClass
              return <li key={`${aula.disciplina_id}-${aula.start_slot}`} className="item-enter" style={{ animationDelay: `${Math.min(index, 8) * 25}ms` }}>
                <button type="button" onClick={() => onSelectAula?.(aula)}
                  className={cn("shell-touch flex min-h-20 w-full items-start gap-4 rounded-[22px] border border-border/40 bg-card/70 p-4 text-left shadow-xs active:scale-[0.97] active:opacity-90 transition-transform duration-150 ease-out focus-visible:outline-2 focus-visible:outline-ring", ended && "bg-muted/40 text-muted-foreground shadow-none", (live || upcoming) && "ring-1 ring-ring/40")}>
                  <time className="w-12 shrink-0 pt-0.5 text-sm font-semibold tabular-nums">{TIME_SLOTS[aula.start_slot] || aula.horario_inicio}</time>
                  <span className="mt-1 h-10 w-0.5 shrink-0 rounded-full bg-muted-foreground/40" style={aula.cor ? { backgroundColor: aula.cor } : undefined} />
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-[15px] font-medium leading-snug tracking-tight", cancelled && "text-muted-foreground line-through")}>{aula.disciplina_nome}</span>
                    <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3 shrink-0" aria-hidden="true" />{aula.sala || "Local não informado"}</span>
                    <span className="flex flex-wrap gap-2 text-xs font-medium empty:hidden [&:not(:empty)]:mt-2">
                      {upcoming && <span className="rounded-full bg-muted px-2 py-1">Próxima aula</span>}
                      {ended && !cancelled && <span className="text-muted-foreground">Encerrada</span>}
                      {live && <span className="rounded-full bg-foreground/10 px-2 py-1">Agora</span>}
                      {cancelled && <span className="rounded-full bg-muted px-2 py-1 text-muted-foreground">Cancelada</span>}
                      {aula.tem_prova && <span className="rounded-full bg-amber-500/10 px-2 py-1 text-amber-600 dark:text-amber-400">Prova{aula.prova_info ? ` · ${aula.prova_info.nome}` : ""}</span>}
                    </span>
                  </span>
                </button>
              </li>
            })}
          </ol>}
        </section>
        <section aria-labelledby="daily-tasks" className="space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div><h2 id="daily-tasks" className="text-base font-semibold tracking-tight">Para fazer</h2><p className="mt-1 text-xs text-muted-foreground">{isToday ? "Hoje, amanhã e pendências." : "Prazos em torno da data selecionada."}</p></div>
            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{pending} {pending === 1 ? "pendente" : "pendentes"}</span>
          </div>
          {tasks.length === 0 ? <div className="flex items-center gap-3 rounded-3xl border border-dashed border-border p-5">
            <CheckCircle2 className="size-6 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div><p className="text-sm font-medium">Tudo tranquilo por aqui</p><p className="mt-1 text-xs text-muted-foreground">Nenhuma tarefa com prazo neste período.</p></div>
          </div> : <div className="space-y-5">{groups.filter(group => group.items.length > 0).map(group => {
            const collapsible = group.id === "overdue" && group.items.length > 3
            const expanded = !collapsible || expandedDate === date
            return <section key={group.id} aria-label={group.label} className="space-y-3">
              {collapsible ? <button type="button" aria-expanded={expanded} aria-controls="overdue-items"
                onClick={() => setExpandedDate(expanded ? null : date)}
                className="shell-touch flex min-h-11 w-full items-center justify-between rounded-xl bg-muted px-3 text-sm font-medium">
                <span id={`tasks-${group.id}`}>{group.label} · {group.items.length}</span><span>{expanded ? "Recolher" : "Ver tarefas"}</span>
              </button> : <h3 id={`tasks-${group.id}`} className="flex items-center justify-between text-sm font-medium">
                {group.label}<span className="tabular-nums text-muted-foreground">{group.items.length}</span>
              </h3>}
              {expanded && <div id={group.id === "overdue" ? "overdue-items" : undefined} className="space-y-3">{group.items.map((tarefa, index) => tarefa.task && onToggleTask ?
                <TaskCard compact key={tarefa.id} index={index} task={{ ...tarefa.task, status: tarefa.concluida ? "CONCLUIDA" : "PENDENTE" }}
                  disciplineName={tarefa.disciplina_nome} disciplineColor={tarefa.disciplina_cor}
                  onSelect={() => onSelectTask?.(tarefa)} onToggle={onToggleTask} onEdit={onEditTask} onDelete={onDeleteTask} /> :
                <button key={tarefa.id} type="button" onClick={() => onSelectTask?.(tarefa)} className="shell-touch min-h-16 w-full rounded-3xl border border-border/40 bg-card p-4 text-left text-sm font-medium">
                  <span className="block">{tarefa.titulo}</span>{" "}
                  <span className="mt-2 block">{tarefa.contexto === "ACADEMICO" && tarefa.disciplina_nome
                    ? <DisciplineTag discipline={tarefa.disciplina_nome} color={tarefa.disciplina_cor} />
                    : <ContextBadge context={tarefa.contexto as Task["context"]} />}</span>
                </button>
              )}</div>}
            </section>
          })}</div>}
        </section>
      </>}
    </div>
  )
}
