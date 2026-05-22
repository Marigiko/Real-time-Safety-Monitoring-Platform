import { httpClient } from './http-client'
import { TelemetryReading } from '@/domain/entities/telemetry'
import type { TelemetryRepository } from '@/domain/repositories/telemetry-repository'

export class TelemetryApiAdapter implements TelemetryRepository {
  async findAll(limit = 100): Promise<TelemetryReading[]> {
    const data = await httpClient<Record<string, unknown>[]>(`/telemetry?limit=${limit}`)
    return data.map(item => TelemetryReading.fromAPIResponse(item))
  }

  async findByDeviceId(deviceId: string, limit = 100): Promise<TelemetryReading[]> {
    const data = await httpClient<Record<string, unknown>[]>(
      `/telemetry?limit=${limit}&deviceId=${encodeURIComponent(deviceId)}`,
    )
    return data.map(item => TelemetryReading.fromAPIResponse(item))
  }

  async findById(id: string): Promise<TelemetryReading | null> {
    try {
      const data = await httpClient<Record<string, unknown>>(`/telemetry?id=${encodeURIComponent(id)}`)
      return TelemetryReading.fromAPIResponse(data)
    } catch {
      return null
    }
  }
}

export const telemetryApi = new TelemetryApiAdapter()
