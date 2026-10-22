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

test("reembolso rejeitado preserva falta e reconhece cancelamento já salvo", async () => {
  fixture.cls.hasAbsenceRegistered = true
  localStorage.setItem("minha_agenda_faltas_registradas", JSON.stringify(["disc-1-2026-10-19"]))
  vi.stubGlobal("fetch", vi.fn(async (_url: string, options?: RequestInit) => options?.method === "POST"
    ? new Response(JSON.stringify({ id: "cancel-1" }))
    : options?.method === "PUT" ? new Response("{}", { status: 500 })
    : new Response(JSON.stringify({ horas_por_encontro: 2, faltas_atuais_horas: 4 }))))
  render(<HorariosPage />)
  fireEvent.click(await screen.findByRole("button", { name: "Selecionar aula teste" }))
  fireEvent.click(screen.getByRole("button", { name: "Cancelar esta Aula" }))
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Confirmar Cancelamento?" })))
  expect(screen.getByRole("alert").textContent).toContain("cancelada")
  expect(screen.getByRole("button", { name: "Restaurar Aula (Desfazer Cancelamento)" })).toBeTruthy()
  expect(localStorage.getItem("minha_agenda_faltas_registradas")).toContain("disc-1-2026-10-19")
  expect(screen.getByText("Restam 5 aulas (Aula Cancelada)")).toBeTruthy()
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
  expect(clearCache).toHaveBeenCalledWith("disciplinas")
})
