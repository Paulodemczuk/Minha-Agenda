"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Award, BookOpen, ChevronRight, Clock, GraduationCap, X } from "lucide-react"
import { cn } from "@/lib/utils"

interface AcademicNavSheetProps {
  isOpen: boolean
  onClose: () => void
}

const ACADEMIC_ITEMS = [
  {
    title: "Disciplinas & Faltas",
    description: "Gestão de matérias, presença e limite de faltas",
    href: "/disciplinas",
    icon: BookOpen,
  },
  {
    title: "Semestres Letivos",
    description: "Histórico de semestres e períodos acadêmicos",
    href: "/semestres",
    icon: GraduationCap,
  },
  {
    title: "Grade Semanal",
    description: "Quadro de horários e grade acadêmica",
    href: "/horarios",
    icon: Clock,
  },
]

export function AcademicNavSheet({ isOpen, onClose }: AcademicNavSheetProps) {
  const pathname = usePathname()

  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = "unset"
    }
    return () => {
      document.body.style.overflow = "unset"
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end md:hidden">
      {/* Backdrop com Blur */}
      <div
        className="fixed inset-0 bg-background/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sheet Content */}
      <div className="relative z-10 w-full rounded-t-2xl border-t border-border bg-card p-5 shadow-2xl transition-all duration-200">
        <div className="flex items-center justify-between border-b border-border/60 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <GraduationCap className="size-5 text-emerald-500" />
            <h3 className="text-base font-semibold text-foreground">Módulo Acadêmico UnB</h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Fechar menu"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Opções Acadêmicas */}
        <div className="flex flex-col gap-2">
          {ACADEMIC_ITEMS.map((item) => {
            const isActive = pathname === item.href
            const Icon = item.icon

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={cn(
                  "flex items-center justify-between rounded-xl p-3.5 transition-all border",
                  isActive
                    ? "border-emerald-500/40 bg-emerald-500/10 text-foreground"
                    : "border-border/60 bg-muted/30 hover:bg-muted text-foreground"
                )}
              >
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "flex size-10 items-center justify-center rounded-lg shadow-sm shrink-0",
                    isActive ? "bg-emerald-500 text-white" : "bg-muted text-muted-foreground"
                  )}>
                    <Icon className="size-5" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold leading-tight">{item.title}</span>
                    <span className="text-xs text-muted-foreground mt-0.5">{item.description}</span>
                  </div>
                </div>
                <ChevronRight className="size-4 text-muted-foreground shrink-0" />
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
