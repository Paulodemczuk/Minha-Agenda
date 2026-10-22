import { cn } from "@/lib/utils"
import { CONTEXT_LABELS, type TaskContext } from "@/lib/tasks"

const CONTEXT_STYLES: Record<TaskContext, string> = {
  PROFISSIONAL: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20",
  ACADEMICO: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  PESSOAL: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20",
}

export function ContextBadge({ context }: { context: TaskContext }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        CONTEXT_STYLES[context],
      )}
    >
      {CONTEXT_LABELS[context]}
    </span>
  )
}

export function EffortMeter({ effort }: { effort: number }) {
  return (
    <span className="inline-flex items-center gap-1" title={`Esforço ${effort} de 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <span
          key={i}
          className={cn(
            "size-1.5 rounded-full",
            i < effort ? "bg-foreground/80" : "bg-muted-foreground/30",
          )}
        />
      ))}
    </span>
  )
}

export function DeadlineBadge({
  label,
  overdue,
  today,
}: {
  label: string
  overdue: boolean
  today: boolean
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium border",
        overdue
          ? "bg-destructive/15 text-destructive border-destructive/30"
          : today
            ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30"
            : "bg-muted text-muted-foreground border-border/40",
      )}
    >
      {label}
    </span>
  )
}

export function DisciplineTag({ discipline, color }: { discipline: string; color?: string }) {
  if (color && color.startsWith("#")) {
    return (
      <span
        style={{
          backgroundColor: `${color}20`,
          borderColor: `${color}45`,
          color: "var(--foreground)",
        }}
        className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium shadow-sm transition-[transform,opacity]"
      >
        {discipline}
      </span>
    )
  }

  return (
    <span className="inline-flex items-center rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
      {discipline}
    </span>
  )
}
