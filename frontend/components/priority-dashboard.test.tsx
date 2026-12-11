import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, expect, test, vi } from "vitest"
import { PriorityDashboard } from "./priority-dashboard"
import { clearCache, getCachedData, setCachedData } from "@/lib/api-cache"
import { atualizarTarefaApi, deletarTarefaApi, fetchTarefasApi } from "@/lib/tasks-api"
import type { Task } from "@/lib/tasks"

vi.mock("@/lib/tasks-api", () => ({
  fetchDisciplinasMapApi: async () => ({}),
  fetchTarefasApi: vi.fn(), atualizarTarefaApi: vi.fn(),
  criarTarefaApi: vi.fn(), deletarTarefaApi: vi.fn(),
}))

beforeEach(() => vi.resetAllMocks())

test.each([0, 1, 2])("contador respeita singular e plural com %i pendentes", async count => {
  clearCache()
  vi.mocked(fetchTarefasApi).mockResolvedValue(Array.from({ length: count }, (_, index) => ({
    id: String(index), titulo: `Tarefa ${index}`, contexto: "PESSOAL", esforco: 1,
    status: "PENDENTE", created_at: "2026-10-22T12:00:00Z", updated_at: "2026-10-22T12:00:00Z",
  })))
  render(<PriorityDashboard />)
  expect(await screen.findByText(`${count} ${count === 1 ? "pendente" : "pendentes"}`)).toBeTruthy()
})

test("exclusão rejeitada restaura a tarefa sem depender de nova consulta", async () => {
  clearCache()
  vi.mocked(fetchTarefasApi).mockReset().mockResolvedValueOnce([{
    id: "delete-1", titulo: "Não perder esta tarefa", contexto: "PESSOAL", esforco: 1, score_urgencia: 1,
    status: "PENDENTE", created_at: "2026-09-05T12:00:00Z", updated_at: "2026-09-05T12:00:00Z",
  }]).mockRejectedValue(new Error("rede indisponível"))
  vi.mocked(deletarTarefaApi).mockRejectedValue(new Error("Exclusão recusada"))
  const errorLog = vi.spyOn(console, "error").mockImplementation(() => {})
  try {
    render(<PriorityDashboard />)
    await screen.findByText("Não perder esta tarefa")
    fireEvent.click(screen.getByRole("button", { name: "Abrir detalhes: Não perder esta tarefa" }))
    fireEvent.click(await screen.findByRole("button", { name: "Excluir Tarefa" }))
    fireEvent.click(screen.getByRole("button", { name: /Confirmar/ }))
    expect((await screen.findByRole("alert")).textContent).toContain("Exclusão recusada")
    expect(getCachedData<Task[]>("dashboard_tasks")?.some(task => task.id === "delete-1")).toBe(true)
    expect(fetchTarefasApi).toHaveBeenCalledTimes(1)
  } finally { errorLog.mockRestore() }
})

test("carregar mais mostra a segunda página e avisa que filtros usam dados carregados", async () => {
  clearCache()
  const task = (id: string) => ({ id, titulo: `Tarefa ${id}`, contexto: "PESSOAL" as const, esforco: 1, score_urgencia: 1,
    status: "PENDENTE" as const, created_at: "2026-09-05T12:00:00Z", updated_at: "2026-09-05T12:00:00Z" })
  vi.mocked(fetchTarefasApi).mockReset().mockResolvedValueOnce(Array.from({ length: 100 }, (_, index) => task(String(index))))
    .mockResolvedValueOnce([task("101")])
  render(<PriorityDashboard />)
  const more = await screen.findByRole("button", { name: "Carregar mais tarefas" })
  expect(screen.getByText(/filtros.*tarefas carregadas/i)).toBeTruthy()
  fireEvent.click(more)
  expect(await screen.findByText("Tarefa 101")).toBeTruthy()
  expect(fetchTarefasApi).toHaveBeenLastCalledWith({ limit: 100, offset: 100 })
  expect(screen.queryByRole("button", { name: "Carregar mais tarefas" })).toBeNull()
})

test("revalidação silenciosa bloqueia paginação concorrente", async () => {
  clearCache()
  const tasks = Array.from({ length: 100 }, (_, index) => ({ id: String(index), titulo: `Tarefa ${index}`,
    contexto: "PESSOAL" as const, esforco: 1, score_urgencia: 1, status: "PENDENTE" as const,
    created_at: "2026-09-05T12:00:00Z", updated_at: "2026-09-05T12:00:00Z" }))
  let finish!: (value: typeof tasks) => void
  vi.mocked(fetchTarefasApi).mockResolvedValueOnce(tasks)
    .mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
    .mockResolvedValue([])
  render(<PriorityDashboard />)
  const more = await screen.findByRole("button", { name: "Carregar mais tarefas" })
  act(() => clearCache("dashboard_tasks"))
  await waitFor(() => expect(fetchTarefasApi).toHaveBeenCalledTimes(2))
  fireEvent.click(more)
  expect(fetchTarefasApi).toHaveBeenCalledTimes(2)
  await act(async () => finish(tasks))
})

test("filtro sem prazo combina com a busca sem alterar as tarefas", async () => {
  clearCache()
  vi.mocked(fetchTarefasApi).mockResolvedValue([
    { id: "a", titulo: "Ler livro", contexto: "PESSOAL", esforco: 1, score_urgencia: 1, status: "PENDENTE", created_at: "2026-09-05T12:00:00Z", updated_at: "2026-09-05T12:00:00Z" },
    { id: "b", titulo: "Ler artigo", contexto: "PESSOAL", esforco: 1, score_urgencia: 2, status: "PENDENTE", data_limite: "2026-09-10", created_at: "2026-09-05T12:00:00Z", updated_at: "2026-09-05T12:00:00Z" },
  ])
  render(<PriorityDashboard />)
  await screen.findByText("Ler artigo")
  fireEvent.change(screen.getByRole("combobox", { name: "Prazo" }), { target: { value: "SEM_PRAZO" } })
  expect(screen.queryByText("Ler artigo")).toBeNull()
  expect(screen.getByText("Ler livro")).toBeTruthy()
  fireEvent.change(screen.getByRole("textbox", { name: "Buscar tarefas" }), { target: { value: "artigo" } })
  expect(screen.queryByText("Ler livro")).toBeNull()
  clearCache()
})

test("falha offline reverte a conclusão otimista no card e no cache", async () => {
  clearCache()
  const task: Task = { id: "task-1", title: "Revisar cálculo", context: "PESSOAL", effort: 3, score: 5, status: "PENDENTE" }
  setCachedData("dashboard_tasks", [task])
  setCachedData("disciplinas_map", {})
  vi.mocked(fetchTarefasApi).mockResolvedValueOnce([{
    id: "task-1", titulo: task.title, contexto: "PESSOAL", esforco: 3, score_urgencia: 5,
    status: "PENDENTE", created_at: "2026-09-05T12:00:00Z", updated_at: "2026-09-05T12:00:00Z",
  }]).mockRejectedValue(new Error("Sem conexão"))
  let reject!: (reason: Error) => void
  vi.mocked(atualizarTarefaApi).mockImplementation(() => new Promise((_, fail) => { reject = fail }))
  const errorLog = vi.spyOn(console, "error").mockImplementation(() => {})
  try {
    render(<PriorityDashboard />)
    const checkbox = await screen.findByRole("checkbox")
    fireEvent.click(checkbox)
    expect(checkbox.getAttribute("aria-checked")).toBe("true")
    await act(async () => reject(new Error("Sem conexão")))
    await waitFor(() => expect(screen.getByRole("checkbox").getAttribute("aria-checked")).toBe("false"))
    expect(getCachedData<Task[]>("dashboard_tasks")?.[0].status).toBe("PENDENTE")
  } finally { errorLog.mockRestore(); clearCache() }
})
