import { usePolling } from './use-polling'
import { alertsApi } from '@/infrastructure/api/alerts-api'
import type { Alert, Severity } from '@/domain/entities/alert'

interface UseAlertsOptions {
  limit?: number
  severity?: Severity
  intervalMs?: number
  enabled?: boolean
}

export function useAlerts(options?: UseAlertsOptions) {
  const { limit = 100, severity, intervalMs = 5000, enabled = true } = options || {}

  return usePolling<Alert[]>({
    fetchFn: async (_signal) => alertsApi.findAll(limit, severity),
    intervalMs,
    enabled,
    retries: 2,
  })
}

export function useUnacknowledgedAlerts(intervalMs = 5000, enabled = true) {
  return usePolling<Alert[]>({
    fetchFn: async (_signal) => alertsApi.findUnacknowledged(),
    intervalMs,
    enabled,
    retries: 2,
  })
}

export async function acknowledgeAlert(id: string): Promise<void> {
  await alertsApi.acknowledge(id)
}
