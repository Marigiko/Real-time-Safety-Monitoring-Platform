const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'

export interface HttpClientOptions {
  signal?: AbortSignal
  retries?: number
  retryDelayMs?: number
}

export class HttpError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly statusText: string,
    public readonly response: Record<string, unknown> | null,
  ) {
    super(message)
    this.name = 'HttpError'
  }
}

async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export async function httpClient<T>(
  path: string,
  options?: HttpClientOptions & { method?: string; body?: unknown },
): Promise<T> {
  const { signal, retries = 0, retryDelayMs = 1000, method = 'GET', body } = options || {}

  let lastError: Error | null = null

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(`${API_BASE}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        signal,
        ...(body ? { body: JSON.stringify(body) } : {}),
      })

      if (!response.ok) {
        const errorBody = await response.json().catch(() => null)
        throw new HttpError(
          errorBody?.message || `Request failed: ${response.status} ${response.statusText}`,
          response.status,
          response.statusText,
          errorBody,
        )
      }

      return response.json() as Promise<T>
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err))

      if (lastError.name === 'AbortError') {
        throw lastError
      }

      if (attempt < retries) {
        const delay = retryDelayMs * Math.pow(2, attempt)
        await sleep(delay)
      }
    }
  }

  throw lastError || new Error('Request failed after retries')
}

export async function httpClientText(
  path: string,
  options?: HttpClientOptions,
): Promise<string> {
  const { signal, retries = 0, retryDelayMs = 1000 } = options || {}

  let lastError: Error | null = null

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(`${API_BASE}${path}`, { signal })

      if (!response.ok) {
        throw new HttpError(
          `Request failed: ${response.status} ${response.statusText}`,
          response.status,
          response.statusText,
          null,
        )
      }

      return response.text()
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err))

      if (lastError.name === 'AbortError') {
        throw lastError
      }

      if (attempt < retries) {
        const delay = retryDelayMs * Math.pow(2, attempt)
        await sleep(delay)
      }
    }
  }

  throw lastError || new Error('Request failed after retries')
}
