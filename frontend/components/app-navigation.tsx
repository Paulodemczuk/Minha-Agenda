"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Award,
  BookOpen,
  Calendar,
  CalendarDays,
  Clock,
  GraduationCap,
  LayoutDashboard,
  Settings,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { AcademicNavSheet } from "@/components/academic-nav-sheet"
import { FloatingActionButton } from "@/components/floating-action-button"
import { ThemeProvider } from "@/components/theme-select"

const MOBILE_ITEMS = [
  { label: "Agenda", href: "/", icon: CalendarDays },
  { label: "Tarefas", href: "/tarefas", icon: LayoutDashboard },
  { label: "Avaliações", href: "/avaliacoes", icon: Award },
]

const touchTarget = "shell-touch relative flex min-h-12 min-w-11 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 text-xs font-medium active:scale-[0.97] active:opacity-90 transition-transform duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

const DESKTOP_GENERAL_ITEMS = [
  {
    label: "Agenda",
    href: "/",
    icon: CalendarDays,
  },
  {
    label: "Tarefas & Prioridades",
    href: "/tarefas",
    icon: LayoutDashboard,
  },
  {
    label: "Avaliações & Menção",
    href: "/avaliacoes",
    icon: Award,
  },
]

const DESKTOP_ACADEMIC_ITEMS = [
  {
    label: "Disciplinas",
    href: "/disciplinas",
    icon: BookOpen,
  },
  {
    label: "Semestres",
    href: "/semestres",
    icon: GraduationCap,
  },
  {
    label: "Grade de aulas",
    href: "/horarios",
    icon: Clock,
  },
]

export function AppNavigation({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [isAcademicSheetOpen, setIsAcademicSheetOpen] = React.useState(false)

  const isAcademicRoute =
    pathname === "/horarios" ||
    pathname === "/disciplinas" ||
    pathname === "/semestres" ||
    pathname.startsWith("/disciplinas/")

  return (
    <ThemeProvider><div className="app-shell flex min-h-dvh w-full bg-background text-foreground">
      <a href="#app-content" className="shell-touch fixed left-4 top-4 z-50 -translate-y-32 rounded-xl bg-foreground px-4 py-3 text-background focus:translate-y-0">Pular para o conteúdo</a>
      {/* Sidebar Fixa no Desktop (MD em diante) */}
      <aside className="hidden md:flex w-64 flex-col border-r border-border bg-card/80 backdrop-blur-md shrink-0 sticky top-0 h-screen p-4 justify-between">
        <div className="flex flex-col gap-6">
          {/* Brand Logo & Header - Ícone de Linha Vetorial Limpo em Grafite */}
          <div className="flex items-center gap-3 px-2 pt-2">
            <div className="flex size-9 items-center justify-center rounded-lg border border-border/80 bg-muted/40 text-foreground shadow-sm">
              <Calendar className="size-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-bold tracking-tight text-foreground leading-tight">Minha Agenda</span>
              <span className="text-xs text-muted-foreground font-medium">Gestão Pessoal & Acadêmica</span>
            </div>
          </div>

          {/* Links de Navegação Principal */}
          <nav className="flex flex-col gap-5" aria-label="Navegação Principal">
            {/* Seção Geral */}
            <div className="flex flex-col gap-1">
              <span className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Geral
              </span>
              {DESKTOP_GENERAL_ITEMS.map((item) => {
                const isActive = pathname === item.href
                const Icon = item.icon

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "shell-touch flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium active:scale-[0.97] active:opacity-90 transition-transform duration-150 ease-out focus-visible:outline-2 focus-visible:outline-ring",
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold border border-sidebar-border shadow-sm"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </div>

            {/* Seção Acadêmica */}
            <div className="flex flex-col gap-1">
              <span className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Módulo Acadêmico
              </span>
              {DESKTOP_ACADEMIC_ITEMS.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`)
                const Icon = item.icon

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "shell-touch flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium active:scale-[0.97] active:opacity-90 transition-transform duration-150 ease-out focus-visible:outline-2 focus-visible:outline-ring",
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold border border-sidebar-border shadow-sm"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </div>
          </nav>
        </div>

        {/* Rodapé da Sidebar */}
        <div className="border-t border-border/60 pt-3 px-2">
          <Link href="/configuracoes" aria-current={pathname === "/configuracoes" ? "page" : undefined} className="shell-touch mb-3 flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm text-muted-foreground hover:bg-muted"><Settings className="size-4" aria-hidden="true" />Configurações</Link>
          <p className="text-xs text-muted-foreground/60 text-center">
            Minha Agenda v1.0
          </p>
        </div>
      </aside>

      <div className="shell-content min-w-0 flex-1">
        <header className="shell-topbar flex items-center justify-between gap-4 border-b border-border/40 bg-background">
          <div className="flex items-center gap-2.5">
            <Calendar className="size-5 text-muted-foreground" aria-hidden="true" />
            <span className="text-sm font-semibold tracking-tight">Minha Agenda</span>
          </div>
          <Link href="/configuracoes" aria-label="Abrir configurações" aria-current={pathname === "/configuracoes" ? "page" : undefined} className="shell-touch flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"><Settings className="size-5" aria-hidden="true" /></Link>
        </header>
        <div id="app-content" tabIndex={-1} className="outline-none">
          {children}
        </div>
      </div>

      {(pathname === "/" || pathname === "/agenda") && <FloatingActionButton />}

      <div className="shell-bottom fixed inset-x-0 bottom-0 z-40 md:hidden">
        <nav
          className="mx-auto grid max-w-md grid-cols-4 gap-2 rounded-3xl border border-border/40 bg-card/90 p-2 shadow-[0_8px_32px_-8px_rgb(0_0_0/0.25)] backdrop-blur-md"
          aria-label="Navegação Mobile"
        >
          {MOBILE_ITEMS.map(({ label, href, icon: Icon }) => {
            const active = href === "/"
              ? pathname === "/" || pathname === "/agenda"
              : pathname === href || pathname.startsWith(`${href}/`)
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined}
                className={cn(touchTarget, active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-muted-foreground hover:bg-muted/50")}>
                <Icon className={cn("size-5", active && "shell-icon-selected stroke-[2.25]")} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            )
          })}
          <button type="button" onClick={() => setIsAcademicSheetOpen(true)}
            aria-expanded={isAcademicSheetOpen}
            aria-controls={isAcademicSheetOpen ? "academic-navigation" : undefined}
            className={cn(touchTarget, "cursor-pointer", isAcademicRoute || isAcademicSheetOpen ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-muted-foreground hover:bg-muted/50")}>
            <GraduationCap className={cn("size-5", isAcademicRoute && "shell-icon-selected stroke-[2.25]")} aria-hidden="true" />
            <span>Acadêmico</span>
          </button>
        </nav>
      </div>

      {/* Bottom Sheet do Módulo Acadêmico no Mobile */}
      <AcademicNavSheet
        isOpen={isAcademicSheetOpen}
        onClose={() => setIsAcademicSheetOpen(false)}
      />
    </div></ThemeProvider>
  )
}
