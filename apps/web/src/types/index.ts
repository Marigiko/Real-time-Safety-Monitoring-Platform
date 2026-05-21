export type Severity = 'CRITICAL' | 'WARNING' | 'INFO'

export interface TelemetryReading {
  id: string
  deviceId: string
  timestamp: string
  temperature: number
  voltage: number
  pressure: number
  humidity: number
  rawData: Record<string, unknown>
}

export interface Alert {
  id: string
  deviceId: string
  severity: Severity
  message: string
  timestamp: string
  acknowledged: boolean
  metadata: Record<string, unknown>
}

export interface HealthStatus {
  status: 'healthy' | 'unhealthy' | 'degraded'
  service: string
  timestamp: string
  details?: Record<string, unknown>
}

export interface HealthResponse {
  status: string
  checks: HealthStatus[]
  timestamp: string
}

export interface MetricValue {
  name: string
  value: number
  timestamp: string
}

export interface InfraService {
  name: string
  status: 'healthy' | 'unhealthy' | 'degraded' | 'unknown'
  type: 'kafka' | 'rabbitmq' | 'postgres' | 'mqtt' | 'zookeeper'
  port: number
  latency?: number
  uptime?: string
  cpu?: number
  memory?: number
}

export interface PipelineNode {
  id: string
  name: string
  type: string
  status: 'healthy' | 'unhealthy' | 'degraded'
  throughput?: number
  latency?: number
}

export interface PipelineEdge {
  from: string
  to: string
  label: string
  throughput?: number
}
