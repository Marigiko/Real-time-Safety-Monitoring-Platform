import { describe, it, expect, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { usePolling } from '@/hooks/usePolling'

describe('usePolling', () => {
  it('fetches data on mount', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ data: 'test' })
    const { result } = renderHook(() => usePolling({ fetchFn, intervalMs: 0 }))

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 50))
    })

    expect(fetchFn).toHaveBeenCalled()
    expect(result.current.data).toEqual({ data: 'test' })
  })

  it('handles errors', async () => {
    const fetchFn = vi.fn().mockRejectedValue(new Error('Network error'))
    const { result } = renderHook(() => usePolling({ fetchFn, intervalMs: 0 }))

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 50))
    })

    expect(result.current.error).toBe('Network error')
    expect(result.current.data).toBeNull()
  })

  it('provides refetch function', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ data: 'test' })
    const { result } = renderHook(() => usePolling({ fetchFn, intervalMs: 0 }))

    expect(typeof result.current.refetch).toBe('function')
  })
})
