import { afterEach } from "vitest"
import { cleanup } from "@testing-library/react"

afterEach(cleanup)

Object.defineProperty(window, "matchMedia", {
  configurable: true,
  writable: true,
  value: (query: string) => ({
    matches: false, media: query,
    addEventListener() {}, removeEventListener() {},
    addListener() {}, removeListener() {},
  }),
})
