"use client"

import * as React from "react"
import { Plus } from "lucide-react"
import { TaskDialog, type TaskDraft } from "@/components/task-dialog"
import { getApiBase } from "@/lib/api-config"
import { clearCache } from "@/lib/api-cache"

export function FloatingActionButton({ onTaskCreated }: { onTaskCreated?: () => void }) {
  const [isOpen, setIsOpen] = React.useState(false)

  const handleCreateTask = async (draft: TaskDraft) => {
    try {
      const payload = {
        titulo: draft.title,
        descricao: draft.description || null,
        contexto: draft.context,
        esforco: draft.effort,
        data_limite: draft.deadline || null,
        disciplina_id: draft.discipline_id || null,
      }

      const res = await fetch(`${getApiBase()}/tarefas/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (res.ok) {
        clearCache("dashboard_tasks")
        clearCache("agenda_resumo")
        if (onTaskCreated) {
          onTaskCreated()
        }
        setIsOpen(false)
      }
    } catch (e) {
      console.error("Erro ao criar tarefa via FAB:", e)
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] right-4 z-30 flex size-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xl transition-all active:scale-95 hover:bg-indigo-500 hover:scale-105 md:bottom-6 md:right-6"
        aria-label="Criar Nova Tarefa"
      >
        <Plus className="size-7" />
      </button>

      <TaskDialog
        open={isOpen}
        onOpenChange={setIsOpen}
        onSave={handleCreateTask}
      />
    </>
  )
}
