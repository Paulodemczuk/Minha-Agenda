import { act, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, test, vi } from "vitest"
import AgendaPage from "./page"
import type { ScheduleClass } from "@/lib/schedule"
import { clearCache } from "@/lib/api-cache"

const fixture = vi.hoisted(() => ({ cls: { id: "class-1", disciplineId: "disc-1", acronym: "MAT", name: "Matemática", room: "Sala 1", color: "#123456", day: "SEG", dateStr: "2026-10-19", startSlot: 0, span: 2, remainingClasses: 5, status: "normal" } as ScheduleClass, semesters: [] }))
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock("@/lib/api-cache", () => ({ useCacheStore: () => null, getCachedData: () => null, setCachedData: vi.fn(), clearCache: vi.fn(), isCacheFresh: () => false, useCacheInvalidation: vi.fn() }))
vi.mock("@/lib/tasks-api", () => ({ fetchTarefasApi: async () => [] }))
vi.mock("@/components/today-agenda", () => ({ TodayAgenda: ({ onSelectAula }: { onSelectAula: (aula: unknown) => void }) => <button onClick={() => onSelectAula({ disciplina_id: "disc-1", disciplina_nome: "Matemática", start_slot: 0, span: 2, dia_semana: "SEG", aulas_restantes: 5, status: fixture.cls.status, cancellation_id: fixture.cls.cancellationId, falta_registrada: fixture.cls.hasAbsenceRegistered })}>Selecionar aula teste</button> }))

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

test("cancelamento devolve falta em uma única operação no servidor", async () => {
  fixture.cls.hasAbsenceRegistered = true
  const fetchMock = vi.fn(async (url: string) => new Response(JSON.stringify(url.includes("agenda") ? { aulas_hoje: [], tarefas_vincendas: [] } : { id: "cancel-1", faltas_devolvidas_horas: 2, aulas_restantes: 6 })))
  vi.stubGlobal("fetch", fetchMock)
  render(<AgendaPage />)
  fireEvent.click(await screen.findByRole("button", { name: "Selecionar aula teste" }))
  fireEvent.click(screen.getByRole("button", { name: "Cancelar esta Aula" }))
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Confirmar Cancelamento?" })))
  expect(screen.queryByRole("alert")).toBeNull()
  expect(screen.getByText("Restam 6 aulas (Aula Cancelada)")).toBeTruthy()
  expect(fetchMock.mock.calls.filter(([, options]: any) => options?.method === "PUT")).toHaveLength(0)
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
  expect(clearCache).toHaveBeenCalledWith("disciplines")
})
