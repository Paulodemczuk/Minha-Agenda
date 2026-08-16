"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"

export function Toaster({ ...props }: ToasterProps) {
  return (
    <Sonner
      theme="dark"
      className="toaster group"
      position="top-center"
      richColors
      closeButton
      duration={3000}
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-card group-[.toaster]:text-card-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg group-[.toaster]:rounded-xl font-sans text-sm",
          description: "group-[.toast]:text-muted-foreground",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
          error: "group-[.toaster]:!bg-destructive/15 group-[.toaster]:!border-destructive/30 group-[.toaster]:!text-destructive",
          success: "group-[.toaster]:!bg-emerald-500/15 group-[.toaster]:!border-emerald-500/30 group-[.toaster]:!text-emerald-400",
          info: "group-[.toaster]:!bg-blue-500/15 group-[.toaster]:!border-blue-500/30 group-[.toaster]:!text-blue-400",
        },
      }}
      {...props}
    />
  )
}
