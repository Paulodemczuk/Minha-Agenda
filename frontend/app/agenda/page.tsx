"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Calendar, ChevronLeft, ChevronRight, Clock, Sparkles } from "lucide-react"
import { TodayAgenda, type AgendaAulaItem, type AgendaTarefaItem } from "@/components/today-agenda"
import { SmartWeeklySchedule } from "@/components/smart-weekly-schedule"
import { MobileWeekAccordion } from "@/components/mobile-week-accordion"
import type { SmartScheduleClass } from "@/components/smart-class-cell"
import { ClassBottomSheet } from "@/components/class-bottom-sheet"
import { TaskBottomSheet } from "@/components/task-bottom-sheet"
import { TaskDialog, type TaskDraft } from "@/components/task-dialog"
import { type ScheduleClass, getWeekDatesForOffset, WEEK_DAYS } from "@/lib/schedule"
import { getApiBase } from "@/lib/api-config"
import { clearCache, getCachedData, isCacheFresh, setCachedData, useCacheInvalidation, useCacheStore } from "@/lib/api-cache"
import { getTodayLocalDateString, type Task, type TaskContext } from "@/lib/tasks"
import { atualizarTarefaApi, deletarTarefaApi, fetchTarefasApi, fetchDisciplinasMapApi, type DisciplinaItem } from "@/lib/tasks-api"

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
  const [selectedDate, setSelectedDate] = React.useState<string>(() => getTodayLocalDateString())

  const cacheKey = `agenda_resumo_${selectedDate}`
  const cachedAgendaStore = useCacheStore<any>(cacheKey, null)

  const [aulasHojeState, setAulasHojeState] = React.useState<AgendaAulaItem[] | null>(null)
  const [tarefasState, setTarefasState] = React.useState<AgendaTarefaItem[] | null>(null)
  const [dataRefState, setDataRefState] = React.useState<string | null>(null)
  const [classesSemana, setClassesSemana] = React.useState<SmartScheduleClass[]>([])
  const [isSyncing, setIsSyncing] = React.useState(false)
  const [agendaError, setAgendaError] = React.useState<string | null>(null)
  const requestVersion = React.useRef(0)
  const activeDate = React.useRef(selectedDate)
  const [editingTask, setEditingTask] = React.useState<Task | null>(null)

  const aulasHoje = aulasHojeState !== null ? aulasHojeState : (cachedAgendaStore?.aulas_hoje || [])
  const tarefasVincendas = tarefasState !== null ? tarefasState : (cachedAgendaStore?.tarefas_vincendas || [])
  const dataRefStr = dataRefState !== null ? dataRefState : (cachedAgendaStore?.data_referencia || "")

  const setAulasHoje = (val: React.SetStateAction<AgendaAulaItem[]>) => {
    setAulasHojeState((prev) => {
      const current = prev !== null ? prev : (cachedAgendaStore?.aulas_hoje || [])
      const nextVal = typeof val === "function" ? val(current) : val
      return nextVal
    })
  }

  const setTarefasVincendas = (val: React.SetStateAction<AgendaTarefaItem[]>) => {
    setTarefasState((prev) => {
      const current = prev !== null ? prev : (cachedAgendaStore?.tarefas_vincendas || [])
      const nextVal = typeof val === "function" ? val(current) : val
      return nextVal
    })
  }

  const setDataRefStr = (val: React.SetStateAction<string>) => {
    setDataRefState((prev) => {
      const current = prev !== null ? prev : (cachedAgendaStore?.data_referencia || "")
      const nextVal = typeof val === "function" ? val(current) : val
      if (current === nextVal) return current
      return nextVal
    })
  }
  const [selectedClass, setSelectedClass] = React.useState<ScheduleClass | null>(null)
  const [selectedTask, setSelectedTask] = React.useState<Task | null>(null)
  const [taskSheetOpen, setTaskSheetOpen] = React.useState(false)

  const handleSelectTask = async (tarefaItem: AgendaTarefaItem) => {
    if (tarefaItem.task) {
      setSelectedTask({ ...tarefaItem.task, status: tarefaItem.concluida ? "CONCLUIDA" : "PENDENTE" })
      setTaskSheetOpen(true)
      return
    }
    try {
      const rawTarefas = await fetchTarefasApi()
      const matched = rawTarefas.find((t: any) => t.id === tarefaItem.id)
      if (matched) {
        setSelectedTask({
          id: matched.id,
          title: matched.titulo,
          description: matched.descricao,
          context: matched.contexto as TaskContext,
          effort: matched.esforco,
          deadline: matched.data_limite,
          score: matched.score_urgencia ?? 0,
          status: matched.status === "CONCLUIDA" ? "CONCLUIDA" : "PENDENTE",
          discipline: matched.disciplina_id,
          updatedAt: matched.updated_at,
        })
      } else {
        setSelectedTask({
          id: tarefaItem.id,
          title: tarefaItem.titulo,
          description: undefined,
          context: (tarefaItem.contexto as TaskContext) || "ACADEMICO",
          effort: 3,
          deadline: tarefaItem.data_limite,
          score: tarefaItem.score_urgencia,
          status: tarefaItem.concluida ? "CONCLUIDA" : "PENDENTE",
        })
      }
      setTaskSheetOpen(true)
    } catch (err) {
      console.error("Erro ao carregar detalhes da tarefa:", err)
    }
  }

  const handleToggleTask = async (id: string) => {
    const item = tarefasVincendas.find((t: AgendaTarefaItem) => t.id === id)
    if (!item) throw new Error("Tarefa não encontrada. Atualize a agenda.")
    const dateAtStart = selectedDate
    const newStatus = item.concluida ? "PENDENTE" : "CONCLUIDA"
    setTarefasVincendas((prev) => prev.map(t => t.id === id ? { ...t, concluida: !item.concluida } : t))
    try {
      await atualizarTarefaApi(id, { status: newStatus })
      clearCache("agenda_resumo")
      clearCache("dashboard_tasks")
    } catch (error) {
      if (activeDate.current === dateAtStart) setTarefasVincendas(prev => prev.map(t => t.id === id ? item : t))
      throw error
    }
  }

  const handleDeleteTask = async (id: string) => {
    await deletarTarefaApi(id)
    clearCache("agenda_resumo")
    clearCache("dashboard_tasks")
  }

  const handleSaveTask = async (draft: TaskDraft) => {
    if (!draft.id) throw new Error("Tarefa não encontrada.")
    await atualizarTarefaApi(draft.id, {
      titulo: draft.title, descricao: draft.description, contexto: draft.context,
      esforco: draft.effort, data_limite: draft.deadline || null,
      disciplina_id: draft.discipline_id || null,
    })
    clearCache("agenda_resumo")
    clearCache("dashboard_tasks")
  }

  const handleSelectDate = (date: string) => {
    if (date === selectedDate) return
    requestVersion.current += 1
    activeDate.current = date
    setAulasHojeState(null)
    setTarefasState(null)
    setDataRefState(null)
    setAgendaError(null)
    setSelectedDate(date)
  }

  const handleResetToday = () => handleSelectDate(getTodayLocalDateString())

  // Controle de Navegação de Semanas na Agenda
  const [weekOffset, setWeekOffset] = React.useState(0)
  const weekInfo = React.useMemo(() => {
    if (activeTab === "semana") return getWeekDatesForOffset(weekOffset)
    const target = new Date(`${selectedDate}T12:00:00`)
    const today = new Date()
    target.setDate(target.getDate() - target.getDay())
    today.setDate(today.getDate() - today.getDay())
    target.setHours(12, 0, 0, 0)
    today.setHours(12, 0, 0, 0)
    return getWeekDatesForOffset(Math.round((target.getTime() - today.getTime()) / 604800000))
  }, [activeTab, selectedDate, weekOffset])
  const weekDates = weekInfo.dates
  const rangeLabel = weekInfo.rangeLabel

  const fetchAgenda = React.useCallback(async (forceRefresh = false) => {
    const version = ++requestVersion.current
    setAgendaError(null)
    try {
      const targetRefDate =
        activeTab === "hoje"
          ? selectedDate
          : weekOffset === 0
          ? getTodayLocalDateString()
          : weekDates[3]?.fullDate || getTodayLocalDateString()

      const cacheKey = `agenda_resumo_${targetRefDate}`
      const cached = getCachedData<any>(cacheKey)

      // Se os dados da data já estiverem cacheados e não for um refresh forçado, renderiza instantaneamente
      if (!forceRefresh && cached && cached.aulas_hoje !== undefined && cached.aulas_semana !== undefined) {
        if (cached.data_referencia) setDataRefState(cached.data_referencia)
        if (cached.aulas_hoje) setAulasHojeState(cached.aulas_hoje)
        if (cached.tarefas_vincendas) setTarefasState(cached.tarefas_vincendas)
        if (Array.isArray(cached.aulas_semana)) {
          const registeredAbsences = getStoredRegisteredAbsences()
          const dayDateMap: Record<string, string> = {}
          weekDates.forEach((d) => {
            dayDateMap[d.key] = d.fullDate
          })
          const mappedList: SmartScheduleClass[] = cached.aulas_semana.map((item: any, idx: number) => {
            const dayKey = item.dia_semana || "SEG"
            const dateStr = dayDateMap[dayKey] || getTodayLocalDateString()
            const discId = item.disciplina_id
            const hasAbsenceRegistered = registeredAbsences.has(`${discId}-${dateStr}`)
            return {
              id: `agenda-cls-${idx}-${dateStr}`,
              disciplineId: discId,
              acronym: item.sigla || item.disciplina_nome?.slice(0, 4).toUpperCase() || "DISC",
              name: item.disciplina_nome || "Disciplina",
              room: item.sala || "UnB Campus",
              color: item.cor || "#006633",
              day: dayKey as any,
              dateStr,
              startSlot: typeof item.start_slot === "number" ? item.start_slot : 6,
              span: item.span || 2,
              remainingClasses: typeof item.aulas_restantes === "number" ? item.aulas_restantes : 3,
              status: item.status || "normal",
              note: item.note || undefined,
              cancellationId: item.cancellation_id || undefined,
              hasAbsenceRegistered,
              temProva: Boolean(item.tem_prova),
              provaInfo: item.prova_info || null,
            }
          })
          setClassesSemana(mappedList)
        }
        if (isCacheFresh(cacheKey)) return
      }

      setIsSyncing(true)

      const [res, allTasksApi] = await Promise.all([
        fetch(`${getApiBase()}/agenda/resumo?data_referencia=${targetRefDate}`),
        fetchTarefasApi().catch(() => []),
      ])

      if (version !== requestVersion.current) return
      if (!res.ok) throw new Error("Não foi possível carregar a agenda.")
      if (res.ok) {
        const data = await res.json()
        if (version !== requestVersion.current) return
        setDataRefStr(data.data_referencia || "")

        // Carregar todas as tarefas para garantir que tarefas concluídas continuem visíveis no dia
        let mergedTarefas: AgendaTarefaItem[] = data.tarefas_vincendas || []
        if (Array.isArray(allTasksApi) && allTasksApi.length > 0) {
          const todayIsoStr = getTodayLocalDateString()
          const mappedTasks: AgendaTarefaItem[] = allTasksApi.map((t: any) => ({
            id: t.id,
            titulo: t.titulo,
            contexto: t.contexto,
            data_limite: t.data_limite,
            score_urgencia: t.score_urgencia ?? 0,
            esta_atrasada: t.data_limite ? t.data_limite.split("T")[0] < todayIsoStr && t.status !== "CONCLUIDA" : false,
            vence_hoje: t.data_limite ? t.data_limite.split("T")[0] === todayIsoStr : false,
            vence_amanha: false,
            concluida: t.status === "CONCLUIDA",
            task: { id: t.id, title: t.titulo, description: t.descricao, context: t.contexto,
              effort: t.esforco, deadline: t.data_limite, score: t.score_urgencia ?? 0,
              status: t.status === "CONCLUIDA" ? "CONCLUIDA" : "PENDENTE", discipline: t.disciplina_id },
          }))

          const taskMap = new Map<string, AgendaTarefaItem>()
          mappedTasks.forEach((t) => taskMap.set(t.id, t))
          mergedTarefas.forEach((t) => {
            if (!taskMap.has(t.id)) taskMap.set(t.id, t)
          })
          mergedTarefas = Array.from(taskMap.values())
        }

        if (mergedTarefas.some(t => t.contexto === "ACADEMICO" && t.task?.discipline)) {
          const cachedMap = getCachedData<Record<string, DisciplinaItem>>("disciplinas_map")
          const freshMap = cachedMap && isCacheFresh("disciplinas_map")
          const disciplinesMap = freshMap ? cachedMap : await fetchDisciplinasMapApi()
          if (version !== requestVersion.current) return
          if (!freshMap) setCachedData("disciplinas_map", disciplinesMap)
          mergedTarefas = mergedTarefas.map(t => {
            const discipline = t.contexto === "ACADEMICO" && t.task?.discipline ? disciplinesMap[t.task.discipline] : undefined
            return { ...t, disciplina_nome: discipline?.nome, disciplina_cor: discipline?.cor }
          })
        }
        setTarefasVincendas(mergedTarefas)

        const registeredAbsences = getStoredRegisteredAbsences()

        const dayDateMap: Record<string, string> = {}
        weekDates.forEach((d) => {
          dayDateMap[d.key] = d.fullDate
        })

        if (Array.isArray(data.aulas_semana)) {
          const resCanc = await fetch(
            `${getApiBase()}/disciplinas/cancelamentos/bulk`
          ).catch(() => null)
          if (!resCanc?.ok) throw new Error("Não foi possível atualizar os cancelamentos das aulas. Tente novamente.")
          const cancList = await resCanc.json()
          if (version !== requestVersion.current) return
          const cancelMap = new Map<string, string>()
          cancList.forEach((c: any) => {
            if (c.disciplina_id && c.data) {
              cancelMap.set(`${c.disciplina_id}-${c.data}`, c.id)
            }
          })

          const withCancellation = (item: AgendaAulaItem, date: string) => {
            const cancellationId = cancelMap.get(`${item.disciplina_id}-${date}`)
            return {
              ...item,
              status: cancellationId ? "cancelada" : "normal",
              note: cancellationId ? "Aula Cancelada" : undefined,
              cancellation_id: cancellationId,
            }
          }
          const rawItems = data.aulas_semana.map((item: AgendaAulaItem) =>
            withCancellation(item, dayDateMap[item.dia_semana || "SEG"] || targetRefDate))
          const dailyClasses = (data.aulas_hoje || []).map((item: AgendaAulaItem) => withCancellation(item, targetRefDate))
          setAulasHoje(dailyClasses)
          weekDates.forEach((d) => {
            const dayLabel = WEEK_DAYS.find((w) => w.key === d.key)?.label || ""
            setCachedData(`agenda_resumo_${d.fullDate}`, {
              data_referencia: `${dayLabel}, ${d.date}`,
              aulas_hoje: rawItems.filter((item: AgendaAulaItem) => (item.dia_semana || "SEG") === d.key),
              tarefas_vincendas: mergedTarefas,
              aulas_semana: rawItems,
            })
          })
          setCachedData(cacheKey, {
            ...data,
            aulas_hoje: dailyClasses,
            tarefas_vincendas: mergedTarefas,
            aulas_semana: rawItems,
          })

          const mappedList: SmartScheduleClass[] = rawItems.map(
            (item: any, idx: number) => {
              const dayKey = item.dia_semana || "SEG"
              const dateStr = dayDateMap[dayKey] || getTodayLocalDateString()
              const discId = item.disciplina_id

              let status: "normal" | "cancelada" = "normal"
              let note: string | undefined = undefined
              let cancellationId: string | undefined = undefined

              const cancKey = `${discId}-${dateStr}`
              if (cancelMap.has(cancKey)) {
                status = "cancelada"
                note = "Aula Cancelada"
                cancellationId = cancelMap.get(cancKey)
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
        } else {
          setAulasHoje(data.aulas_hoje || [])
          setCachedData(cacheKey, { ...data, tarefas_vincendas: mergedTarefas, aulas_semana: [] })
        }
      }
    } catch (err) {
      if (version === requestVersion.current) setAgendaError(err instanceof Error ? err.message : "Não foi possível carregar a agenda.")
    } finally {
      if (version === requestVersion.current) setIsSyncing(false)
    }
  }, [weekDates, weekOffset, selectedDate, activeTab])

  React.useEffect(() => {
    fetchAgenda()
    return () => { requestVersion.current += 1 }
  }, [fetchAgenda])

  const revalidateAgenda = React.useCallback(() => { void fetchAgenda(true) }, [fetchAgenda])
  useCacheInvalidation(cacheKey, revalidateAgenda)

  const handleRegisterAbsence = async (cls: ScheduleClass) => {
    const disciplineId = cls.disciplineId || cls.id.split("-")[0]
    const dateStr = cls.dateStr || getTodayLocalDateString()

    try {
      const resDisc = await fetch(`${getApiBase()}/disciplinas/${disciplineId}`)
      if (!resDisc.ok) throw new Error("Não foi possível consultar as faltas. Tente novamente.")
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
          clearCache("agenda_resumo")
          clearCache("schedule_classes")
          clearCache("disciplinas")
        } else {
          throw new Error("Erro ao registrar falta. Tente novamente.")
        }
      }
    } catch (err) {
      throw err instanceof Error ? err : new Error("Não foi possível conectar ao servidor.")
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

      if (!res.ok) throw new Error("Erro ao registrar cancelamento de aula. Tente novamente.")

      const cancellationId = (await res.json()).id
      let refundedAbsence = false
      let refundFailed = false
      if (cls.hasAbsenceRegistered) {
        try {
          const resDisc = await fetch(`${getApiBase()}/disciplinas/${disciplineId}`)
          if (!resDisc.ok) throw new Error("Falha ao consultar faltas")
          const discData = await resDisc.json()
          const hPerClass = discData.horas_por_encontro > 0 ? discData.horas_por_encontro : 2
          const newAbsences = Math.max(0, discData.faltas_atuais_horas - hPerClass)
          const resRefund = await fetch(`${getApiBase()}/disciplinas/${disciplineId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ faltas_atuais_horas: newAbsences }),
          })
          if (!resRefund.ok) throw new Error("Falha ao devolver falta")
          refundedAbsence = true
          removeRegisteredAbsence(disciplineId, dateToCancel)
        } catch {
          refundFailed = true
        }
      }

      setClassesSemana((prev) =>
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
              hasAbsenceRegistered: cls.hasAbsenceRegistered && !refundedAbsence,
              remainingClasses: refundedAbsence ? prev.remainingClasses + 1 : prev.remainingClasses,
            }
          : prev
      )
      clearCache("agenda_resumo")
      clearCache("schedule_classes")
      clearCache("disciplinas")
      if (refundFailed) throw new Error("Aula cancelada, mas não foi possível devolver a falta. Confira as faltas na disciplina antes de ajustar manualmente.")
    } catch (err) {
      throw err instanceof Error ? err : new Error("Não foi possível conectar ao servidor.")
    }
  }

  const handleUncancelClass = async (cls: ScheduleClass) => {
    const disciplineId = cls.disciplineId || cls.id.split("-")[0]
    let cancellationId = cls.cancellationId

    try {
      if (!cancellationId) {
        const resList = await fetch(`${getApiBase()}/disciplinas/${disciplineId}/cancelamentos`)
        if (!resList.ok) throw new Error("Não foi possível consultar o cancelamento. Tente novamente.")
        const list: { id: string; data: string }[] = await resList.json()
        cancellationId = list.find((c) => c.data === cls.dateStr)?.id
      }
      if (!cancellationId) throw new Error("Cancelamento não encontrado. Atualize a agenda e tente novamente.")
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
          clearCache("agenda_resumo")
          clearCache("schedule_classes")
          clearCache("disciplinas")
        } else {
          throw new Error("Erro ao reverter cancelamento de aula. Tente novamente.")
        }
      }
    } catch (err) {
      throw err instanceof Error ? err : new Error("Não foi possível conectar ao servidor.")
    }
  }

  const handleViewDetails = (cls: ScheduleClass) => {
    const disciplineId = cls.disciplineId || cls.id.split("-")[0]
    router.push(`/disciplinas/${disciplineId}/avaliacoes`)
  }

  return (
    <main className="min-h-dvh w-full overflow-x-hidden bg-background">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8 flex flex-col gap-6">
        {/* Cabeçalho Responsivo Padronizado com Navegador de Semanas */}
        <header className={activeTab === "semana" ? "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" : "flex items-center justify-between gap-3"}>
          <div>
            <h1 className="text-[28px] font-semibold capitalize tracking-[-0.035em] leading-tight sm:text-3xl">{activeTab === "semana" ? "Agenda da semana" : selectedDate === getTodayLocalDateString() ? "Hoje" : new Date(`${selectedDate}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "long" })}</h1>
          </div>

          {/* Controles de Navegação de Semanas & Alternador de Tabs */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            {/* Navegador de Semanas (exibido apenas na visão de Grade Semanal) */}
            {activeTab === "semana" && (
              <div className="flex items-center justify-between gap-1 rounded-xl border border-border bg-card p-1 w-full sm:w-auto">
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

                <div className="flex items-center gap-1 border-l border-border pl-1 shrink-0">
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


            {/* Alternador de Tabs (Pílula 50-50 estilizada com indigo) */}
            <div className="grid grid-cols-2 w-32 shrink-0 p-1 rounded-2xl bg-muted/50">
              <button
                type="button"
                aria-pressed={activeTab === "hoje"}
                onClick={() => {
                  if (activeTab === "hoje") return
                  requestVersion.current += 1
                  setActiveTab("hoje")
                  setWeekOffset(0)
                }}
                className={`flex items-center justify-center gap-1.5 min-h-11 py-2 rounded-xl text-xs font-semibold shell-touch active:scale-[0.97] active:opacity-90 transition-transform duration-150 ease-out ${
                  activeTab === "hoje"
                    ? "bg-foreground text-background shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Dia
              </button>
              <button
                type="button"
                aria-pressed={activeTab === "semana"}
                onClick={() => { if (activeTab === "semana") return; requestVersion.current += 1; setActiveTab("semana") }}
                className={`flex items-center justify-center gap-1.5 min-h-11 py-2 rounded-xl text-xs font-semibold shell-touch active:scale-[0.97] active:opacity-90 transition-transform duration-150 ease-out ${
                  activeTab === "semana"
                    ? "bg-foreground text-background shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Semana
              </button>
            </div>
          </div>
        </header>

        {agendaError && <div role="alert" className="rounded-2xl border border-destructive/30 p-4 text-sm">
          <p>{agendaError}</p><button type="button" className="mt-2 min-h-11 rounded-xl bg-muted px-4 font-medium" onClick={() => fetchAgenda(true)}>Tentar novamente</button>
        </div>}
        {/* Conteúdo das Tabs */}
        {activeTab === "hoje" ? (
          <TodayAgenda
            aulasHoje={aulasHoje}
            tarefasVincendas={tarefasVincendas}
            dataReferenciaFormatted={dataRefStr}
            selectedDateIso={selectedDate}
            isToday={selectedDate === getTodayLocalDateString()}
            loading={isSyncing}
            unavailable={Boolean(agendaError && cachedAgendaStore === null && aulasHojeState === null)}
            isInitialLoading={!agendaError && cachedAgendaStore === null && aulasHojeState === null}
            onSelectDate={handleSelectDate}
            onResetToday={handleResetToday}
            onSelectAula={(aula) => {
              setSelectedClass({
                id: `${aula.disciplina_id}-${selectedDate}-${aula.start_slot}`,
                disciplineId: aula.disciplina_id, name: aula.disciplina_nome,
                acronym: aula.sigla || aula.disciplina_nome.slice(0, 4),
                room: aula.sala || "Local não informado", color: aula.cor || "#71717a",
                day: aula.dia_semana as ScheduleClass["day"], dateStr: selectedDate,
                startSlot: aula.start_slot, span: aula.span, remainingClasses: aula.aulas_restantes,
                status: aula.status === "cancelada" ? "cancelada" : "normal",
                note: aula.note, cancellationId: aula.cancellation_id,
                hasAbsenceRegistered: getStoredRegisteredAbsences().has(`${aula.disciplina_id}-${selectedDate}`),
              })
            }}
            onToggleTask={handleToggleTask}
            onEditTask={setEditingTask}
            onDeleteTask={handleDeleteTask}
            onSelectTask={handleSelectTask}
          />
        ) : (
          <>
            {/* Visualização de Semana no Mobile: Cards Verticais de Dias (Acordeão com Aulas e Tarefas) */}
            <div className="md:hidden">
              <MobileWeekAccordion
                classes={classesSemana}
                weekDates={weekDates}
                tarefasVincendas={tarefasVincendas}
                onSelect={(cls: SmartScheduleClass) => setSelectedClass(cls)}
                onSelectTask={handleSelectTask}
              />
            </div>
            {/* Visualização de Semana no Desktop: Grade Matriz */}
            <div className="hidden md:block">
              <SmartWeeklySchedule
                classes={classesSemana}
                weekDates={weekDates}
                onSelect={(cls: SmartScheduleClass) => setSelectedClass(cls)}
              />
            </div>
          </>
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

      <TaskDialog open={editingTask !== null} onOpenChange={(open) => { if (!open) setEditingTask(null) }}
        editingDraft={editingTask ? { id: editingTask.id, title: editingTask.title, description: editingTask.description || "", context: editingTask.context, effort: editingTask.effort, deadline: editingTask.deadline || "", discipline_id: editingTask.discipline } : null}
        onSave={handleSaveTask} />
      <TaskBottomSheet
        task={selectedTask}
        open={taskSheetOpen}
        onClose={() => setTaskSheetOpen(false)}
        onToggle={handleToggleTask}
        onEdit={setEditingTask}
        onDelete={handleDeleteTask}
      />
    </main>
  )
}
