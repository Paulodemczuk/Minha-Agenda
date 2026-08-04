import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

type MetricCardProps = {
  label: string
  value: string | number
  icon: LucideIcon
  accent: "indigo" | "red" | "amber" | "cyan"
}

const ACCENTS: Record<MetricCardProps["accent"], string> = {
  indigo: "bg-indigo-500/10 text-indigo-400 ring-indigo-500/20",
  red: "bg-red-500/10 text-red-400 ring-red-500/20",
  amber: "bg-amber-500/10 text-amber-400 ring-amber-500/20",
  cyan: "bg-cyan-500/10 text-cyan-400 ring-cyan-500/20",
}

export function MetricCard({ label, value, icon: Icon, accent }: MetricCardProps) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 backdrop-blur-md transition-colors hover:border-border/80 shadow-sm">
      <div className={cn("flex size-11 items-center justify-center rounded-lg ring-1", ACCENTS[accent])}>
        <Icon className="size-5" />
      </div>
      <div className="flex flex-col">
        <span className="text-2xl font-semibold tabular-nums text-foreground">{value}</span>
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
      </div>
    </div>
  )
}
