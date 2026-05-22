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

export function getPipelineNodes(): PipelineNodeInfo[] {
  return [
    { id: 'mqtt', name: 'MQTT Broker', type: 'broker', status: 'healthy', throughput: 120 },
    { id: 'ingestion', name: 'Ingestion Service', type: 'service', status: 'healthy', throughput: 118, latency: 12 },
    { id: 'kafka', name: 'Kafka', type: 'broker', status: 'healthy', throughput: 115 },
    { id: 'processing', name: 'Processing Service', type: 'service', status: 'healthy', throughput: 110, latency: 45 },
    { id: 'rabbitmq', name: 'RabbitMQ', type: 'broker', status: 'healthy', throughput: 8 },
    { id: 'alerts', name: 'Alert Service', type: 'service', status: 'healthy', throughput: 8, latency: 5 },
  ]
}

export function getPipelineEdges(): PipelineEdgeInfo[] {
  return [
    { from: 'mqtt', to: 'ingestion', label: 'MQTT', throughput: 120 },
    { from: 'ingestion', to: 'kafka', label: 'telemetry.raw', throughput: 118 },
    { from: 'kafka', to: 'processing', label: 'consumer', throughput: 115 },
    { from: 'processing', to: 'rabbitmq', label: 'alerts', throughput: 8 },
    { from: 'rabbitmq', to: 'alerts', label: 'consumer', throughput: 8 },
  ]
}
