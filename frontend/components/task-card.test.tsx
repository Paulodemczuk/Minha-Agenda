import { act, fireEvent, render, screen } from "@testing-library/react"
import { expect, test, vi } from "vitest"
import { TaskCard } from "./task-card"
import type { Task } from "@/lib/tasks"

const task: Task = { id: "task-1", title: "Revisar cálculo", context: "ACADEMICO", effort: 3, score: 5, status: "PENDENTE" }
const props = { task, onToggle: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn() }

test("um toque conclui sem abrir detalhes e bloqueia envios concorrentes", async () => {
  let finish!: () => void
  const onToggle = vi.fn(() => new Promise<void>(resolve => { finish = resolve }))
  const onSelect = vi.fn()
  render(<TaskCard {...props} onToggle={onToggle} onSelect={onSelect} />)
  const checkbox = screen.getByRole("checkbox")
  fireEvent.click(checkbox)
  expect(onToggle).toHaveBeenCalledExactlyOnceWith("task-1")
  fireEvent.click(checkbox)
  expect(onToggle).toHaveBeenCalledExactlyOnceWith("task-1")
  expect(onSelect).not.toHaveBeenCalled()
  expect(checkbox.getAttribute("aria-busy")).toBe("true")
  await act(async () => finish())
  expect(checkbox.getAttribute("aria-busy")).toBe("false")
})

test("falha de conclusão mantém a tarefa pendente e informa o erro", async () => {
  render(<TaskCard {...props} onToggle={async () => { throw new Error("Sem conexão") }} />)
  fireEvent.click(screen.getByRole("checkbox"))
  expect((await screen.findByRole("alert")).textContent).toContain("Sem conexão")
  expect(screen.getByRole("checkbox").getAttribute("aria-checked")).toBe("false")
})

test("detalhes são um botão nomeado separado da conclusão", () => {
  const onSelect = vi.fn()
  render(<TaskCard {...props} onSelect={onSelect} />)
  fireEvent.click(screen.getByRole("button", { name: "Abrir detalhes: Revisar cálculo" }))
  expect(onSelect).toHaveBeenCalledWith(task)
})

test("exclusão ainda exige confirmação e não abre detalhes", () => {
  const onDelete = vi.fn()
  const onSelect = vi.fn()
  render(<TaskCard {...props} onDelete={onDelete} onSelect={onSelect} />)
  fireEvent.click(screen.getByRole("button", { name: "Excluir tarefa" }))
  expect(onDelete).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole("button", { name: /Confirmar exclusão/ }))
  expect(onDelete).toHaveBeenCalledExactlyOnceWith("task-1")
  expect(onSelect).not.toHaveBeenCalled()
})
