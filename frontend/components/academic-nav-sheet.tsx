"use client"

import { BottomSheet } from "@/components/ui/bottom-sheet"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { BookOpen, ChevronRight, Clock, GraduationCap } from "lucide-react"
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

  return (
    <BottomSheet id="academic-navigation" open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}
      title="Módulo Acadêmico UnB" description="Disciplinas, semestres e horários em um só lugar.">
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
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "shell-touch flex min-h-11 items-center justify-between rounded-xl p-3.5 border active:scale-[0.97] active:opacity-90 transition-transform duration-150 ease-out",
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
    </BottomSheet>
  )
}
