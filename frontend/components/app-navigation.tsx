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
} from "lucide-react"
import { cn } from "@/lib/utils"
import { AcademicNavSheet } from "@/components/academic-nav-sheet"
import { FloatingActionButton } from "@/components/floating-action-button"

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
    label: "Grade Semanal",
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
    <div className="flex min-h-screen w-full bg-background text-foreground">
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
              <span className="text-[10px] text-muted-foreground font-medium">Gestão Pessoal & Acadêmica</span>
            </div>
          </div>

          {/* Links de Navegação Principal */}
          <nav className="flex flex-col gap-5" aria-label="Navegação Principal">
            {/* Seção Geral */}
            <div className="flex flex-col gap-1">
              <span className="px-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Geral
              </span>
              {DESKTOP_GENERAL_ITEMS.map((item) => {
                const isActive = pathname === item.href
                const Icon = item.icon

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all",
                      isActive
                        ? "bg-indigo-600/10 text-indigo-400 font-semibold border border-indigo-500/20 shadow-sm"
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
              <span className="px-3 text-[11px] font-semibold text-emerald-500/90 uppercase tracking-wider">
                Módulo Acadêmico
              </span>
              {DESKTOP_ACADEMIC_ITEMS.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`)
                const Icon = item.icon

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all",
                      isActive
                        ? "bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/20 shadow-sm"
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
          <p className="text-[11px] text-muted-foreground/60 text-center">
            Minha Agenda v1.0
          </p>
        </div>
      </aside>

      {/* Conteúdo Principal com espaço para a Bottom Bar no Mobile e Safe Area Top no iOS */}
      <div className="flex-1 min-w-0 pb-28 pt-[max(0.75rem,env(safe-area-inset-top,0px))] md:pb-0 md:pt-0 overflow-x-hidden w-full">
        {children}
      </div>

      {/* Botão Flutuante de Criação (+ FAB) - Exibido Apenas na Agenda */}
      {(pathname === "/" || pathname === "/agenda") && <FloatingActionButton />}

      {/* Bottom Navigation Bar no Mobile (4 Abas Ergonômicas com Suporte a Safe Area iOS) */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 flex items-center justify-around border-t border-border bg-card/95 px-2 pt-2.5 pb-5 backdrop-blur-md shadow-2xl"
        style={{ paddingBottom: "max(1.25rem, calc(0.75rem + env(safe-area-inset-bottom, 0px)))" }}
        aria-label="Navegação Mobile"
      >
        {/* Aba 1: Agenda */}
        <Link
          href="/"
          className={cn(
            "flex flex-col items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-medium transition-colors",
            pathname === "/"
              ? "text-indigo-400 font-bold"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <CalendarDays className={cn("size-5", pathname === "/" && "stroke-[2.5]")} />
          <span>Agenda</span>
        </Link>

        {/* Aba 2: Tarefas */}
        <Link
          href="/tarefas"
          className={cn(
            "flex flex-col items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-medium transition-colors",
            pathname === "/tarefas"
              ? "text-indigo-400 font-bold"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <LayoutDashboard className={cn("size-5", pathname === "/tarefas" && "stroke-[2.5]")} />
          <span>Tarefas</span>
        </Link>

        {/* Aba 3: Avaliações */}
        <Link
          href="/avaliacoes"
          className={cn(
            "flex flex-col items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-medium transition-colors",
            pathname === "/avaliacoes"
              ? "text-indigo-400 font-bold"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Award className={cn("size-5", pathname === "/avaliacoes" && "stroke-[2.5]")} />
          <span>Avaliações</span>
        </Link>

        {/* Aba 4: Acadêmico (Menu Sheet Expansível) */}
        <button
          type="button"
          onClick={() => setIsAcademicSheetOpen(true)}
          className={cn(
            "flex flex-col items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-medium transition-colors cursor-pointer select-none active:opacity-70",
            isAcademicRoute
              ? "text-emerald-400 font-bold"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <GraduationCap className={cn("size-5", isAcademicRoute && "stroke-[2.5]")} />
          <span>Acadêmico</span>
        </button>
      </nav>

      {/* Bottom Sheet do Módulo Acadêmico no Mobile */}
      <AcademicNavSheet
        isOpen={isAcademicSheetOpen}
        onClose={() => setIsAcademicSheetOpen(false)}
      />
    </div>
  )
}
