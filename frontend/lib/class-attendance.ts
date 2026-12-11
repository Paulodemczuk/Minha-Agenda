import { getApiBase } from "./api-config"
import type { ScheduleClass } from "./schedule"

export async function setClassAbsence(cls: ScheduleClass, remove = false): Promise<{ faltas_atuais_horas: number; aulas_restantes: number }> {
  if (!cls.disciplineId || !cls.dateStr) throw new Error("Aula sem data ou disciplina. Atualize a agenda.")
  const response = await fetch(`${getApiBase()}/faltas/${remove ? `${cls.disciplineId}/${cls.dateStr}` : ""}`, {
    method: remove ? "DELETE" : "POST",
    headers: { "Content-Type": "application/json" },
    ...(remove ? {} : { body: JSON.stringify({ disciplina_id: cls.disciplineId, data: cls.dateStr }) }),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new Error(typeof error?.detail === "string" ? error.detail : "Não foi possível atualizar a falta. Tente novamente.")
  }
  return response.json()
}
