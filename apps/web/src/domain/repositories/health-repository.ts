import type { HealthResponse } from '@/domain/entities/health'

export interface HealthRepository {
  getHealth(): Promise<HealthResponse>
}
