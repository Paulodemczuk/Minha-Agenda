"use client"

import * as React from "react"
import { Check, Clock, Pencil, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { daysUntil, deadlineLabel, CONTEXT_LABELS, type Task } from "@/lib/tasks"
import { ContextBadge, DeadlineBadge, DisciplineTag, EffortMeter } from "@/components/task-badges"

type TaskCardProps = {
  task: Task
  disciplineName?: string
  disciplineColor?: string
  index?: number
  compact?: boolean
  onSelect?: (task: Task) => void
  onToggle: (id: string) => void | Promise<void>
  onEdit?: (task: Task) => void
  onDelete?: (id: string) => void | Promise<void>
}

const actionClass = "shell-touch relative z-10 flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground active:scale-[0.97] active:opacity-90 transition-transform duration-150 ease-out focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"

export function TaskCard({ task, disciplineName, disciplineColor, index = 0, compact = false, onSelect, onToggle, onEdit, onDelete }: TaskCardProps) {
  const done = task.status === "CONCLUIDA"
  const diff = daysUntil(task.deadline)
  const [pending, setPending] = React.useState(false)
  const busy = React.useRef(false)
  const [error, setError] = React.useState<string | null>(null)
  const [confirmingDelete, setConfirmingDelete] = React.useState(false)
  const deleteTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  React.useEffect(() => () => { if (deleteTimer.current) clearTimeout(deleteTimer.current) }, [])

  async function run(action: (id: string) => void | Promise<void>) {
    if (busy.current) return
    busy.current = true
    setPending(true)
    setError(null)
    try { await action(task.id) }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível atualizar a tarefa.") }
    finally { busy.current = false; setPending(false) }
  }

  function remove() {
    if (!onDelete) return
    if (confirmingDelete) {
      if (deleteTimer.current) clearTimeout(deleteTimer.current)
      setConfirmingDelete(false)
      void run(onDelete)
    } else {
      setConfirmingDelete(true)
      deleteTimer.current = setTimeout(() => setConfirmingDelete(false), 3000)
    }
  }

  return (
    <div className="item-enter" style={{ animationDelay: `${Math.min(Math.max(index, 0), 8) * 25}ms` }}>
      <article className="relative rounded-[22px] border border-border/40 bg-card/70 p-3 shadow-xs">
        {onSelect && <button type="button" onClick={() => onSelect(task)}
          aria-label={`Abrir detalhes: ${task.title}`}
          className="absolute inset-0 rounded-[22px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" />}
        <div className="pointer-events-none relative flex items-start gap-2">
          <button type="button" role="checkbox" aria-checked={done} aria-busy={pending}
            aria-label={`${done ? "Reabrir" : "Concluir"}: ${task.title}`} disabled={pending}
            onClick={() => void run(onToggle)} className={cn(actionClass, "pointer-events-auto")}>
            <span className="task-check relative flex size-6 items-center justify-center rounded-full border border-muted-foreground/50" data-done={done}>
              <span className="task-check-fill absolute inset-0 rounded-full bg-foreground" />
              <Check className="task-check-icon relative size-4 stroke-[2.75] text-background" aria-hidden="true" />
            </span>
          </button>
          <div className="min-w-0 flex-1 py-2 pr-2">
            <h3 className={cn("text-[15px] font-medium leading-snug tracking-tight", done && "text-muted-foreground line-through")}>{task.title}</h3>
            {task.description && !compact && <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{task.description}</p>}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {task.context === "ACADEMICO" && disciplineName
                ? <DisciplineTag discipline={disciplineName} color={disciplineColor} />
                : compact ? <span className="text-xs text-muted-foreground">{CONTEXT_LABELS[task.context]}</span> : <ContextBadge context={task.context} />}
              {!task.deadline && <span className="text-xs text-muted-foreground">Sem prazo</span>}
              {task.deadline && <span className="flex items-center gap-1 tabular-nums">
                <Clock className="size-3 text-muted-foreground" aria-hidden="true" />
                {compact ? <span className={cn("text-xs", !done && diff !== undefined && diff < 0 ? "text-rose-700 dark:text-rose-400" : "text-muted-foreground")}>{deadlineLabel(task.deadline)}</span> : <DeadlineBadge label={deadlineLabel(task.deadline)} overdue={!done && diff !== undefined && diff < 0} today={!done && diff === 0} />}
              </span>}
            </div>
          </div>
        </div>
        {!compact && <div className="pointer-events-none relative mt-2 flex items-center justify-between gap-2 border-t border-border/40 pt-1">
          <div className="flex items-center gap-2 pl-2 text-xs tabular-nums text-muted-foreground">
            <span aria-label={`Prioridade: ${task.score.toFixed(1)} pontos`} title="Pontuação usada para ordenar a fila; valores maiores aparecem primeiro.">Prioridade · {task.score.toFixed(1)} pts</span>
            <span aria-label={`Esforço: ${task.effort} de 5`}><EffortMeter effort={task.effort} /></span>
          </div>
          <div className="pointer-events-auto flex gap-2">
            {onEdit && <button type="button" onClick={() => onEdit(task)} aria-label="Editar tarefa" disabled={pending} className={actionClass}><Pencil className="size-4" /></button>}
            {onDelete && <button type="button" onClick={remove} aria-label={confirmingDelete ? "Confirmar exclusão da tarefa" : "Excluir tarefa"} disabled={pending}
              className={cn(actionClass, confirmingDelete && "w-auto gap-1 bg-destructive/10 px-3 text-destructive")}>
              <Trash2 className="size-4" />{confirmingDelete && <span className="text-xs">Confirmar?</span>}
            </button>}
          </div>
        </div>}
        {error && <p role="alert" className="relative mt-2 text-xs text-destructive">{error}</p>}
      </article>
    </div>
  )
}
