import { getApiBase } from "./api-config"
import { fetchSemestersCached } from "./semesters"

export type TaskContext = "PESSOAL" | "ACADEMICO" | "PROFISSIONAL"
export type TaskStatus = "PENDENTE" | "CONCLUIDA" | "TO_DO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE"

export type TaskResponse = {
  id: string
  titulo: string
  descricao?: string
  contexto: TaskContext
  esforco: number
  data_limite?: string
  disciplina_id?: string
  projeto_id?: string
  sprint_id?: string
  status: TaskStatus
  score_urgencia?: number
  created_at: string
  updated_at: string
}

export type TaskCreatePayload = {
  titulo: string
  descricao?: string
  contexto: TaskContext
  esforco: number
  data_limite?: string
  disciplina_id?: string
}

export type TaskUpdatePayload = {
  titulo?: string
  descricao?: string
  contexto?: TaskContext
  esforco?: number
  data_limite?: string | null
  disciplina_id?: string | null
  status?: TaskStatus
}

export type DisciplinaItem = {
  id: string
  semestre_id: string
  nome: string
  sigla?: string
  codigo?: string
  cor?: string
}

export type SemestreItem = {
  id: string
  nome: string
  data_inicio: string
  data_fim: string
}

export async function fetchTarefasApi(params?: {
  contexto?: string
  status?: string
  disciplina_id?: string
  limit?: number
  offset?: number
}): Promise<TaskResponse[]> {
  const query = new URLSearchParams()
  if (params?.contexto) query.append("contexto", params.contexto)
  if (params?.status) query.append("status", params.status)
  if (params?.disciplina_id) query.append("disciplina_id", params.disciplina_id)
  if (params?.limit !== undefined) query.set("limit", String(params.limit))
  if (params?.offset !== undefined) query.set("offset", String(params.offset))

  const apiBase = getApiBase()
  const queryString = query.toString()
  const url = queryString ? `${apiBase}/tarefas/?${queryString}` : `${apiBase}/tarefas/`
  const res = await fetch(url)
  if (!res.ok) throw new Error("Erro ao carregar lista de tarefas.")
  return res.json()
}

export async function criarTarefaApi(payload: TaskCreatePayload): Promise<TaskResponse> {
  const apiBase = getApiBase()
  const res = await fetch(`${apiBase}/tarefas/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => null)
    const msg = typeof err?.detail === "string" ? err.detail : "Erro ao criar tarefa."
    throw new Error(msg)
  }
  return res.json()
}

export async function atualizarTarefaApi(
  id: string,
  payload: TaskUpdatePayload,
): Promise<TaskResponse> {
  const apiBase = getApiBase()
  const res = await fetch(`${apiBase}/tarefas/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => null)
    const msg = typeof err?.detail === "string" ? err.detail : "Erro ao atualizar tarefa."
    throw new Error(msg)
  }
  return res.json()
}

export async function deletarTarefaApi(id: string): Promise<void> {
  const apiBase = getApiBase()
  const res = await fetch(`${apiBase}/tarefas/${id}`, {
    method: "DELETE",
  })
  if (!res.ok && res.status !== 204) {
    throw new Error("Erro ao excluir tarefa.")
  }
}

export async function fetchDisciplinasMapApi(): Promise<Record<string, DisciplinaItem>> {
  try {
    const apiBase = getApiBase()
    const res = await fetch(`${apiBase}/disciplinas/`)
    if (!res.ok) return {}
    const disciplinas: DisciplinaItem[] = await res.json()
    const map: Record<string, DisciplinaItem> = {}
    for (const d of disciplinas) {
      map[d.id] = d
    }
    return map
  } catch (err) {
    console.error("Erro ao buscar mapa de disciplinas:", err)
    return {}
  }
}

export async function fetchDisciplinasDoSemestreAtivoApi(): Promise<DisciplinaItem[]> {
  const apiBase = getApiBase()
  const semestres = await fetchSemestersCached()

  const hojeStr = new Date().toISOString().slice(0, 10)
  let semestreAtivo = semestres.find((s) => s.startDate <= hojeStr && s.endDate >= hojeStr)
  
  if (!semestreAtivo && semestres.length > 0) {
    semestreAtivo = [...semestres].sort((a, b) => b.startDate.localeCompare(a.startDate))[0]
  }

  if (!semestreAtivo) return []

  const resDisc = await fetch(`${apiBase}/disciplinas/`)
  if (!resDisc.ok) return []
  const disciplinas: DisciplinaItem[] = await resDisc.json()


  return disciplinas.filter((d) => d.semestre_id === semestreAtivo!.id)
}
