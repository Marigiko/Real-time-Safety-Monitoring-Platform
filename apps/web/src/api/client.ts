import type { TelemetryReading, Alert, HealthResponse, InfraService, PipelineNode, PipelineEdge, Severity } from '@/types'

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.message || `Request failed: ${response.status} ${response.statusText}`)
  }

  return response.json()
}

export async function getHealth(): Promise<HealthResponse> {
  return request<HealthResponse>('/health')
}

export async function getTelemetry(limit = 100, deviceId?: string): Promise<TelemetryReading[]> {
  const params = new URLSearchParams({ limit: String(limit) })
  if (deviceId) params.set('deviceId', deviceId)
  return request<TelemetryReading[]>(`/telemetry?${params}`)
}

export async function getTelemetryById(id: string): Promise<TelemetryReading> {
  return request<TelemetryReading>(`/telemetry?id=${id}`)
}

export async function getAlerts(limit = 100, severity?: Severity): Promise<Alert[]> {
  const params = new URLSearchParams({ limit: String(limit) })
  if (severity) params.set('severity', severity)
  return request<Alert[]>(`/alerts?${params}`)
}

export async function getUnacknowledgedAlerts(): Promise<Alert[]> {
  return request<Alert[]>('/alerts/unacknowledged')
}

export async function acknowledgeAlert(id: string): Promise<{ success: boolean }> {
  return request<{ success: boolean }>(`/alerts/${id}/acknowledge`, { method: 'POST' })
}

export async function getMetrics(): Promise<string> {
  const response = await fetch(`${API_BASE}/metrics`)
  if (!response.ok) throw new Error(`Metrics request failed: ${response.status}`)
  return response.text()
}

export function getInfraServices(): InfraService[] {
  return [
    { name: 'Kafka', type: 'kafka', port: 9092, status: 'healthy' },
    { name: 'Zookeeper', type: 'zookeeper', port: 2181, status: 'healthy' },
    { name: 'RabbitMQ', type: 'rabbitmq', port: 5672, status: 'healthy' },
    { name: 'PostgreSQL', type: 'postgres', port: 5432, status: 'healthy' },
    { name: 'MQTT Broker', type: 'mqtt', port: 1883, status: 'healthy' },
  ]
}

export function getPipelineNodes(): PipelineNode[] {
  return [
    { id: 'mqtt', name: 'MQTT Broker', type: 'broker', status: 'healthy', throughput: 120 },
    { id: 'ingestion', name: 'Ingestion Service', type: 'service', status: 'healthy', throughput: 118, latency: 12 },
    { id: 'kafka', name: 'Kafka', type: 'broker', status: 'healthy', throughput: 115 },
    { id: 'processing', name: 'Processing Service', type: 'service', status: 'healthy', throughput: 110, latency: 45 },
    { id: 'rabbitmq', name: 'RabbitMQ', type: 'broker', status: 'healthy', throughput: 8 },
    { id: 'alerts', name: 'Alert Service', type: 'service', status: 'healthy', throughput: 8, latency: 5 },
  ]
}

export function getPipelineEdges(): PipelineEdge[] {
  return [
    { from: 'mqtt', to: 'ingestion', label: 'MQTT', throughput: 120 },
    { from: 'ingestion', to: 'kafka', label: 'telemetry.raw', throughput: 118 },
    { from: 'kafka', to: 'processing', label: 'consumer', throughput: 115 },
    { from: 'processing', to: 'rabbitmq', label: 'alerts', throughput: 8 },
    { from: 'rabbitmq', to: 'alerts', label: 'consumer', throughput: 8 },
  ]
}
