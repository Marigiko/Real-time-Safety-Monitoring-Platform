import { httpClient } from './http-client'
import { HealthResponse } from '@/domain/entities/health'
import type { HealthRepository } from '@/domain/repositories/health-repository'

export class HealthApiAdapter implements HealthRepository {
  async getHealth(): Promise<HealthResponse> {
    const data = await httpClient<Record<string, unknown>>('/health')
    return HealthResponse.fromAPIResponse(data)
  }
}

export const healthApi = new HealthApiAdapter()
