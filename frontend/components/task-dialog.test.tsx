import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, expect, test, vi } from "vitest"
import { TaskDialog } from "./task-dialog"
import { FloatingActionButton } from "./floating-action-button"

vi.mock("@/lib/tasks-api", () => ({ fetchDisciplinasDoSemestreAtivoApi: async () => [] }))
afterEach(() => localStorage.clear())

test("rascunho de nova tarefa sobrevive ao fechamento e sai após salvar", async () => {
  const props = { open: true, onOpenChange: vi.fn(), onSave: vi.fn() }
  const first = render(<TaskDialog {...props} />)
  fireEvent.change(screen.getByLabelText(/Título/), { target: { value: "Trabalho final" } })
  fireEvent.change(screen.getByLabelText("Descrição"), { target: { value: "Detalhes importantes" } })
  first.unmount()
  const second = render(<TaskDialog {...props} />)
  expect((screen.getByLabelText(/Título/) as HTMLInputElement).value).toBe("Trabalho final")
  expect((screen.getByLabelText("Descrição") as HTMLTextAreaElement).value).toBe("Detalhes importantes")
  fireEvent.click(screen.getByRole("button", { name: "Salvar Tarefa" }))
  await waitFor(() => expect(props.onOpenChange).toHaveBeenCalledWith(false))
  second.unmount()
  render(<TaskDialog {...props} />)
  expect((screen.getByLabelText(/Título/) as HTMLInputElement).value).toBe("")
})

test("criação tem diálogo nomeado e Escape solicita fechamento", async () => {
  const onOpenChange = vi.fn()
  render(<TaskDialog open onOpenChange={onOpenChange} onSave={vi.fn()} />)
  const dialog = await screen.findByRole("dialog", { name: "Nova Tarefa" })
  fireEvent.keyDown(dialog, { key: "Escape", code: "Escape" })
  expect(onOpenChange).toHaveBeenCalledWith(false)
})

test("salvamento pendente impede fechamento; erro preserva o rascunho", async () => {
  let reject!: (error: Error) => void
  const onSave = vi.fn(() => new Promise<void>((_, fail) => { reject = fail }))
  const onOpenChange = vi.fn()
  render(<TaskDialog open onOpenChange={onOpenChange} onSave={onSave} />)
  fireEvent.change(screen.getByLabelText(/Título/), { target: { value: "Revisar cálculo" } })
  fireEvent.click(screen.getByRole("button", { name: "Salvar Tarefa" }))
  await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
  fireEvent.keyDown(document.activeElement!, { key: "Escape", code: "Escape" })
  expect(onOpenChange).not.toHaveBeenCalled()
  await act(async () => reject(new Error("Sem conexão")))
  expect((await screen.findByRole("alert")).textContent).toContain("Sem conexão")
  expect((screen.getByLabelText(/Título/) as HTMLInputElement).value).toBe("Revisar cálculo")
  expect(onOpenChange).not.toHaveBeenCalled()
})

test("criação pelo botão flutuante mantém o formulário se o servidor rejeitar", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 500 }))
  try {
    render(<FloatingActionButton />)
    fireEvent.click(screen.getByRole("button", { name: "Criar Nova Tarefa" }))
    fireEvent.change(screen.getByLabelText(/Título/), { target: { value: "Revisar cálculo" } })
    fireEvent.click(screen.getByRole("button", { name: "Salvar Tarefa" }))
    expect((await screen.findByRole("alert")).textContent).toContain("Não foi possível criar a tarefa")
    expect((screen.getByLabelText(/Título/) as HTMLInputElement).value).toBe("Revisar cálculo")
  } finally { vi.unstubAllGlobals() }
})
