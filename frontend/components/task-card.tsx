"use client"

import * as React from "react"
import {
  BookOpen,
  Briefcase,
  Check,
  Clock,
  Flame,
  Pencil,
  RotateCcw,
  Trash2,
  User,
} from "lucide-react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import {
  daysUntil,
  deadlineLabel,
  urgencyLevel,
  type Task,
} from "@/lib/tasks"
import {
  ContextBadge,
  DeadlineBadge,
  DisciplineTag,
  EffortMeter,
} from "@/components/task-badges"

type TaskCardProps = {
  task: Task
  disciplineName?: string
  disciplineColor?: string
  onSelect?: (task: Task) => void
  onToggle: (id: string) => void
  onEdit: (task: Task) => void
  onDelete: (id: string) => void
}

const CONTEXT_BAR_COLORS: Record<string, string> = {
  PROFISSIONAL: "bg-indigo-500",
  ACADEMICO: "bg-emerald-500",
  PESSOAL: "bg-rose-500",
}

export function TaskCard({
  task,
  disciplineName,
  disciplineColor,
  onSelect,
  onToggle,
  onEdit,
  onDelete,
}: TaskCardProps) {
  const done = task.status === "CONCLUIDA"
  const level = urgencyLevel(task)
  const diff = daysUntil(task.deadline)
  const isOverdue = !done && diff !== undefined && diff < 0
  const isToday = !done && diff !== undefined && diff === 0

  // Padrão de Confirmação em 2 Toques para o checkbox rápido do card
  const [confirmingToggle, setConfirmingToggle] = React.useState(false)
  const [confirmingDelete, setConfirmingDelete] = React.useState(false)

  const toggleTimerRef = React.useRef<NodeJS.Timeout | null>(null)
  const deleteTimerRef = React.useRef<NodeJS.Timeout | null>(null)

  React.useEffect(() => {
    return () => {
      if (toggleTimerRef.current) clearTimeout(toggleTimerRef.current)
      if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current)
    }
  }, [])

  const handleCheckboxClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (confirmingToggle) {
      if (toggleTimerRef.current) clearTimeout(toggleTimerRef.current)
      setConfirmingToggle(false)
      onToggle(task.id)
    } else {
      setConfirmingToggle(true)
      if (toggleTimerRef.current) clearTimeout(toggleTimerRef.current)
      toggleTimerRef.current = setTimeout(() => {
        setConfirmingToggle(false)
      }, 3000)
    }
  }

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (confirmingDelete) {
      if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current)
      setConfirmingDelete(false)
      onDelete(task.id)
    } else {
      setConfirmingDelete(true)
      if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current)
      deleteTimerRef.current = setTimeout(() => {
        setConfirmingDelete(false)
      }, 3000)
    }
  }

  const handleCardClick = () => {
    onSelect?.(task)
  }

  const hasDiscipline = Boolean(task.context === "ACADEMICO" && (disciplineName || task.discipline))

  const accentColorStyle = disciplineColor && disciplineColor.startsWith("#")
    ? { backgroundColor: disciplineColor }
    : undefined

  const accentColorClass = !accentColorStyle
    ? CONTEXT_BAR_COLORS[task.context] || "bg-primary"
    : ""

  return (
    <TooltipProvider>
      <div
        onClick={handleCardClick}
        title="Toque para abrir detalhes e ações"
        className={cn(
          "group relative flex items-start overflow-hidden rounded-xl border border-border bg-card/90 p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/30 hover:shadow-md select-none cursor-pointer",
          done && "opacity-60 bg-muted/20 border-border/50 hover:translate-y-0",
        )}
      >
        {/* Barra Lateral Accent de Cor */}
        <div
          style={accentColorStyle}
          className={cn("absolute left-0 top-0 bottom-0 w-1", accentColorClass)}
        />

        {/* Checkbox de Conclusão em 2 Toques (Quadradinho de 16px) */}
        <div className="pt-0.5 pl-1 shrink-0">
          <button
            type="button"
            role="checkbox"
            aria-checked={done}
            onClick={handleCheckboxClick}
            className={cn(
              "peer size-4 shrink-0 rounded border border-foreground/40 bg-background shadow-sm flex items-center justify-center transition-all cursor-pointer hover:border-foreground/80",
              confirmingToggle
                ? done
                  ? "border-amber-500 bg-amber-500/10 text-amber-400 ring-2 ring-amber-500/20"
                  : "border-emerald-500 bg-emerald-500/10 text-emerald-400 ring-2 ring-emerald-500/20"
                : done
                  ? "bg-primary text-primary-foreground border-primary"
                  : "",
            )}
            title={
              confirmingToggle
                ? done
                  ? "Toque novamente para desconcluir"
                  : "Toque novamente para confirmar a conclusão"
                : done
                  ? "Toque 2x para desconcluir"
                  : "Toque 2x para concluir"
            }
          >
            {confirmingToggle && done && (
              <RotateCcw className="size-3 text-amber-400 stroke-[2.5]" />
            )}
            {confirmingToggle && !done && (
              <Check className="size-3 text-emerald-400 stroke-[3]" />
            )}
            {done && !confirmingToggle && (
              <Check className="size-3 stroke-[3]" />
            )}
          </button>
        </div>

        {/* Conteúdo Central */}
        <div className="min-w-0 flex-1 pl-1">
          <h3
            className={cn(
              "text-pretty text-sm font-semibold text-foreground tracking-tight",
              done && "text-muted-foreground line-through font-normal",
            )}
          >
            {task.title}
          </h3>
          {task.description ? (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground/80">
              {task.description}
            </p>
          ) : null}

          {/* Linha de Metadados com Mini Ícones */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {hasDiscipline ? (
              <div className="flex items-center gap-1">
                <DisciplineTag
                  discipline={disciplineName || "Disciplina"}
                  color={disciplineColor}
                />
              </div>
            ) : (
              <div className="flex items-center gap-1">
                {task.context === "PROFISSIONAL" && <Briefcase className="size-3 text-indigo-400" />}
                {task.context === "PESSOAL" && <User className="size-3 text-rose-400" />}
                <ContextBadge context={task.context} />
              </div>
            )}

            {task.deadline && (
              <div className="flex items-center gap-1 text-xs">
                <Clock className="size-3 text-muted-foreground/60" />
                <DeadlineBadge
                  label={deadlineLabel(task.deadline)}
                  overdue={isOverdue}
                  today={isToday}
                />
              </div>
            )}
          </div>
        </div>

        {/* Coluna Direita: Score Minimalista + Esforço + Ações (visíveis no hover ou ao tocar no card) */}
        <div className="flex flex-col items-end gap-2 shrink-0">
          <Tooltip>
            <TooltipTrigger asChild>
              <div
                className={cn(
                  "inline-flex cursor-default items-center gap-1 rounded-md border px-2.5 py-0.5 text-xs font-bold font-mono tabular-nums transition-all",
                  level === "overdue"
                    ? "bg-destructive/15 text-destructive border-destructive/30 shadow-sm"
                    : level === "urgent"
                      ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                      : "bg-muted/70 text-muted-foreground border-border/40",
                )}
              >
                {level === "overdue" ? <Flame className="size-3 text-destructive animate-pulse" /> : null}
                <span>{task.score.toFixed(1)}</span>
                <span className="text-[10px] font-normal text-muted-foreground/60 ml-0.5">pts</span>
              </div>
            </TooltipTrigger>
            <TooltipContent side="left">
              Score de Urgência S = (C * E) / sqrt(D).
            </TooltipContent>
          </Tooltip>

          {/* Bolinhas de Esforço posicionadas abaixo do Score */}
          <div className="pt-0.5" title={`Esforço: ${task.effort} de 5`}>
            <EffortMeter effort={task.effort} />
          </div>

          <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 mt-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onEdit(task)
              }}
              aria-label="Editar tarefa"
              className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Pencil className="size-3.5" />
            </button>

            <button
              type="button"
              onClick={handleDeleteClick}
              aria-label="Excluir tarefa"
              className={cn(
                "flex h-7 items-center justify-center rounded-md px-2 text-xs font-medium transition-colors",
                confirmingDelete
                  ? "bg-destructive/20 text-destructive border border-destructive/40 font-semibold"
                  : "text-muted-foreground hover:bg-destructive/10 hover:text-destructive",
              )}
              title={confirmingDelete ? "Clique novamente para apagar" : "Apagar tarefa"}
            >
              <Trash2 className="size-3.5 mr-0.5 inline-block text-destructive" />
              {confirmingDelete && <span>Confirmar?</span>}
            </button>
          </div>
        </div>
      </div>
    </TooltipProvider>
  )
}
