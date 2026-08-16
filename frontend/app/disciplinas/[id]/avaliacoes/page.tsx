"use client"

import { use, useEffect, useState } from "react"
import Link from "next/link"
import {
  AlertCircle,
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Edit3,
  GraduationCap,
  Loader2,
  Plus,
  RotateCcw,
  Target,
  Trash2,
  User,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  createAvaliacao,
  deleteAvaliacao,
  fetchResumoMencao,
  updateAvaliacao,
  type EvaluationResponse,
  type ResumoMencaoResponse,
  type UnBMentionKey,
} from "@/lib/evaluations-api"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ToastNotification, type ToastMessage } from "@/components/ui/toast-notification"

import { API_BASE } from "@/lib/api-config"
import { clearCache, getCachedData, setCachedData, useCacheStore } from "@/lib/api-cache"


const MENTIONS: Record<
  UnBMentionKey,
  { label: string; full: string; badge: string }
> = {
  SS: {
    label: "SS",
    full: "SS - Superior (>= 9.0)",
    badge: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  },
  MS: {
    label: "MS",
    full: "MS - Médio Superior (7.0 - 8.9)",
    badge: "bg-teal-500/10 text-teal-400 border-teal-500/30",
  },
  MM: {
    label: "MM",
    full: "MM - Médio (5.0 - 6.9)",
    badge: "bg-amber-500/10 text-amber-400 border-amber-500/30",
  },
  MI: {
    label: "MI",
    full: "MI - Médio Inferior (3.0 - 4.9)",
    badge: "bg-orange-500/10 text-orange-400 border-orange-500/30",
  },
  II: {
    label: "II",
    full: "II - Inferior (0.1 - 2.9)",
    badge: "bg-red-500/10 text-red-400 border-red-500/30",
  },
  SR: {
    label: "SR",
    full: "SR - Sem Rendimento (0.0)",
    badge: "bg-muted text-muted-foreground border-border",
  },
}

type TargetMentionKey = "SS" | "MS" | "MM"

const TARGET_MIN_GRADES: Record<TargetMentionKey, { min: number; label: string }> = {
  SS: { min: 9.0, label: "SS (>= 9.0)" },
  MS: { min: 7.0, label: "MS (>= 7.0)" },
  MM: { min: 5.0, label: "MM (>= 5.0)" },
}

function calculateNeededGrade(
  resumo: ResumoMencaoResponse | null,
  targetMin: number,
) {
  if (!resumo) return { status: "no_pending", needed: null, pendingWeight: 0, pendingCount: 0 }

  const totalWeight = resumo.total_peso_cadastrado
  if (totalWeight <= 0) return { status: "no_pending", needed: null, pendingWeight: 0, pendingCount: 0 }

  const currentWeightedSum = resumo.avaliacoes.reduce((acc, ev) => {
    return acc + (ev.nota_obtida != null ? ev.nota_obtida * ev.peso : 0)
  }, 0)

  const pendingEvals = resumo.avaliacoes.filter((ev) => ev.nota_obtida == null)
  const pendingWeight = pendingEvals.reduce((acc, ev) => acc + ev.peso, 0)
  const pendingCount = pendingEvals.length

  if (pendingWeight <= 0) {
    return { status: "no_pending", needed: null, pendingWeight: 0, pendingCount: 0 }
  }

  const neededWeightedTotal = targetMin * totalWeight
  const neededWeightedRemaining = neededWeightedTotal - currentWeightedSum

  if (neededWeightedRemaining <= 0) {
    return { status: "secured", needed: 0, pendingWeight, pendingCount }
  }

  const neededGradeAverage = neededWeightedRemaining / pendingWeight

  if (neededGradeAverage > 10.0) {
    return {
      status: "impossible",
      needed: Number(neededGradeAverage.toFixed(1)),
      pendingWeight,
      pendingCount,
    }
  }

  return {
    status: "achievable",
    needed: Number(neededGradeAverage.toFixed(1)),
    pendingWeight,
    pendingCount,
  }
}

function sortEvaluations(evaluations: EvaluationResponse[]): EvaluationResponse[] {
  return [...evaluations].sort((a, b) => {
    const aHasGrade = a.nota_obtida != null
    const bHasGrade = b.nota_obtida != null

    // Provas pendentes (sem nota) vem primeiro
    if (!aHasGrade && bHasGrade) return -1
    if (aHasGrade && !bHasGrade) return 1

    // Se ambos tem o mesmo status (ambos pendentes ou ambos concluidos), ordena por data crescente
    if (a.data_avaliacao && b.data_avaliacao) {
      return a.data_avaliacao.localeCompare(b.data_avaliacao)
    }
    if (a.data_avaliacao && !b.data_avaliacao) return -1
    if (!a.data_avaliacao && b.data_avaliacao) return 1

    return 0
  })
}

function formatDate(isoDate?: string | null) {
  if (!isoDate) return "Sem data"
  const parts = isoDate.split("-")
  if (parts.length !== 3) return isoDate
  return `${parts[2]}/${parts[1]}/${parts[0]}`
}

export default function DisciplineEvaluationsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id: disciplinaId } = use(params)

  const cachedDiscStore = useCacheStore<any>(`discipline_detail_${disciplinaId}`, null)
  const cachedResumoStore = useCacheStore<ResumoMencaoResponse | null>(`resumo_mencao_${disciplinaId}`, null)

  const [disciplineState, setDisciplineState] = useState<any>(null)
  const [resumoState, setResumoState] = useState<ResumoMencaoResponse | null>(null)

  const discipline = disciplineState !== null ? disciplineState : cachedDiscStore
  const resumo = resumoState !== null ? resumoState : cachedResumoStore

  const [loadingDisciplineState, setLoadingDisciplineState] = useState(false)
  const [loadingState, setLoadingState] = useState(false)

  const loadingDiscipline = !discipline && loadingDisciplineState
  const loading = !resumo && loadingState
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastMessage | null>(null)

  // Simulador State
  const [targetMention, setTargetMention] = useState<TargetMentionKey>("MS")

  // Inline Quick Edit State (Lançamento Rápido com Dupla Confirmação)
  const [quickEditId, setQuickEditId] = useState<string | null>(null)
  const [quickInputGrade, setQuickInputGrade] = useState("")
  const [quickConfirmStage, setQuickConfirmStage] = useState(false)
  const [quickSubmitting, setQuickSubmitting] = useState(false)

  // Form State Modal
  const [showFormModal, setShowFormModal] = useState(false)
  const [editingEvalId, setEditingEvalId] = useState<string | null>(null)
  const [editingHasGrade, setEditingHasGrade] = useState(false)
  const [formNome, setFormNome] = useState("")
  const [formData, setFormData] = useState("")
  const [formPeso, setFormPeso] = useState("1.0")
  const [formNota, setFormNota] = useState("")
  const [submitting, setSubmitting] = useState(false)

  // Confirmação de exclusão
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  async function fetchDiscipline() {
    try {
      if (!discipline) setLoadingDisciplineState(true)
      const res = await fetch(`${API_BASE}/disciplinas/${disciplinaId}`)
      if (res.ok) {
        const data = await res.json()
        setDisciplineState(data)
        setCachedData(`discipline_detail_${disciplinaId}`, data)
      }
    } catch (err) {
      console.error("Erro ao carregar disciplina:", err)
    } finally {
      setLoadingDisciplineState(false)
    }
  }

  async function loadResumo(silent = false) {
    if (!disciplinaId) return
    if (!silent && !resumo) setLoadingState(true)
    setErrorMsg(null)
    try {
      const data = await fetchResumoMencao(disciplinaId)
      setResumoState(data)
      setCachedData(`resumo_mencao_${disciplinaId}`, data)
      if (silent) {
        clearCache("avaliacoes_items")
        clearCache("agenda_resumo")
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao carregar resumo de avaliações")
    } finally {
      if (!silent) setLoadingState(false)
    }
  }

  useEffect(() => {
    fetchDiscipline()
    loadResumo(false)
  }, [disciplinaId])

  function handleOpenCreate() {
    setEditingEvalId(null)
    setEditingHasGrade(false)
    setFormNome("")
    setFormData("")
    setFormPeso("1.0")
    setFormNota("")
    setErrorMsg(null)
    setShowFormModal(true)
  }

  function handleOpenEdit(ev: EvaluationResponse) {
    setEditingEvalId(ev.id)
    setEditingHasGrade(ev.nota_obtida != null)
    setFormNome(ev.nome)
    setFormData(ev.data_avaliacao || "")
    setFormPeso(String(ev.peso))
    setFormNota(ev.nota_obtida != null ? String(ev.nota_obtida) : "")
    setErrorMsg(null)
    setShowFormModal(true)
  }

  async function handleSubmitForm(e: React.FormEvent) {
    e.preventDefault()

    if (!formNome.trim()) {
      setErrorMsg("Por favor, preencha o nome da avaliação.")
      return
    }

    const pesoVal = Number.parseFloat(formPeso)
    if (Number.isNaN(pesoVal) || pesoVal <= 0) {
      setErrorMsg("O peso deve ser um número maior que 0 (ex: 1.0, 2.0).")
      return
    }

    let notaVal: number | null = null
    if (formNota.trim() !== "") {
      const parsed = Number.parseFloat(formNota)
      if (Number.isNaN(parsed) || parsed < 0 || parsed > 10) {
        setErrorMsg("A nota deve ser um número entre 0.0 e 10.0.")
        return
      }
      notaVal = parsed
    }

    setSubmitting(true)
    setErrorMsg(null)
    try {
      if (editingEvalId) {
        await updateAvaliacao(editingEvalId, {
          nome: formNome.trim(),
          data_avaliacao: formData.trim() || null,
          peso: pesoVal,
          nota_obtida: notaVal,
        })
        setToast({ type: "success", message: "Avaliação atualizada com sucesso!" })
      } else {
        await createAvaliacao(disciplinaId, {
          nome: formNome.trim(),
          data_avaliacao: formData.trim() || null,
          peso: pesoVal,
          nota_obtida: notaVal,
        })
        setToast({ type: "success", message: "Nova avaliação cadastrada com sucesso!" })
      }
      setShowFormModal(false)
      await loadResumo(true)
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao salvar avaliação")
    } finally {
      setSubmitting(false)
    }
  }

  async function handleRemoveGrade() {
    if (!editingEvalId) return
    setSubmitting(true)
    setErrorMsg(null)
    try {
      await updateAvaliacao(editingEvalId, {
        nota_obtida: null,
      })
      setToast({ type: "success", message: "Nota removida com sucesso!" })
      setShowFormModal(false)
      await loadResumo(true)
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao remover nota")
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(id: string) {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id)
      setTimeout(() => setConfirmDeleteId(null), 3000)
      return
    }

    try {
      await deleteAvaliacao(id)
      setConfirmDeleteId(null)
      setToast({ type: "success", message: "Avaliação excluída com sucesso!" })
      await loadResumo(true)
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao excluir avaliação")
    }
  }

  function startQuickEdit(ev: EvaluationResponse) {
    setQuickEditId(ev.id)
    setQuickInputGrade(ev.nota_obtida != null ? String(ev.nota_obtida) : "")
    setQuickConfirmStage(false)
  }

  function cancelQuickEdit() {
    setQuickEditId(null)
    setQuickInputGrade("")
    setQuickConfirmStage(false)
  }

  async function handleQuickSave(evId: string) {
    const val = quickInputGrade.trim()
    if (val === "") {
      setErrorMsg("Digite um valor de nota entre 0.0 e 10.0.")
      return
    }
    const parsed = Number.parseFloat(val)
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 10) {
      setErrorMsg("A nota deve estar entre 0.0 e 10.0.")
      return
    }

    if (!quickConfirmStage) {
      setQuickConfirmStage(true)
      return
    }

    setQuickSubmitting(true)
    try {
      await updateAvaliacao(evId, { nota_obtida: parsed })
      setToast({ type: "success", message: `Nota ${parsed.toFixed(1)} lançada com sucesso!` })
      cancelQuickEdit()
      await loadResumo(true)
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao lançar nota rápida")
    } finally {
      setQuickSubmitting(false)
    }
  }

  const mencaoAtualKey = resumo?.mencao_atual
  const mencaoConfig = mencaoAtualKey ? MENTIONS[mencaoAtualKey] : null
  const percentAvaliados =
    resumo && resumo.total_peso_cadastrado > 0
      ? Math.round(
          (resumo.total_peso_avaliado / resumo.total_peso_cadastrado) * 100,
        )
      : 0

  const discColor = discipline?.cor || "#006633"
  const simResult = calculateNeededGrade(resumo, TARGET_MIN_GRADES[targetMention].min)

  const sortedAvaliacoes = resumo?.avaliacoes ? sortEvaluations(resumo.avaliacoes) : []

  return (
    <main className="container mx-auto max-w-5xl p-4 sm:p-6 md:p-8 space-y-6 overflow-x-hidden">
      <ToastNotification toast={toast} onClose={() => setToast(null)} />

      {/* Breadcrumbs */}
      <nav className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Link
          href="/disciplinas"
          className="hover:text-foreground transition-colors flex items-center gap-1"
        >
          <BookOpen className="size-3.5" />
          <span>Disciplinas</span>
        </Link>
        <ChevronRight className="size-3" />
        <Link
          href="/avaliacoes"
          className="hover:text-foreground transition-colors flex items-center gap-1"
        >
          <Award className="size-3.5" />
          <span>Avaliações</span>
        </Link>
        <ChevronRight className="size-3" />
        <span
          className="text-foreground font-bold truncate max-w-[150px] sm:max-w-none"
          suppressHydrationWarning
        >
          {discipline?.nome || "Carregando..."}
        </span>
      </nav>

      {/* Header da Disciplina */}
      <div
        className="relative overflow-hidden rounded-xl border border-border bg-card/60 p-5 sm:p-6 backdrop-blur-sm shadow-sm transition-all"
        style={{ borderTopColor: discColor, borderTopWidth: 3 }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <Link href="/avaliacoes" className="group flex items-center gap-2">
                <h1
                  className="text-xl sm:text-2xl font-bold tracking-tight text-foreground group-hover:text-primary transition-colors"
                  suppressHydrationWarning
                >
                  {discipline?.nome || "Carregando..."}
                </h1>
              </Link>
              {discipline?.sigla && (
                <span
                  className="rounded px-2 py-0.5 text-xs font-bold"
                  style={{
                    backgroundColor: `${discColor}22`,
                    color: discColor,
                  }}
                >
                  {discipline.sigla}
                </span>
              )}
            </div>
            {discipline?.professor && (
              <p className="flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground">
                <User className="size-3.5 shrink-0 text-muted-foreground/80" />
                <span>{discipline.professor}</span>
                {discipline.codigo && (
                  <span className="ml-1 font-mono text-xs text-muted-foreground/80">
                    ({discipline.codigo})
                  </span>
                )}
              </p>
            )}
          </div>

          <Button
            onClick={handleOpenCreate}
            className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs rounded-lg px-4 py-2 shadow-sm shrink-0 self-start sm:self-auto"
          >
            <Plus className="size-4" />
            Nova Avaliação
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
          <Loader2 className="size-7 animate-spin text-primary" />
          <p className="text-sm font-medium">Carregando notas e avaliações...</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Painel de Métricas */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Card 1: Menção */}
            <div className="rounded-xl border border-border bg-card/60 p-5 backdrop-blur-sm shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Menção Atual
                </span>
                <Award className="size-4 text-muted-foreground" />
              </div>
              {mencaoConfig ? (
                <div
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-extrabold tracking-wide",
                    mencaoConfig.badge,
                  )}
                >
                  <span>{mencaoConfig.full}</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-secondary/40 px-3 py-1 text-xs font-semibold text-muted-foreground">
                  <span>Sem notas lançadas</span>
                </div>
              )}
            </div>

            {/* Card 2: Média Ponderada */}
            <div className="rounded-xl border border-border bg-card/60 p-5 backdrop-blur-sm shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Média Ponderada
                </span>
                <GraduationCap className="size-4 text-muted-foreground" />
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black text-foreground tracking-tight">
                  {resumo?.media_ponderada != null
                    ? resumo.media_ponderada.toFixed(2)
                    : "--"}
                </span>
                <span className="text-xs font-semibold text-muted-foreground">/ 10.0</span>
              </div>
            </div>

            {/* Card 3: Progresso das Notas Lançadas */}
            <div className="rounded-xl border border-border bg-card/60 p-5 backdrop-blur-sm shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Notas Lançadas
                </span>
                <span className="text-xs font-bold text-foreground">
                  {percentAvaliados}%
                </span>
              </div>
              <div className="text-sm font-bold text-foreground mb-2">
                {resumo?.total_peso_avaliado || 0} /{" "}
                {resumo?.total_peso_cadastrado || 0} peso avaliado
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full bg-primary transition-all duration-500 rounded-full"
                  style={{ width: `${percentAvaliados}%` }}
                />
              </div>
            </div>
          </div>

          {/* Lista de Avaliações Ordenadas Inteligente (Provas pendentes primeiro) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-muted-foreground tracking-wider uppercase">
                Avaliações Cadastradas ({sortedAvaliacoes.length})
              </h2>
            </div>

            {sortedAvaliacoes.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/30 p-10 text-center">
                <GraduationCap className="size-10 text-muted-foreground/30 mb-2" />
                <h3 className="text-sm font-bold text-foreground">
                  Nenhuma avaliação cadastrada
                </h3>
                <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                  Cadastre suas P1, P2 e trabalhos para calcular sua menção.
                </p>
                <Button
                  onClick={handleOpenCreate}
                  className="mt-4 gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 font-semibold text-xs rounded-lg"
                >
                  <Plus className="size-3.5" />
                  Cadastrar Primeira Prova
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {sortedAvaliacoes.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-card/60 p-4 transition-all hover:bg-card shadow-sm"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-foreground text-sm truncate">
                          {ev.nome}
                        </span>
                        <span className="rounded border border-border bg-secondary/60 px-2 py-0.5 text-[11px] font-semibold text-muted-foreground shrink-0">
                          Peso: {ev.peso}
                        </span>

                        {/* Badge de Meta do Simulador para Provas Pendentes */}
                        {ev.nota_obtida == null && simResult.status === "achievable" && simResult.needed != null && (
                          <span className="rounded border border-primary/40 bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary flex items-center gap-1 shrink-0">
                            <Target className="size-3" />
                            <span>Meta: ~{simResult.needed}</span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Calendar className="size-3.5 text-muted-foreground/80 shrink-0" />
                        <span>{formatDate(ev.data_avaliacao)}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 justify-between sm:justify-end border-t sm:border-t-0 border-border/40 pt-2 sm:pt-0">
                      {/* LANÇAMENTO RÁPIDO DE NOTA INLINE */}
                      {quickEditId === ev.id ? (
                        <div className="inline-flex items-center gap-1.5 bg-background border border-border p-1 rounded-lg">
                          <Input
                            type="number"
                            step="0.1"
                            min="0.0"
                            max="10.0"
                            placeholder="Nota"
                            autoFocus
                            value={quickInputGrade}
                            onChange={(e) => {
                              setQuickInputGrade(e.target.value)
                              setQuickConfirmStage(false)
                            }}
                            className="w-16 h-8 text-xs font-bold bg-card border-border [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none px-2"
                          />
                          <Button
                            size="sm"
                            disabled={quickSubmitting}
                            onClick={() => handleQuickSave(ev.id)}
                            className={cn(
                              "h-8 px-2.5 text-xs font-bold transition-all shrink-0",
                              quickConfirmStage
                                ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                                : "bg-primary hover:bg-primary/90 text-primary-foreground",
                            )}
                          >
                            {quickSubmitting ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : quickConfirmStage ? (
                              "Confirmar?"
                            ) : (
                              "Salvar"
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={cancelQuickEdit}
                            className="h-8 px-2 text-xs text-muted-foreground shrink-0"
                          >
                            X
                          </Button>
                        </div>
                      ) : ev.nota_obtida != null ? (
                        <div
                          onClick={() => startQuickEdit(ev)}
                          className="cursor-pointer flex items-center gap-1.5 rounded-lg border border-border bg-secondary/80 px-3 py-1 text-xs font-bold text-foreground hover:bg-secondary hover:border-border/80 transition-colors shrink-0 shadow-xs"
                          title="Clique para editar nota rápida"
                        >
                          <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0" />
                          <span>Nota: {ev.nota_obtida.toFixed(1)}</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startQuickEdit(ev)}
                          className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-300 hover:bg-amber-500/20 transition-colors shrink-0"
                        >
                          Lançar Rápido
                        </button>
                      )}

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenEdit(ev)}
                          className="h-8 px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary"
                        >
                          <Edit3 className="size-3.5 mr-1" />
                          {ev.nota_obtida != null ? "Editar" : "Detalhes"}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(ev.id)}
                          className={cn(
                            "h-8 px-2.5 text-xs font-medium transition-colors",
                            confirmDeleteId === ev.id
                              ? "bg-destructive/15 text-red-400 font-semibold"
                              : "text-muted-foreground hover:bg-destructive/15 hover:text-red-400",
                          )}
                        >
                          <Trash2 className="size-3.5 mr-1" />
                          {confirmDeleteId === ev.id ? "Confirmar?" : "Excluir"}
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SIMULADOR INTERATIVO DE NOTA NECESSÁRIA POSICIONADO NO RODAPÉ */}
          {simResult.status !== "no_pending" && (
            <div className="rounded-xl border border-border bg-card/80 p-5 backdrop-blur-sm shadow-sm space-y-3 mt-8">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border/60 pb-3">
                <div className="flex items-center gap-2">
                  <Target className="size-5 text-primary" />
                  <span className="text-sm font-bold text-foreground">
                    Simulador de Nota Necessária
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium text-muted-foreground mr-1">
                    Menção Alvo:
                  </span>
                  {(["SS", "MS", "MM"] as TargetMentionKey[]).map((mKey) => (
                    <button
                      key={mKey}
                      type="button"
                      onClick={() => setTargetMention(mKey)}
                      className={cn(
                        "rounded-lg px-2.5 py-1 text-xs font-bold transition-all border",
                        targetMention === mKey
                          ? "bg-primary text-primary-foreground border-primary shadow-sm"
                          : "border-border bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground",
                      )}
                    >
                      {mKey}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-1 text-xs">
                {simResult.status === "secured" && (
                  <div className="flex items-center gap-2 text-emerald-400 font-semibold bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3">
                    <CheckCircle2 className="size-4 shrink-0" />
                    <span>
                      Você já acumulou pontos suficientes para garantir no mínimo a menção{" "}
                      <strong className="font-extrabold">{targetMention}</strong> nesta disciplina!
                    </span>
                  </div>
                )}

                {simResult.status === "impossible" && (
                  <div className="flex items-center gap-2 text-amber-400 font-semibold bg-amber-500/10 border border-amber-500/30 rounded-lg p-3">
                    <AlertTriangle className="size-4 shrink-0" />
                    <span>
                      Para alcançar a menção <strong className="font-extrabold">{targetMention}</strong>, você precisaria de uma média de{" "}
                      <strong className="font-extrabold text-foreground bg-amber-500/20 px-1.5 py-0.5 rounded">{simResult.needed}</strong> nas {simResult.pendingCount} avaliações pendentes (nota máxima é 10.0).
                    </span>
                  </div>
                )}

                {simResult.status === "achievable" && (
                  <div className="flex items-center gap-2 text-primary font-semibold bg-primary/10 border border-primary/30 rounded-lg p-3">
                    <Target className="size-4 shrink-0" />
                    <span>
                      Para atingir a menção <strong className="font-extrabold">{targetMention}</strong>, você precisa de uma média de{" "}
                      <strong className="font-extrabold text-foreground bg-primary/20 px-1.5 py-0.5 rounded text-sm">{simResult.needed}</strong>{" "}
                      nas {simResult.pendingCount} {simResult.pendingCount === 1 ? "avaliação pendente" : "avaliações pendentes"}.
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal Formulário */}
      {showFormModal && (
        <Dialog open={showFormModal} onOpenChange={setShowFormModal}>
          <DialogContent className="w-full max-w-md border-border bg-card p-6 shadow-xl sm:rounded-xl">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-foreground">
                {editingEvalId ? "Editar Avaliação" : "Nova Avaliação"}
              </DialogTitle>
            </DialogHeader>

            {errorMsg && (
              <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-semibold text-red-400 mt-2">
                <AlertCircle className="size-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmitForm} noValidate className="space-y-4 mt-3">
              <div className="space-y-1.5">
                <Label htmlFor="eval-nome" className="text-xs font-semibold text-foreground">
                  Nome da Avaliação *
                </Label>
                <Input
                  id="eval-nome"
                  placeholder="ex: Prova 1 (P1), Trabalho Prático"
                  value={formNome}
                  onChange={(e) => setFormNome(e.target.value)}
                  className="bg-background border-border text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="eval-peso" className="text-xs font-semibold text-foreground">
                    Peso *
                  </Label>
                  <Input
                    id="eval-peso"
                    type="number"
                    step="0.1"
                    min="0.1"
                    placeholder="1.0"
                    value={formPeso}
                    onChange={(e) => setFormPeso(e.target.value)}
                    className="bg-background border-border text-sm [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="eval-data" className="text-xs font-semibold text-foreground">
                    Data da Prova
                  </Label>
                  <Input
                    id="eval-data"
                    type="date"
                    value={formData}
                    onChange={(e) => setFormData(e.target.value)}
                    className="bg-background border-border text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="eval-nota" className="text-xs font-semibold text-foreground">
                  Nota Obtida (0.0 a 10.0)
                </Label>
                <Input
                  id="eval-nota"
                  type="number"
                  step="0.1"
                  min="0.0"
                  max="10.0"
                  placeholder="Deixe em branco se for prova futura ou remover nota"
                  value={formNota}
                  onChange={(e) => setFormNota(e.target.value)}
                  className="bg-background border-border text-sm [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                {editingEvalId && editingHasGrade ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleRemoveGrade}
                    disabled={submitting}
                    className="text-xs font-medium text-amber-400 hover:bg-amber-500/10 hover:text-amber-300"
                  >
                    <RotateCcw className="size-3.5 mr-1" />
                    Remover Nota
                  </Button>
                ) : (
                  <div />
                )}

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowFormModal(false)}
                    disabled={submitting}
                    className="text-xs font-semibold"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin mr-1.5" />
                        Salvando...
                      </>
                    ) : editingEvalId ? (
                      "Atualizar Avaliação"
                    ) : (
                      "Cadastrar Prova"
                    )}
                  </Button>
                </div>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </main>
  )
}
