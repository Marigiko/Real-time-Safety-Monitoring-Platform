import { useMemo, useState } from 'react'
import { useHealth } from '@/application/hooks/use-health'
import { pipelineNodesMock, pipelineEdgesMock } from '@/infrastructure/mocks/infra-services'
import PageHeader from '@/presentation/components/ui/page-header'
import { PageErrorBoundary } from '@/presentation/error-boundaries/page-error-boundary'

const NODE_POSITIONS: Record<string, { x: number; y: number }> = {
  mqtt: { x: 80, y: 200 },
  ingestion: { x: 240, y: 200 },
  kafka: { x: 420, y: 200 },
  processing: { x: 600, y: 200 },
  rabbitmq: { x: 780, y: 200 },
  alerts: { x: 960, y: 200 },
}

export default function TopologyPage() {
  const [hoveredNode, setHoveredNode] = useState<string | null>(null)
  const { data: health } = useHealth()

  const nodes = useMemo(() => pipelineNodesMock, [])
  const edges = useMemo(() => pipelineEdgesMock, [])

  const dbHealthy = health?.checks?.find(c => c.service === 'database')?.status === 'healthy'

  const getNodeStatus = (id: string) => {
    if (id === 'processing' && !dbHealthy) return 'unhealthy'
    const node = nodes.find(n => n.id === id)
    return node?.status || 'unknown'
  }

  const statusColors: Record<string, { bg: string; border: string; text: string; glow: string }> = {
    healthy: { bg: '#10B981', border: '#10B981', text: '#10B981', glow: 'rgba(16, 185, 129, 0.3)' },
    unhealthy: { bg: '#EF4444', border: '#EF4444', text: '#EF4444', glow: 'rgba(239, 68, 68, 0.3)' },
    degraded: { bg: '#F59E0B', border: '#F59E0B', text: '#F59E0B', glow: 'rgba(245, 158, 11, 0.3)' },
    unknown: { bg: '#6B7280', border: '#6B7280', text: '#6B7280', glow: 'rgba(107, 114, 128, 0.3)' },
  }

  return (
    <PageErrorBoundary>
      <div>
        <PageHeader
          title="Pipeline Topology"
          description="Event flow visualization: MQTT → Ingestion → Kafka → Processing → RabbitMQ → Alerts"
        />

        <div className="card overflow-hidden">
          <svg viewBox="0 0 1080 400" className="w-full" style={{ minHeight: '400px' }}>
            <defs>
              <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="10" refY="3.5" orient="auto">
                <polygon points="0 0, 10 3.5, 0 7" fill="#4B5563" />
              </marker>
              <filter id="glow">
                <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                <feMerge>
                  <feMergeNode in="coloredBlur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {edges.map((edge, i) => {
              const from = NODE_POSITIONS[edge.from]
              const to = NODE_POSITIONS[edge.to]
              const status = getNodeStatus(edge.to)
              const colors = statusColors[status]

              return (
                <g key={i}>
                  <line
                    x1={from.x + 60} y1={from.y}
                    x2={to.x - 60} y2={to.y}
                    stroke={colors.border}
                    strokeWidth="2"
                    strokeDasharray="6 4"
                    markerEnd="url(#arrowhead)"
                    opacity="0.6"
                  />
                  <line
                    x1={from.x + 60} y1={from.y}
                    x2={to.x - 60} y2={to.y}
                    stroke={colors.border}
                    strokeWidth="2"
                    opacity="0"
                  >
                    <animate attributeName="stroke-dashoffset" from="20" to="0" dur="1s" repeatCount="indefinite" />
                  </line>
                  <text
                    x={(from.x + to.x) / 2}
                    y={(from.y + to.y) / 2 - 12}
                    textAnchor="middle"
                    fill="#9CA3AF"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {edge.label}
                  </text>
                  {edge.throughput && (
                    <text
                      x={(from.x + to.x) / 2}
                      y={(from.y + to.y) / 2 + 4}
                      textAnchor="middle"
                      fill={colors.text}
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {edge.throughput} msg/s
                    </text>
                  )}
                </g>
              )
            })}

            {nodes.map((node) => {
              const pos = NODE_POSITIONS[node.id]
              const status = getNodeStatus(node.id)
              const colors = statusColors[status]
              const isHovered = hoveredNode === node.id

              return (
                <g
                  key={node.id}
                  transform={`translate(${pos.x}, ${pos.y})`}
                  onMouseEnter={() => setHoveredNode(node.id)}
                  onMouseLeave={() => setHoveredNode(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x="-55" y="-30" width="110" height="60" rx="8"
                    fill="#1F2937"
                    stroke={isHovered ? colors.border : '#374151'}
                    strokeWidth={isHovered ? 2 : 1}
                    filter={isHovered ? 'url(#glow)' : undefined}
                  />
                  <circle cx="-35" cy="0" r="4" fill={colors.bg} />
                  <text
                    x="-20" y="-4"
                    fill="#F9FAFB"
                    fontSize="11"
                    fontWeight="500"
                    fontFamily="Inter, sans-serif"
                  >
                    {node.name}
                  </text>
                  {node.throughput && (
                    <text
                      x="-20" y="12"
                      fill="#9CA3AF"
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {node.throughput} msg/s
                    </text>
                  )}
                  {node.latency && (
                    <text
                      x="40" y="12"
                      fill="#9CA3AF"
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                      textAnchor="end"
                    >
                      {node.latency}ms
                    </text>
                  )}
                </g>
              )
            })}
          </svg>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {nodes.map((node) => {
            const status = getNodeStatus(node.id)
            const colors = statusColors[status]
            return (
              <div key={node.id} className="card p-4">
                <div className="flex items-center gap-2">
                  <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors.bg }} />
                  <span className="text-sm font-medium">{node.name}</span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs font-mono">
                  <div>
                    <span className="text-text-secondary">Type: </span>
                    <span className="text-text-primary">{node.type}</span>
                  </div>
                  <div>
                    <span className="text-text-secondary">Status: </span>
                    <span style={{ color: colors.text }}>{status}</span>
                  </div>
                  {node.throughput && (
                    <div>
                      <span className="text-text-secondary">Throughput: </span>
                      <span className="text-text-primary">{node.throughput} msg/s</span>
                    </div>
                  )}
                  {node.latency && (
                    <div>
                      <span className="text-text-secondary">Latency: </span>
                      <span className="text-text-primary">{node.latency}ms</span>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </PageErrorBoundary>
  )
}
