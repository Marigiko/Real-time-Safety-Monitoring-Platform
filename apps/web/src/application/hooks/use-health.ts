import { usePolling } from './use-polling'
import { healthApi } from '@/infrastructure/api/health-api'
import type { HealthResponse } from '@/domain/entities/health'

export function useHealth(intervalMs = 10000, enabled = true) {
  return usePolling<HealthResponse>({
    fetchFn: async (_signal) => healthApi.getHealth(),
    intervalMs,
    enabled,
    retries: 1,
  })
}
