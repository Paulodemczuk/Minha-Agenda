import * as React from "react"

const memoryCache = new Map<string, { data: any; timestamp: number }>()

const CACHE_PREFIX = "minha_agenda_cache_"
const DEFAULT_TTL_MS = 5 * 60 * 1000 // 5 minutos

const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function notifyListeners() {
  listeners.forEach((l) => l())
}

export function getCachedData<T>(key: string): T | null {
  // 1. Tentar Memória (Instantâneo - 0ms)
  const mem = memoryCache.get(key)
  if (mem) {
    return mem.data as T
  }

  // 2. Tentar LocalStorage (Persistência entre aberturas do app)
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(CACHE_PREFIX + key)
      if (raw) {
        const parsed = JSON.parse(raw)
        memoryCache.set(key, { data: parsed.data, timestamp: parsed.timestamp })
        return parsed.data as T
      }
    } catch {
      // Ignorar erros de leitura de quota/json
    }
  }

  return null
}

export function setCachedData<T>(key: string, data: T): void {
  const record = { data, timestamp: Date.now() }
  memoryCache.set(key, record)

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(record))
    } catch {
      // Ignorar falhas de armazenamento de cuotas
    }
  }
  notifyListeners()
}

export function useCacheStore<T>(key: string, fallback: T): T {
  const getSnapshot = React.useCallback(() => {
    const cached = getCachedData<T>(key)
    return cached !== null ? cached : fallback
  }, [key, fallback])

  const getServerSnapshot = React.useCallback(() => fallback, [fallback])

  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

export function clearCache(keyPrefix?: string): void {
  if (!keyPrefix) {
    memoryCache.clear()
    if (typeof window !== "undefined") {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith(CACHE_PREFIX)) {
          localStorage.removeItem(k)
        }
      })
    }
    return
  }

  for (const k of memoryCache.keys()) {
    if (k.includes(keyPrefix)) {
      memoryCache.delete(k)
    }
  }

  if (typeof window !== "undefined") {
    Object.keys(localStorage).forEach((k) => {
      if (k.startsWith(CACHE_PREFIX) && k.includes(keyPrefix)) {
        localStorage.removeItem(k)
      }
    })
  }
}

/**
 * Executa uma requisição com suporte a Cache Persistente (Stale-While-Revalidate).
 */
export async function fetchWithCache<T>(
  url: string,
  options?: RequestInit,
  onStaleData?: (cachedData: T) => void
): Promise<T> {
  const cacheKey = url

  // Se houver dados em cache, notifica a UI imediatamente
  const cached = getCachedData<T>(cacheKey)
  if (cached && onStaleData) {
    onStaleData(cached)
  }

  const res = await fetch(url, options)
  if (!res.ok) {
    throw new Error(`HTTP Error ${res.status}: ${res.statusText}`)
  }

  const data: T = await res.json()
  setCachedData(cacheKey, data)
  return data
}
