import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { expect, test, vi } from "vitest"
import AgendaPage from "./page"
import { clearCache, getCachedData, setCachedData } from "@/lib/api-cache"
import { getTodayLocalDateString } from "@/lib/tasks"
import { fetchTarefasApi } from "@/lib/tasks-api"

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock("@/lib/tasks-api", () => ({ fetchTarefasApi: vi.fn(async () => []), fetchDisciplinasMapApi: async () => ({ d1: { id: "d1", nome: "Cálculo", cor: "#8b5cf6" } }) }))

test.each([false, true])("virada do dia acompanha Hoje e preserva data manual=%s", async manual => {
  clearCache()
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 9, 28, 23, 59, 30))
  vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ aulas_hoje: [], tarefas_vincendas: [] })))
  try {
    await act(async () => { render(<AgendaPage />) })
    const input = screen.getByLabelText("Escolher dia da agenda") as HTMLInputElement
    if (manual) await act(async () => fireEvent.change(input, { target: { value: "2026-10-20" } }))
    await act(async () => vi.advanceTimersByTime(60_000))
    expect(input.value).toBe(manual ? "2026-10-20" : "2026-10-29")
  } finally { vi.useRealTimers(); vi.unstubAllGlobals() }
})

test("lista da Agenda exibe nome e cor da disciplina sem abrir detalhes", async () => {
  clearCache()
  const today = getTodayLocalDateString()
  vi.mocked(fetchTarefasApi).mockResolvedValueOnce([{ id: "t1", titulo: "Revisar matéria", contexto: "ACADEMICO", disciplina_id: "d1", data_limite: today, esforco: 3, status: "PENDENTE", created_at: today, updated_at: today }])
  vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ aulas_hoje: [], tarefas_vincendas: [] })))
  try {
    render(<AgendaPage />)
    const badge = await screen.findByText("Cálculo")
    expect(badge.style.backgroundColor).toBe("rgba(139, 92, 246, 0.125)")
    expect(screen.getByText("Revisar matéria")).toBeTruthy()
    expect(screen.queryByRole("dialog")).toBeNull()
  } finally { vi.unstubAllGlobals() }
})

test("cancelamento permanece no card diário e no cache após revalidar a agenda", async () => {
  clearCache()
  const today = getTodayLocalDateString()
  const aula = { disciplina_id: "qa-class", disciplina_nome: "Aula cancelada de teste", horario_inicio: "08:00", start_slot: 0, span: 2, dia_semana: "QUI", aulas_restantes: 3, tem_prova: false }
  vi.stubGlobal("fetch", async (url: string) => new Response(JSON.stringify(url.includes("cancelamentos/bulk")
    ? [{ disciplina_id: "qa-class", data: today, id: "qa-cancel" }]
    : { data_referencia: today, aulas_hoje: [aula], aulas_semana: [aula], tarefas_vincendas: [] })))
  try {
    render(<AgendaPage />)
    await screen.findByText("Aula cancelada de teste")
    await waitFor(() => expect(screen.getByText("Cancelada")).toBeTruthy())
    expect(getCachedData<{ aulas_hoje: { status: string; cancellation_id: string }[] }>(`agenda_resumo_${today}`)?.aulas_hoje[0]).toMatchObject({ status: "cancelada", cancellation_id: "qa-cancel" })
  } finally { vi.unstubAllGlobals() }
})

test("falha na consulta de cancelamentos preserva o último estado conhecido", async () => {
  clearCache()
  const today = getTodayLocalDateString()
  const aula = { disciplina_id: "qa-class", disciplina_nome: "Aula cancelada de teste", horario_inicio: "08:00", start_slot: 0, span: 2, dia_semana: "QUI", aulas_restantes: 3, tem_prova: false }
  const now = Date.now()
  const clock = vi.spyOn(Date, "now").mockReturnValue(now - 6 * 60 * 1000)
  setCachedData(`agenda_resumo_${today}`, { aulas_hoje: [{ ...aula, status: "cancelada", cancellation_id: "qa-cancel" }], aulas_semana: [aula], tarefas_vincendas: [] })
  clock.mockRestore()
  vi.stubGlobal("fetch", async (url: string) => url.includes("cancelamentos/bulk")
    ? new Response("Internal Server Error", { status: 500 })
    : new Response(JSON.stringify({ aulas_hoje: [aula], aulas_semana: [aula], tarefas_vincendas: [] })))
  try {
    render(<AgendaPage />)
    await screen.findByText(/Não foi possível atualizar os cancelamentos/)
    expect(screen.getByText("Cancelada")).toBeTruthy()
    expect(getCachedData<{ aulas_hoje: { status: string }[] }>(`agenda_resumo_${today}`)?.aulas_hoje[0].status).toBe("cancelada")
  } finally { vi.unstubAllGlobals() }
})

test("invalidação atualiza agenda ativa inclusive quando apenas o título muda", async () => {
  clearCache()
  const today = getTodayLocalDateString()
  const aula = (name: string) => ({ disciplina_id: "d", disciplina_nome: name, horario_inicio: "08:00", start_slot: 0, span: 2, dia_semana: "QUI", aulas_restantes: 3, tem_prova: false })
  setCachedData(`agenda_resumo_${today}`, { aulas_hoje: [aula("Título antigo")], aulas_semana: [], tarefas_vincendas: [] })
  const fetchMock = vi.fn(async (url: string) => new Response(JSON.stringify(url.includes("cancelamentos/bulk") ? [] : { aulas_hoje: [aula("Título atualizado")], aulas_semana: [], tarefas_vincendas: [] })))
  vi.stubGlobal("fetch", fetchMock)
  try {
    render(<AgendaPage />)
    act(() => clearCache("agenda_resumo"))
    expect(await screen.findByText("Título atualizado")).toBeTruthy()
    expect(screen.queryByText("Título antigo")).toBeNull()
  } finally { vi.unstubAllGlobals() }
})

test("cache com mais de cinco minutos é exibido e revalidado na abertura", async () => {
  clearCache()
  const today = getTodayLocalDateString()
  const now = Date.now()
  const clock = vi.spyOn(Date, "now").mockReturnValue(now - 6 * 60 * 1000)
  setCachedData(`agenda_resumo_${today}`, { aulas_hoje: [], aulas_semana: [], tarefas_vincendas: [] })
  clock.mockRestore()
  const fetchMock = vi.fn(async () => new Response(JSON.stringify({ aulas_hoje: [], tarefas_vincendas: [] })))
  vi.stubGlobal("fetch", fetchMock)
  try {
    render(<AgendaPage />)
    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
  } finally { vi.unstubAllGlobals() }
})

test("resposta atrasada não substitui as aulas do dia recém-selecionado", async () => {
  clearCache()
  const today = getTodayLocalDateString()
  const next = today === "2026-02-01" ? "2026-02-02" : "2026-02-01"
  let releaseOld!: (response: Response) => void
  vi.stubGlobal("fetch", (url: string) => {
    if (url.includes(`data_referencia=${today}`)) return new Promise(resolve => { releaseOld = resolve })
    return Promise.resolve(new Response(JSON.stringify({ aulas_hoje: [{ disciplina_id: "new", disciplina_nome: "Aula correta", horario_inicio: "08:00", start_slot: 0, span: 2, dia_semana: "DOM", aulas_restantes: 3, tem_prova: false }], tarefas_vincendas: [] })))
  })
  try {
    render(<AgendaPage />)
    await waitFor(() => expect(releaseOld).toBeDefined())
    fireEvent.change(screen.getByLabelText("Escolher dia da agenda"), { target: { value: next } })
    expect(await screen.findByText("Aula correta")).toBeTruthy()
    await act(async () => releaseOld(new Response(JSON.stringify({ aulas_hoje: [{ disciplina_id: "old", disciplina_nome: "Aula antiga", start_slot: 0, span: 2 }], tarefas_vincendas: [] }))))
    expect(screen.queryByText("Aula antiga")).toBeNull()
    expect(screen.getByText("Aula correta")).toBeTruthy()
  } finally { vi.unstubAllGlobals(); clearCache() }
})
