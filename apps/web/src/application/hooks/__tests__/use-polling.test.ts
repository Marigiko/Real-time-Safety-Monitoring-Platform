import { describe, it, expect, vi } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { usePolling } from '../use-polling'

describe('usePolling', () => {
  it('fetches data on mount', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ data: 'test' })
    const { result } = renderHook(() => usePolling({ fetchFn, intervalMs: 100000 }))

    await waitFor(() => expect(result.current.data).toEqual({ data: 'test' }), { timeout: 3000 })

    expect(fetchFn).toHaveBeenCalledTimes(1)
    expect(result.current.loading).toBe(false)
    expect(result.current.error).toBeNull()
  })

  it('handles errors gracefully', async () => {
    const fetchFn = vi.fn().mockRejectedValue(new Error('Network error'))
    const { result } = renderHook(() => usePolling({ fetchFn, intervalMs: 100000, retries: 0 }))

    await waitFor(() => expect(result.current.error).toBe('Network error'), { timeout: 3000 })

    expect(result.current.loading).toBe(false)
    expect(result.current.data).toBeNull()
  })

  it('provides refetch function', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ data: 'test' })
    const { result } = renderHook(() => usePolling({ fetchFn, intervalMs: 100000 }))

    await waitFor(() => expect(result.current.data).toEqual({ data: 'test' }), { timeout: 3000 })
    expect(fetchFn).toHaveBeenCalledTimes(1)

    await act(async () => {
      result.current.refetch()
    })

    await waitFor(() => expect(fetchFn).toHaveBeenCalledTimes(2), { timeout: 3000 })
  })
})
