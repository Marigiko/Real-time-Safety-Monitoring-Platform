import { httpClientText } from './http-client'

export const metricsApi = {
  async getRawMetrics(): Promise<string> {
    return httpClientText('/metrics')
  },
}

export async function getMetrics(): Promise<string> {
  return metricsApi.getRawMetrics()
}
