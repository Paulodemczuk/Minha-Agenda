import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, expect, test, vi } from "vitest"
import HorariosPage from "./page"
import type { ScheduleClass } from "@/lib/schedule"
import { clearCache } from "@/lib/api-cache"
import { fetchSemestersCached } from "@/lib/semesters"

const fixture = vi.hoisted(() => ({ cls: { id: "class-1", disciplineId: "disc-1", acronym: "MAT", name: "Matemática", room: "Sala 1", color: "#123456", day: "SEG", dateStr: "2026-10-19", startSlot: 0, span: 2, remainingClasses: 5, status: "normal" } as ScheduleClass, semesters: [] }))
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock("@/lib/api-cache", () => ({ useCacheStore: () => fixture.semesters, getCachedData: () => null, setCachedData: vi.fn(), clearCache: vi.fn() }))
vi.mock("@/lib/semesters", () => ({ fetchSemestersCached: vi.fn(async () => []) }))
vi.mock("@/components/weekly-schedule", () => ({ WeeklySchedule: ({ onSelect }: { onSelect: (cls: ScheduleClass) => void }) => <button onClick={() => onSelect(fixture.cls)}>Selecionar aula teste</button> }))
vi.mock("@/components/today-timeline", () => ({ TodayTimeline: () => null }))

afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); localStorage.clear(); fixture.cls.status = "normal"; fixture.cls.hasAbsenceRegistered = false })

test("aguarda os semestres antes de informar recesso ou ausência de aulas", async () => {
  let finish!: (value: []) => void
  vi.mocked(fetchSemestersCached).mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
  render(<HorariosPage />)
  expect(screen.getByRole("status").textContent).toContain("Carregando")
  expect(screen.queryByText(/Recesso \/ Sem aulas/)).toBeNull()
  await act(async () => finish([]))
  expect(screen.queryByRole("status")).toBeNull()
  expect(screen.getByText(/Recesso \/ Sem aulas/)).toBeTruthy()
})

test("falha de conexão informa erro e permite tentar novamente sem afirmar recesso", async () => {
  vi.mocked(fetchSemestersCached).mockRejectedValueOnce(new Error("Sem conexão"))
  render(<HorariosPage />)
  expect((await screen.findByRole("alert")).textContent).toContain("Sem conexão")
  expect(screen.queryByText(/Recesso \/ Sem aulas/)).toBeNull()
  fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }))
  expect(await screen.findByText(/Recesso \/ Sem aulas/)).toBeTruthy()
})

test("troca de semana mantém carregamento até consultar seus semestres", async () => {
  let finish!: (value: []) => void
  vi.mocked(fetchSemestersCached).mockResolvedValueOnce([])
    .mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
  render(<HorariosPage />)
  await waitFor(() => expect(screen.getByText(/Recesso \/ Sem aulas/)).toBeTruthy())
  fireEvent.click(screen.getByRole("button", { name: "Próxima semana" }))
  expect(screen.getByRole("status").textContent).toContain("Carregando")
  expect(screen.queryByText(/Recesso \/ Sem aulas/)).toBeNull()
  await act(async () => finish([]))
  expect(screen.getByText(/Recesso \/ Sem aulas/)).toBeTruthy()
})

test.each(["absence", "cancel", "restore"] as const)("%s propaga HTTP falho ao painel sem exibir sucesso", async (action) => {
  if (action === "restore") fixture.cls.status = "cancelada"
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })))
  render(<HorariosPage />)
  fireEvent.click(await screen.findByRole("button", { name: "Selecionar aula teste" }))
  fireEvent.click(screen.getByRole("button", { name: action === "absence" ? "Registrar Falta" : action === "cancel" ? "Cancelar esta Aula" : "Restaurar Aula (Desfazer Cancelamento)" }))
  await act(async () => fireEvent.click(screen.getByRole("button", { name: action === "absence" ? "Confirmar Falta?" : action === "cancel" ? "Confirmar Cancelamento?" : "Confirmar Restauração?" })))
  expect(screen.getByRole("alert")).toBeTruthy()
  expect(screen.queryByText(/Registrada!|Restaurada!|Cancelada com Sucesso!/)).toBeNull()
})

test("cancelamento devolve falta em uma única operação no servidor", async () => {
  fixture.cls.hasAbsenceRegistered = true
  const fetchMock = vi.fn(async (url: string) => new Response(JSON.stringify({ id: "cancel-1", faltas_devolvidas_horas: 2, aulas_restantes: 6 })))
  vi.stubGlobal("fetch", fetchMock)
  render(<HorariosPage />)
  fireEvent.click(await screen.findByRole("button", { name: "Selecionar aula teste" }))
  fireEvent.click(screen.getByRole("button", { name: "Cancelar esta Aula" }))
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Confirmar Cancelamento?" })))
  expect(screen.queryByRole("alert")).toBeNull()
  expect(screen.getByText("Restam 6 aulas (Aula Cancelada)")).toBeTruthy()
  expect(fetchMock.mock.calls.filter(([, options]: any) => options?.method === "PUT")).toHaveLength(0)
})

test("cancelamento confirmado invalida dados relacionados", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ id: "cancel-1" }))))
  render(<HorariosPage />)
  fireEvent.click(await screen.findByRole("button", { name: "Selecionar aula teste" }))
  fireEvent.click(screen.getByRole("button", { name: "Cancelar esta Aula" }))
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Confirmar Cancelamento?" })))
  expect(screen.getByText("Aula Cancelada com Sucesso!")).toBeTruthy()
  expect(clearCache).toHaveBeenCalledWith("agenda_resumo")
  expect(clearCache).toHaveBeenCalledWith("schedule_classes")
  expect(clearCache).toHaveBeenCalledWith("disciplines")
})
