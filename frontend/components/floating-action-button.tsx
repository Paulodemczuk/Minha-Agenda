"use client"

import * as React from "react"
import { Plus } from "lucide-react"
import { TaskDialog, type TaskDraft } from "@/components/task-dialog"
import { getApiBase } from "@/lib/api-config"
import { clearCache } from "@/lib/api-cache"

export function FloatingActionButton({ onTaskCreated }: { onTaskCreated?: () => void }) {
  const [isOpen, setIsOpen] = React.useState(false)

  const handleCreateTask = async (draft: TaskDraft) => {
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

    if (!res.ok) throw new Error("Não foi possível criar a tarefa. Tente novamente.")

    if (res.ok) {
      clearCache("dashboard_tasks")
      clearCache("agenda_resumo")
      if (onTaskCreated) {
        onTaskCreated()
      }
      setIsOpen(false)
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="shell-fab shell-touch fixed right-[max(1rem,env(safe-area-inset-right,0px))] z-30 flex size-14 items-center justify-center rounded-2xl bg-foreground text-background shadow-lg active:scale-[0.97] active:opacity-90 transition-transform duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring md:bottom-6 md:right-6"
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
