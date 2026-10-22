import { fireEvent, render, screen, within } from "@testing-library/react"
import { expect, test, vi } from "vitest"
import { TodayAgenda, type AgendaAulaItem, type AgendaTarefaItem } from "./today-agenda"

const props = { aulasHoje: [], tarefasVincendas: [], dataReferenciaFormatted: "31/01/2026", selectedDateIso: "2026-01-31", isToday: false }

test("separa prazos e permite expandir muitas atrasadas sem perder a contagem", () => {
  const task = (id: string, data_limite: string): AgendaTarefaItem => ({ id, titulo: id, data_limite, contexto: "PESSOAL", score_urgencia: 1, vence_hoje: false, vence_amanha: false, concluida: false })
  render(<TodayAgenda {...props} tarefasVincendas={[
    ...Array.from({ length: 5 }, (_, i) => task(`Atraso ${i}`, "2026-01-30")),
    task("Da data", "2026-01-31"), task("Do amanhã", "2026-02-01"),
  ]} />)
  const overdue = screen.getByRole("button", { name: /Atrasadas.*5/ })
  expect(overdue.getAttribute("aria-expanded")).toBe("false")
  expect(screen.queryByRole("button", { name: /Atraso 0/ })).toBeNull()
  fireEvent.click(overdue)
  const overdueTask = screen.getByRole("button", { name: "Atraso 4 Pessoal" })
  expect(overdueTask).toBeTruthy()
  expect(within(overdueTask).getByText("Pessoal").className).toContain("bg-rose-")
  expect(within(screen.getByRole("region", { name: "Na data selecionada" })).getByText("Da data")).toBeTruthy()
  expect(within(screen.getByRole("region", { name: "Amanhã" })).getByText("Do amanhã")).toBeTruthy()
})

test("seletor navega entre meses sem converter a data para UTC", () => {
  const onSelectDate = vi.fn()
  render(<TodayAgenda {...props} onSelectDate={onSelectDate} />)
  fireEvent.click(screen.getByRole("button", { name: /domingo, 1 de fevereiro de 2026/i }))
  expect(onSelectDate).toHaveBeenCalledExactlyOnceWith("2026-02-01")
})

test("carregamento não apresenta uma agenda vazia como resultado", () => {
  render(<TodayAgenda {...props} loading isInitialLoading />)
  expect(screen.getByRole("status").textContent).toContain("Carregando")
  expect(screen.queryByText(/Nenhuma aula/)).toBeNull()
})

test("aula cancelada e prova continuam identificadas e abrem o item exato", () => {
  const aula: AgendaAulaItem = { disciplina_id: "calculo", disciplina_nome: "Cálculo", horario_inicio: "08:00", dia_semana: "SAB", start_slot: 0, span: 2, aulas_restantes: 3, status: "cancelada", tem_prova: true, prova_info: { id: "p1", nome: "P1", peso: 2 } }
  const onSelectAula = vi.fn()
  render(<TodayAgenda {...props} aulasHoje={[aula]} onSelectAula={onSelectAula} />)
  fireEvent.click(screen.getByRole("button", { name: /Cálculo/ }))
  expect(onSelectAula).toHaveBeenCalledExactlyOnceWith(aula)
  expect(screen.getByText("Cancelada")).toBeTruthy()
  expect(screen.getByText("Prova · P1")).toBeTruthy()
})

test("tarefas ficam visíveis e conclusão usa o id da tarefa", () => {
  const tarefa: AgendaTarefaItem = { id: "t1", titulo: "Revisar cálculo", contexto: "PESSOAL", data_limite: "2026-01-31", score_urgencia: 5, vence_hoje: true, vence_amanha: false, concluida: false,
    task: { id: "t1", title: "Revisar cálculo", context: "PESSOAL", effort: 3, deadline: "2026-01-31", score: 5, status: "PENDENTE" } }
  const onToggleTask = vi.fn()
  render(<TodayAgenda {...props} tarefasVincendas={[tarefa]} onToggleTask={onToggleTask} />)
  fireEvent.click(screen.getByRole("checkbox", { name: "Concluir: Revisar cálculo" }))
  expect(onToggleTask).toHaveBeenCalledExactlyOnceWith("t1")
})
