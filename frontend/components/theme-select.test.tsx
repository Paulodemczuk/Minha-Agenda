import { fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, test, vi } from "vitest"
import { ThemeProvider, ThemeSelect } from "./theme-select"

afterEach(() => { localStorage.clear(); document.documentElement.classList.remove("light", "dark"); document.querySelectorAll('meta[name="theme-color"]').forEach(meta => meta.remove()); vi.restoreAllMocks() })

test("cor do navegador segue preferência manual e mudanças do sistema", () => {
  let onChange = () => {}
  const media = { matches: true, addEventListener: (_: string, callback: () => void) => { onChange = callback }, removeEventListener: vi.fn() }
  vi.spyOn(window, "matchMedia").mockReturnValue(media as unknown as MediaQueryList)
  render(<ThemeProvider><ThemeSelect /></ThemeProvider>)
  const color = () => document.querySelector('meta[name="theme-color"]')?.getAttribute("content")
  expect(color()).toBe("#18181b")
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "light" } })
  expect(color()).toBe("#fafafa")
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "system" } })
  expect(color()).toBe("#18181b")
  media.matches = false
  onChange()
  expect(color()).toBe("#fafafa")
})

test("tema explícito prevalece e sistema remove a preferência explícita", () => {
  render(<ThemeProvider><ThemeSelect /></ThemeProvider>)
  const select = screen.getByRole("combobox", { name: "Tema" })
  fireEvent.change(select, { target: { value: "light" } })
  expect(document.documentElement.classList.contains("light")).toBe(true)
  fireEvent.change(select, { target: { value: "dark" } })
  expect(document.documentElement.classList.contains("dark")).toBe(true)
  expect(document.documentElement.classList.contains("light")).toBe(false)
  fireEvent.change(select, { target: { value: "system" } })
  expect(document.documentElement.classList.contains("dark")).toBe(false)
  expect(document.documentElement.classList.contains("light")).toBe(false)
})

test("restaura a preferência ao remontar o controle", () => {
  const first = render(<ThemeProvider><ThemeSelect /></ThemeProvider>)
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "light" } })
  first.unmount()
  render(<ThemeProvider><ThemeSelect /></ThemeProvider>)
  expect((screen.getByRole("combobox") as HTMLSelectElement).value).toBe("light")
})
