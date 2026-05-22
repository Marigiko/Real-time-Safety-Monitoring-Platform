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

  const fetchData = useCallback(async () => {
    if (!enabled) return

    // Cancel any in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    const controller = new AbortController()
    abortControllerRef.current = controller

    try {
      setError(null)
      const result = await fetchFn(controller.signal)
      if (mountedRef.current && !controller.signal.aborted) {
        setData(result)
        setLoading(false)
      }
    } catch (err) {
      if (mountedRef.current && !controller.signal.aborted) {
        // If it's an abort error, don't update state
        if (err instanceof DOMException && err.name === 'AbortError') return

        const message = err instanceof Error ? err.message : 'Unknown error'
        setError(message)
        setLoading(false)
      }
    }
  }, [fetchFn, enabled])

  // Retry logic with exponential backoff
  const retry = useCallback(async () => {
    setLoading(true)
    let lastError: Error | null = null

    for (let attempt = 0; attempt <= retries; attempt++) {
      if (!mountedRef.current) return

      const controller = new AbortController()
      abortControllerRef.current = controller

      try {
        const result = await fetchFn(controller.signal)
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
  }, [fetchFn, retries, retryDelayMs])

  useEffect(() => {
    mountedRef.current = true
    fetchData()

    return () => {
      mountedRef.current = false
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [fetchData])

  // Polling interval
  useEffect(() => {
    if (!enabled || intervalMs <= 0) return

    const timer = setInterval(() => {
      if (mountedRef.current) {
        fetchData()
      }
    }, intervalMs)

    return () => clearInterval(timer)
  }, [fetchData, intervalMs, enabled])

  return { data, loading, error, refetch: retry }
}
