"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Calendar, ChevronLeft, ChevronRight, Clock, Sparkles } from "lucide-react"
import { TodayAgenda, type AgendaAulaItem, type AgendaTarefaItem } from "@/components/today-agenda"
import { SmartWeeklySchedule } from "@/components/smart-weekly-schedule"
import type { SmartScheduleClass } from "@/components/smart-class-cell"
import { ClassBottomSheet } from "@/components/class-bottom-sheet"
import { type ScheduleClass, getWeekDatesForOffset } from "@/lib/schedule"
import { API_BASE, getApiBase } from "@/lib/api-config"
import { getCachedData, setCachedData } from "@/lib/api-cache"
import { getTodayLocalDateString } from "@/lib/tasks"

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

export default function AgendaPage() {
  const router = useRouter()
  const [activeTab, setActiveTab] = React.useState<"hoje" | "semana">("hoje")

  const [loading, setLoading] = React.useState(true)
  const [aulasHoje, setAulasHoje] = React.useState<AgendaAulaItem[]>([])
  const [tarefasVincendas, setTarefasVincendas] = React.useState<AgendaTarefaItem[]>([])
  const [classesSemana, setClassesSemana] = React.useState<SmartScheduleClass[]>([])
  const [dataRefStr, setDataRefStr] = React.useState<string>("")
  const [selectedClass, setSelectedClass] = React.useState<ScheduleClass | null>(null)

  // Carregar cache síncrono imediatamente após a montagem do cliente sem hydration mismatch
  React.useEffect(() => {
    const todayIso = getTodayLocalDateString()
    const cached = getCachedData<any>(`agenda_resumo_${todayIso}`)
    if (cached) {
      setDataRefStr(cached.data_referencia || "")
      setAulasHoje(cached.aulas_hoje || [])
      setTarefasVincendas(cached.tarefas_vincendas || [])
      setLoading(false)
    }
  }, [])

  // Controle de Navegação de Semanas na Agenda
  const [weekOffset, setWeekOffset] = React.useState(0)
  const weekInfo = React.useMemo(() => getWeekDatesForOffset(weekOffset), [weekOffset])
  const weekDates = weekInfo.dates
  const rangeLabel = weekInfo.rangeLabel

  const fetchAgenda = React.useCallback(async () => {
    try {
      const targetRefDate =
        activeTab === "hoje"
          ? getTodayLocalDateString()
          : weekOffset === 0
          ? getTodayLocalDateString()
          : weekDates[3]?.fullDate || getTodayLocalDateString()

      const cacheKey = `agenda_resumo_${targetRefDate}`
      const cached = getCachedData<any>(cacheKey)

      if (cached) {
        setDataRefStr(cached.data_referencia || "")
        setAulasHoje(cached.aulas_hoje || [])
        setTarefasVincendas(cached.tarefas_vincendas || [])
        setLoading(false)
      } else {
        setLoading(true)
      }

      const res = await fetch(`${getApiBase()}/agenda/resumo?data_referencia=${targetRefDate}`)

      if (res.ok) {
        const data = await res.json()
        setCachedData(cacheKey, data)
        setDataRefStr(data.data_referencia || "")
        setAulasHoje(data.aulas_hoje || [])
        setTarefasVincendas(data.tarefas_vincendas || [])

        const registeredAbsences = getStoredRegisteredAbsences()

        const dayDateMap: Record<string, string> = {}
        weekDates.forEach((d) => {
          dayDateMap[d.key] = d.fullDate
        })

        if (data.aulas_semana) {
          const rawItems = data.aulas_semana
          const uniqueDiscIds: string[] = Array.from(
            new Set(rawItems.map((i: any) => i.disciplina_id).filter(Boolean))
          )

          const cancelMap = new Map<string, Map<string, string>>()
          await Promise.all(
            uniqueDiscIds.map(async (discId) => {
              try {
                const resCanc = await fetch(`${getApiBase()}/disciplinas/${discId}/cancelamentos`)
                if (resCanc.ok) {
                  const cancList = await resCanc.json()
                  const dateMap = new Map<string, string>()
                  cancList.forEach((c: any) => {
                    if (c.data) dateMap.set(c.data, c.id)
                  })
                  cancelMap.set(discId, dateMap)
                }
              } catch (e) {
                console.warn(`Não foi possível buscar cancelamentos da disciplina ${discId}:`, e)
              }
            })
          )

          const mappedList: SmartScheduleClass[] = rawItems.map(
            (item: any, idx: number) => {
              const dayKey = item.dia_semana || "SEG"
              const dateStr = dayDateMap[dayKey] || getTodayLocalDateString()
              const discId = item.disciplina_id

              let status: "normal" | "cancelada" = "normal"
              let note: string | undefined = undefined
              let cancellationId: string | undefined = undefined

              const discCancels = cancelMap.get(discId)
              if (discCancels && discCancels.has(dateStr)) {
                status = "cancelada"
                note = "Aula Cancelada"
                cancellationId = discCancels.get(dateStr)
              }

              const hasAbsenceRegistered = registeredAbsences.has(`${discId}-${dateStr}`)

              const examDateStr = item.prova_info?.data_avaliacao
              const isExamOnThisDate = Boolean(
                item.tem_prova &&
                item.prova_info &&
                (!examDateStr || examDateStr === dateStr)
              )

              return {
                id: `agenda-cls-${idx}-${dateStr}`,
                disciplineId: discId,
                acronym: item.sigla || item.disciplina_nome.slice(0, 4).toUpperCase(),
                name: item.disciplina_nome,
                room: item.sala || "UnB Campus",
                color: item.cor || "#006633",
                day: dayKey as any,
                dateStr,
                startSlot: typeof item.start_slot === "number" ? item.start_slot : 6,
                span: item.span || 2,
                remainingClasses: typeof item.aulas_restantes === "number" ? item.aulas_restantes : 3,
                status,
                note,
                cancellationId,
                hasAbsenceRegistered,
                temProva: isExamOnThisDate,
                provaInfo: isExamOnThisDate && item.prova_info
                  ? {
                      id: item.prova_info.id,
                      nome: item.prova_info.nome,
                      peso: item.prova_info.peso,
                      notaObtida: item.prova_info.nota_obtida,
                      notaAlvoSs: item.prova_info.nota_alvo_ss,
                      notaAlvoMs: item.prova_info.nota_alvo_ms,
                      notaAlvoMm: item.prova_info.nota_alvo_mm,
                    }
                  : null,
              }
            }
          )

          setClassesSemana(mappedList)
        }
      }
    } catch (err) {
      console.warn("Aviso ao carregar dados da agenda:", err)
    } finally {
      setLoading(false)
    }
  }, [weekDates, weekOffset])

  React.useEffect(() => {
    fetchAgenda()
  }, [fetchAgenda])

  const handleRegisterAbsence = async (cls: ScheduleClass) => {
    const disciplineId = cls.disciplineId || cls.id.split("-")[0]
    const dateStr = cls.dateStr || getTodayLocalDateString()

    try {
      const resDisc = await fetch(`${getApiBase()}/disciplinas/${disciplineId}`)
      if (resDisc.ok) {
        const discData = await resDisc.json()
        const hPerClass = discData.horas_por_encontro > 0 ? discData.horas_por_encontro : 2
        const newAbsences = discData.faltas_atuais_horas + hPerClass

        const resPut = await fetch(`${getApiBase()}/disciplinas/${disciplineId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ faltas_atuais_horas: newAbsences }),
        })

        if (resPut.ok) {
          saveRegisteredAbsence(disciplineId, dateStr)

          setClassesSemana((prev) =>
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
          setAulasHoje((prev) =>
            prev.map((a) =>
              a.disciplina_id === disciplineId
                ? { ...a, aulas_restantes: Math.max(0, a.aulas_restantes - 1) }
                : a
            )
          )
          setSelectedClass((prev) =>
            prev && prev.id === cls.id
              ? {
                  ...prev,
                  remainingClasses: Math.max(0, prev.remainingClasses - 1),
                  hasAbsenceRegistered: true,
                }
              : prev
          )
        }
      }
    } catch (err) {
      console.error("Erro ao registrar falta no banco:", err)
    }
  }

  const handleCancelClass = async (cls: ScheduleClass) => {
    const disciplineId = cls.disciplineId || cls.id.split("-")[0]
    const dateToCancel = cls.dateStr || getTodayLocalDateString()

    try {
      const res = await fetch(`${getApiBase()}/disciplinas/${disciplineId}/cancelamentos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: dateToCancel, motivo: "Aula Cancelada" }),
      })

      if (!res.ok) return

      const cancellationId = (await res.json()).id
      let refundedAbsence = false

      if (cls.hasAbsenceRegistered) {
        const resDisc = await fetch(`${getApiBase()}/disciplinas/${disciplineId}`)
        if (resDisc.ok) {
          const discData = await resDisc.json()
          const hPerClass = discData.horas_por_encontro > 0 ? discData.horas_por_encontro : 2
          const newAbsences = Math.max(0, discData.faltas_atuais_horas - hPerClass)
          await fetch(`${getApiBase()}/disciplinas/${disciplineId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ faltas_atuais_horas: newAbsences }),
          })
          refundedAbsence = true
        }
        removeRegisteredAbsence(disciplineId, dateToCancel)
      }

      setClassesSemana((prev) =>
        prev.map((c) => {
          if (c.id === cls.id) {
            return {
              ...c,
              status: "cancelada",
              note: "Aula Cancelada",
              cancellationId,
              hasAbsenceRegistered: false,
              remainingClasses: refundedAbsence ? c.remainingClasses + 1 : c.remainingClasses,
            }
          }
          if (c.disciplineId === disciplineId && refundedAbsence) {
            return { ...c, remainingClasses: c.remainingClasses + 1 }
          }
          return c
        })
      )
      setAulasHoje((prev) =>
        prev.map((a) =>
          a.disciplina_id === disciplineId
            ? {
                ...a,
                status: "cancelada",
                note: "Aula Cancelada",
                cancellation_id: cancellationId,
                aulas_restantes: refundedAbsence ? a.aulas_restantes + 1 : a.aulas_restantes,
              }
            : a
        )
      )
      setSelectedClass((prev) =>
        prev && prev.id === cls.id
          ? {
              ...prev,
              status: "cancelada",
              note: "Aula Cancelada",
              cancellationId,
              hasAbsenceRegistered: false,
              remainingClasses: refundedAbsence ? prev.remainingClasses + 1 : prev.remainingClasses,
            }
          : prev
      )
    } catch (err) {
      console.error("Erro ao cancelar aula no banco:", err)
    }
  }

  const handleUncancelClass = async (cls: ScheduleClass) => {
    const disciplineId = cls.disciplineId || cls.id.split("-")[0]
    const cancellationId = cls.cancellationId

    try {
      if (cancellationId) {
        const res = await fetch(
          `${getApiBase()}/disciplinas/${disciplineId}/cancelamentos/${cancellationId}`,
          { method: "DELETE" }
        )
        if (res.ok || res.status === 204) {
          setClassesSemana((prev) =>
            prev.map((c) =>
              c.id === cls.id
                ? { ...c, status: "normal", note: undefined, cancellationId: undefined }
                : c
            )
          )
          setAulasHoje((prev) =>
            prev.map((a) =>
              a.disciplina_id === disciplineId
                ? {
                    ...a,
                    status: "normal",
                    note: undefined,
                    cancellation_id: undefined,
                  }
                : a
            )
          )
          setSelectedClass((prev) =>
            prev && prev.id === cls.id
              ? { ...prev, status: "normal", note: undefined, cancellationId: undefined }
              : prev
          )
        }
      }
    } catch (err) {
      console.error("Erro ao desfazer cancelamento no banco:", err)
    }
  }

  const handleViewDetails = (cls: ScheduleClass) => {
    const disciplineId = cls.disciplineId || cls.id.split("-")[0]
    router.push(`/disciplinas/${disciplineId}/avaliacoes`)
  }

  return (
    <main className="min-h-dvh w-full overflow-x-hidden bg-background">
      <div className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 lg:px-8 flex flex-col gap-6">
        {/* Cabeçalho Responsivo Padronizado com Navegador de Semanas */}
        <header className="hidden md:flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card">
              <Calendar className="size-5 text-foreground" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  Agenda do Estudante
                </h1>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">
                Visão unificada das aulas de hoje, provas agendadas e tarefas a vencer.
              </p>
            </div>
          </div>

          {/* Controles de Navegação de Semanas & Alternador de Tabs */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            {/* Navegador de Semanas (exibido apenas na visão de Grade Semanal) */}
            {activeTab === "semana" && (
              <div className="flex items-center justify-between gap-1 rounded-xl border border-white/10 bg-card p-1 w-full sm:w-auto">
                <div className="flex flex-1 items-center justify-between sm:justify-start gap-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => setWeekOffset((prev) => prev - 1)}
                    className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    aria-label="Semana anterior"
                  >
                    <ChevronLeft className="size-4" aria-hidden />
                  </button>
                  
                  <span className="px-2 text-xs font-semibold text-foreground tabular-nums truncate text-center">
                    {rangeLabel}
                  </span>
                  
                  <button
                    type="button"
                    onClick={() => setWeekOffset((prev) => prev + 1)}
                    className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    aria-label="Próxima semana"
                  >
                    <ChevronRight className="size-4" aria-hidden />
                  </button>
                </div>

                <div className="flex items-center gap-1 border-l border-white/10 pl-1 shrink-0">
                  <div className="relative flex items-center">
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

                  {weekOffset !== 0 && (
                    <button
                      type="button"
                      onClick={() => setWeekOffset(0)}
                      className="rounded-lg bg-muted px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-secondary"
                    >
                      Hoje
                    </button>
                  )}
                </div>
              </div>
            )}


            {/* Alternador de Tabs */}
            <div className="flex rounded-xl border border-white/10 bg-card p-1">

              <button
                type="button"
                onClick={() => {
                  setActiveTab("hoje")
                  setWeekOffset(0)
                }}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${

                  activeTab === "hoje"
                    ? "bg-primary text-primary-foreground font-bold shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Clock className="size-3.5" />
                Hoje & Amanhã
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("semana")}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  activeTab === "semana"
                    ? "bg-primary text-primary-foreground font-bold shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Calendar className="size-3.5" />
                Grade Semanal Inteligente
              </button>
            </div>
          </div>
        </header>

        {/* Conteúdo das Tabs */}
        {loading ? (
          <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
            Carregando agenda do estudante...
          </div>
        ) : activeTab === "hoje" ? (
          <TodayAgenda
            aulasHoje={aulasHoje}
            tarefasVincendas={tarefasVincendas}
            dataReferenciaFormatted={dataRefStr}
            onSelectAula={(aula) => {
              const matched = classesSemana.find((c) => c.disciplineId === aula.disciplina_id)
              if (matched) setSelectedClass(matched)
            }}
          />
        ) : (
          <SmartWeeklySchedule
            classes={classesSemana}
            weekDates={weekDates}
            onSelect={(cls: SmartScheduleClass) => setSelectedClass(cls)}
          />

        )}
      </div>

      <ClassBottomSheet
        cls={selectedClass}
        onClose={() => setSelectedClass(null)}
        onRegisterAbsence={handleRegisterAbsence}
        onCancelClass={handleCancelClass}
        onUncancelClass={handleUncancelClass}
        onViewDetails={handleViewDetails}
      />
    </main>
  )
}
