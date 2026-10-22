export type SemesterStatus = "andamento" | "futuro" | "concluido"

export interface Semester {
  id: string
  name: string
  startDate: string // ISO yyyy-mm-dd
  endDate: string // ISO yyyy-mm-dd
}

export interface SemesterFormValues {
  name: string
  startDate: string
  endDate: string
}

/** Formata uma data ISO (yyyy-mm-dd) para o formato brasileiro dd/mm/aaaa. */
export function formatBrDate(iso: string): string {
  if (!iso) return ""
  const [year, month, day] = iso.split("-")
  return `${day}/${month}/${year}`
}

/** Determina o status do semestre com base nas datas e na data atual. */
export function getSemesterStatus(startDate: string, endDate: string): SemesterStatus {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const start = new Date(`${startDate}T00:00:00`)
  const end = new Date(`${endDate}T00:00:00`)

  if (today < start) return "futuro"
  if (today > end) return "concluido"
  return "andamento"
}

/** Verifica se dois períodos [aStart, aEnd] e [bStart, bEnd] se sobrepõem. */
export function periodsOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart <= bEnd && bStart <= aEnd
}

/** Limpa mensagens de erro da API removendo prefixos técnicos do Python/Pydantic. */
export function cleanErrorMessage(detail: any): string {
  if (!detail) return "Erro desconhecido ao processar a requisição."
  let message = Array.isArray(detail) ? detail[0]?.msg || "" : String(detail)
  message = message.replace(/^Value error,\s*/i, "").replace(/^Value error:\s*/i, "")
  return message
}

import { getApiBase } from "./api-config"
import { getCachedData, isCacheFresh, setCachedData } from "./api-cache"

export const STATUS_META: Record<
  SemesterStatus,
  { label: string; dot: string; className: string }
> = {
  andamento: {
    label: "Ativo",
    dot: "bg-emerald-400",
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  futuro: {
    label: "Futuro",
    dot: "bg-sky-400",
    className: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  concluido: {
    label: "Encerrado",
    dot: "bg-zinc-400",
    className: "border-zinc-500/30 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300",
  },
}

let inFlightSemestersPromise: Promise<Semester[]> | null = null

export async function fetchSemestersCached(forceRefresh = false): Promise<Semester[]> {
  if (!forceRefresh) {
    const cached = getCachedData<Semester[]>("semestres_list")
    if (cached && isCacheFresh("semestres_list")) return cached
  }

  if (inFlightSemestersPromise) return inFlightSemestersPromise

  inFlightSemestersPromise = (async () => {
    try {
      const res = await fetch(`${getApiBase()}/semestres/`)
      if (!res.ok) {
        const cached = getCachedData<Semester[]>("semestres_list")
        return cached || []
      }
      const data = await res.json()
      const mapped: Semester[] = data.map((s: any) => ({
        id: s.id,
        name: s.nome,
        startDate: s.data_inicio,
        endDate: s.data_fim,
      }))
      setCachedData("semestres_list", mapped)
      return mapped
    } catch (err) {
      console.error("Erro ao carregar semestres:", err)
      const cached = getCachedData<Semester[]>("semestres_list")
      return cached || []
    } finally {
      inFlightSemestersPromise = null
    }
  })()

  return inFlightSemestersPromise
}

