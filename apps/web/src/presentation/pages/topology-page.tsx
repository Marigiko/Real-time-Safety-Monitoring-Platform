import { useCallback, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Activity,
  Cpu,
  Database,
  Radio,
  Server,
  Wifi,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Info,
  ArrowRight,
  X,
  Grip,
} from 'lucide-react'
import { useHealth } from '@/application/hooks/use-health'
import { useOnlineStatus } from '@/application/hooks/use-online-status'
import PageHeader from '@/presentation/components/ui/page-header'
import StatusBadge from '@/presentation/components/ui/status-badge'
import { PageErrorBoundary } from '@/presentation/error-boundaries/page-error-boundary'
import { toast } from 'sonner'

// --- Types ---------------------------------------------------------------------------

interface NodePosition {
  x: number
  y: number
}

interface TopologyNode {
  id: string
  name: string
  type: string
  status: 'healthy' | 'unhealthy' | 'degraded'
  throughput?: number
  latency?: number
  description: string
  icon: React.ComponentType<{ className?: string }>
  metrics: { label: string; value: string }[]
}

interface TopologyEdge {
  from: string
  to: string
  label: string
  throughput?: number
}

// --- Constants -----------------------------------------------------------------------

const NODE_WIDTH = 140
const NODE_HEIGHT = 70
const VIEWBOX_WIDTH = 1080
const VIEWBOX_HEIGHT = 400

const NODE_POSITIONS: Record<string, NodePosition> = {
  mqtt: { x: 90, y: 200 },
  ingestion: { x: 270, y: 200 },
  kafka: { x: 450, y: 200 },
  processing: { x: 630, y: 200 },
  rabbitmq: { x: 810, y: 200 },
  alerts: { x: 970, y: 200 },
}

const EDGE_COLORS: Record<string, { stroke: string; glow: string; particle: string }> = {
  healthy: { stroke: '#10B981', glow: 'rgba(16, 185, 129, 0.4)', particle: '#34D399' },
  degraded: { stroke: '#F59E0B', glow: 'rgba(245, 158, 11, 0.4)', particle: '#FBBF24' },
  unhealthy: { stroke: '#EF4444', glow: 'rgba(239, 68, 68, 0.4)', particle: '#F87171' },
  unknown: { stroke: '#6B7280', glow: 'rgba(107, 114, 128, 0.3)', particle: '#9CA3AF' },
}

// --- Data ----------------------------------------------------------------------------

const TOPOLOGY_NODES: TopologyNode[] = [
  {
    id: 'mqtt',
    name: 'MQTT',
    type: 'broker',
    status: 'healthy',
    throughput: 850,
    latency: 2,
    description: 'IoT device message broker receiving telemetry from edge sensors.',
    icon: Radio,
    metrics: [
      { label: 'Connected Devices', value: '1,247' },
      { label: 'Topics', value: '342' },
      { label: 'QoS Level', value: '1' },
    ],
  },
  {
    id: 'ingestion',
    name: 'Ingestion',
    type: 'service',
    status: 'healthy',
    throughput: 850,
    latency: 4,
    description: 'Ingestion service consuming raw telemetry and publishing to Kafka.',
    icon: Wifi,
    metrics: [
      { label: 'Workers', value: '4' },
      { label: 'Batch Size', value: '500' },
      { label: 'Uptime', value: '99.9%' },
    ],
  },
  {
    id: 'kafka',
    name: 'Kafka',
    type: 'stream',
    status: 'healthy',
    throughput: 820,
    latency: 3,
    description: 'Distributed streaming platform buffering telemetry events.',
    icon: Server,
    metrics: [
      { label: 'Partitions', value: '12' },
      { label: 'Replication', value: '3' },
      { label: 'Lag', value: '<100' },
    ],
  },
  {
    id: 'processing',
    name: 'Processing',
    type: 'service',
    status: 'healthy',
    throughput: 820,
    latency: 8,
    description: 'Stream processing service transforming and enriching telemetry.',
    icon: Cpu,
    metrics: [
      { label: 'Tasks', value: '8' },
      { label: 'Throughput', value: '820/s' },
      { label: 'Error Rate', value: '0.01%' },
    ],
  },
  {
    id: 'rabbitmq',
    name: 'RabbitMQ',
    type: 'queue',
    status: 'healthy',
    throughput: 45,
    latency: 2,
    description: 'Message broker routing alerts to notification services.',
    icon: Database,
    metrics: [
      { label: 'Queues', value: '6' },
      { label: 'Consumers', value: '3' },
      { label: 'Ready', value: '1.2k' },
    ],
  },
  {
    id: 'alerts',
    name: 'Alerts',
    type: 'service',
    status: 'healthy',
    throughput: 45,
    latency: 5,
    description: 'Alert dispatch service sending notifications to operators.',
    icon: Activity,
    metrics: [
      { label: 'Channels', value: '4' },
      { label: 'Suppressed', value: '12' },
      { label: 'Escalated', value: '2' },
    ],
  },
]

const TOPOLOGY_EDGES: TopologyEdge[] = [
  { from: 'mqtt', to: 'ingestion', label: 'telemetry.raw', throughput: 850 },
  { from: 'ingestion', to: 'kafka', label: 'telemetry.ingested', throughput: 850 },
  { from: 'kafka', to: 'processing', label: 'telemetry.processed', throughput: 820 },
  { from: 'processing', to: 'rabbitmq', label: 'alerts.triggered', throughput: 45 },
  { from: 'rabbitmq', to: 'alerts', label: 'notifications', throughput: 45 },
]

// --- Animation Variants --------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
}

const nodeVariants = {
  hidden: { opacity: 0, scale: 0.8, y: 10 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] },
  },
}

const edgeVariants = {
  hidden: { pathLength: 0, opacity: 0 },
  visible: {
    pathLength: 1,
    opacity: 1,
    transition: { duration: 0.8, ease: 'easeInOut' },
  },
}

const popoverVariants = {
  hidden: { opacity: 0, scale: 0.92, y: 8 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.2, ease: [0.25, 0.46, 0.45, 0.94] },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    transition: { duration: 0.15, ease: 'easeIn' },
  },
}

const panelVariants = {
  hidden: { opacity: 0, x: 20 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] },
  },
  exit: {
    opacity: 0,
    x: 20,
    transition: { duration: 0.2, ease: 'easeIn' },
  },
}

// --- Helpers -------------------------------------------------------------------------

function getNodeStatus(
  node: TopologyNode,
  healthStatus: 'healthy' | 'degraded' | 'unhealthy' | undefined
): 'healthy' | 'unhealthy' | 'degraded' {
  if (node.id === 'processing' && healthStatus === 'unhealthy') return 'unhealthy'
  return node.status
}

function getEdgeStatus(
  edge: TopologyEdge,
  nodeMap: Map<string, TopologyNode>,
  healthStatus: 'healthy' | 'degraded' | 'unhealthy' | undefined
): 'healthy' | 'unhealthy' | 'degraded' {
  const toNode = nodeMap.get(edge.to)
  if (!toNode) return 'unhealthy'
  return getNodeStatus(toNode, healthStatus)
}

// --- Components ----------------------------------------------------------------------

function ParticleAnimation({ color, duration = 2.5 }: { color: string; duration?: number }) {
  return (
    <motion.circle r="4" fill={color} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0] }}>
      <animateMotion
        dur={`${duration}s`}
        repeatCount="indefinite"
        path="M0,0 L180,0"
      />
    </motion.circle>
  )
}

function PulsingStatusRing({ status, cx, cy }: { status: string; cx: number; cy: number }) {
  const color = EDGE_COLORS[status]?.glow ?? 'rgba(107, 114, 128, 0.3)'
  return (
    <motion.circle
      cx={cx}
      cy={cy}
      r="14"
      fill="transparent"
      stroke={color}
      strokeWidth="2"
      initial={{ scale: 1, opacity: 0.8 }}
      animate={{ scale: [1, 1.6, 1], opacity: [0.8, 0, 0.8] }}
      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
    />
  )
}

function ZoomControls({
  zoom,
  onZoomIn,
  onZoomOut,
  onReset,
}: {
  zoom: number
  onZoomIn: () => void
  onZoomOut: () => void
  onReset: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3, delay: 0.5 }}
      className="absolute right-4 top-4 z-20 flex flex-col gap-1 rounded-xl glass-strong p-2 shadow-glow-md"
      role="toolbar"
      aria-label="Zoom controls"
    >
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={onZoomIn}
        disabled={zoom >= 2.5}
        className="btn-ghost p-2 rounded-lg disabled:opacity-30"
        aria-label="Zoom in"
      >
        <ZoomIn className="h-4 w-4" />
      </motion.button>
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={onZoomOut}
        disabled={zoom <= 0.5}
        className="btn-ghost p-2 rounded-lg disabled:opacity-30"
        aria-label="Zoom out"
      >
        <ZoomOut className="h-4 w-4" />
      </motion.button>
      <div className="my-1 h-px bg-bg-border" />
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={onReset}
        className="btn-ghost p-2 rounded-lg"
        aria-label="Reset view"
      >
        <Maximize2 className="h-4 w-4" />
      </motion.button>
      <div className="mt-1 text-center text-[10px] font-mono text-text-secondary">
        {Math.round(zoom * 100)}%
      </div>
    </motion.div>
  )
}

function NodePopover({
  node,
  position,
  status,
  onClose,
}: {
  node: TopologyNode
  position: NodePosition
  status: 'healthy' | 'unhealthy' | 'degraded'
  onClose: () => void
}) {
  const Icon = node.icon
  const popoverX = Math.min(position.x, VIEWBOX_WIDTH - 160)
  const popoverY = Math.max(position.y - 10, 10)

  return (
    <AnimatePresence>
      <motion.g
        key={node.id}
        initial="hidden"
        animate="visible"
        exit="exit"
        variants={popoverVariants}
      >
        <foreignObject
          x={popoverX - 60}
          y={popoverY - 220}
          width="280"
          height="200"
          style={{ overflow: 'visible' }}
        >
          <div className="glass-strong rounded-xl shadow-glow-md border border-white/10 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/20">
                  <Icon className="h-4 w-4 text-accent" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-text-primary">{node.name}</h4>
                  <span className="text-[10px] font-mono text-text-secondary uppercase">{node.type}</span>
                </div>
              </div>
              <button
                onClick={onClose}
                className="rounded-md p-1 text-text-secondary hover:bg-bg-card hover:text-text-primary transition-colors"
                aria-label="Close details"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className="mt-2 text-xs text-text-secondary leading-relaxed line-clamp-2">
              {node.description}
            </p>

            <div className="mt-3 flex items-center gap-2">
              <StatusBadge status={status} variant="health" pulse={status !== 'healthy'} />
              {node.throughput && (
                <span className="badge badge-info font-mono">{node.throughput} msg/s</span>
              )}
              {node.latency && (
                <span className="badge bg-bg-elevated text-text-primary font-mono">{node.latency}ms</span>
              )}
            </div>

            <div className="mt-3 space-y-1.5">
              {node.metrics.map((metric) => (
                <div key={metric.label} className="flex items-center justify-between text-xs">
                  <span className="text-text-secondary">{metric.label}</span>
                  <span className="font-mono text-text-primary">{metric.value}</span>
                </div>
              ))}
            </div>
          </div>
        </foreignObject>
      </motion.g>
    </AnimatePresence>
  )
}

function DetailPanel({
  node,
  status,
  onClose,
}: {
  node: TopologyNode | null
  status: 'healthy' | 'unhealthy' | 'degraded' | null
  onClose: () => void
}) {
  if (!node || !status) return null

  const Icon = node.icon
  const statusIcon =
    status === 'healthy' ? (
      <CheckCircle className="h-4 w-4 text-status-success" />
    ) : status === 'degraded' ? (
      <AlertTriangle className="h-4 w-4 text-status-warning" />
    ) : (
      <XCircle className="h-4 w-4 text-status-danger" />
    )

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={node.id}
        variants={panelVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="w-80 shrink-0"
      >
        <div className="glass-strong rounded-2xl p-5 shadow-glow-md border border-white/10">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1 }}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-accent shadow-glow-sm"
              >
                <Icon className="h-5 w-5 text-white" />
              </motion.div>
              <div>
                <h3 className="text-base font-semibold text-text-primary">{node.name}</h3>
                <span className="text-xs font-mono text-text-secondary uppercase">{node.type}</span>
              </div>
            </div>
            <motion.button
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              onClick={onClose}
              className="btn-ghost p-1.5 rounded-lg"
              aria-label="Close detail panel"
            >
              <X className="h-4 w-4" />
            </motion.button>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mt-4"
          >
            <div className="flex items-center gap-2">
              {statusIcon}
              <span className="text-sm font-medium capitalize text-text-primary">{status}</span>
              <div className="ml-auto flex items-center gap-2">
                {node.throughput && (
                  <span className="badge badge-info font-mono text-[11px]">{node.throughput} msg/s</span>
                )}
                {node.latency && (
                  <span className="badge bg-bg-elevated text-text-primary font-mono text-[11px]">
                    {node.latency}ms
                  </span>
                )}
              </div>
            </div>
            <p className="mt-3 text-xs text-text-secondary leading-relaxed">{node.description}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="mt-4 space-y-2"
          >
            <h4 className="text-[10px] font-semibold uppercase tracking-wider text-text-secondary">
              Live Metrics
            </h4>
            {node.metrics.map((metric, i) => (
              <motion.div
                key={metric.label}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.05 }}
                className="flex items-center justify-between rounded-lg bg-bg-secondary px-3 py-2"
              >
                <span className="text-xs text-text-secondary">{metric.label}</span>
                <span className="text-xs font-mono font-medium text-text-primary">{metric.value}</span>
              </motion.div>
            ))}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-4 flex gap-2"
          >
            <button className="btn-primary flex-1 text-xs h-8">
              <Activity className="mr-1.5 h-3.5 w-3.5" />
              View Logs
            </button>
            <button className="btn-secondary text-xs h-8">
              <Info className="mr-1.5 h-3.5 w-3.5" />
              Config
            </button>
          </motion.div>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}

// --- Main Page -----------------------------------------------------------------------

export default function TopologyPage() {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [popoverNodeId, setPopoverNodeId] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // Zoom / Pan state
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const isPanning = useRef(false)
  const panStart = useRef({ x: 0, y: 0 })

  const { data: health } = useHealth()
  const isOnline = useOnlineStatus()

  const healthStatus = health?.status as 'healthy' | 'degraded' | 'unhealthy' | undefined

  const nodes = useMemo(() => TOPOLOGY_NODES, [])
  const edges = useMemo(() => TOPOLOGY_EDGES, [])

  const nodeMap = useMemo(() => {
    const map = new Map<string, TopologyNode>()
    nodes.forEach((n) => map.set(n.id, n))
    return map
  }, [nodes])

  const selectedNode = selectedNodeId ? nodeMap.get(selectedNodeId) ?? null : null
  const selectedStatus = selectedNode ? getNodeStatus(selectedNode, healthStatus) : null

  const getStatus = useCallback(
    (node: TopologyNode) => getNodeStatus(node, healthStatus),
    [healthStatus]
  )

  const getEdgeColor = useCallback(
    (edge: TopologyEdge) => {
      const status = getEdgeStatus(edge, nodeMap, healthStatus)
      return EDGE_COLORS[status] ?? EDGE_COLORS.unknown
    },
    [nodeMap, healthStatus]
  )

  // Zoom handlers
  const handleZoomIn = useCallback(() => {
    setZoom((z) => Math.min(z + 0.25, 2.5))
  }, [])

  const handleZoomOut = useCallback(() => {
    setZoom((z) => Math.max(z - 0.25, 0.5))
  }, [])

  const handleReset = useCallback(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [])

  // Pan handlers
  const handlePanStart = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return
      if ((e.target as HTMLElement).closest('[data-node]')) return
      isPanning.current = true
      panStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y }
    },
    [pan]
  )

  const handlePanMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isPanning.current) return
      setPan({ x: e.clientX - panStart.current.x, y: e.clientY - panStart.current.y })
    },
    []
  )

  const handlePanEnd = useCallback(() => {
    isPanning.current = false
  }, [])

  // Wheel zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey) return
    e.preventDefault()
    setZoom((z) => {
      const delta = e.deltaY > 0 ? -0.1 : 0.1
      return Math.min(Math.max(z + delta, 0.5), 2.5)
    })
  }, [])

  // Node click handler
  const handleNodeClick = useCallback(
    (nodeId: string) => {
      const node = nodeMap.get(nodeId)
      if (!node) return
      setSelectedNodeId(nodeId)
      setPopoverNodeId(null)
      toast.info(`Selected: ${node.name}`, {
        description: `${node.type} service — ${node.throughput ?? 0} msg/s`,
        duration: 2000,
      })
    },
    [nodeMap]
  )

  const handleNodeHover = useCallback((nodeId: string | null) => {
    setPopoverNodeId(nodeId)
  }, [])

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === '+' || e.key === '=') {
        e.preventDefault()
        handleZoomIn()
      } else if (e.key === '-') {
        e.preventDefault()
        handleZoomOut()
      } else if (e.key === '0') {
        e.preventDefault()
        handleReset()
      } else if (e.key === 'Escape') {
        setSelectedNodeId(null)
        setPopoverNodeId(null)
      }
    },
    [handleZoomIn, handleZoomOut, handleReset]
  )

  const healthyCount = nodes.filter((n) => getStatus(n) === 'healthy').length
  const degradedCount = nodes.filter((n) => getStatus(n) === 'degraded').length
  const unhealthyCount = nodes.filter((n) => getStatus(n) === 'unhealthy').length

  return (
    <PageErrorBoundary>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="flex h-full flex-col gap-4"
      >
        <PageHeader
          title="Pipeline Topology"
          description="Real-time event flow visualization across the data pipeline"
          actions={
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-xs font-mono text-text-secondary">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-status-success shadow-glow-success" />
                  {healthyCount}
                </span>
                {degradedCount > 0 && (
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-status-warning shadow-glow-warning" />
                    {degradedCount}
                  </span>
                )}
                {unhealthyCount > 0 && (
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-status-danger shadow-glow-danger" />
                    {unhealthyCount}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className={`h-2 w-2 rounded-full ${isOnline ? 'bg-status-success shadow-glow-success' : 'bg-status-danger'}`}
                />
                <span className="text-xs font-mono text-text-secondary">
                  {isOnline ? 'Live' : 'Offline'}
                </span>
              </div>
            </div>
          }
        />

        <motion.div variants={nodeVariants} className="flex flex-1 gap-4 min-h-0">
          {/* Topology Canvas */}
          <div
            ref={containerRef}
            className="relative flex-1 rounded-2xl glass overflow-hidden shadow-card border border-white/5"
            onMouseDown={handlePanStart}
            onMouseMove={handlePanMove}
            onMouseUp={handlePanEnd}
            onMouseLeave={handlePanEnd}
            onWheel={handleWheel}
            onKeyDown={handleKeyDown}
            tabIndex={0}
            role="application"
            aria-label="Pipeline topology graph. Use Ctrl+scroll to zoom, arrow keys to pan."
          >
            <ZoomControls
              zoom={zoom}
              onZoomIn={handleZoomIn}
              onZoomOut={handleZoomOut}
              onReset={handleReset}
            />

            {/* Pan indicator */}
            {Math.abs(pan.x) > 5 || Math.abs(pan.y) > 5 ? (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute left-4 top-4 z-10 flex items-center gap-2 rounded-lg bg-bg-secondary/80 px-3 py-1.5 text-xs text-text-secondary"
              >
                <Grip className="h-3.5 w-3.5" />
                Panning
              </motion.div>
            ) : null}

            <motion.svg
              viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
              className="w-full h-full"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: 'center center',
                cursor: isPanning.current ? 'grabbing' : 'grab',
              }}
              preserveAspectRatio="xMidYMid meet"
            >
              <defs>
                <marker
                  id="arrowhead-healthy"
                  markerWidth="10"
                  markerHeight="7"
                  refX="10"
                  refY="3.5"
                  orient="auto"
                >
                  <polygon points="0 0, 10 3.5, 0 7" fill="#10B981" />
                </marker>
                <marker
                  id="arrowhead-degraded"
                  markerWidth="10"
                  markerHeight="7"
                  refX="10"
                  refY="3.5"
                  orient="auto"
                >
                  <polygon points="0 0, 10 3.5, 0 7" fill="#F59E0B" />
                </marker>
                <marker
                  id="arrowhead-unhealthy"
                  markerWidth="10"
                  markerHeight="7"
                  refX="10"
                  refY="3.5"
                  orient="auto"
                >
                  <polygon points="0 0, 10 3.5, 0 7" fill="#EF4444" />
                </marker>
                <filter id="node-glow">
                  <feGaussianBlur stdDeviation="6" result="coloredBlur" />
                  <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <filter id="soft-glow">
                  <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                  <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Grid pattern */}
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="rgba(75, 85, 99, 0.15)"
                  strokeWidth="0.5"
                />
              </pattern>
              <rect width="100%" height="100%" fill="url(#grid)" />

              {/* Edges */}
              {edges.map((edge, i) => {
                const from = NODE_POSITIONS[edge.from]
                const to = NODE_POSITIONS[edge.to]
                if (!from || !to) return null

                const colors = getEdgeColor(edge)
                const startX = from.x + NODE_WIDTH / 2
                const endX = to.x - NODE_WIDTH / 2
                const y = from.y

                const markerEnd =
                  edge.to && nodeMap.get(edge.to)
                    ? (() => {
                        const s = getStatus(nodeMap.get(edge.to)!)
                        return s === 'healthy'
                          ? 'url(#arrowhead-healthy)'
                          : s === 'degraded'
                            ? 'url(#arrowhead-degraded)'
                            : 'url(#arrowhead-unhealthy)'
                      })()
                    : 'url(#arrowhead-healthy)'

                return (
                  <motion.g
                    key={`edge-${i}`}
                    initial="hidden"
                    animate="visible"
                    variants={edgeVariants}
                  >
                    {/* Glow under-edge */}
                    <line
                      x1={startX}
                      y1={y}
                      x2={endX}
                      y2={y}
                      stroke={colors.glow}
                      strokeWidth="6"
                      strokeLinecap="round"
                      opacity="0.3"
                      filter="url(#soft-glow)"
                    />
                    {/* Main edge line */}
                    <line
                      x1={startX}
                      y1={y}
                      x2={endX}
                      y2={y}
                      stroke={colors.stroke}
                      strokeWidth="2"
                      strokeDasharray="8 4"
                      markerEnd={markerEnd}
                      opacity="0.7"
                    />
                    {/* Animated particle */}
                    <ParticleAnimation color={colors.particle} duration={2 + i * 0.3} />

                    {/* Edge label */}
                    <foreignObject
                      x={(startX + endX) / 2 - 60}
                      y={y - 28}
                      width="120"
                      height="20"
                      style={{ overflow: 'visible', pointerEvents: 'none' }}
                    >
                      <div className="flex items-center justify-center gap-1 rounded-full bg-bg-primary/80 backdrop-blur-sm px-2 py-0.5 text-[10px] font-mono text-text-secondary border border-white/5">
                        <span>{edge.label}</span>
                      </div>
                    </foreignObject>

                    {/* Throughput badge */}
                    {edge.throughput && (
                      <foreignObject
                        x={(startX + endX) / 2 - 35}
                        y={y + 6}
                        width="70"
                        height="18"
                        style={{ overflow: 'visible', pointerEvents: 'none' }}
                      >
                        <div
                          className="flex items-center justify-center gap-1 rounded-md bg-bg-card/90 backdrop-blur-sm px-2 py-0.5 text-[9px] font-mono border"
                          style={{ borderColor: `${colors.stroke}40`, color: colors.stroke }}
                        >
                          <ArrowRight className="h-2.5 w-2.5" />
                          {edge.throughput}/s
                        </div>
                      </foreignObject>
                    )}
                  </motion.g>
                )
              })}

              {/* Nodes */}
              {nodes.map((node) => {
                const pos = NODE_POSITIONS[node.id]
                if (!pos) return null

                const status = getStatus(node)
                const colors = EDGE_COLORS[status] ?? EDGE_COLORS.unknown
                const isSelected = selectedNodeId === node.id
                const isPopoverOpen = popoverNodeId === node.id
                const Icon = node.icon

                return (
                  <motion.g
                    key={node.id}
                    initial="hidden"
                    animate="visible"
                    variants={nodeVariants}
                    data-node
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onMouseEnter={() => handleNodeHover(node.id)}
                    onMouseLeave={() => handleNodeHover(null)}
                    onClick={(e) => {
                      e.stopPropagation()
                      handleNodeClick(node.id)
                    }}
                    style={{ cursor: 'pointer' }}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    role="button"
                    aria-label={`${node.name} node, status: ${status}`}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        handleNodeClick(node.id)
                      }
                    }}
                  >
                    {/* Pulsing health ring */}
                    <PulsingStatusRing status={status} cx={0} cy={0} />

                    {/* Selection glow */}
                    {isSelected && (
                      <motion.rect
                        x={-NODE_WIDTH / 2 - 4}
                        y={-NODE_HEIGHT / 2 - 4}
                        width={NODE_WIDTH + 8}
                        height={NODE_HEIGHT + 8}
                        rx="12"
                        fill="none"
                        stroke={colors.stroke}
                        strokeWidth="2"
                        strokeDasharray="4 4"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                        filter="url(#node-glow)"
                      />
                    )}

                    {/* Node body */}
                    <motion.rect
                      x={-NODE_WIDTH / 2}
                      y={-NODE_HEIGHT / 2}
                      width={NODE_WIDTH}
                      height={NODE_HEIGHT}
                      rx="10"
                      fill={isSelected ? 'rgba(59, 130, 246, 0.15)' : 'rgba(31, 41, 55, 0.9)'}
                      stroke={isSelected ? colors.stroke : 'rgba(75, 85, 99, 0.6)'}
                      strokeWidth={isSelected ? 2 : 1}
                      whileHover={{
                        stroke: colors.stroke,
                        strokeWidth: 2,
                        fill: 'rgba(31, 41, 55, 0.95)',
                      }}
                      filter={isSelected ? 'url(#node-glow)' : undefined}
                      style={{ backdropFilter: 'blur(8px)' }}
                    />

                    {/* Icon */}
                    <foreignObject x={-NODE_WIDTH / 2 + 8} y={-11} width="22" height="22">
                      <div className="flex h-5 w-5 items-center justify-center rounded-md bg-accent/20">
                        <Icon className="h-3.5 w-3.5 text-accent" />
                      </div>
                    </foreignObject>

                    {/* Node name */}
                    <text
                      x={-NODE_WIDTH / 2 + 36}
                      y={-6}
                      fill="#F9FAFB"
                      fontSize="12"
                      fontWeight="600"
                      fontFamily="Inter, system-ui, sans-serif"
                    >
                      {node.name}
                    </text>

                    {/* Status indicator */}
                    <circle
                      cx={-NODE_WIDTH / 2 + 18}
                      cy={10}
                      r="4"
                      fill={colors.stroke}
                    >
                      {status !== 'healthy' && (
                        <animate
                          attributeName="opacity"
                          values="1;0.4;1"
                          dur="1.5s"
                          repeatCount="indefinite"
                        />
                      )}
                    </circle>
                    <text
                      x={-NODE_WIDTH / 2 + 26}
                      y={13}
                      fill="#9CA3AF"
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {status}
                    </text>

                    {/* Throughput */}
                    {node.throughput && (
                      <text
                        x={-NODE_WIDTH / 2 + 36}
                        y={26}
                        fill={colors.stroke}
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight="500"
                      >
                        {node.throughput} msg/s
                      </text>
                    )}

                    {/* Latency */}
                    {node.latency && (
                      <text
                        x={NODE_WIDTH / 2 - 10}
                        y={26}
                        fill="#9CA3AF"
                        fontSize="9"
                        fontFamily="JetBrains Mono, monospace"
                        textAnchor="end"
                      >
                        {node.latency}ms
                      </text>
                    )}

                    {/* Popover on hover */}
                    {isPopoverOpen && !isSelected && (
                      <NodePopover
                        node={node}
                        position={pos}
                        status={status}
                        onClose={() => handleNodeHover(null)}
                      />
                    )}
                  </motion.g>
                )
              })}
            </motion.svg>

            {/* Keyboard hint */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              className="absolute bottom-4 left-4 z-10 flex items-center gap-3 rounded-lg bg-bg-secondary/80 backdrop-blur-sm px-3 py-2 text-[10px] font-mono text-text-secondary border border-white/5"
            >
              <span>
                <kbd className="rounded bg-bg-card px-1.5 py-0.5 text-[9px]">Ctrl</kbd>
                {' + '}
                <kbd className="rounded bg-bg-card px-1.5 py-0.5 text-[9px]">Scroll</kbd>
                {' zoom'}
              </span>
              <span className="h-3 w-px bg-bg-border" />
              <span>
                <kbd className="rounded bg-bg-card px-1.5 py-0.5 text-[9px]">Click</kbd>
                {' select'}
              </span>
              <span className="h-3 w-px bg-bg-border" />
              <span>
                <kbd className="rounded bg-bg-card px-1.5 py-0.5 text-[9px]">Esc</kbd>
                {' close'}
              </span>
            </motion.div>
          </div>

          {/* Detail Panel */}
          <AnimatePresence mode="wait">
            {selectedNode && selectedStatus && (
              <DetailPanel
                key={selectedNode.id}
                node={selectedNode}
                status={selectedStatus}
                onClose={() => setSelectedNodeId(null)}
              />
            )}
          </AnimatePresence>
        </motion.div>

        {/* Bottom Stats Bar */}
        <motion.div
          variants={nodeVariants}
          className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6"
        >
          {nodes.map((node) => {
            const status = getStatus(node)
            const colors = EDGE_COLORS[status] ?? EDGE_COLORS.unknown
            const Icon = node.icon

            return (
              <motion.button
                key={node.id}
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleNodeClick(node.id)}
                className={`group relative overflow-hidden rounded-xl p-3 text-left transition-all duration-200 ${
                  selectedNodeId === node.id
                    ? 'glass-strong ring-2 ring-accent/50 shadow-glow-md'
                    : 'glass hover:glass-strong hover:shadow-card-hover'
                }`}
                aria-label={`View ${node.name} details`}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="flex h-7 w-7 items-center justify-center rounded-lg"
                    style={{ backgroundColor: `${colors.stroke}20` }}
                  >
                    <span style={{ color: colors.stroke }}>
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-text-primary truncate">{node.name}</div>
                    <div className="text-[10px] font-mono capitalize" style={{ color: colors.stroke }}>
                      {status}
                    </div>
                  </div>
                </div>
                {node.throughput && (
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="text-sm font-mono font-semibold text-text-primary">
                      {node.throughput}
                    </span>
                    <span className="text-[9px] font-mono text-text-secondary">msg/s</span>
                  </div>
                )}
                {/* Status indicator line */}
                <div
                  className="absolute bottom-0 left-0 h-0.5 w-full"
                  style={{ backgroundColor: colors.stroke, opacity: 0.6 }}
                />
              </motion.button>
            )
          })}
        </motion.div>
      </motion.div>
    </PageErrorBoundary>
  )
}
