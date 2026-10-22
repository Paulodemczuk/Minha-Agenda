import { act, render, screen } from "@testing-library/react"
import { afterEach, expect, test, vi } from "vitest"
import { clearCache, getCachedData, isCacheFresh, setCachedData, useCacheInvalidation, useCacheStore } from "./api-cache"

afterEach(() => { vi.restoreAllMocks(); clearCache(); vi.useRealTimers() })

test("limpeza notifica a tela e solicita revalidação mesmo sem registro em memória", () => {
  const refresh = vi.fn()
  function Consumer() {
    const value = useCacheStore("agenda_resumo_today", "vazio")
    useCacheInvalidation("agenda_resumo_today", refresh)
    return <span>{value}</span>
  }
  setCachedData("agenda_resumo_today", "anterior")
  const view = render(<Consumer />)
  act(() => clearCache("agenda_resumo"))
  expect(screen.getByText("vazio")).toBeTruthy()
  expect(refresh).toHaveBeenCalledTimes(1)
  act(() => clearCache("agenda_resumo"))
  expect(refresh).toHaveBeenCalledTimes(2)
  act(() => clearCache("dashboard_tasks"))
  expect(refresh).toHaveBeenCalledTimes(2)
  view.unmount()
})

test("cache antigo fica disponível mas precisa revalidar após cinco minutos", () => {
  vi.useFakeTimers()
  setCachedData("ttl", ["dado"])
  expect(isCacheFresh("ttl")).toBe(true)
  vi.advanceTimersByTime(5 * 60 * 1000)
  expect(isCacheFresh("ttl")).toBe(false)
  expect(getCachedData("ttl")).toEqual(["dado"])
})

test("armazenamento bloqueado não impede invalidar dados em memória", () => {
  setCachedData("blocked", "dado")
  vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => { throw new Error("blocked") })
  expect(() => clearCache("blocked")).not.toThrow()
})
