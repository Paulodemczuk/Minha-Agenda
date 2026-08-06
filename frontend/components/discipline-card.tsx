"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Award, Calendar, Clock, GraduationCap, MapPin, Pencil, Plus, Trash2, User } from "lucide-react"

import { cn } from "@/lib/utils"
import { getAbsenceInfo, parseUnbSchedule, type Discipline } from "@/lib/disciplines"
import { DisciplineEvaluationsModal } from "@/components/discipline-evaluations-modal"

interface DisciplineCardProps {
  discipline: Discipline
  showSemesterBadge?: boolean
  onEdit: (discipline: Discipline) => void
  onDelete: (id: string) => void
  onRegisterAbsence: (discipline: Discipline) => void
}

const ABSENCE_STYLES = {
  safe: {
    pill: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    bar: "bg-emerald-400",
  },
  warning: {
    pill: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    bar: "bg-amber-400",
  },
  danger: {
    pill: "border-red-500/30 bg-red-500/10 text-red-300",
    bar: "bg-red-400",
  },
} as const

export function DisciplineCard({
  discipline,
  showSemesterBadge = false,
  onEdit,
  onDelete,
  onRegisterAbsence,
}: DisciplineCardProps) {
  const absence = getAbsenceInfo(discipline)
  const styles = ABSENCE_STYLES[absence.level]
  const schedule = parseUnbSchedule(discipline.scheduleCode)

  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const deleteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [confirmingAbsence, setConfirmingAbsence] = useState(false)
  const absenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [isHovered, setIsHovered] = useState(false)
  const [evaluationsModalOpen, setEvaluationsModalOpen] = useState(false)

  useEffect(() => {
    if (!confirmingDelete) return
    deleteTimerRef.current = setTimeout(() => {
      setConfirmingDelete(false)
    }, 3000)
    return () => {
      if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current)
    }
  }, [confirmingDelete])

  useEffect(() => {
    if (!confirmingAbsence) return
    absenceTimerRef.current = setTimeout(() => {
      setConfirmingAbsence(false)
    }, 3000)
    return () => {
      if (absenceTimerRef.current) clearTimeout(absenceTimerRef.current)
    }
  }, [confirmingAbsence])

  function handleDeleteClick() {
    if (confirmingDelete) {
      if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current)
      onDelete(discipline.id)
      return
    }
    setConfirmingDelete(true)
  }

  function handleAbsenceClick() {
    if (confirmingAbsence) {
      if (absenceTimerRef.current) clearTimeout(absenceTimerRef.current)
      setConfirmingAbsence(false)
      onRegisterAbsence(discipline)
      return
    }
    setConfirmingAbsence(true)
  }

  const limitReached = absence.remainingClasses <= 0

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative flex flex-col gap-4 overflow-hidden rounded-xl border border-border bg-card/60 p-5 backdrop-blur-sm transition-all duration-300 hover:bg-card"
      style={{
        borderTopColor: discipline.color,
        borderTopWidth: 3,
        boxShadow: isHovered ? `0 0 25px -5px ${discipline.color}40` : "none",
      }}
    >
      {/* Cabeçalho */}
      <div className="flex items-start gap-3">
        {discipline.acronym && (
          <span
            className="mt-1 inline-flex shrink-0 items-center rounded-md px-2 py-1 text-xs font-bold tracking-wide"
            style={{ backgroundColor: `${discipline.color}22`, color: discipline.color }}
          >
            {discipline.acronym}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="text-pretty text-base font-semibold leading-tight text-foreground">
              {discipline.name}
            </h3>
          </div>

          {/* Badge do Semestre */}
          {showSemesterBadge && discipline.semestreName && (
            <div className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-400">
              <Calendar className="size-3 shrink-0" />
              <span>{discipline.semestreName}</span>
            </div>
          )}

          {discipline.professor && (
            <div className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
              <User className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{discipline.professor}</span>
            </div>
          )}

          {discipline.room && (
            <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate font-medium text-foreground">{discipline.room}</span>
            </div>
          )}
        </div>
      </div>


      {/* Tags */}
      <div className="flex flex-wrap gap-1.5">
        {discipline.code && (
          <span className="rounded-md border border-border bg-secondary/60 px-2 py-0.5 font-mono text-xs text-muted-foreground">
            {discipline.code}
          </span>
        )}
        {discipline.scheduleCode && (
          <span className="rounded-md border border-border bg-secondary/60 px-2 py-0.5 font-mono text-xs text-muted-foreground">
            {discipline.scheduleCode.toUpperCase()}
          </span>
        )}
      </div>
      {schedule && (
        <p className="-mt-2 flex items-center gap-1.5 text-xs text-muted-foreground/80">
          <Clock className="size-3.5 shrink-0" aria-hidden="true" />
          {schedule}
        </p>
      )}

      {/* Controle de faltas */}
      <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-background/40 p-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-muted-foreground">Controle de Faltas</span>
          <span className="font-mono text-foreground">
            {absence.absentClasses} de {absence.limitClasses} aulas faltadas
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className={cn("h-full rounded-full transition-all duration-500 ease-out", styles.bar)}
            style={{ width: `${absence.usedPercent}%` }}
            role="progressbar"
            aria-valuenow={absence.absentClasses}
            aria-valuemin={0}
            aria-valuemax={absence.limitClasses}
          />
        </div>

        <div
          className={cn(
            "inline-flex items-center gap-1.5 self-start rounded-full border px-2.5 py-1 text-xs font-medium",
            styles.pill,
          )}
        >
          {absence.message}
        </div>

        {/* Botão Registrar Falta com Double-Tap limpo */}
        <button
          type="button"
          onClick={handleAbsenceClick}
          disabled={limitReached}
          className={cn(
            "w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            confirmingAbsence
              ? "border-amber-500/40 bg-amber-500/20 text-amber-300 font-semibold"
              : "bg-secondary/60 text-foreground hover:bg-secondary",
          )}
        >
          <Plus className="size-4" aria-hidden="true" />
          {confirmingAbsence ? "Confirmar Falta?" : "Registrar Falta"}
        </button>
      </div>

      {/* Rodapé de ações */}
      <div className="flex items-center justify-between border-t border-border pt-3">
        <Link
          href={`/disciplinas/${discipline.id}/avaliacoes`}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Award className="size-3.5 text-foreground/70" aria-hidden="true" />
          <span>Notas</span>
        </Link>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(discipline)}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Pencil className="size-3.5" aria-hidden="true" />
            Editar
          </button>
          <button
            type="button"
            onClick={handleDeleteClick}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              confirmingDelete
                ? "bg-destructive/15 text-red-400 font-semibold"
                : "text-muted-foreground hover:bg-destructive/15 hover:text-red-400",
            )}
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            {confirmingDelete ? "Tem certeza?" : "Excluir"}
          </button>
        </div>
      </div>

      <DisciplineEvaluationsModal
        open={evaluationsModalOpen}
        onOpenChange={setEvaluationsModalOpen}
        discipline={discipline}
      />
    </div>
  )
}
