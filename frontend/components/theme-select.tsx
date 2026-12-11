"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"

const ThemeContext = createContext<{ theme: string | null; setTheme: (theme: string) => void }>({ theme: null, setTheme: () => {} })

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<string | null>(null)
  useEffect(() => {
    try {
      const saved = localStorage.getItem("agenda-theme")
      setTheme(saved === "light" || saved === "dark" ? saved : "system")
    } catch { setTheme("system") }
  }, [])
  useEffect(() => {
    if (theme === null) return
    document.documentElement.classList.toggle("light", theme === "light")
    document.documentElement.classList.toggle("dark", theme === "dark")
    const media = window.matchMedia("(prefers-color-scheme: dark)")
    const updateBrowserColor = () => {
      const dark = theme === "dark" || (theme === "system" && media.matches)
      let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
      if (!meta) {
        meta = document.createElement("meta")
        meta.name = "theme-color"
        document.head.appendChild(meta)
      }
      meta.content = getComputedStyle(document.documentElement).getPropertyValue("--browser-theme-color").trim()
        || (dark ? "#18181b" : "#fafafa")
    }
    updateBrowserColor()
    media.addEventListener("change", updateBrowserColor)
    return () => media.removeEventListener("change", updateBrowserColor)
  }, [theme])

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>
}

export function ThemeSelect() {
  const { theme, setTheme } = useContext(ThemeContext)
  return <label className="flex items-center gap-2 text-sm text-muted-foreground">
    <span>Tema</span>
    <select aria-label="Tema" value={theme ?? "system"} onChange={event => {
      const next = event.target.value
      setTheme(next)
      try { localStorage.setItem("agenda-theme", next) } catch { /* Apply for this session. */ }
    }} className="min-h-11 rounded-xl border border-input bg-card px-2 text-sm text-foreground">
      <option value="system">Sistema</option><option value="light">Claro</option><option value="dark">Escuro</option>
    </select>
  </label>
}
