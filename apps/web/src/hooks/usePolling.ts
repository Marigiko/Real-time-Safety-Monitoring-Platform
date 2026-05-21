import { useState, useEffect, useCallback, useRef } from 'react'

interface UsePollingOptions<T> {
  fetchFn: () => Promise<T>
  intervalMs?: number
  enabled?: boolean
}

export function usePolling<T>({ fetchFn, intervalMs = 5000, enabled = true }: UsePollingOptions<T>) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const mountedRef = useRef(true)

  const fetchData = useCallback(async () => {
    if (!enabled) return
    try {
      setError(null)
      const result = await fetchFn()
      if (mountedRef.current) {
        setData(result)
        setLoading(false)
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(err instanceof Error ? err.message : 'Unknown error')
        setLoading(false)
      }
    }
  }, [fetchFn, enabled])

  useEffect(() => {
    mountedRef.current = true
    fetchData()

    if (enabled && intervalMs > 0) {
      const timer = setInterval(fetchData, intervalMs)
      return () => clearInterval(timer)
    }
  }, [fetchData, intervalMs, enabled])

  useEffect(() => {
    return () => { mountedRef.current = false }
  }, [])

  return { data, loading, error, refetch: fetchData }
}
