"use client"

import * as React from "react"
import { BottomSheet } from "@/components/ui/bottom-sheet"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Loader2 } from "lucide-react"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { CONTEXT_LABELS, type TaskContext } from "@/lib/tasks"
import {
  fetchDisciplinasDoSemestreAtivoApi,
  type DisciplinaItem,
} from "@/lib/tasks-api"

export type TaskDraft = {
  id?: string
  title: string
  description: string
  context: TaskContext
  effort: number
  deadline: string
  discipline_id?: string
}

const CONTEXTS: TaskContext[] = ["PESSOAL", "ACADEMICO", "PROFISSIONAL"]
const DRAFT_KEY = "minha_agenda_task_draft_v1"

function recoverDraft(): TaskDraft {
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null")
    if (draft && !draft.id && typeof draft.title === "string" && typeof draft.description === "string"
      && CONTEXTS.includes(draft.context) && Number.isInteger(draft.effort) && draft.effort >= 1 && draft.effort <= 5
      && typeof draft.deadline === "string" && (!draft.discipline_id || typeof draft.discipline_id === "string")) return draft
  } catch { /* Form remains usable when storage is blocked or corrupt. */ }
  return emptyDraft()
}

const CONTEXT_PILL: Record<TaskContext, string> = {
  PROFISSIONAL: "data-[on=true]:border-indigo-500/40 data-[on=true]:bg-indigo-500/15 data-[on=true]:text-indigo-400",
  ACADEMICO: "data-[on=true]:border-emerald-500/40 data-[on=true]:bg-emerald-500/15 data-[on=true]:text-emerald-400",
  PESSOAL: "data-[on=true]:border-rose-500/40 data-[on=true]:bg-rose-500/15 data-[on=true]:text-rose-400",
}

function isoToDateInput(iso: string) {
  if (!iso) return ""
  // Se a string ja comeca com YYYY-MM-DD, extrai diretamente sem conversao para UTC que causaria deslocamento de fuso
  if (iso.length >= 10 && /^\d{4}-\d{2}-\d{2}/.test(iso)) {
    return iso.slice(0, 10)
  }
  try {
    const d = new Date(iso)
    if (isNaN(d.getTime())) return ""
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${year}-${month}-${day}`
  } catch {
    return ""
  }
}

type TaskDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingDraft?: TaskDraft | null
  onSave: (draft: TaskDraft) => Promise<void> | void
}

export function TaskDialog({ open, onOpenChange, editingDraft, onSave }: TaskDialogProps) {
  const [draft, setDraft] = React.useState<TaskDraft>(emptyDraft())
  const [titleError, setTitleError] = React.useState<string | null>(null)
  const [disciplinasAtivas, setDisciplinasAtivas] = React.useState<DisciplinaItem[]>([])
  const [loadingDisciplinas, setLoadingDisciplinas] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)

  // Carrega apenas disciplinas do semestre ativo quando o modal abre
  React.useEffect(() => {
    if (!open) return
    let isMounted = true

    const carregarDisciplinas = async () => {
      setLoadingDisciplinas(true)
      try {
        const discs = await fetchDisciplinasDoSemestreAtivoApi()
        if (isMounted) setDisciplinasAtivas(discs)
      } catch (err) {
        console.error("Erro ao carregar disciplinas do semestre ativo:", err)
      } finally {
        if (isMounted) setLoadingDisciplinas(false)
      }
    }

    carregarDisciplinas()

    if (editingDraft) {
      setDraft({
        id: editingDraft.id,
        title: editingDraft.title,
        description: editingDraft.description ?? "",
        context: editingDraft.context,
        effort: editingDraft.effort,
        deadline: editingDraft.deadline ? isoToDateInput(editingDraft.deadline) : "",
        discipline_id: editingDraft.discipline_id,
      })
    } else {
      setDraft(recoverDraft())
    }
    setTitleError(null)

    return () => {
      isMounted = false
    }
  }, [open, editingDraft])

  function update<K extends keyof TaskDraft>(key: K, value: TaskDraft[K]) {
    if (key === "title" && titleError) setTitleError(null)
    setDraft((prev) => {
      const next = { ...prev, [key]: value }
      if (!editingDraft) {
        try { localStorage.setItem(DRAFT_KEY, JSON.stringify(next)) } catch { /* Keep the current form usable. */ }
      }
      return next
    })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    
    // Validação explícita de título com feedback de erro em vermelho
    if (!draft.title.trim()) {
      setTitleError("O título da tarefa é obrigatório e não pode conter apenas espaços.")
      return
    }

    try {
      setSubmitting(true)
      await onSave(draft)
      if (!editingDraft) {
        try { localStorage.removeItem(DRAFT_KEY) } catch { /* Saving on the server succeeded. */ }
      }
      onOpenChange(false)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erro ao salvar tarefa."
      setTitleError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} dismissible={!submitting}
      title={editingDraft ? "Editar Tarefa" : "Nova Tarefa"}
      description="Organize o que precisa fazer e escolha um prazo.">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {!editingDraft && (draft.title || draft.description) && <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>Rascunho neste dispositivo.</span>
            <button type="button" disabled={submitting} className="shell-touch min-h-11 underline" onClick={() => { setDraft(emptyDraft()); try { localStorage.removeItem(DRAFT_KEY) } catch { /* Clear this session. */ } }}>Descartar rascunho</button>
          </div>}
          {/* Campo Título com Mensagem de Erro Visual */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="title" className="text-foreground">
              Título <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              value={draft.title}
              onChange={(e) => update("title", e.target.value)}
              placeholder="Ex: Entregar trabalho de Cálculo 1"
              className={cn(
                "border-input bg-background text-foreground placeholder:text-muted-foreground",
                titleError && "border-destructive focus-visible:ring-destructive"
              )}
              aria-invalid={Boolean(titleError)}
              aria-describedby={titleError ? "task-title-error" : undefined}
            />
            {titleError && (
              <span id="task-title-error" role="alert" className="text-xs font-medium text-destructive">
                {titleError}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="description" className="text-foreground">Descrição</Label>
            <Textarea
              id="description"
              value={draft.description}
              onChange={(e) => update("description", e.target.value)}
              placeholder="Detalhes opcionais da tarefa"
              className="min-h-20 border-input bg-background text-foreground placeholder:text-muted-foreground"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label className="text-foreground">Contexto</Label>
            <div className="flex flex-wrap gap-2">
              {CONTEXTS.map((ctx) => (
                <button
                  key={ctx}
                  type="button"
                  data-on={draft.context === ctx}
                  aria-pressed={draft.context === ctx}
                  onClick={() => update("context", ctx)}
                  className={cn(
                    "rounded-full border border-border bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground transition-colors",
                    CONTEXT_PILL[ctx],
                  )}
                >
                  {CONTEXT_LABELS[ctx]}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label className="text-foreground">Esforço (1 a 5)</Label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => update("effort", n)}
                  aria-label={`Esforço ${n}`}
                  aria-pressed={draft.effort === n}
                  className={cn(
                    "flex size-9 items-center justify-center rounded-lg border text-sm font-medium transition-colors",
                    draft.effort === n
                      ? "border-primary/50 bg-primary/15 text-primary font-bold"
                      : "border-border bg-background text-muted-foreground hover:border-border/80",
                  )}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="deadline" className="text-foreground">Data Limite</Label>
            <Input
              id="deadline"
              type="date"
              value={draft.deadline}
              onChange={(e) => update("deadline", e.target.value)}
              className="border-input bg-background text-foreground"
            />
          </div>

          {/* Seleção de Disciplina filtrada estritamente pelo Semestre Ativo */}
          {draft.context === "ACADEMICO" ? (
            <div className="flex flex-col gap-2">
              <Label htmlFor="task-discipline" className="text-foreground">
                Disciplina Vinculada (Semestre Ativo)
              </Label>
              {loadingDisciplinas ? (
                <span className="text-xs text-muted-foreground">Carregando disciplinas do semestre ativo...</span>
              ) : disciplinasAtivas.length === 0 ? (
                <span className="text-xs text-muted-foreground italic">
                  Nenhuma disciplina cadastrada no semestre ativo.
                </span>
              ) : (
                <Select
                  value={draft.discipline_id ?? "NENHUMA"}
                  onValueChange={(value) => update("discipline_id", value === "NENHUMA" ? undefined : value)}
                >
                  <SelectTrigger id="task-discipline" className="w-full border-input bg-background text-foreground">
                    <SelectValue placeholder="Selecione a disciplina do semestre ativo" />
                  </SelectTrigger>
                  <SelectContent className="border-border bg-popover text-popover-foreground">
                    <SelectGroup>
                      <SelectItem value="NENHUMA">Nenhuma disciplina</SelectItem>
                      {disciplinasAtivas.map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.nome} {d.codigo ? `(${d.codigo})` : ""}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              )}
            </div>
          ) : null}

          <div className="sticky bottom-0 flex gap-2 border-t border-border/40 bg-card py-3 [&>button]:flex-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : (
                "Salvar Tarefa"
              )}
            </Button>
          </div>
        </form>
    </BottomSheet>
  )
}

function emptyDraft(): TaskDraft {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return {
    title: "",
    description: "",
    context: "PESSOAL",
    effort: 3,
    deadline: d.toISOString().slice(0, 10),
    discipline_id: undefined,
  }
}
