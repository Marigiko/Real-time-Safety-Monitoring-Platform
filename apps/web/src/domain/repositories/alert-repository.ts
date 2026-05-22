import type { Alert, Severity } from '@/domain/entities/alert'

export interface AlertRepository {
  findAll(limit?: number, severity?: Severity): Promise<Alert[]>
  findUnacknowledged(): Promise<Alert[]>
  acknowledge(id: string): Promise<void>
}
