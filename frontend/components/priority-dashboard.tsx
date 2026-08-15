"use client"

import * as React from "react"
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  Flame,
  Plus,
  RefreshCw,
  Search,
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
import { clearCache, getCachedData, setCachedData } from "@/lib/api-cache"

type ContextFilter = "TODOS" | TaskContext
type StatusFilter = "TODAS" | "PENDENTE" | "CONCLUIDA"

export function PriorityDashboard() {
  const [tasks, setTasks] = React.useState<Task[]>([])
  const [disciplinasMap, setDisciplinasMap] = React.useState<Record<string, DisciplinaItem>>({})
  const [loading, setLoading] = React.useState(true)
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)

  // Carregar cache síncrono imediatamente na montagem do cliente
  React.useEffect(() => {
    const cachedTasks = getCachedData<Task[]>("dashboard_tasks")
    const cachedMap = getCachedData<Record<string, DisciplinaItem>>("disciplinas_map")
    if (cachedTasks && cachedTasks.length > 0) {
      setTasks(cachedTasks)
      setLoading(false)
    }
    if (cachedMap) {
      setDisciplinasMap(cachedMap)
    }
  }, [])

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
      const cachedTasks = getCachedData<Task[]>("dashboard_tasks")
      const cachedMap = getCachedData<Record<string, DisciplinaItem>>("disciplinas_map")

      if (cachedTasks && cachedTasks.length > 0) {
        setTasks(cachedTasks)
      }
      if (cachedMap) {
        setDisciplinasMap(cachedMap)
      }
      if ((!cachedTasks || cachedTasks.length === 0) && !options?.silent) {
        setLoading(true)
      }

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

      setTasks(mapeadas)
      setCachedData("dashboard_tasks", mapeadas)
    } catch (err: unknown) {
      console.error("Erro ao carregar dados do servidor:", err)
      setErrorMessage("Não foi possível conectar ao servidor da API FastAPI.")
    } finally {
      if (!options?.silent) setLoading(false)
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
      await carregarDados({ silent: true })
    } catch (err) {
      console.error("Erro ao alterar status da tarefa:", err)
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
      await carregarDados({ silent: true })
    } catch (err) {
      console.error("Erro ao excluir tarefa:", err)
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
    if (draft.id) {
      await atualizarTarefaApi(draft.id, {
        titulo: draft.title,
        descricao: draft.description || undefined,
        contexto: draft.context,
        esforco: draft.effort,
        data_limite: draft.deadline || null,
        disciplina_id: draft.context === "ACADEMICO" ? draft.discipline_id || null : null,
      })
    } else {
      await criarTarefaApi({
        titulo: draft.title,
        descricao: draft.description || undefined,
        contexto: draft.context,
        esforco: draft.effort,
        data_limite: draft.deadline || undefined,
        disciplina_id: draft.context === "ACADEMICO" ? draft.discipline_id || undefined : undefined,
      })
    }
    await carregarDados({ silent: true })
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
      <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6 lg:py-12">
        {/* Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl text-foreground">
              Dashboard de Priorização
            </h1>
            <p className="text-sm text-muted-foreground">
              Fila inteligente de tarefas organizadas pelo Score de Urgência
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => carregarDados()}
              title="Recarregar do backend"
            >
              <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
            <Button onClick={openCreate} className="shadow-sm">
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

        {/* Metrics */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <MetricCard label="Total Pendentes" value={metrics.pending} icon={CheckSquare} accent="indigo" />
          <MetricCard label="Vencem Hoje" value={metrics.dueToday} icon={Flame} accent="amber" />
          <MetricCard label="Atrasadas" value={metrics.overdue} icon={AlertTriangle} accent="red" />
          <MetricCard label="Concluídas Hoje" value={metrics.completedToday} icon={CheckCircle2} accent="cyan" />
        </div>

        {/* Toolbar */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            value={contextFilter}
            onValueChange={(v) => setContextFilter(v as ContextFilter)}
          >
            <TabsList className="bg-card border border-border">
              <TabsTrigger value="TODOS">Todos</TabsTrigger>
              <TabsTrigger value="ACADEMICO">Acadêmico</TabsTrigger>
              <TabsTrigger value="PROFISSIONAL">Profissional</TabsTrigger>
              <TabsTrigger value="PESSOAL">Pessoal</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 lg:w-56">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar tarefas..."
                className="w-full border-border bg-card pl-8 text-foreground placeholder:text-muted-foreground"
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(v) => setStatusFilter(v as StatusFilter)}
            >
              <SelectTrigger className="border-border bg-card text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-border bg-popover text-popover-foreground">
                <SelectGroup>
                  <SelectItem value="TODAS">Todas</SelectItem>
                  <SelectItem value="PENDENTE">Pendentes</SelectItem>
                  <SelectItem value="CONCLUIDA">Concluídas</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Task queue */}
        <div className="flex flex-col gap-3">
          {loading ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card/40 py-16 text-center">
              <RefreshCw className="size-6 animate-spin text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">Carregando tarefas do servidor...</p>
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
