"use client"

import { useEffect, useState } from "react"
import { useAppResume } from "@/lib/use-app-resume"
import { CalendarDays, Plus, Search } from "lucide-react"
import {
  cleanErrorMessage,
  fetchSemestersCached,
  type Semester,
  type SemesterFormValues,
} from "@/lib/semesters"
import { SemesterCard } from "@/components/semester-card"
import { SemesterModal } from "@/components/semester-modal"

import { API_BASE, getApiBase } from "@/lib/api-config"
import { clearCache, getCachedData, setCachedData } from "@/lib/api-cache"
import { toast } from "sonner"

export default function SemestresPage() {
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Semester | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const cached = getCachedData<Semester[]>("semestres_list")
    if (cached && cached.length > 0) {
      setSemesters(cached)
      setLoading(false)
    }
  }, [])

  const fetchSemesters = async (forceRefresh = false) => {
    try {
      const mapped = await fetchSemestersCached(forceRefresh)
      setSemesters(mapped)
    } catch (err) {
      console.error("Erro ao carregar semestres:", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSemesters()
  }, [])

  const openCreate = () => {
    setEditing(null)
    setError(null)
    setModalOpen(true)
  }
  useAppResume(() => { if (!loading) void fetchSemesters(true) })

  const openEdit = (semester: Semester) => {
    setEditing(semester)
    setError(null)
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setError(null)
  }

  const handleDelete = async (semester: Semester) => {
    try {
      const res = await fetch(`${getApiBase()}/semestres/${semester.id}`, {
        method: "DELETE",
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(cleanErrorMessage(data?.detail) || "Erro ao deletar semestre.")
      }
      clearCache("semestres")
      clearCache("schedule")
      setSemesters((prev) => prev.filter((s) => s.id !== semester.id))
      setCachedData(
        "semestres_list",
        semesters.filter((s) => s.id !== semester.id),
      )
      toast.success(`Semestre ${semester.name} excluído com sucesso!`)
    } catch (err: any) {
      console.error("Erro ao deletar semestre:", err)
      const msg = err.message || "Não foi possível excluir o semestre."
      setError(msg)
      toast.error(msg)
    }
  }

  const handleSubmit = async (values: SemesterFormValues) => {
    setError(null)
    setSubmitting(true)

    const isEdit = Boolean(editing)
    const url = isEdit ? `${getApiBase()}/semestres/${editing!.id}` : `${getApiBase()}/semestres/`
    const method = isEdit ? "PUT" : "POST"

    const body = JSON.stringify({
      nome: values.name,
      data_inicio: values.startDate,
      data_fim: values.endDate,
    })

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body,
      })

      if (!res.ok) {
        const errData = await res.json()
        const message = cleanErrorMessage(errData.detail)
        setError(message)
        toast.error(message)
        return
      }

      clearCache("semestres")
      clearCache("schedule")
      await fetchSemesters()
      closeModal()
      toast.success(isEdit ? "Semestre atualizado com sucesso!" : "Semestre criado com sucesso!")
    } catch (err) {
      const msg = "Não foi possível se conectar ao servidor da API."
      setError(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const filteredSemesters = semesters.filter((s) =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  return (
    <main className="min-h-dvh w-full overflow-x-hidden bg-background">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Cabeçalho Responsivo */}
        <header className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card">
              <CalendarDays className="size-5 text-foreground" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="page-title">
                  Semestres Letivos
                </h1>
                <span
                  className="inline-flex items-center rounded-full border border-border bg-secondary/80 px-2.5 py-0.5 text-xs font-semibold text-muted-foreground transition-[transform,opacity]"
                  suppressHydrationWarning
                >
                  {mounted ? semesters.length : 0}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground text-pretty">
                Gerencie os períodos letivos cadastrados na sua agenda acadêmica.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {/* Campo de Busca Rápida */}
            <div className="relative w-full sm:w-48">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                autoComplete="off"
                placeholder="Buscar semestre..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-border bg-card/60 pl-9 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none transition-colors focus:border-zinc-500 focus:ring-2 focus:ring-ring/40"
              />
            </div>

            <button
              type="button"
              onClick={openCreate}
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 sm:w-auto"
            >
              <Plus className="size-4" aria-hidden="true" />
              Novo Semestre
            </button>
          </div>
        </header>

        {/* Listagem */}
        {loading ? (
          <div className="mt-16 flex justify-center text-sm text-muted-foreground">
            Carregando semestres do banco de dados...
          </div>
        ) : filteredSemesters.length === 0 ? (
          <div className="mt-16 flex flex-col items-center justify-center gap-3 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl border border-border bg-card">
              <CalendarDays className="size-6 text-muted-foreground" aria-hidden="true" />
            </div>
            <div>
              <p className="font-medium text-foreground">
                {searchQuery ? "Nenhum semestre encontrado para a busca" : "Nenhum semestre cadastrado"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {searchQuery ? "Tente buscar por outro termo." : "Clique em “Novo Semestre” para começar."}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSemesters.map((semester) => (
              <SemesterCard
                key={semester.id}
                semester={semester}
                onEdit={openEdit}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>

      <SemesterModal
        open={modalOpen}
        editing={editing}
        error={error}
        submitting={submitting}
        onClose={closeModal}
        onSubmit={handleSubmit}
      />
    </main>
  )
}
