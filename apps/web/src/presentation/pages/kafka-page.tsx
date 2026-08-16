import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Database,
  Zap,
  Activity,
  Server,
  HardDrive,
  TrendingUp,
  RefreshCw,
  AlertTriangle,
  Cpu,
  MemoryStick,
  Layers,
} from 'lucide-react'
import clsx from 'clsx'
import { toast } from 'sonner'
import { PageErrorBoundary } from '@/presentation/error-boundaries/page-error-boundary'
import PageHeader from '@/presentation/components/ui/page-header'
import MetricCard from '@/presentation/components/ui/metric-card'
import StatusBadge from '@/presentation/components/ui/status-badge'

// ---------------------------------------------------------------------------
// Mock data — Kafka infrastructure
// ---------------------------------------------------------------------------

interface Broker {
  id: string
  host: string
  port: number
  status: 'healthy' | 'degraded' | 'unhealthy'
  partitions: number
  cpu: number
  memory: number
  uptime: string
  throughput: number
  sparkline: number[]
}

interface Topic {
  name: string
  partitions: number
  replication: number
  msgIn: number
  bytesIn: string
  throughputHistory: number[]
}

interface ConsumerGroup {
  group: string
  topic: string
  lag: number
  status: 'healthy' | 'warning' | 'danger'
  consumers: number
}

const brokers: Broker[] = [
  {
    id: 'broker-0',
    host: 'kafka-0.rtsp.svc',
    port: 9092,
    status: 'healthy',
    partitions: 8,
    cpu: 23,
    memory: 58,
    uptime: '14d 6h',
    throughput: 420,
    sparkline: [380, 410, 395, 420, 440, 415, 430, 420],
  },
  {
    id: 'broker-1',
    host: 'kafka-1.rtsp.svc',
    port: 9093,
    status: 'healthy',
    partitions: 8,
    cpu: 31,
    memory: 62,
    uptime: '14d 6h',
    throughput: 400,
    sparkline: [360, 385, 400, 390, 410, 395, 405, 400],
  },
  {
    id: 'broker-2',
    host: 'kafka-2.rtsp.svc',
    port: 9094,
    status: 'degraded',
    partitions: 6,
    cpu: 67,
    memory: 78,
    uptime: '12d 2h',
    throughput: 310,
    sparkline: [340, 320, 300, 290, 280, 305, 310, 310],
  },
]

const topics: Topic[] = [
  { name: 'telemetry.ingested', partitions: 6, replication: 3, msgIn: 850, bytesIn: '245 KB/s', throughputHistory: [800, 820, 840, 830, 860, 850, 870, 850] },
  { name: 'telemetry.processed', partitions: 6, replication: 3, msgIn: 820, bytesIn: '312 KB/s', throughputHistory: [780, 790, 810, 820, 830, 820, 840, 820] },
  { name: 'alerts.triggered', partitions: 3, replication: 3, msgIn: 45, bytesIn: '18 KB/s', throughputHistory: [40, 42, 44, 46, 45, 43, 45, 45] },
  { name: 'alerts.acknowledged', partitions: 3, replication: 3, msgIn: 12, bytesIn: '4 KB/s', throughputHistory: [10, 11, 12, 13, 12, 12, 11, 12] },
  { name: 'system.health', partitions: 3, replication: 3, msgIn: 60, bytesIn: '12 KB/s', throughputHistory: [55, 58, 60, 62, 60, 59, 61, 60] },
  { name: 'system.metrics', partitions: 3, replication: 3, msgIn: 180, bytesIn: '48 KB/s', throughputHistory: [170, 175, 180, 185, 180, 178, 182, 180] },
]

const consumerGroups: ConsumerGroup[] = [
  { group: 'processing-service', topic: 'telemetry.ingested', lag: 0, status: 'healthy', consumers: 3 },
  { group: 'alert-service', topic: 'alerts.triggered', lag: 2, status: 'healthy', consumers: 2 },
  { group: 'metrics-collector', topic: 'system.metrics', lag: 5, status: 'warning', consumers: 1 },
  { group: 'archive-worker', topic: 'telemetry.processed', lag: 142, status: 'danger', consumers: 1 },
]

// ---------------------------------------------------------------------------
// Animation variants
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.1,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      ease: [0.25, 0.46, 0.45, 0.94],
    },
  },
}

// ---------------------------------------------------------------------------
// Mini sparkline for topic throughput
// ---------------------------------------------------------------------------

function MiniSparkline({ data, status }: { data: number[]; status?: 'success' | 'warning' | 'danger' }) {
  const max = Math.max(...data)
  const min = Math.min(...data)
  const range = max - min || 1
  const width = 80
  const height = 28

  const points = data.map((v, i) => ({
    x: (i / (data.length - 1)) * width,
    y: height - ((v - min) / range) * (height - 4) - 2,
  }))

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')

  const strokeColor = status === 'danger' ? '#EF4444' : status === 'warning' ? '#F59E0B' : '#3B82F6'

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-7 w-20"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <motion.path
        d={pathD}
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      />
    </svg>
  )
}

// ---------------------------------------------------------------------------
// Lag bar indicator
// ---------------------------------------------------------------------------

function LagBar({ lag }: { lag: number }) {
  const maxLag = 200
  const pct = Math.min((lag / maxLag) * 100, 100)
  const color = lag > 100 ? 'bg-status-danger' : lag > 10 ? 'bg-status-warning' : 'bg-status-success'

  return (
    <div className="flex items-center gap-3" role="meter" aria-valuenow={lag} aria-valuemin={0} aria-valuemax={maxLag} aria-label={`Consumer lag: ${lag}`}>
      <div className="hidden sm:block h-1.5 w-20 rounded-full bg-bg-elevated overflow-hidden">
        <motion.div
          className={clsx('h-full rounded-full', color)}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>
      <span className={clsx(
        'font-mono text-xs tabular-nums',
        lag > 100 ? 'text-status-danger' : lag > 10 ? 'text-status-warning' : 'text-status-success'
      )}>
        {lag.toLocaleString()}
      </span>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Broker card component
// ---------------------------------------------------------------------------

function BrokerCard({ broker, index }: { broker: Broker; index: number }) {
  const [expanded, setExpanded] = useState(false)
  const isWarning = broker.status === 'degraded'

  const statusColor = {
    healthy: 'border-status-success/30',
    degraded: 'border-status-warning/40',
    unhealthy: 'border-status-danger/40',
  }[broker.status]

  const glowClass = {
    healthy: 'shadow-glow-success',
    degraded: 'shadow-glow-warning',
    unhealthy: 'shadow-glow-danger',
  }[broker.status]

  return (
    <motion.article
      layout
      variants={itemVariants}
      role="article"
      tabIndex={0}
      aria-label={`Broker ${broker.id} on ${broker.host}, status ${broker.status}`}
      className={clsx(
        'group relative overflow-hidden rounded-xl border bg-gradient-glass backdrop-blur-md',
        'cursor-pointer outline-none transition-colors duration-300',
        'focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary',
        statusColor
      )}
      whileHover={{ scale: 1.015, y: -2 }}
      whileTap={{ scale: 0.99 }}
      onClick={() => setExpanded((v) => !v)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          setExpanded((v) => !v)
        }
      }}
    >
      {/* Glow ring for status */}
      <motion.div
        className={clsx(
          'absolute -top-1 left-0 right-0 h-1 opacity-60',
          broker.status === 'healthy' && 'bg-gradient-to-r from-transparent via-status-success to-transparent',
          broker.status === 'degraded' && 'bg-gradient-to-r from-transparent via-status-warning to-transparent',
          broker.status === 'unhealthy' && 'bg-gradient-to-r from-transparent via-status-danger to-transparent',
        )}
        aria-hidden="true"
      />

      {/* Background glow */}
      <div
        className={clsx(
          'absolute -right-6 -top-6 h-20 w-20 rounded-full blur-2xl opacity-20',
          broker.status === 'healthy' && 'bg-status-success',
          broker.status === 'degraded' && 'bg-status-warning',
          broker.status === 'unhealthy' && 'bg-status-danger',
        )}
        aria-hidden="true"
      />

      <div className="relative z-10 p-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <motion.div
              className={clsx(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border',
                broker.status === 'healthy' && 'border-status-success/20 bg-status-success/10',
                broker.status === 'degraded' && 'border-status-warning/20 bg-status-warning/10',
                broker.status === 'unhealthy' && 'border-status-danger/20 bg-status-danger/10',
              )}
              whileHover={{ rotate: 5, scale: 1.05 }}
              transition={{ type: 'spring', stiffness: 400, damping: 15 }}
              aria-hidden="true"
            >
              <Server className={clsx(
                'h-5 w-5',
                broker.status === 'healthy' && 'text-status-success',
                broker.status === 'degraded' && 'text-status-warning',
                broker.status === 'unhealthy' && 'text-status-danger',
              )} />
            </motion.div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-text-primary truncate">{broker.id}</h3>
              <p className="text-xs text-text-secondary font-mono truncate">{broker.host}:{broker.port}</p>
            </div>
          </div>
          <StatusBadge status={broker.status} variant="health" pulse={isWarning} />
        </div>

        {/* Quick metrics */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-lg bg-bg-secondary/50 px-2 py-2 text-center">
            <p className="text-[10px] uppercase tracking-wider text-text-secondary">Partitions</p>
            <p className="mt-0.5 text-sm font-semibold font-mono text-text-primary">{broker.partitions}</p>
          </div>
          <div className="rounded-lg bg-bg-secondary/50 px-2 py-2 text-center">
            <p className="text-[10px] uppercase tracking-wider text-text-secondary">Throughput</p>
            <p className="mt-0.5 text-sm font-semibold font-mono text-text-primary">{broker.throughput}</p>
          </div>
          <div className="rounded-lg bg-bg-secondary/50 px-2 py-2 text-center">
            <p className="text-[10px] uppercase tracking-wider text-text-secondary">Uptime</p>
            <p className="mt-0.5 text-sm font-semibold font-mono text-text-primary">{broker.uptime}</p>
          </div>
        </div>

        {/* CPU / Memory bars */}
        <div className="mt-3 space-y-2">
          <div className="flex items-center gap-2">
            <Cpu className="h-3 w-3 shrink-0 text-text-secondary" aria-hidden="true" />
            <span className="text-xs text-text-secondary w-12">CPU</span>
            <div className="flex-1 h-1.5 rounded-full bg-bg-elevated overflow-hidden">
              <motion.div
                className={clsx(
                  'h-full rounded-full',
                  broker.cpu > 70 ? 'bg-status-danger' : broker.cpu > 50 ? 'bg-status-warning' : 'bg-accent'
                )}
                initial={{ width: 0 }}
                animate={{ width: `${broker.cpu}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            </div>
            <span className="text-xs font-mono tabular-nums text-text-primary w-8 text-right">{broker.cpu}%</span>
          </div>
          <div className="flex items-center gap-2">
            <MemoryStick className="h-3 w-3 shrink-0 text-text-secondary" aria-hidden="true" />
            <span className="text-xs text-text-secondary w-12">Mem</span>
            <div className="flex-1 h-1.5 rounded-full bg-bg-elevated overflow-hidden">
              <motion.div
                className={clsx(
                  'h-full rounded-full',
                  broker.memory > 80 ? 'bg-status-danger' : broker.memory > 60 ? 'bg-status-warning' : 'bg-accent'
                )}
                initial={{ width: 0 }}
                animate={{ width: `${broker.memory}%` }}
                transition={{ duration: 0.8, ease: 'easeOut', delay: 0.1 }}
              />
            </div>
            <span className="text-xs font-mono tabular-nums text-text-primary w-8 text-right">{broker.memory}%</span>
          </div>
        </div>

        {/* Throughput sparkline */}
        <div className="mt-3 flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-wider text-text-secondary">msg/s</span>
          <MiniSparkline data={broker.sparkline} status={broker.status === 'degraded' ? 'warning' : 'success'} />
        </div>

        {/* Expanded details */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="overflow-hidden"
            >
              <div className="mt-3 border-t border-bg-border pt-3 space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-text-secondary">ISR Shards</span>
                  <span className="font-mono text-text-primary">8 / 8</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-text-secondary">Active Controllers</span>
                  <span className="font-mono text-text-primary">{index === 0 ? '1' : '0'}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-text-secondary">Network Avg</span>
                  <span className="font-mono text-text-primary">{(broker.throughput * 1.2).toFixed(0)} KB/s</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Status glow shadow */}
      <motion.div
        className={clsx('pointer-events-none absolute inset-0 rounded-xl opacity-0 transition-opacity duration-500', glowClass)}
        animate={{ opacity: isWarning ? 0.5 : 0 }}
        aria-hidden="true"
      />
    </motion.article>
  )
}

// ---------------------------------------------------------------------------
// Main page component
// ---------------------------------------------------------------------------

export default function KafkaPage() {
  const [isRefreshing, setIsRefreshing] = useState(false)

  const totalThroughput = useMemo(
    () => topics.reduce((sum, t) => sum + t.msgIn, 0),
    []
  )
  const totalPartitions = useMemo(
    () => topics.reduce((sum, t) => sum + t.partitions, 0),
    []
  )

  const metrics = [
    {
      title: 'Brokers',
      value: brokers.filter((b) => b.status !== 'unhealthy').length,
      icon: <Server className="h-5 w-5" />,
      status: brokers.some((b) => b.status === 'degraded') ? 'warning' as const : 'success' as const,
      trend: 'neutral' as const,
      trendValue: `${brokers.length} total`,
      sparkline: [3, 3, 3, 3, 3, 3, 3, 3],
    },
    {
      title: 'Topics',
      value: topics.length,
      icon: <Layers className="h-5 w-5" />,
      status: 'info' as const,
      trend: 'neutral' as const,
      trendValue: `${totalPartitions} partitions`,
      sparkline: [5, 5, 6, 6, 6, 6, 6, 6],
    },
    {
      title: 'Throughput',
      value: totalThroughput.toLocaleString(),
      icon: <Zap className="h-5 w-5" />,
      status: 'success' as const,
      trend: 'up' as const,
      trendValue: '+4.2% this hour',
      sparkline: [1100, 1150, 1180, 1200, 1190, 1210, 1220, 1197],
    },
    {
      title: 'Avg Latency',
      value: '4ms',
      icon: <Activity className="h-5 w-5" />,
      status: 'success' as const,
      trend: 'down' as const,
      trendValue: '-0.3ms from baseline',
      sparkline: [5, 4.5, 4.2, 4, 4, 3.8, 4, 4],
    },
  ]

  const handleRefresh = () => {
    setIsRefreshing(true)
    toast.success('Refreshing Kafka metrics', {
      description: 'Fetching latest broker and topic data',
      duration: 2000,
    })
    setTimeout(() => setIsRefreshing(false), 1200)
  }

  return (
    <PageErrorBoundary>
      <motion.div
        className="space-y-6"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <PageHeader
          title="Kafka Monitoring"
          description="Broker health, topic throughput, and consumer lag in real time"
          actions={
            <motion.button
              type="button"
              onClick={handleRefresh}
              className="btn btn-secondary gap-2"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              aria-label="Refresh Kafka metrics"
            >
              <RefreshCw className={clsx('h-4 w-4', isRefreshing && 'animate-spin')} />
              <span className="hidden sm:inline">Refresh</span>
            </motion.button>
          }
        />

        {/* Metric cards */}
        <motion.div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          variants={containerVariants}
        >
          {metrics.map((m) => (
            <motion.div key={m.title} variants={itemVariants}>
              <MetricCard
                title={m.title}
                value={m.value}
                icon={m.icon}
                status={m.status}
                trend={m.trend}
                trendValue={m.trendValue}
                sparkline={m.sparkline}
              />
            </motion.div>
          ))}
        </motion.div>

        {/* Broker grid */}
        <motion.section variants={itemVariants} aria-labelledby="brokers-heading">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="brokers-heading" className="text-sm font-medium text-text-primary flex items-center gap-2">
              <Database className="h-4 w-4 text-accent" aria-hidden="true" />
              Broker Cluster
            </h2>
            <span className="text-xs text-text-secondary">
              {brokers.filter((b) => b.status === 'healthy').length}/{brokers.length} healthy
            </span>
          </div>
          <motion.div
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {brokers.map((broker, i) => (
              <BrokerCard key={broker.id} broker={broker} index={i} />
            ))}
          </motion.div>
        </motion.section>

        {/* Topics throughput table */}
        <motion.section variants={itemVariants} aria-labelledby="topics-heading">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="topics-heading" className="text-sm font-medium text-text-primary flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-accent" aria-hidden="true" />
              Topic Throughput
            </h2>
            <span className="text-xs text-text-secondary">{topics.length} topics</span>
          </div>
          <div className="overflow-hidden rounded-xl border border-bg-border bg-gradient-glass backdrop-blur-md">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm" role="table">
                <thead className="border-b border-bg-border bg-bg-secondary/50 text-xs text-text-secondary">
                  <tr>
                    <th className="px-4 py-3 font-medium" scope="col">Topic</th>
                    <th className="px-4 py-3 font-medium" scope="col">Partitions</th>
                    <th className="px-4 py-3 font-medium" scope="col">Replication</th>
                    <th className="px-4 py-3 font-medium" scope="col">Messages In/s</th>
                    <th className="px-4 py-3 font-medium" scope="col">Bytes In/s</th>
                    <th className="px-4 py-3 font-medium hidden md:table-cell" scope="col">Throughput (8s)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bg-border">
                  {topics.map((t, i) => (
                    <motion.tr
                      key={t.name}
                      className="group transition-colors hover:bg-bg-secondary/30"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: i * 0.05 }}
                    >
                      <td className="px-4 py-3 font-mono text-xs text-accent">{t.name}</td>
                      <td className="px-4 py-3 text-text-primary">{t.partitions}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1">
                          <span className={clsx(
                            'h-1.5 w-1.5 rounded-full',
                            t.replication >= 3 ? 'bg-status-success' : 'bg-status-warning'
                          )} aria-hidden="true" />
                          <span className="text-text-primary">{t.replication}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-text-primary">{t.msgIn.toLocaleString()}</td>
                      <td className="px-4 py-3 text-text-secondary">{t.bytesIn}</td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <MiniSparkline data={t.throughputHistory} />
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </motion.section>

        {/* Consumer groups with lag */}
        <motion.section variants={itemVariants} aria-labelledby="consumers-heading">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="consumers-heading" className="text-sm font-medium text-text-primary flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-accent" aria-hidden="true" />
              Consumer Groups
            </h2>
            <span className="text-xs text-text-secondary">
              {consumerGroups.filter((c) => c.status === 'danger').length > 0 && (
                <span className="inline-flex items-center gap-1 text-status-danger">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  {consumerGroups.filter((c) => c.status === 'danger').length} lagging
                </span>
              )}
            </span>
          </div>
          <div className="overflow-hidden rounded-xl border border-bg-border bg-gradient-glass backdrop-blur-md">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm" role="table">
                <thead className="border-b border-bg-border bg-bg-secondary/50 text-xs text-text-secondary">
                  <tr>
                    <th className="px-4 py-3 font-medium" scope="col">Group</th>
                    <th className="px-4 py-3 font-medium" scope="col">Topic</th>
                    <th className="px-4 py-3 font-medium" scope="col">Consumers</th>
                    <th className="px-4 py-3 font-medium" scope="col">Lag</th>
                    <th className="px-4 py-3 font-medium" scope="col">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bg-border">
                  {consumerGroups.map((c, i) => (
                    <motion.tr
                      key={c.group}
                      className="group transition-colors hover:bg-bg-secondary/30"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: i * 0.05 }}
                    >
                      <td className="px-4 py-3 font-mono text-xs text-text-primary">{c.group}</td>
                      <td className="px-4 py-3 font-mono text-xs text-accent">{c.topic}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                          <span className="text-text-primary">{c.consumers}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <LagBar lag={c.lag} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          status={c.status}
                          variant="health"
                          pulse={c.status === 'danger'}
                        />
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </motion.section>

        {/* Partition lag summary */}
        <motion.section variants={itemVariants} aria-labelledby="partitions-heading">
          <div className="mb-3">
            <h2 id="partitions-heading" className="text-sm font-medium text-text-primary flex items-center gap-2">
              <Layers className="h-4 w-4 text-accent" aria-hidden="true" />
              Partition Distribution
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {topics.slice(0, 6).map((t, idx) => (
              <motion.div
                key={t.name}
                className="rounded-xl border border-bg-border bg-gradient-glass p-4 backdrop-blur-md"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: idx * 0.05 }}
                whileHover={{ scale: 1.02, borderColor: 'rgba(59, 130, 246, 0.3)' }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-accent truncate max-w-[60%]">{t.name}</span>
                  <span className="text-xs text-text-secondary">{t.partitions} parts</span>
                </div>
                <div className="mt-3 flex gap-1" role="img" aria-label={`${t.partitions} partitions`}>
                  {Array.from({ length: t.partitions }).map((_, p) => (
                    <motion.div
                      key={p}
                      className="h-6 flex-1 rounded-sm bg-accent/20 border border-accent/10"
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.4, delay: idx * 0.05 + p * 0.04 }}
                      style={{ transformOrigin: 'bottom' }}
                    />
                  ))}
                </div>
                <div className="mt-2 flex items-center justify-between text-[10px] text-text-secondary">
                  <span>Replication ×{t.replication}</span>
                  <span className="font-mono">{t.msgIn} msg/s</span>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>
      </motion.div>
    </PageErrorBoundary>
  )
}
