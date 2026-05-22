import type { TelemetryReading } from '@/domain/entities/telemetry'

export interface TelemetryRepository {
  findAll(limit?: number): Promise<TelemetryReading[]>
  findByDeviceId(deviceId: string, limit?: number): Promise<TelemetryReading[]>
  findById(id: string): Promise<TelemetryReading | null>
}
