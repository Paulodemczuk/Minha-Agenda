import { fireEvent, render, screen } from "@testing-library/react"
import { expect, test, vi } from "vitest"
import { SemesterModal } from "./semester-modal"
import { DisciplineModal } from "./discipline-modal"

test.each(["semester", "discipline"])("%s impede dispensar o formulário durante envio", async kind => {
  const onClose = vi.fn()
  const props = { open: true, editing: null, error: null, submitting: true, onClose, onSubmit: vi.fn() }
  render(kind === "semester" ? <SemesterModal {...props} /> : <DisciplineModal {...props} semesters={[]} selectedSemesterId="" />)
  const dialog = await screen.findByRole("dialog")
  fireEvent.keyDown(dialog, { key: "Escape", code: "Escape" })
  expect(onClose).not.toHaveBeenCalled()
})

test("semestre mantém os campos editáveis e envia os valores da edição", async () => {
  const onSubmit = vi.fn()
  render(<SemesterModal open editing={{ id: "s1", name: "2026.1", startDate: "2026-03-01", endDate: "2026-07-01" }} error={null} onClose={vi.fn()} onSubmit={onSubmit} />)
  fireEvent.change(await screen.findByLabelText("Nome do Semestre"), { target: { value: "2026.2" } })
  fireEvent.click(screen.getByRole("button", { name: "Salvar Semestre" }))
  expect(onSubmit).toHaveBeenCalledWith({ name: "2026.2", startDate: "2026-03-01", endDate: "2026-07-01" })
})
