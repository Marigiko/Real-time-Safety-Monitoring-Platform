import { describe, it, expect, vi, beforeEach } from 'vitest'
import { httpClient, httpClientText } from '../http-client'

const mockFetch = vi.fn()

function createMockResponse(overrides: Partial<Response> = {}): Response {
  return {
    ok: true,
    status: 200,
    statusText: 'OK',
    json: () => Promise.resolve({}),
    text: () => Promise.resolve(''),
    ...overrides,
  } as unknown as Response
}

beforeEach(() => {
  mockFetch.mockReset()
  global.fetch = mockFetch
})

describe('httpClient', () => {
  it('makes GET request with correct headers', async () => {
    mockFetch.mockResolvedValue(createMockResponse({
      json: () => Promise.resolve({ id: '1' }),
    }))

    const result = await httpClient('/test')

    expect(mockFetch).toHaveBeenCalledWith('/api/test', expect.objectContaining({
      method: 'GET',
      headers: expect.objectContaining({
        'Content-Type': 'application/json',
      }),
    }))
    expect(result).toEqual({ id: '1' })
  })

  it('throws HttpError on non-ok response', async () => {
    mockFetch.mockResolvedValue(createMockResponse({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
      json: () => Promise.resolve({ message: 'Server error' }),
    }))

    await expect(httpClient('/test')).rejects.toThrow('Server error')
  })

  it('supports custom method', async () => {
    mockFetch.mockResolvedValue(createMockResponse({
      json: () => Promise.resolve({}),
    }))

    await httpClient('/test', { method: 'POST', body: { key: 'value' } })

    expect(mockFetch).toHaveBeenCalledWith('/api/test', expect.objectContaining({
      method: 'POST',
    }))
  })

  it('supports AbortSignal', async () => {
    const controller = new AbortController()
    mockFetch.mockResolvedValue(createMockResponse({
      json: () => Promise.resolve({}),
    }))

    await httpClient('/test', { signal: controller.signal })

    expect(mockFetch).toHaveBeenCalledWith('/api/test', expect.objectContaining({
      signal: controller.signal,
    }))
  })

  it('retries on failure', async () => {
    mockFetch
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValue(createMockResponse({
        json: () => Promise.resolve({ id: '1' }),
      }))

    const result = await httpClient('/test', { retries: 1, retryDelayMs: 10 })

    expect(mockFetch).toHaveBeenCalledTimes(2)
    expect(result).toEqual({ id: '1' })
  })
})

describe('httpClientText', () => {
  it('fetches text response', async () => {
    mockFetch.mockResolvedValue(createMockResponse({
      text: () => Promise.resolve('# HELP test_metric A test metric'),
    }))

    const result = await httpClientText('/metrics')

    expect(result).toBe('# HELP test_metric A test metric')
  })

  it('throws on non-ok response', async () => {
    mockFetch.mockResolvedValue(createMockResponse({
      ok: false,
      status: 404,
      statusText: 'Not Found',
    }))

    await expect(httpClientText('/metrics')).rejects.toThrow('Request failed: 404 Not Found')
  })
})
