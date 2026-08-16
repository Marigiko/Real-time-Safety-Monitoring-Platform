import { httpClient } from './http-client'
import { Alert, type Severity } from '@/domain/entities/alert'
import type { AlertRepository } from '@/domain/repositories/alert-repository'

export class AlertsApiAdapter implements AlertRepository {
  async findAll(limit = 100, severity?: Severity): Promise<Alert[]> {
    const params = new URLSearchParams({ limit: String(limit) })
    if (severity) params.set('severity', severity)
    const data = await httpClient<Record<string, unknown>[]>(`/alerts?${params}`)
    return data.map(item => Alert.fromAPIResponse(item))
  }

  async findUnacknowledged(): Promise<Alert[]> {
    const data = await httpClient<Record<string, unknown>[]>('/alerts/unacknowledged')
    return data.map(item => Alert.fromAPIResponse(item))
  }

  async acknowledge(id: string): Promise<void> {
    await httpClient<Record<string, unknown>>(`/alerts/${encodeURIComponent(id)}/acknowledge`, {
      method: 'POST',
    })
  }

  async resolve(id: string): Promise<void> {
    await httpClient<Record<string, unknown>>(`/alerts/${encodeURIComponent(id)}/resolve`, {
      method: 'POST',
    })
  }

  async escalate(id: string): Promise<void> {
    await httpClient<Record<string, unknown>>(`/alerts/${encodeURIComponent(id)}/escalate`, {
      method: 'POST',
    })
  }
}

export const alertsApi = new AlertsApiAdapter()
