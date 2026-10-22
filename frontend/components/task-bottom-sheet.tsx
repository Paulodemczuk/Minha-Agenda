"use client"

import * as React from "react"
import {
  CheckCircle2,
  Clock,
  Flame,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react"
import { BottomSheet } from "@/components/ui/bottom-sheet"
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
  onToggle: (id: string) => void | Promise<void>
  onEdit: (task: Task) => void
  onDelete: (id: string) => void | Promise<void>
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
  const [pending, setPending] = React.useState(false)
  const busy = React.useRef(false)
  const [error, setError] = React.useState<string | null>(null)
  const [confirmingDelete, setConfirmingDelete] = React.useState(false)

  const deleteTimerRef = React.useRef<NodeJS.Timeout | null>(null)

  React.useEffect(() => {
    setError(null)
    setConfirmingDelete(false)
    return () => {
      if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current)
    }
  }, [open, task])

  if (!task) return null

  const done = task.status === "CONCLUIDA"
  const level = urgencyLevel(task)
  const diff = daysUntil(task.deadline)
  const isOverdue = !done && diff !== undefined && diff < 0
  const isToday = !done && diff !== undefined && diff === 0

  async function run(action: (id: string) => void | Promise<void>) {
    if (busy.current || !task) return
    busy.current = true
    setPending(true)
    setError(null)
    try { await action(task.id); onClose() }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível atualizar a tarefa.") }
    finally { busy.current = false; setPending(false) }
  }

  const handleDelete = () => {
    if (confirmingDelete) {
      if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current)
      setConfirmingDelete(false)
      void run(onDelete)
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
    <BottomSheet dismissible={!pending} open={open} onOpenChange={(next) => { if (!next) onClose() }} title={task.title}>
        {/* Barra de Destaque Colorida no Topo (Accent Bar) */}
        <div
          style={accentColorStyle}
          className={cn("h-1.5 w-full shrink-0", accentColorClass)}
        />

        <div className="flex flex-col gap-5 pt-4">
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

          </div>

          {/* Título e Descrição Completa */}
          <div className="flex flex-col gap-2">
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

          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {/* Botões de Ação sem o texto "(2x)" */}
          <div className="flex flex-col gap-2 pt-2 border-t border-border/50 sm:flex-row sm:justify-end">
            {/* Botão de Concluir / Desconcluir */}
            <Button
              type="button"
              disabled={pending}
              variant={done ? "outline" : "default"}
              onClick={() => void run(onToggle)}
              className={cn(
                "w-full sm:w-auto font-semibold transition-[transform,opacity]",
                done ? "text-muted-foreground" : "bg-foreground text-background",
              )}
            >
              {done ? (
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
              disabled={pending}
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
              disabled={pending}
              variant={confirmingDelete ? "destructive" : "outline"}
              onClick={handleDelete}
              className={cn(
                "w-full sm:w-auto font-semibold transition-[transform,opacity]",
                !confirmingDelete && "border-destructive/40 text-destructive hover:bg-destructive/10",
              )}
            >
              <Trash2 className="size-4 mr-1.5" />
              {confirmingDelete ? "Confirmar Exclusão?" : "Excluir Tarefa"}
            </Button>
          </div>
        </div>
    </BottomSheet>
  )
}
