import { afterEach, expect, test, vi } from "vitest"
import { atualizarTarefaApi, criarTarefaApi, fetchTarefasApi } from "./tasks-api"

afterEach(() => vi.unstubAllGlobals())

test.each(["criar", "atualizar"])("%s mostra erro compreensível quando o proxy retorna texto em vez de JSON", async action => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("Internal Server Error", { status: 503 })))
  const request = action === "criar"
    ? criarTarefaApi({ titulo: "Teste temporário", contexto: "PESSOAL", esforco: 1 })
    : atualizarTarefaApi("test-only", { titulo: "Teste temporário" })
  await expect(request).rejects.toThrow(action === "criar" ? "Erro ao criar tarefa." : "Erro ao atualizar tarefa.")
})

test("envia paginação e preserva filtros sem buscar a coleção inteira", async () => {
  const fetchMock = vi.fn().mockResolvedValue(new Response("[]"))
  vi.stubGlobal("fetch", fetchMock)
  await fetchTarefasApi({ contexto: "ACADEMICO", limit: 100, offset: 100 })
  const url = new URL(fetchMock.mock.calls[0][0], "https://agenda.test")
  expect(url.searchParams.get("contexto")).toBe("ACADEMICO")
  expect(url.searchParams.get("limit")).toBe("100")
  expect(url.searchParams.get("offset")).toBe("100")
  expect(fetchMock).toHaveBeenCalledTimes(1)
})
