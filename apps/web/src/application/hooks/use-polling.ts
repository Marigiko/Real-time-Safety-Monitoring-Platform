import { useState, useEffect, useCallback, useRef } from 'react'

interface UsePollingOptions<T> {
  fetchFn: (signal: AbortSignal) => Promise<T>
  intervalMs?: number
  enabled?: boolean
  retries?: number
  retryDelayMs?: number
}

export function usePolling<T>({
  fetchFn,
  intervalMs = 5000,
  enabled = true,
  retries = 2,
  retryDelayMs = 1000,
}: UsePollingOptions<T>) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)
  const mountedRef = useRef(true)
  const fetchFnRef = useRef(fetchFn)

  useEffect(() => {
    fetchFnRef.current = fetchFn
  })

  const executeFetch = useCallback(async () => {
    if (!enabled) return

    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    const controller = new AbortController()
    abortControllerRef.current = controller

    try {
      setError(null)
      const result = await fetchFnRef.current(controller.signal)
      if (mountedRef.current && !controller.signal.aborted) {
        setData(result)
        setLoading(false)
      }
    } catch (err) {
      if (mountedRef.current && !controller.signal.aborted) {
        if (err instanceof DOMException && err.name === 'AbortError') return

        const message = err instanceof Error ? err.message : 'Unknown error'
        setError(message)
        setLoading(false)
      }
    }
  }, [enabled])

  const retry = useCallback(async () => {
    setLoading(true)
    let lastError: Error | null = null

    for (let attempt = 0; attempt <= retries; attempt++) {
      if (!mountedRef.current) return

      const controller = new AbortController()
      abortControllerRef.current = controller

      try {
        const result = await fetchFnRef.current(controller.signal)
        if (mountedRef.current && !controller.signal.aborted) {
          setData(result)
          setError(null)
          setLoading(false)
          return
        }
        return
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err))
        if (lastError.name === 'AbortError') return

        if (attempt < retries) {
          const delay = retryDelayMs * Math.pow(2, attempt)
          await new Promise(resolve => setTimeout(resolve, delay))
        }
      }
    }

    if (mountedRef.current) {
      setError(lastError?.message || 'Request failed after retries')
      setLoading(false)
    }
  }, [retries, retryDelayMs])

  useEffect(() => {
    mountedRef.current = true
    executeFetch()

    return () => {
      mountedRef.current = false
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [executeFetch])

  useEffect(() => {
    if (!enabled || intervalMs <= 0) return

    const timer = setInterval(() => {
      executeFetch()
    }, intervalMs)

    return () => clearInterval(timer)
  }, [executeFetch, intervalMs, enabled])

  return { data, loading, error, refetch: retry }
}
