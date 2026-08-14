export type TaskContext = "PESSOAL" | "ACADEMICO" | "PROFISSIONAL"
export type TaskStatus = "PENDENTE" | "CONCLUIDA"

export type Task = {
  id: string
  title: string
  description?: string
  context: TaskContext
  effort: number // 1..5
  deadline?: string // ISO date string
  score: number
  status: TaskStatus
  discipline?: string
  updatedAt?: string
}

export const DISCIPLINES = [
  "Inteligência Artificial",
  "Cálculo 1",
  "Estrutura de Dados",
  "Banco de Dados",
  "Engenharia de Software",
]

export const CONTEXT_LABELS: Record<TaskContext, string> = {
  PESSOAL: "Pessoal",
  ACADEMICO: "Acadêmico",
  PROFISSIONAL: "Profissional",
}

function isoOffset(days: number) {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + days)
  return d.toISOString()
}

export const INITIAL_TASKS: Task[] = [
  {
    id: "1",
    title: "Trabalho de IA",
    description: "Implementar e documentar o algoritmo de busca A* com heurísticas.",
    context: "ACADEMICO",
    effort: 5,
    deadline: isoOffset(-2),
    score: 120.0,
    status: "PENDENTE",
    discipline: "Inteligência Artificial",
  },
  {
    id: "2",
    title: "Entregar relatório de sprint",
    description: "Consolidar métricas da sprint e enviar para o time de produto.",
    context: "PROFISSIONAL",
    effort: 3,
    deadline: isoOffset(0),
    score: 45.0,
    status: "PENDENTE",
  },
  {
    id: "3",
    title: "Prova de Cálculo 1",
    description: "Revisar limites, derivadas e integrais definidas.",
    context: "ACADEMICO",
    effort: 4,
    deadline: isoOffset(4),
    score: 4.0,
    status: "PENDENTE",
    discipline: "Cálculo 1",
  },
  {
    id: "4",
    title: "Comprar remédio",
    context: "PESSOAL",
    effort: 1,
    deadline: isoOffset(1),
    score: 1.0,
    status: "PENDENTE",
  },
  {
    id: "5",
    title: "Ler artigo de IA",
    description: "Artigo sobre modelos de linguagem e atenção.",
    context: "ACADEMICO",
    effort: 2,
    deadline: isoOffset(-1),
    score: 0.0,
    status: "CONCLUIDA",
    discipline: "Inteligência Artificial",
  },
]

export function getTodayLocalDateString(): string {
  const d = new Date()
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function parseLocalDate(iso: string): Date {
  if (!iso) return new Date()
  if (iso.includes("T")) {
    return new Date(iso)
  }
  const parts = iso.split("-").map(Number)
  if (parts.length === 3) {
    return new Date(parts[0], parts[1] - 1, parts[2])
  }
  return new Date(iso)
}

export function daysUntil(iso?: string) {
  if (!iso) return undefined
  const target = parseLocalDate(iso)
  target.setHours(0, 0, 0, 0)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

export function deadlineLabel(iso?: string): string {
  if (!iso) return "Sem prazo"
  const diff = daysUntil(iso)
  if (diff === undefined) return "Sem prazo"
  if (diff < 0) return `Atrasado há ${Math.abs(diff)} ${Math.abs(diff) === 1 ? "dia" : "dias"}`
  if (diff === 0) return "Vence hoje"
  if (diff === 1) return "Amanhã"
  return `Em ${diff} dias`
}

const CONTEXT_WEIGHT: Record<TaskContext, number> = {
  PROFISSIONAL: 3,
  ACADEMICO: 2,
  PESSOAL: 1,
}

export function computeScore(input: {
  context: TaskContext
  effort: number
  deadline?: string
  status: TaskStatus
}): number {
  if (input.status === "CONCLUIDA") return 0.0
  const weight = CONTEXT_WEIGHT[input.context] || 1
  const effort = Math.max(1, Math.min(5, input.effort))

  if (!input.deadline) {
    return Math.round(((weight * effort) / 14.0) * 10000) / 10000
  }

  const diff = daysUntil(input.deadline)
  if (diff === undefined) return Math.round(((weight * effort) / 14.0) * 10000) / 10000

  let score: number
  if (diff < 0) {
    score = weight * effort * (10 + Math.abs(diff))
  } else if (diff === 0) {
    score = weight * effort * 5
  } else {
    score = (weight * effort) / Math.sqrt(diff)
  }

  return Math.round(score * 10000) / 10000
}

export type UrgencyLevel = "overdue" | "urgent" | "normal" | "done"

export function urgencyLevel(task: Task): UrgencyLevel {
  if (task.status === "CONCLUIDA" || task.score === 0) return "done"
  if (task.score > 30) return "overdue"
  if (task.score >= 5) return "urgent"
  return "normal"
}
