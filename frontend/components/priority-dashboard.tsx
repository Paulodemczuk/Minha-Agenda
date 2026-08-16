"use client"

import * as React from "react"
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  Filter,
  Flame,
  Plus,
  RefreshCw,
  Search,
  Tag,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { MetricCard } from "@/components/metric-card"
import { TaskCard } from "@/components/task-card"
import { TaskDialog, type TaskDraft } from "@/components/task-dialog"
import { TaskBottomSheet } from "@/components/task-bottom-sheet"
import {
  daysUntil,
  type Task,
  type TaskContext,
  type TaskStatus,
} from "@/lib/tasks"
import {
  atualizarTarefaApi,
  criarTarefaApi,
  deletarTarefaApi,
  fetchDisciplinasMapApi,
  fetchTarefasApi,
  type DisciplinaItem,
  type TaskResponse,
} from "@/lib/tasks-api"
import { clearCache, getCachedData, setCachedData, useCacheStore } from "@/lib/api-cache"
import { toast } from "sonner"

type ContextFilter = "TODOS" | TaskContext
type StatusFilter = "TODAS" | "PENDENTE" | "CONCLUIDA"

export function PriorityDashboard() {
  const cachedTasksStore = useCacheStore<Task[]>("dashboard_tasks", [])
  const cachedMapStore = useCacheStore<Record<string, DisciplinaItem>>("disciplinas_map", {})

  const [tasksState, setTasksState] = React.useState<Task[] | null>(null)
  const [mapState, setMapState] = React.useState<Record<string, DisciplinaItem> | null>(null)

  const tasks = tasksState !== null ? tasksState : cachedTasksStore
  const disciplinasMap = mapState !== null ? mapState : cachedMapStore

  const [isSyncing, setIsSyncing] = React.useState(false)
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)

  const setTasks = (val: React.SetStateAction<Task[]>) => {
    setTasksState((prev) => {
      const current = prev !== null ? prev : cachedTasksStore
      return typeof val === "function" ? val(current) : val
    })
  }

  const setDisciplinasMap = (val: React.SetStateAction<Record<string, DisciplinaItem>>) => {
    setMapState((prev) => {
      const current = prev !== null ? prev : cachedMapStore
      return typeof val === "function" ? val(current) : val
    })
  }

  const [contextFilter, setContextFilter] = React.useState<ContextFilter>("TODOS")
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("TODAS")
  const [query, setQuery] = React.useState("")
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Task | null>(null)
  
  // Estado para o Popup / Bottom Sheet de Detalhes da Tarefa no Mobile e Desktop
  const [selectedTask, setSelectedTask] = React.useState<Task | null>(null)
  const [sheetOpen, setSheetOpen] = React.useState(false)

  // Carrega mapa de disciplinas e tarefas (suporta recarga silenciosa sem pular scroll)
  const carregarDados = React.useCallback(async (options?: { silent?: boolean }) => {
    try {
      if (!options?.silent) setIsSyncing(true)
      setErrorMessage(null)

      const [mapDisc, dataTarefas] = await Promise.all([
        fetchDisciplinasMapApi(),
        fetchTarefasApi(),
      ])

      setDisciplinasMap(mapDisc)
      setCachedData("disciplinas_map", mapDisc)

      const mapeadas: Task[] = dataTarefas.map((t: TaskResponse) => ({
        id: t.id,
        title: t.titulo,
        description: t.descricao,
        context: t.contexto,
        effort: t.esforco,
        deadline: t.data_limite,
        score: t.score_urgencia ?? 0.0,
        status: t.status === "CONCLUIDA" ? "CONCLUIDA" : "PENDENTE",
        discipline: t.disciplina_id,
        updatedAt: t.updated_at,
      }))

      setTasks((prev) => {
        if (prev.length === 0) return mapeadas
        const isIdentical =
          prev.length === mapeadas.length &&
          prev.every((p, idx) => {
            const m = mapeadas[idx]
            return (
              p.id === m?.id &&
              p.title === m?.title &&
              p.status === m?.status &&
              Math.abs(p.score - (m?.score ?? 0)) < 0.01 &&
              p.deadline === m?.deadline &&
              p.context === m?.context
            )
          })

        if (isIdentical) {
          return prev
        }
        return mapeadas
      })
      setCachedData("dashboard_tasks", mapeadas)
    } catch (err: unknown) {
      console.error("Erro ao carregar dados do servidor:", err)
      setErrorMessage("Não foi possível conectar ao servidor da API FastAPI.")
    } finally {
      setIsSyncing(false)
    }
  }, [])

  React.useEffect(() => {
    carregarDados()
  }, [carregarDados])

  const metrics = React.useMemo(() => {
    const pending = tasks.filter((t) => t.status === "PENDENTE")
    const dueToday = pending.filter((t) => t.deadline && daysUntil(t.deadline) === 0)
    const overdue = pending.filter((t) => t.deadline && (daysUntil(t.deadline) ?? 0) < 0)
    
    const hoje = new Date()
    const completedToday = tasks.filter((t) => {
      if (t.status !== "CONCLUIDA") return false
      if (!t.updatedAt) return true
      const updatedDate = new Date(t.updatedAt)
      return (
        updatedDate.getFullYear() === hoje.getFullYear() &&
        updatedDate.getMonth() === hoje.getMonth() &&
        updatedDate.getDate() === hoje.getDate()
      )
    }).length

    return {
      pending: pending.length,
      dueToday: dueToday.length,
      overdue: overdue.length,
      completedToday,
    }
  }, [tasks])

  // Regra Híbrida Inteligente para exibição na Fila Principal
  const visibleTasks = React.useMemo(() => {
    const hoje = new Date()
    const year = hoje.getFullYear()
    const month = String(hoje.getMonth() + 1).padStart(2, "0")
    const day = String(hoje.getDate()).padStart(2, "0")
    const hojeStr = `${year}-${month}-${day}`

    return tasks
      .filter((t) => contextFilter === "TODOS" || t.context === contextFilter)
      .filter((t) => statusFilter === "TODAS" || t.status === statusFilter)
      .filter((t) => {
        if (t.status === "CONCLUIDA" && statusFilter === "TODAS") {
          if (t.deadline) {
            const deadlineStr = t.deadline.slice(0, 10)
            if (deadlineStr >= hojeStr) return true
          }

          if (t.updatedAt) {
            const updatedDate = new Date(t.updatedAt)
            if (
              updatedDate.getFullYear() === hoje.getFullYear() &&
              updatedDate.getMonth() === hoje.getMonth() &&
              updatedDate.getDate() === hoje.getDate()
            ) {
              return true
            }
          }

          return false
        }

        return true
      })
      .filter((t) => {
        if (!query.trim()) return true
        const q = query.toLowerCase()
        const discNome = t.discipline ? disciplinasMap[t.discipline]?.nome?.toLowerCase() : ""
        const discSigla = t.discipline ? disciplinasMap[t.discipline]?.sigla?.toLowerCase() : ""
        return (
          t.title.toLowerCase().includes(q) ||
          (t.description?.toLowerCase().includes(q) ?? false) ||
          (discNome && discNome.includes(q)) ||
          (discSigla && discSigla.includes(q))
        )
      })
      .sort((a, b) => {
        if (a.status !== b.status) {
          return a.status === "CONCLUIDA" ? 1 : -1
        }
        return b.score - a.score
      })
  }, [tasks, contextFilter, statusFilter, query, disciplinasMap])

  // Atualização Otimista Local com sincronização instantânea de cache
  async function toggleTask(id: string) {
    const alvo = tasks.find((t) => t.id === id)
    if (!alvo) return

    const novoStatus: TaskStatus = alvo.status === "CONCLUIDA" ? "PENDENTE" : "CONCLUIDA"
    const nowIso = new Date().toISOString()

    const novasTarefas = tasks.map((t) => {
      if (t.id !== id) return t
      return {
        ...t,
        status: novoStatus,
        score: novoStatus === "CONCLUIDA" ? 0.0 : t.score,
        updatedAt: nowIso,
      }
    })

    setTasks(novasTarefas)
    setCachedData("dashboard_tasks", novasTarefas)
    clearCache("agenda_resumo")

    try {
      await atualizarTarefaApi(id, { status: novoStatus })
      if (novoStatus === "CONCLUIDA") {
        toast.success("Tarefa concluída!")
      } else {
        toast.info("Tarefa reaberta")
      }
      await carregarDados({ silent: true })
    } catch (err) {
      console.error("Erro ao alterar status da tarefa:", err)
      toast.error("Erro ao atualizar status da tarefa.")
      await carregarDados()
    }
  }

  async function deleteTask(id: string) {
    const novasTarefas = tasks.filter((t) => t.id !== id)
    setTasks(novasTarefas)
    setCachedData("dashboard_tasks", novasTarefas)
    clearCache("agenda_resumo")

    try {
      await deletarTarefaApi(id)
      toast.success("Tarefa excluída!")
      await carregarDados({ silent: true })
    } catch (err) {
      console.error("Erro ao excluir tarefa:", err)
      toast.error("Erro ao excluir tarefa.")
      await carregarDados()
    }
  }

  function openCreate() {
    setEditing(null)
    setDialogOpen(true)
  }

  function openEdit(task: Task) {
    setEditing(task)
    setDialogOpen(true)
  }

  function handleSelectTask(task: Task) {
    setSelectedTask(task)
    setSheetOpen(true)
  }

  async function saveTask(draft: TaskDraft) {
    try {
      if (draft.id) {
        await atualizarTarefaApi(draft.id, {
          titulo: draft.title,
          descricao: draft.description || undefined,
          contexto: draft.context,
          esforco: draft.effort,
          data_limite: draft.deadline || null,
          disciplina_id: draft.context === "ACADEMICO" ? draft.discipline_id || null : null,
        })
        toast.success("Tarefa atualizada com sucesso!")
      } else {
        await criarTarefaApi({
          titulo: draft.title,
          descricao: draft.description || undefined,
          contexto: draft.context,
          esforco: draft.effort,
          data_limite: draft.deadline || undefined,
          disciplina_id: draft.context === "ACADEMICO" ? draft.discipline_id || undefined : undefined,
        })
        toast.success("Tarefa criada com sucesso!")
      }
      await carregarDados({ silent: true })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erro ao salvar tarefa."
      toast.error(msg)
      throw err
    }
  }

  const editingDraft: TaskDraft | null = editing
    ? {
        id: editing.id,
        title: editing.title,
        description: editing.description ?? "",
        context: editing.context,
        effort: editing.effort,
        deadline: editing.deadline ?? "",
        discipline_id: editing.discipline,
      }
    : null

  const selectedDiscObj = selectedTask?.discipline ? disciplinasMap[selectedTask.discipline] : undefined
  const selectedDiscLabel = selectedDiscObj ? (selectedDiscObj.sigla ? `${selectedDiscObj.nome} (${selectedDiscObj.sigla})` : selectedDiscObj.nome) : undefined

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Header Padronizado com Busca Integrada no Topo */}
        <header className="flex flex-col gap-4 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card">
              <CheckSquare className="size-5 text-foreground" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  Tarefas
                </h1>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold border transition-colors ${
                    metrics.dueToday > 0
                      ? "bg-amber-500/15 border-amber-500/30 text-amber-500"
                      : "bg-primary/10 border-primary/20 text-primary"
                  }`}
                >
                  {metrics.pending} pendentes
                </span>

                {metrics.overdue > 0 && (
                  <span className="rounded-full bg-rose-500/15 border border-rose-500/30 px-2.5 py-0.5 text-xs font-bold text-rose-400">
                    {metrics.overdue} {metrics.overdue === 1 ? "atrasada" : "atrasadas"}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground sm:text-sm mt-0.5">
                Fila de prioridade por inteligência de prazos e contexto
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Lupa de busca posicionada no topo */}
            <div className="relative flex-1 sm:w-56 sm:flex-initial">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar tarefa..."
                className="w-full h-9 rounded-xl border border-border bg-card pl-9 pr-3 text-xs font-medium text-foreground placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-primary"
              />
            </div>

            <Button
              variant="outline"
              size="icon"
              className="size-9 shrink-0 rounded-xl"
              onClick={() => carregarDados()}
              title="Recarregar"
            >
              <RefreshCw className={`size-4 ${isSyncing ? "animate-spin" : ""}`} />
            </Button>

            <Button onClick={openCreate} className="h-9 px-3 text-xs font-semibold rounded-xl shadow-xs shrink-0">
              <Plus className="size-4 mr-1" />
              Nova Tarefa
            </Button>
          </div>
        </header>

        {errorMessage && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-xs font-medium text-destructive">
            {errorMessage}
          </div>
        )}

        {/* Linha de Filtros Dividida 50% / 50% Perfeitamente Simétrica */}
        <div className="grid grid-cols-2 gap-2.5 w-full">
          {/* Metade 1: Filtro de Contexto / Área (50%) */}
          <Select
            value={contextFilter}
            onValueChange={(v) => setContextFilter(v as ContextFilter)}
          >
            <SelectTrigger className="w-full h-9 px-3 text-xs font-semibold border border-border bg-card hover:bg-muted text-foreground rounded-xl shadow-none">
              <div className="flex items-center gap-1.5 truncate">
                <Tag className="size-3.5 text-primary shrink-0" />
                <span className="truncate">
                  {contextFilter === "TODOS"
                    ? "Contextos: Todos"
                    : contextFilter === "ACADEMICO"
                    ? "Acadêmico"
                    : contextFilter === "PROFISSIONAL"
                    ? "Profissional"
                    : "Pessoal"}
                </span>
              </div>
            </SelectTrigger>
            <SelectContent className="border-border bg-popover text-popover-foreground">
              <SelectGroup>
                <SelectItem value="TODOS">Contextos: Todos</SelectItem>
                <SelectItem value="ACADEMICO">Acadêmico</SelectItem>
                <SelectItem value="PROFISSIONAL">Profissional</SelectItem>
                <SelectItem value="PESSOAL">Pessoal</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          {/* Metade 2: Filtro de Status (50%) */}
          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as StatusFilter)}
          >
            <SelectTrigger className="w-full h-9 px-3 text-xs font-semibold border border-border bg-card hover:bg-muted text-foreground rounded-xl shadow-none">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="size-3.5 text-primary shrink-0" />
                <span className="truncate">
                  {statusFilter === "TODAS"
                    ? "Status: Todos"
                    : statusFilter === "PENDENTE"
                    ? "Pendentes"
                    : "Concluídas"}
                </span>
              </div>
            </SelectTrigger>
            <SelectContent className="border-border bg-popover text-popover-foreground">
              <SelectGroup>
                <SelectItem value="TODAS">Status: Todos</SelectItem>
                <SelectItem value="PENDENTE">Pendentes</SelectItem>
                <SelectItem value="CONCLUIDA">Concluídas</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        {/* Task queue */}
        <div className="flex flex-col gap-3">
          {isSyncing && tasks.length === 0 ? (
            <div className="flex flex-col gap-3">
              <div className="h-20 w-full animate-pulse rounded-xl border border-border bg-card/40" />
              <div className="h-20 w-full animate-pulse rounded-xl border border-border bg-card/40" />
              <div className="h-20 w-full animate-pulse rounded-xl border border-border bg-card/40" />
            </div>
          ) : visibleTasks.length > 0 ? (
            visibleTasks.map((task) => {
              const discObj = task.discipline ? disciplinasMap[task.discipline] : undefined
              const discLabel = discObj ? (discObj.sigla ? `${discObj.nome} (${discObj.sigla})` : discObj.nome) : undefined

              return (
                <TaskCard
                  key={task.id}
                  task={task}
                  disciplineName={discLabel}
                  disciplineColor={discObj?.cor}
                  onSelect={handleSelectTask}
                  onToggle={toggleTask}
                  onEdit={openEdit}
                  onDelete={deleteTask}
                />
              )
            })
          ) : (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card/40 py-16 text-center">
              <p className="text-sm font-medium text-foreground">Nenhuma tarefa encontrada</p>
              <p className="text-xs text-muted-foreground">Ajuste os filtros ou crie uma nova tarefa.</p>
            </div>
          )}
        </div>
      </div>

      {/* Popup / Bottom Sheet de Detalhes da Tarefa com Confirmação em 2 Toques para Concluir e Excluir */}
      <TaskBottomSheet
        task={selectedTask}
        disciplineName={selectedDiscLabel}
        disciplineColor={selectedDiscObj?.cor}
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onToggle={toggleTask}
        onEdit={openEdit}
        onDelete={deleteTask}
      />

      {/* Modal de Cadastro/Edição de Tarefas */}
      <TaskDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingDraft={editingDraft}
        onSave={saveTask}
      />
    </div>
  )
}
