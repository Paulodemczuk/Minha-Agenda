import { getApiBase } from "./api-config"



export type UnBMentionKey = "SS" | "MS" | "MM" | "MI" | "II" | "SR"

export type EvaluationResponse = {
  id: string
  disciplina_id: string
  nome: string
  data_avaliacao?: string | null
  peso: number
  nota_obtida?: number | null
  created_at: string
  updated_at: string
}

export type ResumoMencaoResponse = {
  disciplina_id: string
  media_ponderada?: number | null
  mencao_atual?: UnBMentionKey | null
  total_peso_avaliado: number
  total_peso_cadastrado: number
  avaliacoes: EvaluationResponse[]
}

export type EvaluationCreatePayload = {
  nome: string
  data_avaliacao?: string | null
  peso: number
  nota_obtida?: number | null
}

export type EvaluationUpdatePayload = {
  nome?: string
  data_avaliacao?: string | null
  peso?: number
  nota_obtida?: number | null
}

export async function fetchResumoMencao(
  disciplinaId: string,
): Promise<ResumoMencaoResponse> {
  const apiBase = getApiBase()
  const res = await fetch(
    `${apiBase}/disciplinas/${disciplinaId}/resumo-mencao`,
    {
      cache: "no-store",
    },
  )
  if (!res.ok) {
    throw new Error("Falha ao buscar resumo de menção da disciplina")
  }
  return res.json()
}

export async function fetchResumosMencaoBulk(
  semestreId?: string,
): Promise<ResumoMencaoResponse[]> {
  const apiBase = getApiBase()
  const url = semestreId
    ? `${apiBase}/disciplinas/resumo-mencao/bulk?semestre_id=${semestreId}`
    : `${apiBase}/disciplinas/resumo-mencao/bulk`
  const res = await fetch(url, {
    cache: "no-store",
  })
  if (!res.ok) {
    throw new Error("Falha ao buscar resumos de menção em lote")
  }
  return res.json()
}

export async function fetchAvaliacoesDisciplina(
  disciplinaId: string,
): Promise<EvaluationResponse[]> {
  const apiBase = getApiBase()
  const res = await fetch(
    `${apiBase}/disciplinas/${disciplinaId}/avaliacoes`,
    {
      cache: "no-store",
    },
  )
  if (!res.ok) {
    throw new Error("Falha ao buscar avaliações da disciplina")
  }
  return res.json()
}

export async function createAvaliacao(
  disciplinaId: string,
  payload: EvaluationCreatePayload,
): Promise<EvaluationResponse> {
  const apiBase = getApiBase()
  const res = await fetch(
    `${apiBase}/disciplinas/${disciplinaId}/avaliacoes`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  )
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}))
    throw new Error(errorData.detail || "Falha ao criar avaliação")
  }
  return res.json()
}

export async function updateAvaliacao(
  avaliacaoId: string,
  payload: EvaluationUpdatePayload,
): Promise<EvaluationResponse> {
  const apiBase = getApiBase()
  const res = await fetch(`${apiBase}/avaliacoes/${avaliacaoId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}))
    throw new Error(errorData.detail || "Falha ao atualizar avaliação")
  }
  return res.json()
}

export async function deleteAvaliacao(avaliacaoId: string): Promise<void> {
  const apiBase = getApiBase()
  const res = await fetch(`${apiBase}/avaliacoes/${avaliacaoId}`, {
    method: "DELETE",
  })
  if (!res.ok) {
    throw new Error("Falha ao excluir avaliação")
  }
}

