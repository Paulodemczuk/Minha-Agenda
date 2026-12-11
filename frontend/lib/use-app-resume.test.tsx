import { act, fireEvent, renderHook } from "@testing-library/react"
import { afterEach, expect, test, vi } from "vitest"
import { useAppResume } from "./use-app-resume"

afterEach(() => vi.useRealTimers())

test("retorno ao app atualiza uma vez e ignora eventos próximos", () => {
  vi.useFakeTimers()
  const refresh = vi.fn()
  renderHook(() => useAppResume(refresh))
  expect(refresh).not.toHaveBeenCalled()
  act(() => vi.advanceTimersByTime(31_000))
  fireEvent.focus(window)
  fireEvent(window, new Event("pageshow"))
  expect(refresh).toHaveBeenCalledTimes(1)
})

test("virada do dia informa data anterior e atual mesmo sem sair do app", () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 9, 28, 23, 59, 30))
  const refresh = vi.fn()
  renderHook(() => useAppResume(refresh))
  act(() => vi.advanceTimersByTime(60_000))
  expect(refresh).toHaveBeenCalledExactlyOnceWith({ today: "2026-10-29", previousToday: "2026-10-28", dayChanged: true })
})
