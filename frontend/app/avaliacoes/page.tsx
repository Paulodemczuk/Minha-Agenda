"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  Award,
  BookOpen,
  Calendar,
  ChevronRight,
  Loader2,
  Plus,
  User,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { getSemesterStatus, type Semester } from "@/lib/semesters"
import type { Discipline } from "@/lib/disciplines"
import {
  fetchResumoMencao,
  fetchResumosMencaoBulk,
  type ResumoMencaoResponse,
  type UnBMentionKey,
} from "@/lib/evaluations-api"

import { API_BASE, getApiBase } from "@/lib/api-config"
import { getCachedData, setCachedData, useCacheStore } from "@/lib/api-cache"


const MENTIONS: Record<
  UnBMentionKey,
  { label: string; full: string; badge: string }
> = {
  SS: {
    label: "SS",
    full: "SS - Superior",
    badge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  },
  MS: {
    label: "MS",
    full: "MS - Médio Superior",
    badge: "bg-teal-500/15 text-teal-400 border-teal-500/30",
  },
  MM: {
    label: "MM",
    full: "MM - Médio",
    badge: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  },
  MI: {
    label: "MI",
    full: "MI - Médio Inferior",
    badge: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  },
  II: {
    label: "II",
    full: "II - Inferior",
    badge: "bg-red-500/15 text-red-400 border-red-500/30",
  },
  SR: {
    label: "SR",
    full: "SR - Sem Rendimento",
    badge: "bg-muted text-muted-foreground border-border",
  },
}

type DisciplineItemWithResumo = {
  discipline: Discipline
  resumo: ResumoMencaoResponse | null
}

function findCurrentSemesterId(semesters: Semester[]): string {
  const active = semesters.find(
    (s) => getSemesterStatus(s.startDate, s.endDate) === "andamento",
  )
  if (active) return active.id
  return ""
}

function DisciplineCardItem({ item }: { item: DisciplineItemWithResumo }) {
  const [isHovered, setIsHovered] = useState(false)
  const { discipline: d, resumo } = item

  const mencaoKey = resumo?.mencao_atual
  const mencaoConfig = mencaoKey ? MENTIONS[mencaoKey] : null
  const percent =
    resumo && resumo.total_peso_cadastrado > 0
      ? Math.round(
          (resumo.total_peso_avaliado / resumo.total_peso_cadastrado) * 100,
        )
      : 0

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-card/60 p-5 backdrop-blur-sm transition-all duration-300 hover:bg-card shadow-sm"
      style={{
        borderTopColor: d.color,
        borderTopWidth: 3,
        boxShadow: isHovered ? `0 0 25px -5px ${d.color}50` : "none",
      }}
    >
      <div className="space-y-4">
        {/* Topo do Card */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-foreground">
                {d.name}
              </h3>
              {d.acronym && (
                <span
                  className="rounded px-2 py-0.5 text-xs font-bold"
                  style={{
                    backgroundColor: `${d.color}22`,
                    color: d.color,
                  }}
                >
                  {d.acronym}
                </span>
              )}
            </div>
            {d.professor && (
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                <User className="size-3.5 text-muted-foreground/80" />
                <span>{d.professor}</span>
              </p>
            )}
          </div>

          {/* Badge da Menção */}
          {mencaoConfig ? (
            <div
              className={cn(
                "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-black whitespace-nowrap",
                mencaoConfig.badge,
              )}
            >
              <Award className="size-3.5 shrink-0" />
              <span>{mencaoConfig.label}</span>
            </div>
          ) : (
            <span className="rounded-lg border border-border bg-secondary/40 px-2 py-1 text-[11px] font-semibold text-muted-foreground">
              Sem notas
            </span>
          )}
        </div>

        {/* Estatísticas da Disciplina */}
        <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-background/40 p-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
              Média Ponderada
            </span>
            <span className="text-lg font-extrabold text-foreground">
              {resumo?.media_ponderada != null
                ? resumo.media_ponderada.toFixed(2)
                : "--"}
            </span>
          </div>

          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
              Notas Lançadas
            </span>
            <span className="text-xs font-bold text-foreground">
              {resumo?.total_peso_avaliado || 0} /{" "}
              {resumo?.total_peso_cadastrado || 0} ({percent}%)
            </span>
          </div>
        </div>
      </div>

      {/* Link da Ação */}
      <div className="mt-4 border-t border-border pt-3 flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">
          {resumo?.avaliacoes?.length || 0} avaliações
        </span>
        <Link
          href={`/disciplinas/${d.id}/avaliacoes`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-foreground hover:text-primary transition-colors"
        >
          <span>Provas & Lançar Notas</span>
          <ChevronRight className="size-3.5" />
        </Link>
      </div>
    </div>
  )
}

export default function AvaliacoesPage() {
  const initialCachedSem = getCachedData<Semester[]>("semestres_list") || []
  const initialSemId = findCurrentSemesterId(initialCachedSem)

  const [semestersState, setSemestersState] = useState<Semester[] | null>(null)
  const [selectedSemesterId, setSelectedSemesterId] = useState<string>(initialSemId)
  const [itemsState, setItemsState] = useState<DisciplineItemWithResumo[] | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)

  const cachedSemStore = useCacheStore<Semester[]>("semestres_list", initialCachedSem)
  const semesters = semestersState !== null ? semestersState : (cachedSemStore || [])

  const currentSemId = selectedSemesterId || findCurrentSemesterId(semesters)
  const cacheKey = `avaliacoes_items_${currentSemId || "all"}`
  const cachedItemsStore = useCacheStore<DisciplineItemWithResumo[]>(cacheKey, [])
  const items = itemsState !== null ? itemsState : (cachedItemsStore || [])

  const loading = isLoading && itemsState === null && items.length === 0

  async function loadSemesters() {
    try {
      const cached = getCachedData<Semester[]>("semestres_list")
      if (cached && cached.length > 0) setSemestersState(cached)

      const res = await fetch(`${API_BASE}/semestres/`)
      if (!res.ok) return cached || []
      const data = await res.json()
      const mapped: Semester[] = data.map((s: any) => ({
        id: s.id,
        name: s.nome,
        startDate: s.data_inicio,
        endDate: s.data_fim,
      }))
      setSemestersState(mapped)
      setCachedData("semestres_list", mapped)
      return mapped
    } catch (err) {
      console.error("Erro ao carregar semestres:", err)
      return []
    }
  }

  async function loadDisciplinesAndResumos(semId?: string, currentSemesters?: Semester[]) {
    try {
      const key = `avaliacoes_items_${semId || "all"}`
      const cached = getCachedData<DisciplineItemWithResumo[]>(key)

      if (cached && cached.length > 0) {
        setItemsState(cached)
      }

      const url = semId
        ? `${API_BASE}/disciplinas/?semestre_id=${semId}`
        : `${API_BASE}/disciplinas/`

      const [resDisc, bulkResumos] = await Promise.all([
        fetch(url).then((r) => (r.ok ? r.json() : [])),
        fetchResumosMencaoBulk(semId).catch(() => []),
      ])

      const sMap = new Map((currentSemesters || semesters).map((s) => [s.id, s.name]))
      const resumosMap = new Map(
        bulkResumos.map((r: ResumoMencaoResponse) => [r.disciplina_id, r])
      )

      const mappedDisciplines: Discipline[] = resDisc.map((d: any) => ({
        id: d.id,
        semestreId: d.semestre_id,
        semestreName: sMap.get(d.semestre_id) || "",
        name: d.nome,
        acronym: d.sigla || "",
        code: d.codigo || "",
        professor: d.professor || "",
        scheduleCode: d.codigo_horario || "",
        color: d.cor || "#006633",
        workload: d.carga_horaria || 30,
        hoursPerClass: d.horas_por_encontro || 2,
        absenceLimit: d.limite_faltas_horas || 7,
        absences: d.faltas_atuais_horas || 0,
      }))

      const combined: DisciplineItemWithResumo[] = mappedDisciplines.map((d) => ({
        discipline: d,
        resumo: resumosMap.get(d.id) || null,
      }))

      setItemsState(combined)
      setCachedData(key, combined)
      setIsLoading(false)
    } catch (err) {
      console.error("Erro ao carregar disciplinas e resumos:", err)
      setIsLoading(false)
    }
  }

  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    async function init() {
      const semList = await loadSemesters()
      const currentSemId = findCurrentSemesterId(semList)
      setSelectedSemesterId(currentSemId)
      await loadDisciplinesAndResumos(currentSemId, semList)
    }
    init()
  }, [])

  function handleSemesterChange(semId: string) {
    setItemsState(null)
    setSelectedSemesterId(semId)
    loadDisciplinesAndResumos(semId)
  }

  const activeSemId = selectedSemesterId || currentSemId
  const selectedSemester = semesters.find((s) => s.id === activeSemId)

  return (
    <main className="min-h-dvh w-full overflow-x-hidden bg-background">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Cabeçalho Padronizado */}
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card shadow-sm">
            <Award className="size-5 text-foreground" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <Link href="/semestres" className="hover:text-foreground">
                Semestres
              </Link>
              <ChevronRight className="size-3" />
              <span className="truncate font-medium text-foreground" suppressHydrationWarning>
                {mounted
                  ? selectedSemester?.name || (semesters.length > 0 ? semesters[0].name : "Semestre Atual")
                  : "Semestre Atual"}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 sm:gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Notas & Avaliações
              </h1>
              <span className="inline-flex items-center rounded-full border border-border bg-secondary/80 px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                {mounted ? items.length : 0}
              </span>
            </div>
          </div>
        </div>

        {/* Filtro de Semestres */}
        {mounted && semesters.length > 0 && (
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <select
              value={selectedSemesterId}
              onChange={(e) => handleSemesterChange(e.target.value)}
              className="w-full rounded-lg border border-border bg-card/60 px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-zinc-500 sm:w-auto"
            >
              <option value="">Todos os Semestres</option>
              {semesters.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
          <Loader2 className="size-7 animate-spin text-primary" />
          <p className="text-sm font-medium">Carregando disciplinas e menções...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/30 p-12 text-center">
          <BookOpen className="size-10 text-muted-foreground/30 mb-2" />
          <h3 className="text-sm font-bold text-foreground">
            Nenhuma disciplina encontrada
          </h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm">
            Cadastre disciplinas no seu semestre para começar a lançar provas e acompanhar suas menções.
          </p>
          <Link
            href="/disciplinas"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 shadow-sm"
          >
            <Plus className="size-3.5" />
            Ir para Disciplinas
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => (
            <DisciplineCardItem key={item.discipline.id} item={item} />
          ))}
        </div>
      )}
    </div>
  </main>
  )
}
