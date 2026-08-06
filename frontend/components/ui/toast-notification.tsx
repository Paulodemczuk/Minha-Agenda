"use client"

import { useEffect } from "react"
import { AlertCircle, CheckCircle2, X } from "lucide-react"
import { cn } from "@/lib/utils"

export type ToastMessage = {
  type: "success" | "error"
  message: string
}

interface ToastNotificationProps {
  toast: ToastMessage | null
  onClose: () => void
}

export function ToastNotification({ toast, onClose }: ToastNotificationProps) {
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => {
      onClose()
    }, 3500)
    return () => clearTimeout(timer)
  }, [toast, onClose])

  if (!toast) return null

  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl border p-4 shadow-2xl backdrop-blur-md transition-all animate-in fade-in slide-in-from-bottom-4 duration-200 min-w-[280px] max-w-md bg-card border-border">
      {toast.type === "success" ? (
        <CheckCircle2 className="size-5 shrink-0 text-emerald-400" />
      ) : (
        <AlertCircle className="size-5 shrink-0 text-red-400" />
      )}
      <p className="flex-1 text-xs font-semibold text-foreground">
        {toast.message}
      </p>
      <button
        type="button"
        onClick={onClose}
        className="rounded-lg p-1 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
      >
        <X className="size-4" />
      </button>
    </div>
  )
}
