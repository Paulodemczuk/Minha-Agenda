import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, expect, test, vi } from "vitest"
import DisciplinasPage from "./page"
import { clearCache, getCachedData, setCachedData } from "@/lib/api-cache"

vi.mock("@/lib/semesters", () => ({
  fetchSemestersCached: async () => [{ id: "s1", name: "Semestre", startDate: "2020-01-01", endDate: "2030-12-31" }],
  cleanErrorMessage: (message: string) => message,
}))
vi.mock("@/components/discipline-modal", () => ({ DisciplineModal: ({ open, onSubmit }: any) => open &&
  <button onClick={() => onSubmit({ name: "Cálculo", color: "#006633", scheduleCode: "5M12", workload: 60, hoursPerClass: 2, absenceLimit: 15, absences: 0 })}>Salvar disciplina</button> }))
vi.mock("@/components/discipline-card", () => ({ DisciplineCard: ({ discipline, onEdit, onDelete, onRegisterAbsence }: any) => <div>
  <button onClick={() => onEdit(discipline)}>Editar</button>
  <button onClick={() => onDelete(discipline.id)}>Excluir</button>
  <button onClick={() => onRegisterAbsence(discipline)}>Registrar falta</button>
</div> }))

afterEach(() => { vi.unstubAllGlobals(); clearCache() })

test.each(["criar", "editar", "excluir", "falta"])("%s invalida imediatamente todos os dias da Agenda", async action => {
  clearCache()
  vi.stubGlobal("fetch", vi.fn(async (_url: string, options?: RequestInit) => new Response(JSON.stringify(options?.method ? {} : [
    { id: "d1", semestre_id: "s1", nome: "Cálculo", cor: "#006633", horas_por_encontro: 2, faltas_atuais_horas: 0 },
  ]))))
  render(<DisciplinasPage />)
  await screen.findByRole("button", { name: "Editar" })
  setCachedData("agenda_resumo_2026-10-22", { aulas_hoje: [] })
  setCachedData("agenda_resumo_2026-10-23", { aulas_hoje: [] })
  if (action === "criar" || action === "editar") {
    fireEvent.click(screen.getByRole("button", { name: action === "criar" ? "Nova Disciplina" : "Editar" }))
    fireEvent.click(screen.getByRole("button", { name: "Salvar disciplina" }))
  } else {
    fireEvent.click(screen.getByRole("button", { name: action === "excluir" ? "Excluir" : "Registrar falta" }))
  }
  await waitFor(() => expect(getCachedData("agenda_resumo_2026-10-22")).toBeNull())
  expect(getCachedData("agenda_resumo_2026-10-23")).toBeNull()
})
