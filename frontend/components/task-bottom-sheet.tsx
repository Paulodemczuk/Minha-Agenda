"use client"

import * as React from "react"
import {
  AlertCircle,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  Flame,
  Pencil,
  RotateCcw,
  Trash2,
  User,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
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

type TaskBottomSheetProps = {
  task: Task | null
  disciplineName?: string
  disciplineColor?: string
  open: boolean
  onClose: () => void
  onToggle: (id: string) => void
  onEdit: (task: Task) => void
  onDelete: (id: string) => void
}

const CONTEXT_BAR_COLORS: Record<string, string> = {
  PROFISSIONAL: "bg-indigo-500",
  ACADEMICO: "bg-emerald-500",
  PESSOAL: "bg-rose-500",
}

export function TaskBottomSheet({
  task,
  disciplineName,
  disciplineColor,
  open,
  onClose,
  onToggle,
  onEdit,
  onDelete,
}: TaskBottomSheetProps) {
  const [confirmingToggle, setConfirmingToggle] = React.useState(false)
  const [confirmingDelete, setConfirmingDelete] = React.useState(false)

  const toggleTimerRef = React.useRef<NodeJS.Timeout | null>(null)
  const deleteTimerRef = React.useRef<NodeJS.Timeout | null>(null)

  React.useEffect(() => {
    setConfirmingToggle(false)
    setConfirmingDelete(false)
    return () => {
      if (toggleTimerRef.current) clearTimeout(toggleTimerRef.current)
      if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current)
    }
  }, [open, task])

  if (!open || !task) return null

  const done = task.status === "CONCLUIDA"
  const level = urgencyLevel(task)
  const diff = daysUntil(task.deadline)
  const isOverdue = !done && diff !== undefined && diff < 0
  const isToday = !done && diff !== undefined && diff === 0

  const handleToggle = () => {
    if (confirmingToggle) {
      if (toggleTimerRef.current) clearTimeout(toggleTimerRef.current)
      setConfirmingToggle(false)
      onToggle(task.id)
      onClose()
    } else {
      setConfirmingToggle(true)
      if (toggleTimerRef.current) clearTimeout(toggleTimerRef.current)
      toggleTimerRef.current = setTimeout(() => {
        setConfirmingToggle(false)
      }, 3000)
    }
  }

  const handleDelete = () => {
    if (confirmingDelete) {
      if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current)
      setConfirmingDelete(false)
      onDelete(task.id)
      onClose()
    } else {
      setConfirmingDelete(true)
      if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current)
      deleteTimerRef.current = setTimeout(() => {
        setConfirmingDelete(false)
      }, 3000)
    }
  }

  const handleEdit = () => {
    onClose()
    onEdit(task)
  }

  const hasDiscipline = Boolean(task.context === "ACADEMICO" && (disciplineName || task.discipline))

  // Determina a cor da barra accent do topo do popup
  const accentColorStyle = disciplineColor && disciplineColor.startsWith("#")
    ? { backgroundColor: disciplineColor }
    : undefined

  const accentColorClass = !accentColorStyle
    ? CONTEXT_BAR_COLORS[task.context] || "bg-primary"
    : ""

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      {/* Backdrop com desfoque */}
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Container Responsivo: Bottom Sheet em Mobile, Modal no Desktop com Barra de Cor no Topo */}
      <div className="relative z-50 w-full max-w-lg overflow-hidden rounded-t-2xl sm:rounded-2xl border border-border bg-card shadow-2xl transition-all duration-200 flex flex-col max-h-[90vh]">
        {/* Barra de Destaque Colorida no Topo (Accent Bar) */}
        <div
          style={accentColorStyle}
          className={cn("h-1.5 w-full shrink-0", accentColorClass)}
        />

        <div className="p-6 flex flex-col gap-5 overflow-y-auto">
          {/* Header com badges e fechar */}
          <div className="flex items-center justify-between border-b border-border/50 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              {hasDiscipline ? (
                <DisciplineTag
                  discipline={disciplineName || "Disciplina"}
                  color={disciplineColor}
                />
              ) : (
                <ContextBadge context={task.context} />
              )}

              <DeadlineBadge
                label={deadlineLabel(task.deadline)}
                overdue={isOverdue}
                today={isToday}
              />
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Título e Descrição Completa */}
          <div className="flex flex-col gap-2">
            <h2 className={cn("text-lg font-bold text-foreground tracking-tight", done && "line-through text-muted-foreground font-normal")}>
              {task.title}
            </h2>
            {task.description ? (
              <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">
                {task.description}
              </p>
            ) : (
              <p className="text-xs italic text-muted-foreground/60">
                Sem descrição cadastrada.
              </p>
            )}
          </div>

          {/* Painel de Detalhes com Destaque de Cor */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-border/80 bg-muted/40 p-4">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                <Clock className="size-3 text-muted-foreground/80" />
                Esforço Estimado
              </span>
              <div className="flex items-center gap-2 pt-0.5">
                <EffortMeter effort={task.effort} />
                <span className="text-xs font-semibold text-foreground">{task.effort} de 5</span>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                <Flame className="size-3 text-amber-400" />
                Score de Urgência
              </span>
              <div className="flex items-center gap-1.5 font-mono text-sm font-bold text-foreground pt-0.5">
                {level === "overdue" && <Flame className="size-4 text-destructive animate-pulse" />}
                <span>{task.score.toFixed(1)} pts</span>
              </div>
            </div>
          </div>

          {/* Botões de Ação sem o texto "(2x)" */}
          <div className="flex flex-col gap-2 pt-2 border-t border-border/50 sm:flex-row sm:justify-end">
            {/* Botão de Concluir / Desconcluir */}
            <Button
              type="button"
              variant={confirmingToggle ? "default" : done ? "outline" : "default"}
              onClick={handleToggle}
              className={cn(
                "w-full sm:w-auto font-semibold transition-all",
                confirmingToggle
                  ? done
                    ? "bg-amber-500 hover:bg-amber-600 text-white"
                    : "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : done
                    ? "border-amber-500/40 text-amber-400 hover:bg-amber-500/10"
                    : "bg-emerald-600 hover:bg-emerald-700 text-white",
              )}
            >
              {confirmingToggle ? (
                <>
                  <AlertCircle className="size-4 mr-1.5" />
                  {done ? "Confirmar Reabertura?" : "Confirmar Conclusão?"}
                </>
              ) : done ? (
                <>
                  <RotateCcw className="size-4 mr-1.5" />
                  Desconcluir Tarefa
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4 mr-1.5" />
                  Concluir Tarefa
                </>
              )}
            </Button>

            {/* Botão de Editar */}
            <Button
              type="button"
              variant="outline"
              onClick={handleEdit}
              className="w-full sm:w-auto"
            >
              <Pencil className="size-4 mr-1.5" />
              Editar
            </Button>

            {/* Botão de Excluir */}
            <Button
              type="button"
              variant={confirmingDelete ? "destructive" : "outline"}
              onClick={handleDelete}
              className={cn(
                "w-full sm:w-auto font-semibold transition-all",
                !confirmingDelete && "border-destructive/40 text-destructive hover:bg-destructive/10",
              )}
            >
              <Trash2 className="size-4 mr-1.5" />
              {confirmingDelete ? "Confirmar Exclusão?" : "Excluir Tarefa"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
