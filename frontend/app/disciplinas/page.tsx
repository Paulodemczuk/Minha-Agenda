"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { BookOpen, Calendar, ChevronRight, Plus, Search } from "lucide-react"
import { cleanErrorMessage, fetchSemestersCached, type Semester } from "@/lib/semesters"
import {
  type Discipline,
  type DisciplineFormValues,
} from "@/lib/disciplines"
import { DisciplineCard } from "@/components/discipline-card"
import { DisciplineModal } from "@/components/discipline-modal"

import { API_BASE, getApiBase } from "@/lib/api-config"
import { clearCache, getCachedData, setCachedData } from "@/lib/api-cache"
import { getTodayLocalDateString } from "@/lib/tasks"
import { toast } from "sonner"
import { useAppResume } from "@/lib/use-app-resume"

function getActiveSemesterId(sems: Semester[]): string {
  if (!sems || sems.length === 0) return ""
  const todayStr = getTodayLocalDateString()
  const active = sems.find((s) => s.startDate <= todayStr && todayStr <= s.endDate)
  return active ? active.id : ""
}

export default function DisciplinasPage() {
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [selectedSemesterId, setSelectedSemesterId] = useState<string>("")
  const [disciplines, setDisciplines] = useState<Discipline[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Discipline | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const cachedSem = getCachedData<Semester[]>("semestres_list") || []
    if (cachedSem.length > 0) {
      setSemesters(cachedSem)
      const activeSemId = getActiveSemesterId(cachedSem)
      setSelectedSemesterId(activeSemId)
      const cachedDisc = getCachedData<Discipline[]>(`disciplines_${activeSemId || "all"}`) || []
      if (cachedDisc.length > 0) {
        setDisciplines(cachedDisc)
        setLoading(false)
      }
    }
  }, [])

  // 1. Carregar lista de semestres
  const fetchSemesters = async () => {
    const list = await fetchSemestersCached()
    setSemesters(list)
    return list
  }

  // 2. Carregar disciplinas (do semestre selecionado ou de todos os semestres se selectedSemesterId === "")
  const fetchDisciplines = async (semId?: string, currentSemesters?: Semester[]) => {
    try {
      const cacheKey = `disciplines_${semId || "all"}`
      const cachedDisc = getCachedData<Discipline[]>(cacheKey)

      if (cachedDisc) {
        setDisciplines(cachedDisc)
        setLoading(false)
      } else {
        setLoading(true)
      }

      const url = semId
        ? `${API_BASE}/disciplinas/?semestre_id=${semId}`
        : `${API_BASE}/disciplinas/`
      const res = await fetch(url)
      if (!res.ok) throw new Error("Erro ao carregar disciplinas.")
      const data = await res.json()

      const sMap = new Map((currentSemesters || semesters).map((s) => [s.id, s.name]))

      const mapped: Discipline[] = data.map((d: any) => ({
        id: d.id,
        semestreId: d.semestre_id,
        semestreName: sMap.get(d.semestre_id) || "",
        name: d.nome,
        acronym: d.sigla || "",
        code: d.codigo || "",
        professor: d.professor || "",
        room: d.sala || "",
        scheduleCode: d.codigo_horario || "",
        color: d.cor || "#006633",
        workload: d.carga_horaria,
        hoursPerClass: d.horas_por_encontro,
        absenceLimit: d.limite_faltas_horas,
        absences: d.faltas_atuais_horas,
      }))
      setDisciplines(mapped)
      setCachedData(cacheKey, mapped)
    } catch (err) {
      console.error("Erro ao buscar disciplinas:", err)
    } finally {
      setLoading(false)
    }
  }

  const isInitialMounted = useRef(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const semIdFromUrl = params.get("semestre_id")

    fetchSemesters().then((sems) => {
      let initialSemId = semIdFromUrl !== null ? semIdFromUrl : ""

      if (semIdFromUrl === null && sems.length > 0) {
        const todayStr = new Date().toISOString().split("T")[0]
        // Buscar o semestre ativo (cujo intervalo compreende a data de hoje)
        const activeSemester = sems.find(
          (s) => s.startDate <= todayStr && todayStr <= s.endDate
        )

        if (activeSemester) {
          initialSemId = activeSemester.id
        } else {
          initialSemId = ""
        }
      }

      setSelectedSemesterId(initialSemId)
      fetchDisciplines(initialSemId, sems)
    })
  }, [])


  useEffect(() => {
    if (!isInitialMounted.current) {
      isInitialMounted.current = true
      return
    }
    fetchDisciplines(selectedSemesterId)
  }, [selectedSemesterId])

  const handleOpenCreate = () => {
    setEditing(null)
    setError(null)
    setModalOpen(true)
  }

  const handleOpenEdit = (discipline: Discipline) => {
    setEditing(discipline)
    setError(null)
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setError(null)
  }

  // Ação visual com Double-Tap limpo de Registrar Falta (+ horas por encontro)
  const handleRegisterAbsence = async (discipline: Discipline) => {
    try {
      const res = await fetch(`${getApiBase()}/faltas/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ disciplina_id: discipline.id, data: getTodayLocalDateString() }),
      })

      if (res.ok) {
        const { faltas_atuais_horas: newAbsences } = await res.json()
        const alreadyRegistered = newAbsences === discipline.absences
        // Limpeza de cache O(1) ultraleve: roda apenas nesta acao pontual sem afetar performance
        clearCache("disciplines")
        clearCache("disciplinas_map")
        clearCache("schedule")
        clearCache("agenda_resumo")
        setDisciplines((prev) =>
          prev.map((d) => (d.id === discipline.id ? { ...d, absences: newAbsences } : d)),
        )
        if (alreadyRegistered) {
          toast.info(`A falta de hoje já estava registrada em ${discipline.acronym || discipline.name} (${newAbsences}/${discipline.absenceLimit}h)`)
        } else {
          toast.success(`Falta de hoje registrada em ${discipline.acronym || discipline.name} (${newAbsences}/${discipline.absenceLimit}h)`)
        }
      } else {
        const errData = await res.json().catch(() => null)
        toast.error(typeof errData?.detail === "string" ? errData.detail : "Erro ao registrar falta.")
      }
    } catch (err) {
      console.error("Erro ao registrar falta:", err)
      toast.error("Não foi possível conectar ao servidor.")
    }
  }

  const handleDelete = async (id: string) => {
    const disc = disciplines.find((d) => d.id === id)
    try {
      const res = await fetch(`${getApiBase()}/disciplinas/${id}`, {
        method: "DELETE",
      })
      if (res.status === 204 || res.ok) {
        // Limpeza síncrona instantânea para garantir que a matéria excluída suma imediatamente
        clearCache("disciplines")
        clearCache("disciplinas_map")
        clearCache("schedule")
        clearCache("agenda_resumo")
        setDisciplines((prev) => prev.filter((d) => d.id !== id))
        toast.success(`Disciplina ${disc?.name || ""} excluída com sucesso!`)
      } else {
        toast.error("Erro ao excluir disciplina.")
      }
    } catch (err) {
      console.error("Erro ao deletar disciplina:", err)
      toast.error("Não foi possível conectar ao servidor.")
    }
  }

  const handleSubmit = async (values: DisciplineFormValues) => {
    const targetSemesterId = values.semestreId || selectedSemesterId || (editing ? editing.semestreId : semesters[0]?.id)

    if (!targetSemesterId) {
      setError("Por favor, crie ou selecione um semestre primeiro.")
      toast.error("Selecione um semestre antes de salvar a disciplina.")
      return
    }

    setError(null)
    setSubmitting(true)

    const isEdit = Boolean(editing)
    const url = isEdit ? `${getApiBase()}/disciplinas/${editing!.id}` : `${getApiBase()}/disciplinas/`
    const method = isEdit ? "PUT" : "POST"

    const body = JSON.stringify({
      semestre_id: targetSemesterId,
      nome: values.name,
      sigla: values.acronym || null,
      codigo: values.code || null,
      professor: values.professor || null,
      sala: values.room || null,
      codigo_horario: values.scheduleCode ? values.scheduleCode.toUpperCase() : null,
      cor: values.color,
      carga_horaria: values.workload,
      horas_por_encontro: values.hoursPerClass,
      limite_faltas_horas: values.absenceLimit,
      ...(!isEdit || values.absences !== editing!.absences ? { faltas_atuais_horas: values.absences } : {}),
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

      // Expurgar caches antigos para refletir novas cores/nomes em todas as abas sem impacto de CPU
      clearCache("disciplines")
      clearCache("disciplinas_map")
      clearCache("schedule")
      clearCache("agenda_resumo")
      await fetchDisciplines(selectedSemesterId)
      closeModal()
      toast.success(isEdit ? "Disciplina atualizada com sucesso!" : "Disciplina cadastrada com sucesso!")
    } catch (err) {
      const msg = "Não foi possível se conectar ao servidor da API."
      setError(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const filteredDisciplines = disciplines.filter(
    (d) =>
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.acronym.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.code.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const selectedSemester = semesters.find((s) => s.id === selectedSemesterId)
  useAppResume(() => { if (!loading && !submitting) void fetchDisciplines(selectedSemesterId) })

  return (
    <main className="min-h-dvh w-full overflow-x-hidden bg-background">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Cabeçalho Responsivo */}
        <header className="flex flex-col gap-5 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card">
              <BookOpen className="size-5 text-foreground" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                <Link href="/semestres" className="hover:text-foreground">
                  Semestres
                </Link>
                <ChevronRight className="size-3" />
                <span className="truncate font-medium text-foreground" suppressHydrationWarning>
                  {mounted ? (selectedSemester?.name || "Todos os Semestres") : "Todos os Semestres"}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 sm:gap-2.5">
                <h1 className="page-title">
                  Disciplinas
                </h1>
                <span
                  className="inline-flex items-center rounded-full border border-border bg-secondary/80 px-2.5 py-0.5 text-xs font-semibold text-muted-foreground"
                  suppressHydrationWarning
                >
                  {mounted ? disciplines.length : 0}
                </span>

                {/* Resumo de Faltas Acumuladas */}
                {disciplines.length > 0 && (() => {
                  const totalAbsentClasses = disciplines.reduce((acc, d) => {
                    const hPerClass = d.hoursPerClass > 0 ? d.hoursPerClass : 2
                    return acc + Math.floor(d.absences / hPerClass)
                  }, 0)

                  return (
                    <span
                      className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-300"
                      suppressHydrationWarning
                    >
                      {totalAbsentClasses === 0
                        ? "Nenhuma falta"
                        : `${totalAbsentClasses} ${totalAbsentClasses === 1 ? "falta" : "faltas"}`}
                    </span>
                  )
                })()}
              </div>
            </div>
          </div>

          {/* Controles de Filtro e Busca Responsivos */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <select
              aria-label="Filtrar por semestre"
              value={mounted ? selectedSemesterId : ""}
              onChange={(e) => setSelectedSemesterId(e.target.value)}
              className="w-full rounded-lg border border-border bg-card/60 px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-zinc-500 sm:w-auto"
              suppressHydrationWarning
            >
              <option value="">Todos os Semestres</option>
              {semesters.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-44">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                aria-label="Buscar disciplinas"
                type="text"
                autoComplete="off"
                placeholder="Buscar disciplina..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-border bg-card/60 pl-9 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none transition-colors focus:border-zinc-500 focus:ring-2 focus:ring-ring/40"
              />
            </div>

            <Link
              href="/horarios"
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg border border-border bg-card/80 px-3.5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-secondary sm:w-auto"
            >
              <Calendar className="size-4" aria-hidden="true" />
              Grade Horária
            </Link>

            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 sm:w-auto"
            >
              <Plus className="size-4" aria-hidden="true" />
              Nova Disciplina
            </button>
          </div>
        </header>

        {/* Listagem */}
        {loading ? (
          <div className="mt-16 flex justify-center text-sm text-muted-foreground">
            Carregando disciplinas do banco de dados...
          </div>
        ) : filteredDisciplines.length === 0 ? (
          <div className="mt-16 flex flex-col items-center justify-center gap-3 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl border border-border bg-card">
              <BookOpen className="size-6 text-muted-foreground" aria-hidden="true" />
            </div>
            <div>
              <p className="font-medium text-foreground">
                {searchQuery ? "Nenhuma disciplina encontrada" : "Nenhuma disciplina cadastrada"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {searchQuery
                  ? "Tente buscar por outro termo."
                  : "Clique em “Nova Disciplina” para cadastrar as matérias."}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDisciplines.map((discipline) => (
              <DisciplineCard
                key={discipline.id}
                discipline={discipline}
                showSemesterBadge={!selectedSemesterId}
                onEdit={handleOpenEdit}
                onDelete={handleDelete}
                onRegisterAbsence={handleRegisterAbsence}
              />
            ))}
          </div>
        )}

      </div>

      <DisciplineModal
        open={modalOpen}
        editing={editing}
        error={error}
        submitting={submitting}
        semesters={semesters}
        selectedSemesterId={selectedSemesterId}
        onClose={closeModal}
        onSubmit={handleSubmit}
      />
    </main>
  )
}
