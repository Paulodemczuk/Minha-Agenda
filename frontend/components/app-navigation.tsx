"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Award,
  BookOpen,
  CalendarDays,
  Clock,
  GraduationCap,
  LayoutDashboard,
} from "lucide-react"
import { cn } from "@/lib/utils"

const NAV_ITEMS = [
  {
    label: "Dashboard",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    label: "Agenda",
    shortLabel: "Agenda",
    href: "/agenda",
    icon: CalendarDays,
  },
  {
    label: "Grade Semanal",
    shortLabel: "Grade",
    href: "/horarios",
    icon: Clock,
  },
  {
    label: "Disciplinas",
    href: "/disciplinas",
    icon: BookOpen,
  },
  {
    label: "Avaliações",
    href: "/avaliacoes",
    icon: Award,
  },
  {
    label: "Semestres",
    href: "/semestres",
    icon: GraduationCap,
  },
]


export function AppNavigation({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      {/* Sidebar Fixa no Desktop (MD em diante) */}
      <aside className="hidden md:flex w-64 flex-col border-r border-border bg-card/80 backdrop-blur-md shrink-0 sticky top-0 h-screen p-4 justify-between">
        <div className="flex flex-col gap-6">
          {/* Brand Logo & Header */}
          <div className="flex items-center gap-3 px-2 pt-2">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <CalendarDays className="size-5" />
            </div>
            <span className="text-base font-bold tracking-tight text-foreground">Minha Agenda</span>
          </div>

          {/* Links de Navegação Principal */}
          <nav className="flex flex-col gap-1.5" aria-label="Navegação Principal">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href
              const Icon = item.icon

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                    isActive
                      ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Rodapé da Sidebar */}
        <div className="border-t border-border/60 pt-3 px-2">
          <p className="text-[11px] text-muted-foreground/60 text-center">
            Minha Agenda v1.0
          </p>
        </div>
      </aside>

      {/* Conteúdo Principal com espaço para a Bottom Bar no Mobile */}
      <div className="flex-1 min-w-0 pb-20 md:pb-0">
        {children}
      </div>

      {/* Bottom Navigation Bar no Mobile (Telas pequenas < MD) */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 flex items-center justify-around border-t border-border bg-card/95 px-2 py-2 backdrop-blur-md shadow-2xl"
        aria-label="Navegação Mobile"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href
          const Icon = item.icon

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors",
                isActive
                  ? "text-primary font-bold"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className={cn("size-5", isActive && "stroke-[2.5]")} />
              <span>{item.shortLabel || item.label}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
