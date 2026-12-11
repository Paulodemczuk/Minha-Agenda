import { act, fireEvent, render, screen } from "@testing-library/react"
import { expect, test, vi } from "vitest"
import { ClassBottomSheet } from "./class-bottom-sheet"
import type { ScheduleClass } from "@/lib/schedule"

const cls: ScheduleClass = { id: "class-1", disciplineId: "disc-1", acronym: "MAT", name: "Matemática", room: "Sala 1", color: "#123456", day: "SEG", dateStr: "2026-10-19", startSlot: 0, span: 2, remainingClasses: 5, status: "normal" }

test("uma aula restante usa singular", () => {
  render(<ClassBottomSheet cls={{ ...cls, remainingClasses: 1 }} onClose={vi.fn()} />)
  expect(screen.getByText("Resta 1 aula")).toBeTruthy()
})

test("desfazer falta exige confirmação e usa a aula selecionada", async () => {
  const onUndoAbsence = vi.fn()
  const marked = { ...cls, hasAbsenceRegistered: true }
  render(<ClassBottomSheet cls={marked} onClose={vi.fn()} onUndoAbsence={onUndoAbsence} />)
  fireEvent.click(screen.getByRole("button", { name: "Desfazer Falta" }))
  expect(onUndoAbsence).not.toHaveBeenCalled()
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Confirmar desfazer falta?" })))
  expect(onUndoAbsence).toHaveBeenCalledExactlyOnceWith(marked)
})

test.each(["absence", "cancel", "restore"] as const)("%s aguarda confirmação do servidor e bloqueia ações concorrentes", async (action) => {
  let finish!: () => void
  const callback = vi.fn(() => new Promise<void>((resolve) => { finish = resolve }))
  render(<ClassBottomSheet cls={action === "restore" ? { ...cls, status: "cancelada" } : cls} onClose={vi.fn()} onRegisterAbsence={callback} onCancelClass={callback} onUncancelClass={callback} />)
  const button = screen.getByRole("button", { name: action === "absence" ? "Registrar Falta" : action === "cancel" ? "Cancelar esta Aula" : "Restaurar Aula (Desfazer Cancelamento)" })
  fireEvent.click(button)
  fireEvent.click(button)
  expect(screen.queryByText(/Registrada!|Restaurada!|Cancelada com Sucesso!/)).toBeNull()
  expect((button as HTMLButtonElement).disabled).toBe(true)
  fireEvent.click(button)
  expect(callback).toHaveBeenCalledExactlyOnceWith(action === "restore" ? { ...cls, status: "cancelada" } : cls)
  expect((screen.getByRole("button", { name: "Ver Detalhes" }) as HTMLButtonElement).disabled).toBe(true)
  await act(async () => finish())
  expect(screen.getByText(action === "absence" ? "Falta Registrada!" : action === "cancel" ? "Aula Cancelada com Sucesso!" : "Aula Restaurada!")).toBeTruthy()
})

test("falha permanece visível e permite tentar novamente", async () => {
  let fail!: (error: Error) => void
  const callback = vi.fn().mockImplementationOnce(() => new Promise<void>((_, reject) => { fail = reject })).mockResolvedValue(undefined)
  render(<ClassBottomSheet cls={cls} onClose={vi.fn()} onCancelClass={callback} />)
  fireEvent.click(screen.getByRole("button", { name: "Cancelar esta Aula" }))
  fireEvent.click(screen.getByRole("button", { name: "Confirmar Cancelamento?" }))
  await act(async () => fail(new Error("Servidor indisponível")))
  expect(screen.getByRole("alert").textContent).toContain("Servidor indisponível")
  expect(screen.queryByText("Aula Cancelada com Sucesso!")).toBeNull()
  fireEvent.click(screen.getByRole("button", { name: "Cancelar esta Aula" }))
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Confirmar Cancelamento?" })))
  expect(screen.getByText("Aula Cancelada com Sucesso!")).toBeTruthy()
})
