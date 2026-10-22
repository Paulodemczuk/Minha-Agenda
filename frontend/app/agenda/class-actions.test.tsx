import { act, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, test, vi } from "vitest"
import AgendaPage from "./page"
import { getTodayLocalDateString } from "@/lib/tasks"
import type { ScheduleClass } from "@/lib/schedule"
import { clearCache } from "@/lib/api-cache"

const fixture = vi.hoisted(() => ({ cls: { id: "class-1", disciplineId: "disc-1", acronym: "MAT", name: "Matemática", room: "Sala 1", color: "#123456", day: "SEG", dateStr: "2026-10-19", startSlot: 0, span: 2, remainingClasses: 5, status: "normal" } as ScheduleClass, semesters: [] }))
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock("@/lib/api-cache", () => ({ useCacheStore: () => null, getCachedData: () => null, setCachedData: vi.fn(), clearCache: vi.fn(), isCacheFresh: () => false, useCacheInvalidation: vi.fn() }))
vi.mock("@/lib/tasks-api", () => ({ fetchTarefasApi: async () => [] }))
vi.mock("@/components/today-agenda", () => ({ TodayAgenda: ({ onSelectAula }: { onSelectAula: (aula: unknown) => void }) => <button onClick={() => onSelectAula({ disciplina_id: "disc-1", disciplina_nome: "Matemática", start_slot: 0, span: 2, dia_semana: "SEG", aulas_restantes: 5, status: fixture.cls.status, cancellation_id: fixture.cls.cancellationId })}>Selecionar aula teste</button> }))

afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); localStorage.clear(); fixture.cls.status = "normal"; fixture.cls.hasAbsenceRegistered = false })

test.each(["absence", "cancel", "restore"] as const)("%s propaga HTTP falho ao painel sem exibir sucesso", async (action) => {
  if (action === "restore") fixture.cls.status = "cancelada"
  vi.stubGlobal("fetch", vi.fn(async (url: string) => url.includes("agenda") ? new Response(JSON.stringify({ aulas_hoje: [], tarefas_vincendas: [] })) : new Response("{}", { status: 500 })))
  render(<AgendaPage />)
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Selecionar aula teste" })))
  fireEvent.click(screen.getByRole("button", { name: action === "absence" ? "Registrar Falta" : action === "cancel" ? "Cancelar esta Aula" : "Restaurar Aula (Desfazer Cancelamento)" }))
  await act(async () => fireEvent.click(screen.getByRole("button", { name: action === "absence" ? "Confirmar Falta?" : action === "cancel" ? "Confirmar Cancelamento?" : "Confirmar Restauração?" })))
  expect(screen.getByRole("alert")).toBeTruthy()
  expect(screen.queryByText(/Registrada!|Restaurada!|Cancelada com Sucesso!/)).toBeNull()
})

test("reembolso rejeitado preserva falta e reconhece cancelamento já salvo", async () => {
  fixture.cls.hasAbsenceRegistered = true
  localStorage.setItem("minha_agenda_faltas_registradas", JSON.stringify([`disc-1-${getTodayLocalDateString()}`]))
  vi.stubGlobal("fetch", vi.fn(async (url: string, options?: RequestInit) => url.includes("agenda") ? new Response(JSON.stringify({ aulas_hoje: [], tarefas_vincendas: [] })) : options?.method === "POST"
    ? new Response(JSON.stringify({ id: "cancel-1" }))
    : options?.method === "PUT" ? new Response("{}", { status: 500 })
    : new Response(JSON.stringify({ horas_por_encontro: 2, faltas_atuais_horas: 4 }))))
  render(<AgendaPage />)
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Selecionar aula teste" })))
  fireEvent.click(screen.getByRole("button", { name: "Cancelar esta Aula" }))
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Confirmar Cancelamento?" })))
  expect(screen.getByRole("alert").textContent).toContain("cancelada")
  expect(screen.getByRole("button", { name: "Restaurar Aula (Desfazer Cancelamento)" })).toBeTruthy()
  expect(localStorage.getItem("minha_agenda_faltas_registradas")).toContain(`disc-1-${getTodayLocalDateString()}`)
  expect(screen.getByText("Restam 5 aulas (Aula Cancelada)")).toBeTruthy()
})

test("cancelamento confirmado invalida dados relacionados", async () => {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => new Response(JSON.stringify(url.includes("agenda") ? { aulas_hoje: [], tarefas_vincendas: [] } : { id: "cancel-1" }))))
  render(<AgendaPage />)
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Selecionar aula teste" })))
  fireEvent.click(screen.getByRole("button", { name: "Cancelar esta Aula" }))
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Confirmar Cancelamento?" })))
  expect(screen.getByText("Aula Cancelada com Sucesso!")).toBeTruthy()
  expect(clearCache).toHaveBeenCalledWith("agenda_resumo")
  expect(clearCache).toHaveBeenCalledWith("schedule_classes")
  expect(clearCache).toHaveBeenCalledWith("disciplinas")
})
