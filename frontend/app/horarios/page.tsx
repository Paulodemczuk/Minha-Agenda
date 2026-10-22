"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  type ScheduleClass,
  type WeekDay,
  WEEK_DAYS,
  getWeekDatesForOffset,
  parseApiDisciplineToSchedule,
  type ApiDisciplineItem,
} from "@/lib/schedule"
import { WeeklySchedule } from "@/components/weekly-schedule"
import { TodayTimeline } from "@/components/today-timeline"
import { ClassBottomSheet } from "@/components/class-bottom-sheet"
import { Calendar, CalendarRange, ChevronLeft, ChevronRight, LayoutGrid, ListChecks } from "lucide-react"

import { API_BASE, getApiBase } from "@/lib/api-config"
import { clearCache, getCachedData, setCachedData, useCacheStore } from "@/lib/api-cache"
import { getTodayLocalDateString } from "@/lib/tasks"
import { fetchSemestersCached } from "@/lib/semesters"
import { toast } from "sonner"

type MobileView = "day" | "week"


interface ApiSemester {
  id: string
  nome: string
  data_inicio: string
  data_fim: string
}

interface ApiCancelamento {
  id: string
  disciplina_id: string
  data: string
  motivo?: string
}

const LOCAL_STORAGE_ABSENCES_KEY = "minha_agenda_faltas_registradas"

function getStoredRegisteredAbsences(): Set<string> {
  if (typeof window === "undefined") return new Set()
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_ABSENCES_KEY)
    if (!raw) return new Set()
    return new Set(JSON.parse(raw))
  } catch (e) {
    return new Set()
  }
}

function saveRegisteredAbsence(disciplineId: string, dateStr?: string) {
  if (typeof window === "undefined" || !dateStr) return
  try {
    const current = getStoredRegisteredAbsences()
    const key = `${disciplineId}-${dateStr}`
    current.add(key)
    localStorage.setItem(LOCAL_STORAGE_ABSENCES_KEY, JSON.stringify(Array.from(current)))
  } catch (e) {
    console.error("Erro ao salvar falta no localStorage:", e)
  }
}

function removeRegisteredAbsence(disciplineId: string, dateStr?: string) {
  if (typeof window === "undefined" || !dateStr) return
  try {
    const current = getStoredRegisteredAbsences()
    const key = `${disciplineId}-${dateStr}`
    current.delete(key)
    localStorage.setItem(LOCAL_STORAGE_ABSENCES_KEY, JSON.stringify(Array.from(current)))
  } catch (e) {
    console.error("Erro ao remover falta do localStorage:", e)
  }
}

export default function HorariosPage() {
  const router = useRouter()
  const [selected, setSelected] = useState<ScheduleClass | null>(null)
  const [mobileView, setMobileView] = useState<MobileView>("day")
  const [weekOffset, setWeekOffset] = useState<number>(0)

  const { dates: weekDates, rangeLabel, todayKey } = getWeekDatesForOffset(weekOffset)

  const cachedSemestersStore = useCacheStore<ApiSemester[]>("semestres_raw_list", [])
  const [semestersState, setSemestersState] = useState<ApiSemester[] | null>(null)
  const allSemesters = semestersState !== null ? semestersState : cachedSemestersStore

  const setAllSemesters = (val: React.SetStateAction<ApiSemester[]>) => {
    setSemestersState((prev) => {
      const current = prev !== null ? prev : cachedSemestersStore
      return typeof val === "function" ? val(current) : val
    })
  }

  const initialSemester = useState<ApiSemester | null | undefined>(() => {
    if (cachedSemestersStore.length === 0) return null
    const midDate = weekDates[3]?.fullDate || ""
    return cachedSemestersStore.find((s) => s.data_inicio <= midDate && midDate <= s.data_fim) || cachedSemestersStore[0]
  })[0]

  const [activeSemesterState, setActiveSemesterState] = useState<ApiSemester | null | undefined>(undefined)
  const activeSemester = activeSemesterState !== undefined ? activeSemesterState : initialSemester

  const setActiveSemester = (val: React.SetStateAction<ApiSemester | null | undefined>) => {
    setActiveSemesterState(val)
  }

  const [classes, setClasses] = useState<ScheduleClass[]>([])
  const [loading, setLoading] = useState<boolean>(true)

  // Estado do dia selecionado no seletor mobile (inicia no dia atual ou Segunda)
  const [selectedDayKey, setSelectedDayKey] = useState<WeekDay>(todayKey)

  // Atualizar selectedDayKey se a semana mudar
  useEffect(() => {
    setSelectedDayKey(todayKey)
  }, [weekOffset, todayKey])

  const selectedDayInfo = weekDates.find((d) => d.key === selectedDayKey) || weekDates[1]
  const selectedDayClasses = classes.filter((c) => c.day === selectedDayKey)
  const selectedDayLabel = WEEK_DAYS.find((d) => d.key === selectedDayKey)?.label ?? "Segunda"

  // 1. Recalcular dinamicamente qual semestre e disciplinas correspondem a semana exibida
  const loadDataForWeek = async () => {
    setLoading(true)
    try {
      const list = await fetchSemestersCached()
      const semList: ApiSemester[] = list.map((s) => ({
        id: s.id,
        nome: s.name,
        data_inicio: s.startDate,
        data_fim: s.endDate,
      }))
      setAllSemesters(semList)

      const firstWeekDate = weekDates[0].fullDate
      const lastWeekDate = weekDates[6].fullDate
      const midWeekDate = weekDates[3].fullDate

      let currentSem = semList.find(
        (s) => s.data_inicio <= midWeekDate && midWeekDate <= s.data_fim
      )

      if (!currentSem) {
        currentSem = semList.find(
          (s) => s.data_inicio <= lastWeekDate && s.data_fim >= firstWeekDate
        )
      }

      setActiveSemester(currentSem || null)

      if (!currentSem) {
        setClasses([])
        setLoading(false)
        return
      }

      const cacheKey = `schedule_classes_${currentSem.id}_${currentSem.data_inicio}_${currentSem.data_fim}_${weekDates[0]?.fullDate || ""}`
      const cachedClasses = getCachedData<ScheduleClass[]>(cacheKey)

      if (cachedClasses && cachedClasses.length > 0) {
        setClasses(cachedClasses)
        setLoading(false)
      } else {
        setLoading(true)
      }

      const registeredAbsenceSet = getStoredRegisteredAbsences()

      const resDisc = await fetch(`${getApiBase()}/disciplinas/`)
      if (resDisc.ok) {
        const dataDisc: ApiDisciplineItem[] = await resDisc.json()
        const filteredDisc = dataDisc.filter((d) => d.semestre_id === currentSem!.id)

        const parsedList: ScheduleClass[] = []

        const resCanc = await fetch(
          `${getApiBase()}/disciplinas/cancelamentos/bulk?semestre_id=${currentSem!.id}`
        ).catch(() => null)
        const cancList: ApiCancelamento[] =
          resCanc && resCanc.ok ? await resCanc.json() : []
        const cancMap = new Map(
          cancList.map((c) => [`${c.disciplina_id}-${c.data}`, c.id])
        )

        for (const d of filteredDisc) {
          const items = parseApiDisciplineToSchedule(d, weekDates, {
            data_inicio: currentSem!.data_inicio,
            data_fim: currentSem!.data_fim,
          })

          items.forEach((item) => {
            if (item.dateStr && cancMap.has(`${item.disciplineId}-${item.dateStr}`)) {
              item.status = "cancelada"
              item.note = "Aula Cancelada"
              item.cancellationId = cancMap.get(`${item.disciplineId}-${item.dateStr}`)
            }
            if (
              item.dateStr &&
              registeredAbsenceSet.has(`${item.disciplineId}-${item.dateStr}`)
            ) {
              item.hasAbsenceRegistered = true
            }
          })

          parsedList.push(...items)
        }

        setClasses(parsedList)
        setCachedData(cacheKey, parsedList)
      } else {
        setClasses([])
      }
    } catch (err) {
      console.error("Erro ao carregar dados da grade de horários:", err)
      setClasses([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDataForWeek()
  }, [weekOffset])

  // 3. Registrar Falta: grava no banco e persiste trava por data no localStorage
  const handleRegisterAbsence = async (cls: ScheduleClass) => {
    const disciplineId = cls.disciplineId || cls.id.split("-")[0]
    try {
      const resDisc = await fetch(`${API_BASE}/disciplinas/${disciplineId}`)
      if (!resDisc.ok) throw new Error("Não foi possível consultar as faltas. Tente novamente.")
      if (resDisc.ok) {
        const discData = await resDisc.json()
        const hPerClass = discData.horas_por_encontro > 0 ? discData.horas_por_encontro : 2
        const newAbsences = discData.faltas_atuais_horas + hPerClass

        const resPut = await fetch(`${API_BASE}/disciplinas/${disciplineId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ faltas_atuais_horas: newAbsences }),
        })

        if (resPut.ok) {
          if (cls.dateStr) {
            saveRegisteredAbsence(disciplineId, cls.dateStr)
          }

          setClasses((prev) =>
            prev.map((item) =>
              item.id === cls.id
                ? {
                    ...item,
                    remainingClasses: Math.max(0, item.remainingClasses - 1),
                    hasAbsenceRegistered: true,
                  }
                : item.disciplineId === disciplineId
                  ? { ...item, remainingClasses: Math.max(0, item.remainingClasses - 1) }
                  : item
            )
          )
          setSelected((prev) =>
            prev && prev.id === cls.id
              ? {
                  ...prev,
                  remainingClasses: Math.max(0, prev.remainingClasses - 1),
                  hasAbsenceRegistered: true,
                }
              : prev
          )
          clearCache("agenda_resumo")
          clearCache("schedule_classes")
          clearCache("disciplinas")
          toast.success(`Falta registrada em ${cls.acronym || cls.name}`)
        } else {
          throw new Error("Erro ao registrar falta. Tente novamente.")
        }
      }
    } catch (err) {
      throw err instanceof Error ? err : new Error("Não foi possível conectar ao servidor.")
    }
  }

  // 4. Cancelar Aula: cancela a aula com verificação estrita de resposta ok da API antes de reembolsar faltas
  const handleCancelClass = async (cls: ScheduleClass) => {
    const disciplineId = cls.disciplineId || cls.id.split("-")[0]
    const dateToCancel = cls.dateStr || getTodayLocalDateString()

    try {
      const res = await fetch(`${API_BASE}/disciplinas/${disciplineId}/cancelamentos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: dateToCancel, motivo: "Aula Cancelada" }),
      })

      if (!res.ok) {
        throw new Error("Erro ao registrar cancelamento de aula. Tente novamente.")
      }

      const cancellationId = (await res.json()).id

      let refundedAbsence = false
      let refundFailed = false
      if (cls.hasAbsenceRegistered) {
        try {
          const resDisc = await fetch(`${API_BASE}/disciplinas/${disciplineId}`)
          if (!resDisc.ok) throw new Error("Falha ao consultar faltas")
          const discData = await resDisc.json()
          const hPerClass = discData.horas_por_encontro > 0 ? discData.horas_por_encontro : 2
          const newAbsences = Math.max(0, discData.faltas_atuais_horas - hPerClass)
          const resRefund = await fetch(`${API_BASE}/disciplinas/${disciplineId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ faltas_atuais_horas: newAbsences }),
          })
          if (!resRefund.ok) throw new Error("Falha ao devolver falta")
          refundedAbsence = true
          removeRegisteredAbsence(disciplineId, cls.dateStr)
        } catch {
          refundFailed = true
        }
      }

      setClasses((prev) =>
        prev.map((c) => {
          if (c.id === cls.id) {
            return {
              ...c,
              status: "cancelada",
              note: "Aula Cancelada",
              cancellationId,
              hasAbsenceRegistered: cls.hasAbsenceRegistered && !refundedAbsence,
              remainingClasses: refundedAbsence ? c.remainingClasses + 1 : c.remainingClasses,
            }
          }
          if (c.disciplineId === disciplineId && refundedAbsence) {
            return { ...c, remainingClasses: c.remainingClasses + 1 }
          }
          return c
        })
      )
      setSelected((prev) =>
        prev && prev.id === cls.id
          ? {
              ...prev,
              status: "cancelada",
              note: "Aula Cancelada",
              cancellationId,
              hasAbsenceRegistered: cls.hasAbsenceRegistered && !refundedAbsence,
              remainingClasses: refundedAbsence ? prev.remainingClasses + 1 : prev.remainingClasses,
            }
          : prev
      )
      clearCache("agenda_resumo")
      clearCache("schedule_classes")
      clearCache("disciplinas")
      if (refundFailed) throw new Error("Aula cancelada, mas não foi possível devolver a falta. Confira as faltas na disciplina antes de ajustar manualmente.")
      toast.success(`Aula de ${cls.acronym || cls.name} marcada como cancelada`)
    } catch (err) {
      throw err instanceof Error ? err : new Error("Não foi possível conectar ao servidor.")
    }
  }

  // 5. Descancelar / Restaurar Aula: exclui o registro de cancelamento no banco
  const handleUncancelClass = async (cls: ScheduleClass) => {
    const disciplineId = cls.disciplineId || cls.id.split("-")[0]
    let cancellationId = cls.cancellationId

    try {
      if (!cancellationId) {
        const resList = await fetch(`${API_BASE}/disciplinas/${disciplineId}/cancelamentos`)
        if (!resList.ok) throw new Error("Não foi possível consultar o cancelamento. Tente novamente.")
        if (resList.ok) {
          const list: ApiCancelamento[] = await resList.json()
          const found = list.find((c) => c.data === cls.dateStr)
          if (found) cancellationId = found.id
        }
      }

      if (!cancellationId) throw new Error("Cancelamento não encontrado. Atualize a grade e tente novamente.")
      if (cancellationId) {
        const res = await fetch(
          `${API_BASE}/disciplinas/${disciplineId}/cancelamentos/${cancellationId}`,
          { method: "DELETE" }
        )
        if (res.ok || res.status === 204) {
          setClasses((prev) =>
            prev.map((c) =>
              c.id === cls.id
                ? { ...c, status: "normal", note: undefined, cancellationId: undefined }
                : c
            )
          )
          setSelected((prev) =>
            prev && prev.id === cls.id
              ? { ...prev, status: "normal", note: undefined, cancellationId: undefined }
              : prev
          )
          clearCache("agenda_resumo")
          clearCache("schedule_classes")
          clearCache("disciplinas")
          toast.info(`Cancelamento de aula de ${cls.acronym || cls.name} revertido`)
        } else {
          throw new Error("Erro ao reverter cancelamento de aula. Tente novamente.")
        }
      }
    } catch (err) {
      throw err instanceof Error ? err : new Error("Não foi possível conectar ao servidor.")
    }
  }

  const handleViewDetails = (cls: ScheduleClass) => {
    const semId = cls.semestreId || activeSemester?.id
    if (semId) {
      router.push(`/disciplinas?semestre_id=${semId}`)
    } else {
      router.push(`/disciplinas`)
    }
  }

  return (
    <main className="min-h-svh bg-background">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* breadcrumb */}
        <nav className="mb-4 flex items-center gap-1.5 text-xs text-muted-foreground" aria-label="Breadcrumb">
          <Link href="/semestres" className="transition-colors hover:text-foreground">
            Semestres
          </Link>
          <ChevronRight className="size-3" aria-hidden />
          <Link href="/disciplinas" className="transition-colors hover:text-foreground">
            Disciplinas
          </Link>
          <ChevronRight className="size-3" aria-hidden />
          <span className="text-foreground">Grade de aulas</span>
        </nav>

        {/* header padronizado */}
        <header className="mb-6 flex flex-col gap-4 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card">
              <CalendarRange className="size-5 text-foreground" aria-hidden="true" />
            </div>
            <div>
              <h1 className="page-title">
                Grade de aulas
              </h1>
              <p className="text-xs text-muted-foreground sm:text-sm mt-0.5">
                {loading ? "Carregando informações do semestre..." : activeSemester
                  ? `Horários das disciplinas · Semestre ${activeSemester.nome}`
                  : "Semestre: Recesso / Sem aulas"}
              </p>
            </div>
          </div>

          {/* controles de semana com seletor de data e ano explicito */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1">
              <button
                type="button"
                onClick={() => setWeekOffset((prev) => prev - 1)}
                className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Semana anterior"
              >
                <ChevronLeft className="size-4" aria-hidden />
              </button>
              
              <span className="px-2 text-sm font-medium text-foreground">{rangeLabel}</span>
              
              <button
                type="button"
                onClick={() => setWeekOffset((prev) => prev + 1)}
                className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Próxima semana"
              >
                <ChevronRight className="size-4" aria-hidden />
              </button>

              {/* Botao seletor de data direta no calendario */}
              <div className="relative flex items-center ml-1 border-l border-border pl-1">
                <input
                  type="date"
                  onChange={(e) => {
                    if (!e.target.value) return
                    const target = new Date(`${e.target.value}T00:00:00`)
                    const now = new Date()
                    const currentSunday = new Date(now)
                    currentSunday.setDate(now.getDate() - now.getDay())
                    currentSunday.setHours(0, 0, 0, 0)

                    const targetSunday = new Date(target)
                    targetSunday.setDate(target.getDate() - target.getDay())
                    targetSunday.setHours(0, 0, 0, 0)

                    const diffMs = targetSunday.getTime() - currentSunday.getTime()
                    const diffWeeks = Math.round(diffMs / (1000 * 60 * 60 * 24 * 7))
                    setWeekOffset(diffWeeks)
                  }}
                  aria-label="Ir para data específica no calendário"
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                />
                <button
                  type="button"
                  className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  title="Escolher data no calendário"
                >
                  <Calendar className="size-4" aria-hidden />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setWeekOffset(0)
                setSelectedDayKey(todayKey)
                setMobileView("day")
              }}
              className="rounded-xl border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              Hoje
            </button>
          </div>

          {/* switcher mobile: Visao por Dia (Timeline) vs Visao Grade Semanal */}
          <div className="flex rounded-xl border border-border bg-card p-1 md:hidden">
            <button
              type="button"
              onClick={() => setMobileView("day")}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors ${
                mobileView === "day"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <ListChecks className="size-4" aria-hidden />
              Visão Dia
            </button>
            <button
              type="button"
              onClick={() => setMobileView("week")}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors ${
                mobileView === "week"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <LayoutGrid className="size-4" aria-hidden />
              Grade Semanal
            </button>
          </div>
        </header>

        {loading ? (
          <div role="status" className="py-16 text-center text-sm text-muted-foreground">
            Carregando grade de horários da UnB...
          </div>
        ) : (
          <>
            {/* MOBILE */}
            <div className="md:hidden">
              {mobileView === "day" ? (
                <div>
                  {/* Seletor horizontal deslizante de dias da semana no Mobile */}
                  <div className="mb-5 flex items-center justify-between gap-1.5 overflow-x-auto pb-2 scrollbar-none">
                    {weekDates.map((d) => {
                      const dayInfo = WEEK_DAYS.find((w) => w.key === d.key)!
                      const isSelected = d.key === selectedDayKey
                      return (
                        <button
                          key={d.key}
                          type="button"
                          onClick={() => setSelectedDayKey(d.key)}
                          className={`flex flex-1 min-w-[46px] flex-col items-center justify-center rounded-xl p-2 text-center transition-[transform,opacity] ${
                            isSelected
                              ? "bg-primary text-primary-foreground font-bold shadow-[0_0_12px_rgba(0,102,51,0.4)]"
                              : d.isToday
                                ? "border border-primary/40 bg-card text-primary font-semibold"
                                : "border border-border/50 bg-card/60 text-muted-foreground hover:bg-muted"
                          }`}
                        >
                          <span className="text-xs uppercase tracking-wider">{dayInfo.short}</span>
                          <span className="text-xs font-bold mt-0.5">{d.date.split("/")[0]}</span>
                        </button>
                      )
                    })}
                  </div>

                  {/* Titulo do dia selecionado */}
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-foreground">
                      {selectedDayLabel} ({selectedDayInfo.date})
                    </h2>
                    <span className="text-xs text-muted-foreground">
                      {selectedDayClasses.length} aula{selectedDayClasses.length !== 1 ? "s" : ""}
                    </span>
                  </div>

                  {/* Timeline vertical confortavel de 1 mao para o dia selecionado */}
                  <TodayTimeline
                    classes={selectedDayClasses}
                    onSelect={setSelected}
                    isToday={selectedDayInfo.isToday}
                  />
                </div>
              ) : (
                <WeeklySchedule classes={classes} weekDates={weekDates} onSelect={setSelected} />
              )}
            </div>

            {/* DESKTOP */}
            <div className="hidden md:block">
              <WeeklySchedule classes={classes} weekDates={weekDates} onSelect={setSelected} />
            </div>
          </>
        )}
      </div>

      <ClassBottomSheet
        cls={selected}
        onClose={() => setSelected(null)}
        onRegisterAbsence={handleRegisterAbsence}
        onCancelClass={handleCancelClass}
        onUncancelClass={handleUncancelClass}
        onViewDetails={handleViewDetails}
      />
    </main>
  )
}
