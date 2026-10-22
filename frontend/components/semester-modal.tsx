"use client"

import { useEffect, useState } from "react"
import { AlertCircle, Loader2 } from "lucide-react"
import { BottomSheet } from "@/components/ui/bottom-sheet"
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

  useEffect(() => {
    if (open) {
      setForm(
        editing
          ? { name: editing.name, startDate: editing.startDate, endDate: editing.endDate }
          : emptyForm,
      )
    }
  }, [open, editing])

  if (!open) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(form)
  }

  const inputClass =
    "w-full rounded-lg border border-border bg-background/60 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none transition-colors focus:border-zinc-500 focus:ring-2 focus:ring-ring/40"

  return (
    <BottomSheet open={open} onOpenChange={next => { if (!next) onClose() }}
      dismissible={!submitting} title={editing ? "Editar Semestre" : "Novo Semestre"}
      description="Preencha as informações do período letivo.">
        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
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

          <div className="form-actions mt-2 justify-end">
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
    </BottomSheet>
  )
}
