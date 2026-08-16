"use client"

import { useEffect, useState } from "react"
import {
  AlertCircle,
  Award,
  Calendar,
  CheckCircle2,
  Edit3,
  GraduationCap,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import type { Discipline } from "@/lib/disciplines"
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
import { toast } from "sonner"

interface DisciplineEvaluationsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  discipline: Discipline
  onEvaluationsChange?: () => void
}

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

function formatDate(isoDate?: string | null) {
  if (!isoDate) return "Sem data"
  const parts = isoDate.split("-")
  if (parts.length !== 3) return isoDate
  return `${parts[2]}/${parts[1]}/${parts[0]}`
}

export function DisciplineEvaluationsModal({
  open,
  onOpenChange,
  discipline,
  onEvaluationsChange,
}: DisciplineEvaluationsModalProps) {
  const [loading, setLoading] = useState(true)
  const [resumo, setResumo] = useState<ResumoMencaoResponse | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Form State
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

  async function loadData() {
    if (!discipline?.id) return
    setLoading(true)
    setErrorMsg(null)
    try {
      const data = await fetchResumoMencao(discipline.id)
      setResumo(data)
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao carregar avaliações")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) {
      loadData()
    }
  }, [open, discipline?.id])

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
        toast.success("Avaliação atualizada com sucesso!")
      } else {
        await createAvaliacao(discipline.id, {
          nome: formNome.trim(),
          data_avaliacao: formData.trim() || null,
          peso: pesoVal,
          nota_obtida: notaVal,
        })
        toast.success("Nova avaliação cadastrada com sucesso!")
      }
      setShowFormModal(false)
      await loadData()
      if (onEvaluationsChange) onEvaluationsChange()
    } catch (err: any) {
      const msg = err.message || "Erro ao salvar avaliação"
      setErrorMsg(msg)
      toast.error(msg)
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
      toast.info("Nota removida com sucesso!")
      setShowFormModal(false)
      await loadData()
      if (onEvaluationsChange) onEvaluationsChange()
    } catch (err: any) {
      const msg = err.message || "Erro ao remover nota"
      setErrorMsg(msg)
      toast.error(msg)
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
      toast.success("Avaliação excluída com sucesso!")
      await loadData()
      if (onEvaluationsChange) onEvaluationsChange()
    } catch (err: any) {
      const msg = err.message || "Erro ao excluir avaliação"
      setErrorMsg(msg)
      toast.error(msg)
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full max-w-2xl overflow-hidden border-border bg-card p-0 shadow-2xl sm:rounded-2xl">
        <div
          className="h-2 w-full"
          style={{ backgroundColor: discipline.color }}
        />

        <div className="p-6">
          <div className="flex items-start justify-between pb-4 border-b border-border/60">
            <div>
              <div className="flex items-center gap-2">
                <GraduationCap
                  className="size-6 shrink-0"
                  style={{ color: discipline.color }}
                />
                <DialogTitle className="text-xl font-bold text-foreground">
                  {discipline.name}
                </DialogTitle>
                {discipline.acronym && (
                  <span
                    className="rounded px-2 py-0.5 text-xs font-bold"
                    style={{
                      backgroundColor: `${discipline.color}22`,
                      color: discipline.color,
                    }}
                  >
                    {discipline.acronym}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Notas & Avaliações
              </p>
            </div>

            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            >
              <X className="size-5" />
            </button>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3 text-muted-foreground">
              <Loader2 className="size-7 animate-spin text-primary" />
              <p className="text-sm">Carregando avaliações...</p>
            </div>
          ) : (
            <div className="mt-5 space-y-6">
              <div className="rounded-xl border border-border bg-secondary/30 p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-col gap-1 min-w-[180px]">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                      Menção Atual
                    </span>
                    {mencaoConfig ? (
                      <div
                        className={cn(
                          "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-extrabold whitespace-nowrap self-start",
                          mencaoConfig.badge,
                        )}
                      >
                        <Award className="size-4 shrink-0" />
                        <span>{mencaoConfig.full}</span>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/50 px-3 py-1 text-xs font-semibold text-muted-foreground self-start">
                        <span>Sem notas lançadas</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-1 sm:items-center sm:border-x sm:border-border/60 sm:px-6">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                      Média Ponderada
                    </span>
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
                        {resumo?.media_ponderada != null
                          ? resumo.media_ponderada.toFixed(2)
                          : "--"}
                      </span>
                      <span className="text-xs font-semibold text-muted-foreground">
                        / 10.0
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1 sm:items-end min-w-[160px]">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                      Notas Lançadas
                    </span>
                    <span className="text-sm font-bold text-foreground">
                      {resumo?.total_peso_avaliado || 0} /{" "}
                      {resumo?.total_peso_cadastrado || 0} peso ({percentAvaliados}%)
                    </span>
                    <div className="h-2 w-full max-w-[140px] overflow-hidden rounded-full bg-secondary mt-1">
                      <div
                        className="h-full bg-primary transition-all duration-500 rounded-full"
                        style={{ width: `${percentAvaliados}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {errorMsg && (
                <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-400">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Avaliações Cadastradas ({resumo?.avaliacoes?.length || 0})
                </h4>
                <Button
                  size="sm"
                  onClick={handleOpenCreate}
                  className="gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs rounded-lg"
                >
                  <Plus className="size-4" />
                  Nova Avaliação
                </Button>
              </div>

              {!resumo?.avaliacoes || resumo.avaliacoes.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border p-8 text-center bg-background/30">
                  <GraduationCap className="size-9 text-muted-foreground/40 mb-2" />
                  <p className="text-sm font-medium text-foreground">
                    Nenhuma avaliação cadastrada nesta disciplina
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                    Cadastre suas P1, P2 e trabalhos para calcular sua menção.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                  {resumo.avaliacoes.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-background/50 p-3.5 transition-colors hover:bg-background"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground text-sm">
                            {ev.nome}
                          </span>
                          <span className="rounded border border-border bg-secondary/60 px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                            Peso: {ev.peso}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Calendar className="size-3.5 text-muted-foreground/80" />
                          <span>{formatDate(ev.data_avaliacao)}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 justify-between sm:justify-end">
                        {ev.nota_obtida != null ? (
                          <div className="flex items-center gap-1.5 rounded-lg border border-border bg-secondary/80 px-2.5 py-1 text-xs font-bold text-foreground">
                            <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0" />
                            <span>Nota: {ev.nota_obtida.toFixed(1)}</span>
                          </div>
                        ) : (
                          <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-300">
                            Nota Pendente
                          </span>
                        )}

                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenEdit(ev)}
                            className="h-8 px-2 text-xs font-medium text-muted-foreground hover:text-foreground"
                          >
                            <Edit3 className="size-3.5 mr-1" />
                            {ev.nota_obtida != null ? "Editar" : "Lançar Nota"}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(ev.id)}
                            className={cn(
                              "h-8 px-2 text-xs font-medium transition-colors",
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
          )}
        </div>
      </DialogContent>

      {showFormModal && (
        <Dialog open={showFormModal} onOpenChange={setShowFormModal}>
          <DialogContent className="w-full max-w-md border-border bg-card p-6 shadow-xl sm:rounded-2xl">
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
                    className="bg-background border-border text-sm"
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
                  className="bg-background border-border text-sm"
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
    </Dialog>
  )
}
