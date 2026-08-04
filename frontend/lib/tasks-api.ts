export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"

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
}): Promise<TaskResponse[]> {
  const query = new URLSearchParams()
  if (params?.contexto) query.append("contexto", params.contexto)
  if (params?.status) query.append("status", params.status)
  if (params?.disciplina_id) query.append("disciplina_id", params.disciplina_id)

  const url = `${API_BASE}/tarefas/?${query.toString()}`
  const res = await fetch(url)
  if (!res.ok) throw new Error("Erro ao carregar lista de tarefas.")
  return res.json()
}

export async function criarTarefaApi(payload: TaskCreatePayload): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tarefas/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json()
    const msg = typeof err.detail === "string" ? err.detail : "Erro ao criar tarefa."
    throw new Error(msg)
  }
  return res.json()
}

export async function atualizarTarefaApi(
  id: string,
  payload: TaskUpdatePayload,
): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tarefas/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json()
    const msg = typeof err.detail === "string" ? err.detail : "Erro ao atualizar tarefa."
    throw new Error(msg)
  }
  return res.json()
}

export async function deletarTarefaApi(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tarefas/${id}`, {
    method: "DELETE",
  })
  if (!res.ok && res.status !== 204) {
    throw new Error("Erro ao excluir tarefa.")
  }
}

export async function fetchDisciplinasMapApi(): Promise<Record<string, DisciplinaItem>> {
  try {
    const res = await fetch(`${API_BASE}/disciplinas/`)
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
  const resSem = await fetch(`${API_BASE}/semestres/`)
  if (!resSem.ok) return []
  const semestres: SemestreItem[] = await resSem.json()

  const hojeStr = new Date().toISOString().slice(0, 10)
  let semestreAtivo = semestres.find((s) => s.data_inicio <= hojeStr && s.data_fim >= hojeStr)
  
  if (!semestreAtivo && semestres.length > 0) {
    semestreAtivo = semestres.sort((a, b) => b.data_inicio.localeCompare(a.data_inicio))[0]
  }

  if (!semestreAtivo) return []

  const resDisc = await fetch(`${API_BASE}/disciplinas/`)
  if (!resDisc.ok) return []
  const disciplinas: DisciplinaItem[] = await resDisc.json()

  return disciplinas.filter((d) => d.semestre_id === semestreAtivo!.id)
}
