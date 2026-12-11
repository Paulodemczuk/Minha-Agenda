"use client"

import { useEffect, useRef } from "react"
import { getTodayLocalDateString } from "./tasks"

type ResumeInfo = { today: string; previousToday: string; dayChanged: boolean }

export function useAppResume(onResume: (info: ResumeInfo) => void) {
  const callback = useRef(onResume)
  callback.current = onResume
  useEffect(() => {
    let previousToday = getTodayLocalDateString()
    let lastRefresh = Date.now()
    function check(returning: boolean) {
      if (document.visibilityState === "hidden") return
      const today = getTodayLocalDateString()
      const dayChanged = today !== previousToday
      if (!dayChanged && (!returning || Date.now() - lastRefresh < 30_000)) return
      const previous = previousToday
      previousToday = today
      lastRefresh = Date.now()
      callback.current({ today, previousToday: previous, dayChanged })
    }
    const resume = () => check(true)
    document.addEventListener("visibilitychange", resume)
    window.addEventListener("focus", resume)
    window.addEventListener("pageshow", resume)
    const timer = setInterval(() => check(false), 60_000)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", resume)
      window.removeEventListener("focus", resume)
      window.removeEventListener("pageshow", resume)
    }
  }, [])
}
