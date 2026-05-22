export interface InfraServiceInfo {
  name: string
  status: 'healthy' | 'unhealthy' | 'degraded' | 'unknown'
  type: 'kafka' | 'rabbitmq' | 'postgres' | 'mqtt' | 'zookeeper'
  port: number
  latency?: number
  uptime?: string
  cpu?: number
  memory?: number
}

export interface PipelineNodeInfo {
  id: string
  name: string
  type: string
  status: 'healthy' | 'unhealthy' | 'degraded'
  throughput?: number
  latency?: number
}

export interface PipelineEdgeInfo {
  from: string
  to: string
  label: string
  throughput?: number
}

export const infraServicesMock: InfraServiceInfo[] = [
  { name: 'Kafka', type: 'kafka', port: 9092, status: 'healthy' },
  { name: 'Zookeeper', type: 'zookeeper', port: 2181, status: 'healthy' },
  { name: 'RabbitMQ', type: 'rabbitmq', port: 5672, status: 'healthy' },
  { name: 'PostgreSQL', type: 'postgres', port: 5432, status: 'healthy' },
  { name: 'MQTT Broker', type: 'mqtt', port: 1883, status: 'healthy' },
]

export const pipelineNodesMock: PipelineNodeInfo[] = [
  { id: 'mqtt', name: 'MQTT', type: 'broker', status: 'healthy', throughput: 850, latency: 2 },
  { id: 'ingestion', name: 'Ingestion', type: 'service', status: 'healthy', throughput: 850, latency: 4 },
  { id: 'kafka', name: 'Kafka', type: 'stream', status: 'healthy', throughput: 820, latency: 3 },
  { id: 'processing', name: 'Processing', type: 'service', status: 'healthy', throughput: 820, latency: 8 },
  { id: 'rabbitmq', name: 'RabbitMQ', type: 'queue', status: 'healthy', throughput: 45, latency: 2 },
  { id: 'alerts', name: 'Alerts', type: 'service', status: 'healthy', throughput: 45, latency: 5 },
]

export const pipelineEdgesMock: PipelineEdgeInfo[] = [
  { from: 'mqtt', to: 'ingestion', label: 'telemetry.raw', throughput: 850 },
  { from: 'ingestion', to: 'kafka', label: 'telemetry.ingested', throughput: 850 },
  { from: 'kafka', to: 'processing', label: 'telemetry.processed', throughput: 820 },
  { from: 'processing', to: 'rabbitmq', label: 'alerts.triggered', throughput: 45 },
  { from: 'rabbitmq', to: 'alerts', label: 'notifications', throughput: 45 },
]

export function getInfraServices(): InfraServiceInfo[] {
  return infraServicesMock
}

export function getPipelineNodes(): PipelineNodeInfo[] {
  return pipelineNodesMock
}

export function getPipelineEdges(): PipelineEdgeInfo[] {
  return pipelineEdgesMock
}
