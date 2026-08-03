"use client"

import { type ScheduleClass, getClassTimeRange, hexToRgba } from "@/lib/schedule"
import { CalendarCheck, CalendarOff, Check, ChevronRight, MapPin, UserX, X } from "lucide-react"
import { useEffect, useState } from "react"

interface ClassBottomSheetProps {
  cls: ScheduleClass | null
  onClose: () => void
  onRegisterAbsence?: (cls: ScheduleClass) => Promise<void> | void
  onCancelClass?: (cls: ScheduleClass) => Promise<void> | void
  onUncancelClass?: (cls: ScheduleClass) => Promise<void> | void
  onViewDetails?: (cls: ScheduleClass) => void
}

type ActionState = "idle" | "confirming" | "success"

export function ClassBottomSheet({
  cls,
  onClose,
  onRegisterAbsence,
  onCancelClass,
  onUncancelClass,
  onViewDetails,
}: ClassBottomSheetProps) {
  const open = cls !== null

  const [absenceState, setAbsenceState] = useState<ActionState>("idle")
  const [cancelState, setCancelState] = useState<ActionState>("idle")
  const [cancelSuccessMsg, setCancelSuccessMsg] = useState<string>("")

  useEffect(() => {
    if (!open) {
      setAbsenceState("idle")
      setCancelState("idle")
      setCancelSuccessMsg("")
      return
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onClose])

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

  const handleAbsenceClick = async () => {
    if (!cls || cls.hasAbsenceRegistered || cls.status === "cancelada") return
    if (absenceState === "idle") {
      setAbsenceState("confirming")
      setCancelState("idle")
    } else if (absenceState === "confirming") {
      setAbsenceState("success")
      if (onRegisterAbsence) await onRegisterAbsence(cls)
    }
  }

  const handleCancelClick = async () => {
    if (!cls) return
    const isCurrentlyCanceled = cls.status === "cancelada"

    if (isCurrentlyCanceled) {
      // Fluxo de Descancelar / Restaurar Aula
      if (cancelState === "idle") {
        setCancelState("confirming")
        setAbsenceState("idle")
      } else if (cancelState === "confirming") {
        setCancelSuccessMsg("Aula Restaurada!")
        setCancelState("success")
        if (onUncancelClass) await onUncancelClass(cls)
      }
    } else {
      // Fluxo de Cancelar Aula
      if (cancelState === "idle") {
        setCancelState("confirming")
        setAbsenceState("idle")
      } else if (cancelState === "confirming") {
        setCancelSuccessMsg("Aula Cancelada com Sucesso!")
        setCancelState("success")
        if (onCancelClass) await onCancelClass(cls)
      }
    }
  }

  return (
    <div
      className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      {/* backdrop */}
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* drawer */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={cls ? `Detalhes de ${cls.name}` : undefined}
        className={`absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-white/10 bg-card pb-[env(safe-area-inset-bottom)] transition-transform duration-300 ease-out ${
          open ? "translate-y-0" : "translate-y-full"
        }`}
      >
        {/* handle */}
        <div className="flex justify-center pt-3">
          <span className="h-1.5 w-10 rounded-full bg-white/20" aria-hidden />
        </div>

        {cls && (
          <div className="px-5 pb-6 pt-4">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span
                  className="mt-1 flex size-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold"
                  style={{
                    backgroundColor: hexToRgba(cls.color, 0.15),
                    color: cls.color,
                    boxShadow: `0 0 14px ${hexToRgba(cls.color, 0.25)}`,
                  }}
                >
                  {cls.acronym}
                </span>
                <div>
                  <h2 className="text-balance text-lg font-semibold leading-tight text-foreground">{cls.name}</h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">{getClassTimeRange(cls)}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Fechar"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            {/* infos em tempo real */}
            <div className="mb-5 flex flex-col gap-3 rounded-xl bg-secondary/50 p-4">
              <div className="flex items-center gap-3 text-sm">
                <MapPin className="size-4 text-muted-foreground" aria-hidden />
                <span className="text-foreground">{cls.room}</span>
              </div>
              <div className="h-px bg-white/10" />
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Faltas restantes</span>
                <span
                  className="font-semibold transition-all"
                  style={{ color: cls.remainingClasses <= 2 ? "#f87171" : cls.color }}
                >
                  {cls.status === "cancelada"
                    ? `Restam ${cls.remainingClasses} aulas (Aula Cancelada)`
                    : `Restam ${cls.remainingClasses} aulas`}
                </span>
              </div>
            </div>

            {/* ações com bloqueio de falta única e opção de descancelar aula */}
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                disabled={cls.hasAbsenceRegistered || cls.status === "cancelada" || absenceState === "success"}
                onClick={handleAbsenceClick}
                className={`flex h-12 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all ${
                  cls.status === "cancelada" || cls.hasAbsenceRegistered
                    ? "bg-muted/40 text-muted-foreground opacity-60 cursor-not-allowed border border-white/10"
                    : absenceState === "success"
                      ? "bg-emerald-600 text-white"
                      : absenceState === "confirming"
                        ? "bg-amber-600 text-white animate-pulse"
                        : "bg-primary text-primary-foreground hover:opacity-90"
                }`}
              >
                {cls.status === "cancelada" ? (
                  <>
                    <CalendarOff className="size-4" aria-hidden />
                    Aula Cancelada (Faltas Bloqueadas)
                  </>
                ) : cls.hasAbsenceRegistered ? (
                  <>
                    <Check className="size-4 text-emerald-400" aria-hidden />
                    Falta Registrada nesta Aula
                  </>
                ) : absenceState === "success" ? (
                  <>
                    <Check className="size-5" aria-hidden />
                    Falta Registrada!
                  </>
                ) : absenceState === "confirming" ? (
                  <>
                    <UserX className="size-4" aria-hidden />
                    Confirmar Falta?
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
                disabled={cancelState === "success"}
                onClick={handleCancelClick}
                className={`flex h-12 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-all ${
                  cls.status === "cancelada" && cancelState !== "success"
                    ? cancelState === "confirming"
                      ? "border-emerald-500 bg-emerald-600 text-white animate-pulse"
                      : "border-emerald-500/50 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                    : cancelState === "confirming"
                      ? "border-red-500 bg-red-600 text-white animate-pulse"
                      : cancelState === "success"
                        ? "border-emerald-500 bg-emerald-600 text-white"
                        : "border-white/10 bg-secondary text-foreground hover:bg-muted"
                }`}
              >
                {cancelState === "success" ? (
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
                onClick={() => onViewDetails && onViewDetails(cls)}
                className="flex h-12 items-center justify-center gap-2 rounded-xl text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Ver Detalhes
                <ChevronRight className="size-4" aria-hidden />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
