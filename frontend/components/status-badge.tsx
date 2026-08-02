import { cn } from "@/lib/utils"
import { STATUS_META, type SemesterStatus } from "@/lib/semesters"

export function StatusBadge({ status }: { status: SemesterStatus }) {
  const meta = STATUS_META[status]
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
        meta.className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} aria-hidden="true" />
      {meta.label}
    </span>
  )
}
