"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { Check, HelpCircle, Loader2, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { type Semester } from "@/lib/semesters"
import {
  DISCIPLINE_COLORS,
  parseUnbSchedule,
  type Discipline,
  type DisciplineFormValues,
} from "@/lib/disciplines"

interface DisciplineModalProps {
  open: boolean
  editing: Discipline | null
  error: string | null
  submitting: boolean
  semesters: Semester[]
  selectedSemesterId: string
  onClose: () => void
  onSubmit: (values: DisciplineFormValues) => void
}

const EMPTY: DisciplineFormValues = {
  semestreId: "",
  name: "",
  acronym: "",
  code: "",
  professor: "",
  scheduleCode: "",
  color: DISCIPLINE_COLORS[0].value,
  workload: 60,
  hoursPerClass: 2,
  absenceLimit: 15,
  absences: 0,
}

export function DisciplineModal({
  open,
  editing,
  error,
  submitting,
  semesters,
  selectedSemesterId,
  onClose,
  onSubmit,
}: DisciplineModalProps) {
  const [values, setValues] = useState<DisciplineFormValues>(EMPTY)
  const [showTooltip, setShowTooltip] = useState(false)

  useEffect(() => {
    if (!open) return
    if (editing) {
      setValues({
        semestreId: editing.semestreId,
        name: editing.name,
        acronym: editing.acronym || "",
        code: editing.code || "",
        professor: editing.professor || "",
        room: editing.room || "",
        scheduleCode: (editing.scheduleCode || "").toUpperCase(),
        color: editing.color || DISCIPLINE_COLORS[0].value,
        workload: editing.workload || 60,
        hoursPerClass: editing.hoursPerClass || 2,
        absenceLimit: editing.absenceLimit || 15,
        absences: editing.absences || 0,
      })
    } else {
      const defaultSemId = selectedSemesterId || (semesters.length > 0 ? semesters[0].id : "")
      setValues({
        ...EMPTY,
        semestreId: defaultSemId,
      })
    }
  }, [open, editing, selectedSemesterId, semesters])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose()
    }
    if (open) document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open, onClose])

  if (!open) return null

  const schedulePreview = parseUnbSchedule(values.scheduleCode)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onSubmit({
      ...values,
      scheduleCode: values.scheduleCode.toUpperCase(),
    })
  }

  function setField<K extends keyof DisciplineFormValues>(key: K, value: DisciplineFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }))
  }

  const hPerClass = values.hoursPerClass > 0 ? values.hoursPerClass : 2
  const currentAbsentClasses = Math.floor(values.absences / hPerClass)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="discipline-modal-title"
        className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-border p-5">
          <div>
            <h2 id="discipline-modal-title" className="text-lg font-semibold text-foreground">
              {editing ? "Editar Disciplina" : "Nova Disciplina"}
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Preencha as informações da disciplina na sua agenda.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            aria-label="Fechar"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        {error && (
          <div className="border-b border-red-500/30 bg-red-500/10 px-5 py-3 text-sm font-medium text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-col">
          <div className="flex flex-col gap-4 overflow-y-auto p-5">
            {/* Seletor de Semestre no Modal (visível se estiver criando ou se veio de 'Todos os Semestres') */}
            {semesters.length > 0 && (!selectedSemesterId || !editing) && (
              <Field label="Semestre Letivo *" htmlFor="semestreId">
                <select
                  id="semestreId"
                  required
                  value={values.semestreId}
                  onChange={(e) => setField("semestreId", e.target.value)}
                  className={inputClass}
                >
                  {semesters.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </Field>
            )}

            <Field label="Nome da Disciplina *" htmlFor="name">
              <input
                id="name"
                required
                autoComplete="off"
                value={values.name}
                onChange={(e) => setField("name", e.target.value)}
                placeholder="Estruturas de Dados 2"
                className={inputClass}
              />
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Sigla" htmlFor="acronym">
                <input
                  id="acronym"
                  autoComplete="off"
                  value={values.acronym}
                  onChange={(e) => setField("acronym", e.target.value.toUpperCase())}
                  placeholder="EDA2"
                  className={inputClass}
                />
              </Field>
              <Field label="Código" htmlFor="code">
                <input
                  id="code"
                  autoComplete="off"
                  value={values.code}
                  onChange={(e) => setField("code", e.target.value.toUpperCase())}
                  placeholder="CIC0004"
                  className={cn(inputClass, "font-mono")}
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Professor" htmlFor="professor">
                <input
                  id="professor"
                  autoComplete="off"
                  value={values.professor}
                  onChange={(e) => setField("professor", e.target.value)}
                  placeholder="Prof. Eduardo"
                  className={inputClass}
                />
              </Field>
              <Field label="Sala / Local" htmlFor="room">
                <input
                  id="room"
                  autoComplete="off"
                  value={values.room || ""}
                  onChange={(e) => setField("room", e.target.value)}
                  placeholder="PAT AT 04/12"
                  className={inputClass}
                />
              </Field>
            </div>


            <Field
              label="Código de Horário UnB"
              htmlFor="scheduleCode"
              tooltip="Digite a notação UnB como 24T23 ou 35M12 para preencher os horários automaticamente."
              showTooltip={showTooltip}
              onToggleTooltip={() => setShowTooltip((s) => !s)}
              onOpenTooltip={() => setShowTooltip(true)}
              onCloseTooltip={() => setShowTooltip(false)}
            >
              <input
                id="scheduleCode"
                autoComplete="off"
                value={values.scheduleCode}
                onChange={(e) => setField("scheduleCode", e.target.value.toUpperCase())}
                placeholder="24T23"
                className={cn(inputClass, "font-mono")}
              />
              {schedulePreview && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-300">
                  <Check className="size-3.5" aria-hidden="true" />
                  {schedulePreview}
                </p>
              )}
            </Field>

            {/* Color picker */}
            <div>
              <span className="mb-2 block text-sm font-medium text-foreground">Cor da Disciplina</span>
              <div className="flex flex-wrap gap-2.5">
                {DISCIPLINE_COLORS.map((c) => {
                  const selected = values.color === c.value
                  return (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setField("color", c.value)}
                      className={cn(
                        "relative flex size-9 items-center justify-center rounded-full transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        selected && "ring-2 ring-offset-2 ring-offset-card",
                      )}
                      style={{ backgroundColor: c.value, ...(selected ? { boxShadow: `0 0 0 2px ${c.value}` } : {}) }}
                      aria-label={c.name}
                      aria-pressed={selected}
                      title={c.name}
                    >
                      {selected && <Check className="size-4 text-white" aria-hidden="true" />}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Field label="Carga Horária" htmlFor="workload">
                <NumberInput
                  id="workload"
                  value={values.workload}
                  onChange={(n) => setField("workload", n)}
                  suffix="h"
                />
              </Field>
              <Field label="Horas/Encontro" htmlFor="hoursPerClass">
                <NumberInput
                  id="hoursPerClass"
                  value={values.hoursPerClass}
                  onChange={(n) => setField("hoursPerClass", n)}
                  suffix="h"
                />
              </Field>
              <Field label="Limite de Faltas" htmlFor="absenceLimit">
                <NumberInput
                  id="absenceLimit"
                  value={values.absenceLimit}
                  onChange={(n) => setField("absenceLimit", n)}
                  suffix="h"
                />
              </Field>
            </div>

            {/* Edição de faltas na área de ajuste */}
            <div className="rounded-xl border border-border bg-background/50 p-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-foreground">Ajustar Faltas Atuais</span>
                  <p className="text-xs text-muted-foreground">
                    Equivale a <strong className="text-foreground">{currentAbsentClasses} aulas</strong> faltadas.
                  </p>
                </div>
                <div className="w-28">
                  <NumberInput
                    id="absences"
                    value={values.absences}
                    onChange={(n) => setField("absences", n)}
                    suffix="h"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border p-5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {submitting && <Loader2 className="size-4 animate-spin" />}
              {editing ? "Salvar Alterações" : "Criar Disciplina"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const inputClass =
  "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 transition-colors focus:border-ring focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"

function Field({
  label,
  htmlFor,
  children,
  tooltip,
  showTooltip,
  onToggleTooltip,
  onOpenTooltip,
  onCloseTooltip,
}: {
  label: string
  htmlFor: string
  children: React.ReactNode
  tooltip?: string
  showTooltip?: boolean
  onToggleTooltip?: () => void
  onOpenTooltip?: () => void
  onCloseTooltip?: () => void
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center gap-1.5">
        <label htmlFor={htmlFor} className="text-sm font-medium text-foreground">
          {label}
        </label>
        {tooltip && (
          <span className="relative inline-flex">
            <button
              type="button"
              onClick={onToggleTooltip}
              onMouseEnter={onOpenTooltip}
              onMouseLeave={onCloseTooltip}
              className="text-muted-foreground transition-colors hover:text-foreground"
              aria-label="Ajuda"
            >
              <HelpCircle className="size-4" aria-hidden="true" />
            </button>
            {showTooltip && (
              <span className="absolute bottom-full left-1/2 z-20 mb-2 w-56 -translate-x-1/2 rounded-lg border border-border bg-popover px-3 py-2 text-xs leading-relaxed text-popover-foreground shadow-xl">
                {tooltip}
              </span>
            )}
          </span>
        )}
      </div>
      {children}
    </div>
  )
}

function NumberInput({
  id,
  value,
  onChange,
  suffix,
}: {
  id: string
  value: number
  onChange: (n: number) => void
  suffix?: string
}) {
  const [valStr, setValStr] = useState<string>(String(value))

  useEffect(() => {
    setValStr(String(value))
  }, [value])

  return (
    <div className="relative">
      <input
        id={id}
        type="number"
        min={0}
        value={valStr}
        onChange={(e) => {
          const raw = e.target.value
          setValStr(raw)
          if (raw !== "") {
            const num = Number(raw)
            if (!isNaN(num)) onChange(num)
          }
        }}
        onBlur={() => {
          if (valStr === "" || isNaN(Number(valStr))) {
            setValStr("0")
            onChange(0)
          }
        }}
        className={cn(inputClass, "pr-7 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none")}
      />
      {suffix && (
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
          {suffix}
        </span>
      )}
    </div>
  )
}
