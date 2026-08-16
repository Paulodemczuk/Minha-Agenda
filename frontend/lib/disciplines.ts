export interface Discipline {
  id: string
  semestreId: string
  semestreName?: string
  name: string
  acronym: string
  code: string
  professor: string
  room?: string
  scheduleCode: string
  color: string
  workload: number // carga horária total (h)
  hoursPerClass: number // horas por encontro (h)
  absenceLimit: number // limite de faltas (h)
  absences: number // faltas atuais (h)
}

export interface DisciplineFormValues {
  semestreId?: string
  name: string
  acronym: string
  code: string
  professor: string
  room?: string
  scheduleCode: string
  color: string
  workload: number
  hoursPerClass: number
  absenceLimit: number
  absences: number
}


/** Paleta curada para o modo escuro. */
export const DISCIPLINE_COLORS = [
  { name: "Verde UnB", value: "#006633" },
  { name: "Azul", value: "#3b82f6" },
  { name: "Roxo", value: "#8b5cf6" },
  { name: "Âmbar", value: "#f59e0b" },
  { name: "Rosa", value: "#ec4899" },
  { name: "Ciano", value: "#06b6d4" },
] as const

export type AbsenceLevel = "safe" | "warning" | "danger"

export interface AbsenceInfo {
  level: AbsenceLevel
  absentClasses: number
  limitClasses: number
  remainingClasses: number
  usedPercent: number
  message: string
}

/** Calcula o status de faltas estritamente em AULAS (dias de aula). */
export function getAbsenceInfo(discipline: Discipline): AbsenceInfo {
  const { absences, absenceLimit, hoursPerClass } = discipline
  const hPerClass = hoursPerClass > 0 ? hoursPerClass : 2

  const absentClasses = Math.floor(absences / hPerClass)
  const limitClasses = Math.floor(absenceLimit / hPerClass)
  const remainingClasses = Math.max(0, limitClasses - absentClasses)
  const usedPercent = limitClasses > 0 ? Math.min(100, (absentClasses / limitClasses) * 100) : 0

  if (remainingClasses <= 0) {
    return {
      level: "danger",
      absentClasses,
      limitClasses,
      remainingClasses: 0,
      usedPercent,
      message: "Limite atingido! Não falte mais.",
    }
  }

  if (remainingClasses === 1) {
    return {
      level: "warning",
      absentClasses,
      limitClasses,
      remainingClasses,
      usedPercent,
      message: "Atenção: Apenas 1 aula restante!",
    }
  }

  return {
    level: "safe",
    absentClasses,
    limitClasses,
    remainingClasses,
    usedPercent,
    message: `Você ainda pode faltar ${remainingClasses} aulas`,
  }
}

const DAY_MAP: Record<string, string> = {
  "2": "Seg",
  "3": "Ter",
  "4": "Qua",
  "5": "Qui",
  "6": "Sex",
  "7": "Sáb",
}

const SHIFT_MAP: Record<string, string> = {
  M: "Manhã",
  T: "Tarde",
  N: "Noite",
}

const SHIFT_HOURS_MAP: Record<string, Record<string, [string, string]>> = {
  M: {
    "1": ["08:00", "08:50"],
    "2": ["08:50", "09:50"],
    "3": ["10:00", "10:50"],
    "4": ["10:50", "11:50"],
    "5": ["11:50", "12:50"],
  },
  T: {
    "1": ["13:00", "13:50"],
    "2": ["14:00", "14:50"],
    "3": ["14:50", "15:50"],
    "4": ["16:00", "16:50"],
    "5": ["16:50", "17:50"],
    "6": ["18:00", "19:00"],
  },
  N: {
    "1": ["19:00", "19:50"],
    "2": ["19:50", "20:50"],
    "3": ["20:50", "21:50"],
    "4": ["21:50", "22:50"],
  },
}

/** Interpreta a notação de horário da UnB (ex.: "24T23", "35M12" ou "2M5 2T1") e exibe horários reais. */
export function parseUnbSchedule(code: string): string | null {
  if (!code) return null
  const tokens = code.trim().toUpperCase().split(/\s+/)
  const parts: string[] = []

  for (const token of tokens) {
    const match = token.match(/^([2-7]+)([MTN])([1-6]+)$/)
    if (!match) continue

    const [, daysPart, shiftPart, slotsPart] = match
    const days = daysPart
      .split("")
      .map((d) => DAY_MAP[d])
      .filter(Boolean)
    const shift = SHIFT_MAP[shiftPart]
    const shiftHours = SHIFT_HOURS_MAP[shiftPart]

    if (!days.length || !shift || !shiftHours) continue

    const slots = slotsPart.split("")
    const firstSlot = slots[0]
    const lastSlot = slots[slots.length - 1]

    const startTime = shiftHours[firstSlot]?.[0] || "08:00"
    const endTime = shiftHours[lastSlot]?.[1] || "09:50"

    parts.push(`${days.join(", ")} • ${shift} (${startTime} - ${endTime})`)
  }

  return parts.length > 0 ? parts.join(" | ") : null
}
