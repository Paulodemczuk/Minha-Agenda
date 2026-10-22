import { useState } from "react"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { expect, test } from "vitest"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "./select"

function DisciplineSelect() {
  const [value, setValue] = useState("uuid-1")
  return <><label htmlFor="discipline">Disciplina</label><Select value={value} onValueChange={setValue}>
    <SelectTrigger id="discipline"><SelectValue /></SelectTrigger>
    <SelectContent><SelectGroup>
      <SelectItem value="uuid-1">Cálculo 1</SelectItem>
      <SelectItem value="uuid-2">Física 1</SelectItem>
    </SelectGroup></SelectContent>
  </Select></>
}

test("exibe o nome da disciplina no controle identificado pelo rótulo", () => {
  render(<DisciplineSelect />)
  expect(screen.getByRole("combobox", { name: "Disciplina" }).textContent).toContain("Cálculo 1")
})

test("permite abrir, selecionar com teclado e fechar com Escape", async () => {
  render(<DisciplineSelect />)
  const trigger = screen.getByRole("combobox", { name: "Disciplina" })
  trigger.focus()
  fireEvent.keyDown(trigger, { key: "ArrowDown" })
  const list = await screen.findByRole("listbox")
  fireEvent.keyDown(list, { key: "End" })
  const option = screen.getByRole("option", { name: "Física 1" })
  await waitFor(() => expect(document.activeElement).toBe(option))
  fireEvent.keyDown(option, { key: "Enter" })
  fireEvent.keyUp(option, { key: "Enter" })
  await waitFor(() => expect(trigger.textContent).toContain("Física 1"))
  await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
  trigger.focus()
  fireEvent.keyDown(trigger, { key: "ArrowDown" })
  await screen.findByRole("listbox")
  await waitFor(() => expect(document.activeElement?.getAttribute("role")).toBe("option"))
  fireEvent.keyDown(document.activeElement!, { key: "Escape" })
  await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
  await waitFor(() => expect(document.activeElement).toBe(trigger))
})
