import { usePolling } from './use-polling'
import { telemetryApi } from '@/infrastructure/api/telemetry-api'
import type { TelemetryReading } from '@/domain/entities/telemetry'

interface UseTelemetryOptions {
  limit?: number
  deviceId?: string
  intervalMs?: number
  enabled?: boolean
}

export function useTelemetry(options?: UseTelemetryOptions) {
  const { limit = 100, deviceId, intervalMs = 5000, enabled = true } = options || {}

  return usePolling<TelemetryReading[]>({
    fetchFn: async (_signal) => {
      if (deviceId) {
        return telemetryApi.findByDeviceId(deviceId, limit)
      }
      return telemetryApi.findAll(limit)
    },
    intervalMs,
    enabled,
    retries: 2,
  })
}
