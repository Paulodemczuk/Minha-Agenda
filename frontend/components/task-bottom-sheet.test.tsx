import { act, fireEvent, render, screen } from "@testing-library/react"
import { expect, test, vi } from "vitest"
import { TaskBottomSheet } from "./task-bottom-sheet"
import type { Task } from "@/lib/tasks"

const task: Task = { id: "task-1", title: "Revisar cálculo", context: "PESSOAL", effort: 3, score: 5, status: "PENDENTE" }

test("detalhes aguardam a conclusão e permanecem abertos em caso de falha", async () => {
  let fail!: (error: Error) => void
  const onToggle = vi.fn(() => new Promise<void>((_, reject) => { fail = reject }))
  const onClose = vi.fn()
  render(<TaskBottomSheet task={task} open onClose={onClose} onToggle={onToggle} onEdit={vi.fn()} onDelete={vi.fn()} />)
  fireEvent.click(screen.getByRole("button", { name: "Concluir Tarefa" }))
  expect(onToggle).toHaveBeenCalledExactlyOnceWith("task-1")
  expect(onClose).not.toHaveBeenCalled()
  await act(async () => fail(new Error("Sem conexão")))
  expect((await screen.findByRole("alert")).textContent).toContain("Sem conexão")
  expect(onClose).not.toHaveBeenCalled()
})
