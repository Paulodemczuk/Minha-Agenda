import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, expect, test, vi } from "vitest"
import SettingsPage from "./page"

vi.mock("@/components/theme-select", () => ({ ThemeSelect: () => <select aria-label="Tema" /> }))
afterEach(() => vi.unstubAllGlobals())

test.each([1, 2])("importação exige conferência e confirmação explícita para %i registros", async count => {
  const fetchMock = vi.fn(async (url: string) => new Response(JSON.stringify(url.endsWith("conferir")
    ? { novos: { tarefas: 2 }, existentes: { tarefas: 1 }, conflitos: [], token: "token" }
    : { importados: { tarefas: count } })))
  vi.stubGlobal("fetch", fetchMock)
  render(<SettingsPage />)
  const file = new File(['{}'], "backup.json", { type: "application/json" })
  Object.defineProperty(file, "text", { value: async () => '{"versao":1}' })
  fireEvent.change(screen.getByLabelText("Selecionar backup JSON"), { target: { files: [file] } })
  const confirm = await screen.findByRole("button", { name: "Confirmar importação" })
  expect(fetchMock).toHaveBeenCalledTimes(1)
  fireEvent.click(confirm)
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
  expect(fetchMock.mock.calls[1][0]).toContain("importar")
  expect(await screen.findByText(count === 1 ? /1 registro recuperado/ : /2 registros recuperados/)).toBeTruthy()
})

test("conflitos bloqueiam importação e preservam os dados atuais", async () => {
  vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ novos: {}, existentes: {}, conflitos: ["Tarefa alterada"], token: "t" })))
  render(<SettingsPage />)
  const file = new File(['{}'], "backup.json")
  Object.defineProperty(file, "text", { value: async () => '{}' })
  fireEvent.change(screen.getByLabelText("Selecionar backup JSON"), { target: { files: [file] } })
  expect(await screen.findByText("Tarefa alterada")).toBeTruthy()
  expect((screen.getByRole("button", { name: "Confirmar importação" }) as HTMLButtonElement).disabled).toBe(true)
})
