"use client"

import { type ScheduleClass, getClassTimeRange, hexToRgba } from "@/lib/schedule"
import { Award, Ban, CalendarOff, CheckCircle2, MapPin, Target } from "lucide-react"

export interface SmartScheduleClass extends ScheduleClass {
  temProva?: boolean
  provaInfo?: {
    id: string
    nome: string
    peso: number
    notaObtida?: number | null
    notaAlvoSs?: number | null
    notaAlvoMs?: number | null
    notaAlvoMm?: number | null
  } | null
}

interface SmartClassCellProps {
  cls: SmartScheduleClass
  onClick: (cls: SmartScheduleClass) => void
  variant?: "grid" | "timeline"
}

function renderTargetBadge(provaInfo: NonNullable<SmartScheduleClass["provaInfo"]>) {
  if (provaInfo.notaObtida !== undefined && provaInfo.notaObtida !== null) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
        <CheckCircle2 className="size-3 shrink-0" />
        Nota: {provaInfo.notaObtida}
      </span>
    )
  }
  if (provaInfo.notaAlvoSs !== undefined && provaInfo.notaAlvoSs !== null) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
        <Target className="size-3 shrink-0" />
        Meta SS: {provaInfo.notaAlvoSs.toFixed(1)}
      </span>
    )
  }

  if (provaInfo.notaAlvoMs !== undefined && provaInfo.notaAlvoMs !== null) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-400">
        <Target className="size-3 shrink-0" />
        Meta MS: {provaInfo.notaAlvoMs.toFixed(1)}
      </span>
    )
  }
  if (provaInfo.notaAlvoMm !== undefined && provaInfo.notaAlvoMm !== null) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400">
        <Target className="size-3 shrink-0" />
        Meta MM: {provaInfo.notaAlvoMm.toFixed(1)}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-400">
      <Target className="size-3 shrink-0" />
      Inatingível (Já era)
    </span>
  )
}

export function SmartClassCell({ cls, onClick, variant = "grid" }: SmartClassCellProps) {
  const dimmed = cls.status !== "normal"
  const isTimeline = variant === "timeline"
  const temProva = cls.temProva && cls.provaInfo

  return (
    <button
      type="button"
      onClick={() => onClick(cls)}
      style={{
        backgroundColor: temProva
          ? "rgba(239, 68, 68, 0.12)"
          : hexToRgba(cls.color, dimmed ? 0.04 : 0.1),
        borderColor: temProva
          ? "#ef4444"
          : hexToRgba(cls.color, dimmed ? 0.15 : 0.4),
        boxShadow: temProva
          ? "0 0 16px rgba(239, 68, 68, 0.3)"
          : dimmed
          ? "none"
          : `0 0 14px ${hexToRgba(cls.color, 0.2)}`,
      }}
      className={`shell-touch group relative flex h-full w-full flex-col gap-1 overflow-hidden rounded-lg border p-2.5 text-left transition-[transform,opacity] active:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        dimmed ? "opacity-40" : ""
      } ${isTimeline ? "min-h-20" : ""}`}
    >
      {/* barra lateral colorida */}
      <span
        className="absolute inset-y-0 left-0 w-1 rounded-l-lg"
        style={{ backgroundColor: temProva ? "#ef4444" : cls.color }}
        aria-hidden
      />

      <div className="flex items-center justify-between gap-1 pl-1.5 min-w-0">
        <span className="text-xs font-bold tracking-tight text-foreground truncate">{cls.acronym}</span>
        {temProva && (
          <span className="inline-flex items-center gap-1 rounded-md bg-red-500/20 text-red-500 font-bold px-1.5 py-0.5 text-xs">
            <Award className="size-3 shrink-0" />
            PROVA
          </span>
        )}
        {cls.status === "cancelada" && <Ban className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />}
        {cls.status === "feriado" && <CalendarOff className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />}
      </div>

      <div className="flex items-center gap-1 pl-1.5 text-xs text-muted-foreground min-w-0">
        <MapPin className="size-3 shrink-0" aria-hidden />
        <span className="truncate">{cls.room}</span>
      </div>

      {isTimeline && <span className="pl-1.5 text-xs text-muted-foreground">{getClassTimeRange(cls)}</span>}

      {/* Exibição em destaque da Prova e Nota Alvo Dinâmica */}
      {temProva && cls.provaInfo ? (
        <div className="mt-auto pl-1.5 flex flex-col gap-0.5">
          <span className="text-xs font-semibold text-red-400 truncate">
            {cls.provaInfo.nome} (Peso {cls.provaInfo.peso})
          </span>
          {renderTargetBadge(cls.provaInfo)}
        </div>
      ) : cls.status === "normal" ? (
        <span
          className="mt-auto ml-1.5 inline-flex max-w-[calc(100%-6px)] items-center rounded-full px-1.5 py-0.5 text-xs font-medium truncate"
          style={{
            backgroundColor: hexToRgba(cls.remainingClasses <= 2 ? "#ef4444" : cls.color, 0.15),
            color: cls.remainingClasses <= 2 ? "var(--destructive)" : "var(--foreground)",
          }}
        >
          Restam {cls.remainingClasses} aulas
        </span>
      ) : (
        <span className="mt-auto ml-1.5 inline-flex w-fit items-center rounded-full bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
          {cls.note ?? (cls.status === "feriado" ? "Feriado" : "Aula cancelada")}
        </span>
      )}
    </button>
  )
}
