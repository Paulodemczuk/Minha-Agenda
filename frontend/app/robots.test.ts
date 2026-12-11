import { describe, expect, it } from "vitest"
import robots from "./robots"

describe("robots", () => {
  it("bloqueia indexacao de todas as rotas para buscadores", () => {
    expect(robots()).toEqual({
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    })
  })
})
