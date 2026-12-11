"use client"

import { BottomSheet } from "@/components/ui/bottom-sheet"
import { type ScheduleClass, getClassTimeRange } from "@/lib/schedule"
import { CalendarCheck, CalendarOff, Check, ChevronRight, MapPin, UserX } from "lucide-react"
import { useEffect, useRef, useState } from "react"

interface ClassBottomSheetProps {
  cls: ScheduleClass | null
  onClose: () => void
  onRegisterAbsence?: (cls: ScheduleClass) => Promise<void> | void
  onUndoAbsence?: (cls: ScheduleClass) => Promise<void> | void
  onCancelClass?: (cls: ScheduleClass) => Promise<void> | void
  onUncancelClass?: (cls: ScheduleClass) => Promise<void> | void
  onViewDetails?: (cls: ScheduleClass) => void
}

type ActionState = "idle" | "confirming" | "pending" | "success"

export function ClassBottomSheet({
  cls,
  onClose,
  onRegisterAbsence,
  onUndoAbsence,
  onCancelClass,
  onUncancelClass,
  onViewDetails,
}: ClassBottomSheetProps) {
  const open = cls !== null

  const [absenceState, setAbsenceState] = useState<ActionState>("idle")
  const [undoingAbsence, setUndoingAbsence] = useState(false)
  const [cancelState, setCancelState] = useState<ActionState>("idle")
  const [cancelSuccessMsg, setCancelSuccessMsg] = useState<string>("")

  const [error, setError] = useState<string | null>(null)
  const submitting = useRef(false)
  const pending = absenceState === "pending" || cancelState === "pending"

  useEffect(() => {
    setError(null)
    if (!open) {
      setAbsenceState("idle")
      setCancelState("idle")
      setCancelSuccessMsg("")
      return
    }

  }, [open, cls?.id])

  // Timers de confirmação em 2 toques (Double-Tap)
  useEffect(() => {
    if (absenceState === "confirming") {
      const timer = setTimeout(() => setAbsenceState("idle"), 3000)
      return () => clearTimeout(timer)
    }
    if (absenceState === "success") {
      const timer = setTimeout(() => setAbsenceState("idle"), 2000)
      return () => clearTimeout(timer)
    }
  }, [absenceState])

  useEffect(() => {
    if (cancelState === "confirming") {
      const timer = setTimeout(() => setCancelState("idle"), 3000)
      return () => clearTimeout(timer)
    }
    if (cancelState === "success") {
      const timer = setTimeout(() => {
        setCancelState("idle")
        setCancelSuccessMsg("")
      }, 2000)
      return () => clearTimeout(timer)
    }
  }, [cancelState])

  const runAction = async (action: (() => Promise<void> | void) | undefined, setState: (state: ActionState) => void, successMessage?: string) => {
    if (!action || submitting.current) return
    submitting.current = true
    setError(null)
    setState("pending")
    try {
      await action()
      if (successMessage) setCancelSuccessMsg(successMessage)
      setState("success")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível salvar. Tente novamente.")
      setState("idle")
    } finally {
      submitting.current = false
    }
  }

  const handleAbsenceClick = async () => {
    if (!cls || submitting.current || cls.status === "cancelada") return
    const action = cls.hasAbsenceRegistered ? onUndoAbsence : onRegisterAbsence
    if (!action) return
    if (absenceState === "idle") {
      setAbsenceState("confirming")
      setCancelState("idle")
    } else if (absenceState === "confirming") {
      setUndoingAbsence(Boolean(cls.hasAbsenceRegistered))
      await runAction(() => action(cls), setAbsenceState)
    }
  }

  const handleCancelClick = async () => {
    if (!cls || submitting.current) return
    const action = cls.status === "cancelada" ? onUncancelClass : onCancelClass
    if (!action) return
    if (cancelState === "idle") {
      setCancelState("confirming")
      setAbsenceState("idle")
    } else if (cancelState === "confirming") {
      await runAction(() => action(cls), setCancelState, cls.status === "cancelada" ? "Aula Restaurada!" : "Aula Cancelada com Sucesso!")
    }
  }

  return (
    <BottomSheet dismissible={!pending} open={open} onOpenChange={(next) => { if (!next) onClose() }}
      title={cls?.name || "Detalhes da aula"} description={cls ? getClassTimeRange(cls) : undefined}>
        {cls && (
          <div className="pb-2">
            {/* infos em tempo real */}
            <div className="mb-5 flex flex-col gap-3 rounded-xl bg-secondary/50 p-4">
              <div className="flex items-center gap-3 text-sm">
                <MapPin className="size-4 text-muted-foreground" aria-hidden />
                <span className="text-foreground">{cls.room}</span>
              </div>
              <div className="h-px bg-border" />
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Faltas restantes</span>
                <span
                  className={`font-semibold transition-[transform,opacity] ${cls.remainingClasses <= 2 ? "text-destructive" : ""}`}
                  style={cls.remainingClasses <= 2 ? undefined : { color: cls.color }}
                >
                  {`${cls.remainingClasses === 1 ? "Resta 1 aula" : `Restam ${cls.remainingClasses} aulas`}${cls.status === "cancelada" ? " (Aula Cancelada)" : ""}`}
                </span>
              </div>
            </div>

            {/* ações com bloqueio de falta única e opção de descancelar aula */}
            <div className="flex flex-col gap-2.5">
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <button
                type="button"
                aria-busy={absenceState === "pending"}
                disabled={pending || !(cls.hasAbsenceRegistered ? onUndoAbsence : onRegisterAbsence) || cls.status === "cancelada" || absenceState === "success"}
                onClick={handleAbsenceClick}
                className={`flex h-12 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-[transform,opacity] ${
                  cls.status === "cancelada" || cls.hasAbsenceRegistered
                    ? "bg-muted/40 text-muted-foreground opacity-60 cursor-not-allowed border border-border"
                    : absenceState === "success"
                      ? "bg-success text-success-foreground"
                      : absenceState === "confirming"
                        ? "bg-warning text-warning-foreground animate-pulse"
                        : "bg-primary text-primary-foreground hover:opacity-90"
                }`}
              >
                {absenceState === "pending" ? (undoingAbsence ? "Desfazendo falta…" : "Registrando falta…") : cls.status === "cancelada" ? (
                  <>
                    <CalendarOff className="size-4" aria-hidden />
                    Aula Cancelada (Faltas Bloqueadas)
                  </>
                ) : cls.hasAbsenceRegistered && absenceState !== "confirming" ? (
                  <>
                    <Check className="size-4 text-success" aria-hidden />
                    {onUndoAbsence ? "Desfazer Falta" : "Falta Registrada nesta Aula"}
                  </>
                ) : absenceState === "success" ? (
                  <>
                    <Check className="size-5" aria-hidden />
                    {undoingAbsence ? "Falta desfeita!" : "Falta Registrada!"}
                  </>
                ) : absenceState === "confirming" ? (
                  <>
                    <UserX className="size-4" aria-hidden />
                    {cls.hasAbsenceRegistered ? "Confirmar desfazer falta?" : "Confirmar Falta?"}
                  </>
                ) : (
                  <>
                    <UserX className="size-4" aria-hidden />
                    Registrar Falta
                  </>
                )}
              </button>

              <button
                type="button"
                aria-busy={cancelState === "pending"}
                disabled={pending || !(cls.status === "cancelada" ? onUncancelClass : onCancelClass) || cancelState === "success"}
                onClick={handleCancelClick}
                className={`flex h-12 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-[transform,opacity] ${
                  cls.status === "cancelada" && cancelState !== "success"
                    ? cancelState === "confirming"
                      ? "border-success bg-success text-success-foreground animate-pulse"
                      : "border-success/50 bg-success/10 text-success hover:bg-success/20"
                    : cancelState === "confirming"
                      ? "border-destructive bg-destructive text-destructive-foreground animate-pulse"
                      : cancelState === "success"
                        ? "border-success bg-success text-success-foreground"
                        : "border-border bg-secondary text-foreground hover:bg-muted"
                }`}
              >
                {cancelState === "pending" ? "Salvando aula…" : cancelState === "success" ? (
                  <>
                    <Check className="size-5" aria-hidden />
                    {cancelSuccessMsg}
                  </>
                ) : cls.status === "cancelada" ? (
                  cancelState === "confirming" ? (
                    <>
                      <CalendarCheck className="size-4" aria-hidden />
                      Confirmar Restauração?
                    </>
                  ) : (
                    <>
                      <CalendarCheck className="size-4" aria-hidden />
                      Restaurar Aula (Desfazer Cancelamento)
                    </>
                  )
                ) : cancelState === "confirming" ? (
                  <>
                    <CalendarOff className="size-4" aria-hidden />
                    Confirmar Cancelamento?
                  </>
                ) : (
                  <>
                    <CalendarOff className="size-4" aria-hidden />
                    Cancelar esta Aula
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={pending}
                onClick={() => onViewDetails && onViewDetails(cls)}
                className="flex h-12 items-center justify-center gap-2 rounded-xl text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Ver Detalhes
                <ChevronRight className="size-4" aria-hidden />
              </button>
            </div>
          </div>
        )}
    </BottomSheet>
  )
}
