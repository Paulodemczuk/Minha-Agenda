"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { CalendarRange, ChevronRight, Pencil, Trash2 } from "lucide-react"
import { formatBrDate, getSemesterStatus, type Semester } from "@/lib/semesters"
import { StatusBadge } from "@/components/status-badge"

interface SemesterCardProps {
  semester: Semester
  onEdit: (semester: Semester) => void
  onDelete: (semester: Semester) => void
}

export function SemesterCard({ semester, onEdit, onDelete }: SemesterCardProps) {
  const [confirming, setConfirming] = useState(false)
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const status = getSemesterStatus(semester.startDate, semester.endDate)

  const handleDeleteClick = () => {
    if (confirming) {
      if (timerRef.current) clearTimeout(timerRef.current)
      setConfirming(false)
      onDelete(semester)
    } else {
      setConfirming(true)
      timerRef.current = setTimeout(() => {
        setConfirming(false)
      }, 3000)
    }
  }

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  return (
    <div className="visual-card item-enter relative flex min-w-0 flex-col justify-between">
      {/* Área Clicável Principal do Semestre -> Leva para Disciplinas */}
      <Link
        href={`/disciplinas?semestre_id=${semester.id}`}
        className="shell-touch flex flex-col gap-3 rounded-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold text-foreground  transition-colors">
                {semester.name}
              </h3>
              <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 " />
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
              <CalendarRange className="size-4 shrink-0" aria-hidden="true" />
              <span>
                {formatBrDate(semester.startDate)} a {formatBrDate(semester.endDate)}
              </span>
            </div>
          </div>
          <StatusBadge status={status} />
        </div>
      </Link>

      {/* Rodapé Limpo de Ações (Editar e Excluir) */}
      <div className="mt-4 flex items-center justify-end gap-1 border-t border-border pt-3">
        <button
          type="button"
          onClick={() => onEdit(semester)}
          className="shell-touch min-h-11 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Pencil className="size-4" aria-hidden="true" />
          Editar
        </button>
        <button
          type="button"
          onClick={handleDeleteClick}
          className={
            confirming
              ? "shell-touch min-h-11 inline-flex items-center gap-1.5 rounded-lg bg-red-500/20 px-3 py-1.5 text-sm font-semibold text-red-700 dark:text-red-300 transition-opacity hover:bg-red-500/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              : "shell-touch min-h-11 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-red-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          }
        >
          <Trash2 className="size-4" aria-hidden="true" />
          {confirming ? "Tem certeza?" : "Excluir"}
        </button>
      </div>
    </div>
  )
}
