"use client"

import { useEffect, useState } from "react"
import { CalendarDays, Plus, Search } from "lucide-react"
import {
  cleanErrorMessage,
  type Semester,
  type SemesterFormValues,
} from "@/lib/semesters"
import { SemesterCard } from "@/components/semester-card"
import { SemesterModal } from "@/components/semester-modal"

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"
const API_URL = `${API_BASE}/semestres`

export default function Page() {
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Semester | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")

  const fetchSemesters = async () => {
    try {
      setLoading(true)
      const res = await fetch(API_URL)
      if (!res.ok) throw new Error("Erro ao carregar semestres.")
      const data = await res.json()

      const mapped: Semester[] = data.map(
        (s: { id: string; nome: string; data_inicio: string; data_fim: string }) => ({
          id: s.id,
          name: s.nome,
          startDate: s.data_inicio,
          endDate: s.data_fim,
        }),
      )
      setSemesters(mapped)
    } catch (err) {
      console.error("Erro ao buscar semestres:", err)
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
      const res = await fetch(`${API_URL}/${semester.id}`, {
        method: "DELETE",
      })
      if (res.status === 204) {
        setSemesters((prev) => prev.filter((s) => s.id !== semester.id))
      }
    } catch (err) {
      console.error("Erro ao deletar semestre:", err)
    }
  }

  const handleSubmit = async (values: SemesterFormValues) => {
    setError(null)
    setSubmitting(true)

    const isEdit = Boolean(editing)
    const url = isEdit ? `${API_URL}/${editing!.id}` : `${API_URL}/`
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
        return
      }

      await fetchSemesters()
      closeModal()
    } catch (err) {
      setError("Não foi possível se conectar ao servidor da API.")
    } finally {
      setSubmitting(false)
    }
  }

  const filteredSemesters = semesters.filter((s) =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  return (
    <main className="min-h-dvh bg-background">
      <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
        {/* Cabeçalho */}
        <header className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card">
              <CalendarDays className="size-5 text-foreground" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  Semestres Letivos
                </h1>
                <span className="inline-flex items-center rounded-full border border-border bg-secondary/80 px-2.5 py-0.5 text-xs font-semibold text-muted-foreground transition-all">
                  {semesters.length}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground text-pretty">
                Gerencie os períodos letivos cadastrados na sua agenda acadêmica.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {/* Campo de Busca Rápida */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                autoComplete="off"
                placeholder="Buscar semestre..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-border bg-card/60 pl-9 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none transition-colors focus:border-zinc-500 focus:ring-2 focus:ring-ring/40 sm:w-48"
              />
            </div>

            <button
              type="button"
              onClick={openCreate}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
