"use client"

import { useEffect, useRef, useState } from "react"
import { AlertCircle, Loader2, X } from "lucide-react"
import type { Semester, SemesterFormValues } from "@/lib/semesters"

interface SemesterModalProps {
  open: boolean
  editing: Semester | null
  error: string | null
  submitting?: boolean
  onClose: () => void
  onSubmit: (values: SemesterFormValues) => void
}

const emptyForm: SemesterFormValues = { name: "", startDate: "", endDate: "" }

export function SemesterModal({
  open,
  editing,
  error,
  submitting = false,
  onClose,
  onSubmit,
}: SemesterModalProps) {
  const [form, setForm] = useState<SemesterFormValues>(emptyForm)
  const firstFieldRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setForm(
        editing
          ? { name: editing.name, startDate: editing.startDate, endDate: editing.endDate }
          : emptyForm,
      )
      const t = setTimeout(() => firstFieldRef.current?.focus(), 50)
      return () => clearTimeout(t)
    }
  }, [open, editing])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    document.addEventListener("keydown", onKey)
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = ""
    }
  }, [open, onClose])

  if (!open) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(form)
  }

  const inputClass =
    "w-full rounded-lg border border-border bg-background/60 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none transition-colors focus:border-zinc-500 focus:ring-2 focus:ring-ring/40 [color-scheme:dark]"

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="semester-modal-title"
    >
      <button
        type="button"
        aria-label="Fechar modal"
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-card/95 p-6 shadow-2xl backdrop-blur-xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="semester-modal-title" className="text-lg font-semibold text-foreground">
              {editing ? "Editar Semestre" : "Novo Semestre"}
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Preencha as informações do período letivo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <X className="size-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-3 text-sm text-red-300"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="name" className="text-sm font-medium text-foreground">
              Nome do Semestre
            </label>
            <input
              ref={firstFieldRef}
              id="name"
              type="text"
              required
              autoComplete="off"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Ex: 2026.1"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="startDate" className="text-sm font-medium text-foreground">
                Data de Início
              </label>
              <input
                id="startDate"
                type="date"
                required
                autoComplete="off"
                value={form.startDate}
                onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="endDate" className="text-sm font-medium text-foreground">
                Data de Término
              </label>
              <input
                id="endDate"
                type="date"
                required
                autoComplete="off"
                value={form.endDate}
                onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-2 flex items-center justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
            >
              {submitting && <Loader2 className="size-4 animate-spin" />}
              {submitting ? "Salvando..." : "Salvar Semestre"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
