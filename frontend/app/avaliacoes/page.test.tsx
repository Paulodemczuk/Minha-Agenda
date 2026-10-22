import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import AvaliacoesPage from "./page"
import { clearCache, getCachedData, setCachedData } from "@/lib/api-cache"

const semesters = [
  { id: "s1", name: "Semestre de teste", startDate: "2000-01-01", endDate: "2100-01-01" },
  { id: "s2", name: "Outro semestre", startDate: "1999-01-01", endDate: "1999-06-01" },
]

vi.mock("@/lib/semesters", async importOriginal => ({
  ...await importOriginal<typeof import("@/lib/semesters")>(),
  fetchSemestersCached: async () => semesters,
}))

beforeEach(() => {
  clearCache()
  setCachedData("semestres_list", semesters)
})
afterEach(() => { vi.unstubAllGlobals() })

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status })
}

function discipline(id: string, name: string, semesterId = "s1") {
  return { id, nome: name, semestre_id: semesterId, cor: "#006633" }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(done => { resolve = done })
  return { promise, resolve }
}

test("selecionar todos remove o nome do semestre do cabeçalho", async () => {
  vi.stubGlobal("fetch", async () => new Response("[]", { status: 200 }))
  try {
    render(<AvaliacoesPage />)
    const filter = await screen.findByRole("combobox", { name: "Filtrar por semestre" })
    await waitFor(() => expect((filter as HTMLSelectElement).value).toBe("s1"))
    fireEvent.change(filter, { target: { value: "" } })
    await waitFor(() => expect(screen.queryByText("Semestre de teste", { selector: "span" })).toBeNull())
    expect(screen.getByText("Todos os Semestres", { selector: "span" })).toBeTruthy()
  } finally { vi.unstubAllGlobals() }
})

test("falha HTTP não aparece como lista vazia e permite tentar novamente", async () => {
  let failing = true
  vi.stubGlobal("fetch", async (url: string) => url.includes("/bulk")
    ? json([])
    : failing ? json({}, 503) : json([discipline("d1", "Cálculo")]))
  render(<AvaliacoesPage />)
  expect(await screen.findByRole("alert")).toBeTruthy()
  expect(screen.queryByText("Nenhuma disciplina encontrada")).toBeNull()
  expect(getCachedData("avaliacoes_items_s1")).toBeNull()
  failing = false
  fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }))
  expect(await screen.findByRole("heading", { name: "Cálculo" })).toBeTruthy()
  expect(screen.queryByRole("alert")).toBeNull()
})

test("falha ao buscar menções preserva notas válidas em cache", async () => {
  const cached = [{
    discipline: { id: "d1", name: "Cálculo", color: "#006633" },
    resumo: { disciplina_id: "d1", media_ponderada: 9, mencao_atual: "SS", total_peso_avaliado: 1, total_peso_cadastrado: 1, avaliacoes: [] },
  }]
  setCachedData("avaliacoes_items_s1", cached)
  vi.stubGlobal("fetch", async (url: string) => url.includes("/bulk")
    ? json({}, 503) : json([discipline("d1", "Cálculo")]))
  render(<AvaliacoesPage />)
  expect(await screen.findByRole("alert")).toBeTruthy()
  expect(screen.getByText("Menção SS")).toBeTruthy()
  expect(screen.queryByText("Sem notas")).toBeNull()
  expect(getCachedData("avaliacoes_items_s1")).toEqual(cached)
})

test("sem cache, falha das menções não apresenta disciplinas como sem notas", async () => {
  vi.stubGlobal("fetch", async (url: string) => url.includes("/bulk")
    ? json({}, 503) : json([discipline("d1", "Cálculo")]))
  render(<AvaliacoesPage />)
  expect(await screen.findByRole("alert")).toBeTruthy()
  expect(screen.queryByText("Sem notas")).toBeNull()
  expect(screen.queryByText("Nenhuma disciplina encontrada")).toBeNull()
})

test("resposta atrasada do semestre anterior não substitui o semestre selecionado", async () => {
  const oldResponse = deferred<Response>()
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.includes("/bulk")) return json([])
    return url.includes("semestre_id=s1") ? oldResponse.promise : json([discipline("d2", "Física", "s2")])
  })
  render(<AvaliacoesPage />)
  const filter = await screen.findByRole("combobox", { name: "Filtrar por semestre" })
  fireEvent.change(filter, { target: { value: "s2" } })
  expect(await screen.findByRole("heading", { name: "Física" })).toBeTruthy()
  await act(async () => { oldResponse.resolve(json([discipline("d1", "Cálculo")])) })
  expect(screen.getByRole("heading", { name: "Física" })).toBeTruthy()
  expect(screen.queryByRole("heading", { name: "Cálculo" })).toBeNull()
  expect((filter as HTMLSelectElement).value).toBe("s2")
})

test("troca de semestre mostra carregamento até a resposta atual terminar", async () => {
  const nextResponse = deferred<Response>()
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.includes("/bulk")) return json([])
    return url.includes("semestre_id=s2") ? nextResponse.promise : json([discipline("d1", "Cálculo")])
  })
  render(<AvaliacoesPage />)
  await screen.findByRole("heading", { name: "Cálculo" })
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "s2" } })
  expect(screen.getByText("Carregando disciplinas e menções...")).toBeTruthy()
  expect(screen.queryByText("Nenhuma disciplina encontrada")).toBeNull()
  await act(async () => { nextResponse.resolve(json([])) })
  expect(await screen.findByText("Nenhuma disciplina encontrada")).toBeTruthy()
})

test("cache vazio não antecipa o estado vazio durante a atualização", async () => {
  setCachedData("avaliacoes_items_s1", [])
  const response = deferred<Response>()
  vi.stubGlobal("fetch", async (url: string) => url.includes("/bulk") ? json([]) : response.promise)
  render(<AvaliacoesPage />)
  await act(async () => {})
  expect(screen.getByText("Carregando disciplinas e menções...")).toBeTruthy()
  expect(screen.queryByText("Nenhuma disciplina encontrada")).toBeNull()
  await act(async () => { response.resolve(json([])) })
  expect(await screen.findByText("Nenhuma disciplina encontrada")).toBeTruthy()
})
