import { useState, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Database,
  Activity,
  HardDrive,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Clock,
  Zap,
  Server,
  Wifi,
  ChevronDown,
  Repeat,
} from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { toast } from 'sonner'
import clsx from 'clsx'

import { PageErrorBoundary } from '@/presentation/error-boundaries/page-error-boundary'
import PageHeader from '@/presentation/components/ui/page-header'
import MetricCard from '@/presentation/components/ui/metric-card'
import StatusBadge from '@/presentation/components/ui/status-badge'

// ─── Mock Data ───────────────────────────────────────────────────────────────

const generateLatencyData = () => {
  const now = Date.now()
  return Array.from({ length: 24 }, (_, i) => ({
    time: new Date(now - (23 - i) * 5 * 60 * 1000).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    }),
    p50: 4 + Math.random() * 3,
    p95: 12 + Math.random() * 8,
    p99: 25 + Math.random() * 15,
  }))
}

const storageData = [
  { name: 'telemetry_readings', used: 890, total: 1024, color: '#3B82F6' },
  { name: 'alerts', used: 45, total: 128, color: '#8B5CF6' },
  { name: 'devices', used: 2.1, total: 16, color: '#10B981' },
  { name: 'device_configs', used: 1.8, total: 16, color: '#F59E0B' },
  { name: 'system_logs', used: 124, total: 256, color: '#EF4444' },
  { name: 'indexes', used: 133, total: 256, color: '#06B6D4' },
]

const poolConnections = Array.from({ length: 20 }, (_, i) => ({
  id: i + 1,
  state: i < 12 ? 'active' : i < 16 ? 'idle' : 'reserved',
  query: i < 12 ? ['SELECT', 'INSERT', 'UPDATE', 'DELETE'][Math.floor(Math.random() * 4)] : null,
  duration: i < 12 ? Math.floor(Math.random() * 500) + 10 : null,
}))

const replicationSlots = [
  { name: 'replica_01', state: 'streaming', lag: 0.2, sent: '125.4 MB', write: '125.4 MB', flush: '125.4 MB' },
  { name: 'replica_02', state: 'streaming', lag: 0.5, sent: '125.4 MB', write: '125.3 MB', flush: '125.2 MB' },
  { name: 'replica_03', state: 'catchup', lag: 2.1, sent: '124.8 MB', write: '123.1 MB', flush: '121.5 MB' },
]

const tables = [
  { table: 'telemetry_readings', rows: 1245890, size: 890, indexSize: 124, lastVacuum: '2h ago', bloat: 'low' },
  { table: 'alerts', rows: 34567, size: 45, indexSize: 8, lastVacuum: '1h ago', bloat: 'low' },
  { table: 'devices', rows: 156, size: 2.1, indexSize: 0.5, lastVacuum: '3h ago', bloat: 'none' },
  { table: 'device_configs', rows: 156, size: 1.8, indexSize: 0.3, lastVacuum: '3h ago', bloat: 'none' },
  { table: 'audit_log', rows: 89234, size: 67, indexSize: 12, lastVacuum: '30m ago', bloat: 'medium' },
]

const slowQueries = [
  {
    query: 'SELECT * FROM telemetry_readings WHERE device_id = $1 ORDER BY timestamp DESC LIMIT $2',
    avgTime: 45.2,
    calls: 1240,
    totalTime: '55.8s',
    startTime: '14:32:18',
  },
  {
    query: 'SELECT COUNT(*) FROM alerts WHERE acknowledged = false AND severity = $1',
    avgTime: 12.4,
    calls: 3600,
    totalTime: '43.2s',
    startTime: '14:31:05',
  },
  {
    query: 'INSERT INTO telemetry_readings (device_id, timestamp, values) VALUES ($1, $2, $3)',
    avgTime: 8.1,
    calls: 86400,
    totalTime: '11.5m',
    startTime: '14:33:01',
  },
  {
    query: 'UPDATE devices SET last_seen = $1, status = $2 WHERE device_id = $3',
    avgTime: 5.7,
    calls: 4200,
    totalTime: '4.0s',
    startTime: '14:32:45',
  },
]

// ─── Animation Variants ──────────────────────────────────────────────────────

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

const expandVariants = {
  collapsed: { height: 0, opacity: 0 },
  expanded: {
    height: 'auto',
    opacity: 1,
    transition: {
      height: { duration: 0.3, ease: 'easeOut' },
      opacity: { duration: 0.2 },
    },
  },
}

// ─── Custom Tooltip ──────────────────────────────────────────────────────────

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }) {
  if (!active || !payload) return null

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 4 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      className="glass-strong rounded-lg p-3 shadow-glow-md"
      role="tooltip"
    >
      <p className="mb-2 text-xs font-medium text-text-secondary">{label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center justify-between gap-4 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="text-text-secondary">{entry.name}</span>
          </span>
          <span className="font-mono font-medium text-text-primary">{entry.value.toFixed(1)}ms</span>
        </div>
      ))}
    </motion.div>
  )
}

// ─── Pool Connection Dot ─────────────────────────────────────────────────────

function PoolConnectionDot({ connection, index }: { connection: typeof poolConnections[0]; index: number }) {
  const stateConfig = {
    active: { color: 'bg-status-success', label: 'Active', glow: 'shadow-glow-success' },
    idle: { color: 'bg-text-secondary', label: 'Idle', glow: '' },
    reserved: { color: 'bg-accent', label: 'Reserved', glow: 'shadow-glow-sm' },
  }

  const config = stateConfig[connection.state as keyof typeof stateConfig]

  return (
    <motion.div
      className={clsx(
        'relative h-3 w-3 rounded-full',
        config.color,
        config.glow
      )}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      whileHover={{ scale: 1.4 }}
      role="img"
      aria-label={`${config.label} connection`}
    >
      {connection.state === 'active' && (
        <span
          className={clsx('absolute inline-flex h-full w-full animate-ping rounded-full opacity-50', config.color)}
          aria-hidden="true"
        />
      )}
    </motion.div>
  )
}

// ─── Storage Bar Component ───────────────────────────────────────────────────

function StorageBar({ name, used, total, color, unit = 'MB' }: { name: string; used: number; total: number; color: string; unit?: string }) {
  const percentage = (used / total) * 100
  const isWarning = percentage > 80
  const isCritical = percentage > 90

  return (
    <motion.div
      className="group"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-xs font-mono text-text-secondary group-hover:text-text-primary transition-colors">
          {name}
        </span>
        <span className="text-xs font-mono text-text-secondary">
          {used} / {total} {unit}
        </span>
      </div>
      <div className="relative h-2 w-full overflow-hidden rounded-full bg-bg-secondary">
        <motion.div
          className={clsx('absolute inset-y-0 left-0 rounded-full', {
            'bg-status-success': !isWarning && !isCritical,
            'bg-status-warning': isWarning && !isCritical,
            'bg-status-danger': isCritical,
          })}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
          style={{ backgroundColor: isWarning ? undefined : color }}
        />
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-white/20 to-transparent"
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
        />
      </div>
      <div className="mt-1 flex justify-end">
        <span className={clsx('text-xs font-mono', {
          'text-status-success': !isWarning && !isCritical,
          'text-status-warning': isWarning && !isCritical,
          'text-status-danger': isCritical,
        })}>
          {percentage.toFixed(1)}%
        </span>
      </div>
    </motion.div>
  )
}

// ─── Replication Status Card ─────────────────────────────────────────────────

function ReplicationCard() {
  const [isExpanded, setIsExpanded] = useState(true)

  const avgLag = replicationSlots.reduce((sum, s) => sum + s.lag, 0) / replicationSlots.length
  const hasIssue = replicationSlots.some((s) => s.state === 'catchup' || s.lag > 1)

  return (
    <motion.section
      className="glass overflow-hidden rounded-xl border border-white/5"
      variants={itemVariants}
      initial="hidden"
      animate="visible"
      aria-labelledby="replication-heading"
    >
      <motion.button
        className="flex w-full items-center justify-between px-5 py-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
        onClick={() => setIsExpanded(!isExpanded)}
        whileHover={{ backgroundColor: 'rgba(59, 130, 246, 0.05)' }}
        aria-expanded={isExpanded}
        aria-controls="replication-content"
      >
        <div className="flex items-center gap-3">
          <motion.div
            className={clsx(
              'flex h-9 w-9 items-center justify-center rounded-lg',
              hasIssue ? 'bg-status-warning/10' : 'bg-status-success/10'
            )}
            whileHover={{ scale: 1.1, rotate: 5 }}
          >
            <Repeat className={clsx('h-4 w-4', hasIssue ? 'text-status-warning' : 'text-status-success')} />
          </motion.div>
          <div>
            <h2 id="replication-heading" className="text-sm font-medium text-text-primary">
              Replication Status
            </h2>
            <p className="text-xs text-text-secondary">
              {replicationSlots.length} replicas · Avg lag: {avgLag.toFixed(1)}ms
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={hasIssue ? 'degraded' : 'healthy'} pulse={hasIssue} />
          <motion.div
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={{ duration: 0.2 }}
          >
            <ChevronDown className="h-4 w-4 text-text-secondary" />
          </motion.div>
        </div>
      </motion.button>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            id="replication-content"
            variants={expandVariants}
            initial="collapsed"
            animate="expanded"
            exit="collapsed"
            className="overflow-hidden"
          >
            <div className="border-t border-white/5 px-5 py-4">
              <div className="grid gap-3">
                {replicationSlots.map((slot, i) => (
                  <motion.div
                    key={slot.name}
                    className="glass rounded-lg p-3"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: i * 0.08 }}
                    whileHover={{ scale: 1.01 }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Server className="h-3.5 w-3.5 text-text-secondary" />
                        <span className="text-xs font-mono font-medium text-text-primary">{slot.name}</span>
                      </div>
                      <StatusBadge
                        status={slot.state === 'streaming' ? 'healthy' : 'degraded'}
                        pulse={slot.state !== 'streaming'}
                      />
                    </div>
                    <div className="grid grid-cols-4 gap-2 text-xs">
                      <div>
                        <p className="text-text-secondary mb-0.5">Lag</p>
                        <p className={clsx('font-mono font-medium', {
                          'text-status-success': slot.lag < 1,
                          'text-status-warning': slot.lag >= 1 && slot.lag < 5,
                          'text-status-danger': slot.lag >= 5,
                        })}>
                          {slot.lag}ms
                        </p>
                      </div>
                      <div>
                        <p className="text-text-secondary mb-0.5">Sent</p>
                        <p className="font-mono font-medium text-text-primary">{slot.sent}</p>
                      </div>
                      <div>
                        <p className="text-text-secondary mb-0.5">Write</p>
                        <p className="font-mono font-medium text-text-primary">{slot.write}</p>
                      </div>
                      <div>
                        <p className="text-text-secondary mb-0.5">Flush</p>
                        <p className="font-mono font-medium text-text-primary">{slot.flush}</p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  )
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function PostgresPage() {
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [latencyData, setLatencyData] = useState(generateLatencyData)

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true)
    setTimeout(() => {
      setLatencyData(generateLatencyData())
      setIsRefreshing(false)
      toast.success('PostgreSQL metrics refreshed', {
        description: 'Latest data loaded successfully',
        duration: 3000,
      })
    }, 600)
  }, [])

  const stats = useMemo(() => ({
    connections: { active: 12, idle: 4, reserved: 4, total: 20 },
    queriesPerSecond: 1247,
    cacheHitRate: 99.7,
    uptime: '14d 6h 23m',
    version: 'PostgreSQL 16.2',
    dbSize: '1.8 GB',
    replicationLag: '0.5ms',
    activeLocks: 0,
  }), [])

  return (
    <PageErrorBoundary>
      <motion.div
        className="space-y-6"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        role="region"
        aria-label="PostgreSQL monitoring dashboard"
      >
        <PageHeader
          title="PostgreSQL"
          description="Database health, connection pools, query performance & replication status"
          actions={
            <motion.button
              className="btn-secondary gap-2"
              onClick={handleRefresh}
              disabled={isRefreshing}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              aria-label="Refresh metrics"
            >
              <motion.div
                animate={{ rotate: isRefreshing ? 360 : 0 }}
                transition={{ duration: 0.6, ease: 'linear' }}
              >
                <RefreshCw className="h-4 w-4" />
              </motion.div>
              <span>Refresh</span>
            </motion.button>
          }
        />

        {/* Metric Cards */}
        <motion.div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          variants={containerVariants}
        >
          <motion.div variants={itemVariants}>
            <MetricCard
              title="Connections"
              value={`${stats.connections.active}/${stats.connections.total}`}
              icon={<Wifi className="h-5 w-5" />}
              status="success"
              trend="up"
              trendValue="+2 from last hour"
              sparkline={[8, 10, 9, 11, 12, 14, 12, 15, 13, 12]}
            />
          </motion.div>

          <motion.div variants={itemVariants}>
            <MetricCard
              title="Queries/sec"
              value={stats.queriesPerSecond}
              icon={<Zap className="h-5 w-5" />}
              status="info"
              trend="up"
              trendValue="+12% vs last hour"
              sparkline={[980, 1050, 1120, 1080, 1180, 1240, 1190, 1247, 1210, 1247]}
            />
          </motion.div>

          <motion.div variants={itemVariants}>
            <MetricCard
              title="Cache Hit Rate"
              value={`${stats.cacheHitRate}%`}
              icon={<Activity className="h-5 w-5" />}
              status="success"
              sparkline={[99.2, 99.4, 99.5, 99.6, 99.7, 99.7, 99.8, 99.7, 99.7, 99.7]}
            />
          </motion.div>

          <motion.div variants={itemVariants}>
            <MetricCard
              title="Replication Lag"
              value={stats.replicationLag}
              icon={<Repeat className="h-5 w-5" />}
              status="success"
              sparkline={[0.3, 0.2, 0.4, 0.5, 0.3, 0.2, 0.4, 0.5, 0.3, 0.5]}
            />
          </motion.div>
        </motion.div>

        {/* Query Latency Chart */}
        <motion.section
          className="glass rounded-xl border border-white/5 p-5"
          variants={itemVariants}
          initial="hidden"
          animate="visible"
          aria-labelledby="latency-heading"
        >
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 id="latency-heading" className="text-sm font-medium text-text-primary flex items-center gap-2">
                <Clock className="h-4 w-4 text-accent" />
                Query Latency Percentiles
              </h2>
              <p className="mt-0.5 text-xs text-text-secondary">Last 2 hours · p50, p95, p99 response times</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-accent" />
                <span className="text-text-secondary">p50</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-status-warning" />
                <span className="text-text-secondary">p95</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-status-danger" />
                <span className="text-text-secondary">p99</span>
              </span>
            </div>
          </div>

          <motion.div
            className="h-56"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={latencyData} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="p50Gradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="p95Gradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#F59E0B" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="p99Gradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#EF4444" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#EF4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(75, 85, 99, 0.3)" vertical={false} />
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 10, fill: '#9CA3AF' }}
                  axisLine={{ stroke: 'rgba(75, 85, 99, 0.3)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#9CA3AF' }}
                  axisLine={false}
                  tickLine={false}
                  unit="ms"
                />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="p50"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  fill="url(#p50Gradient)"
                  dot={false}
                  activeDot={{ r: 4, fill: '#3B82F6', stroke: '#1F2937', strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="p95"
                  stroke="#F59E0B"
                  strokeWidth={2}
                  fill="url(#p95Gradient)"
                  dot={false}
                  activeDot={{ r: 4, fill: '#F59E0B', stroke: '#1F2937', strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="p99"
                  stroke="#EF4444"
                  strokeWidth={2}
                  fill="url(#p99Gradient)"
                  dot={false}
                  activeDot={{ r: 4, fill: '#EF4444', stroke: '#1F2937', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>
        </motion.section>

        {/* Connection Pool & Storage Row */}
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Connection Pool Visualization */}
          <motion.section
            className="glass rounded-xl border border-white/5 p-5"
            variants={itemVariants}
            initial="hidden"
            animate="visible"
            aria-labelledby="pool-heading"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 id="pool-heading" className="text-sm font-medium text-text-primary flex items-center gap-2">
                  <Server className="h-4 w-4 text-accent" />
                  Connection Pool
                </h2>
                <p className="mt-0.5 text-xs text-text-secondary">
                  {stats.connections.active} active · {stats.connections.idle} idle · {stats.connections.reserved} reserved
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-status-success" />
                  <span className="text-text-secondary">Active</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-text-secondary" />
                  <span className="text-text-secondary">Idle</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-accent" />
                  <span className="text-text-secondary">Reserved</span>
                </span>
              </div>
            </div>

            {/* Pool Grid */}
            <div className="grid grid-cols-10 gap-1.5 mb-4" role="grid" aria-label="Connection pool visualization">
              {poolConnections.map((conn, i) => (
                <PoolConnectionDot key={conn.id} connection={conn} index={i} />
              ))}
            </div>

            {/* Active Queries */}
            <div className="border-t border-white/5 pt-3">
              <p className="text-xs text-text-secondary mb-2">Active Queries</p>
              <div className="space-y-1.5">
                {poolConnections
                  .filter((c) => c.state === 'active')
                  .slice(0, 4)
                  .map((conn, i) => (
                    <motion.div
                      key={conn.id}
                      className="flex items-center justify-between rounded-md bg-bg-secondary/50 px-2.5 py-1.5"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, delay: i * 0.05 }}
                    >
                      <div className="flex items-center gap-2">
                        <span className={clsx('text-xs font-mono font-medium', {
                          'text-status-success': conn.query === 'SELECT',
                          'text-accent': conn.query === 'INSERT',
                          'text-status-warning': conn.query === 'UPDATE',
                          'text-status-danger': conn.query === 'DELETE',
                        })}>
                          {conn.query}
                        </span>
                        <span className="text-xs text-text-secondary">#{conn.id}</span>
                      </div>
                      <span className="text-xs font-mono text-text-secondary">{conn.duration}ms</span>
                    </motion.div>
                  ))}
              </div>
            </div>
          </motion.section>

          {/* Storage Usage */}
          <motion.section
            className="glass rounded-xl border border-white/5 p-5"
            variants={itemVariants}
            initial="hidden"
            animate="visible"
            aria-labelledby="storage-heading"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 id="storage-heading" className="text-sm font-medium text-text-primary flex items-center gap-2">
                  <HardDrive className="h-4 w-4 text-accent" />
                  Storage Usage
                </h2>
                <p className="mt-0.5 text-xs text-text-secondary">1.8 GB of 2.0 GB allocated (90%)</p>
              </div>
              <span className="badge badge-warning">90% used</span>
            </div>

            <div className="space-y-4">
              {storageData.map((item, i) => (
                <motion.div
                  key={item.name}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.06 }}
                >
                  <StorageBar
                    name={item.name}
                    used={item.used}
                    total={item.total}
                    color={item.color}
                  />
                </motion.div>
              ))}
            </div>
          </motion.section>
        </div>

        {/* Replication Status */}
        <ReplicationCard />

        {/* Tables & Slow Queries Row */}
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Tables */}
          <motion.section
            className="glass rounded-xl border border-white/5 overflow-hidden"
            variants={itemVariants}
            initial="hidden"
            animate="visible"
            aria-labelledby="tables-heading"
          >
            <div className="border-b border-white/5 px-5 py-4">
              <h2 id="tables-heading" className="text-sm font-medium text-text-primary flex items-center gap-2">
                <Database className="h-4 w-4 text-accent" />
                Tables
              </h2>
              <p className="mt-0.5 text-xs text-text-secondary">Top tables by size</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm" role="table">
                <thead className="border-b border-white/5 bg-bg-secondary/50 text-xs text-text-secondary">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Table</th>
                    <th className="px-4 py-2.5 font-medium">Rows</th>
                    <th className="px-4 py-2.5 font-medium">Size</th>
                    <th className="px-4 py-2.5 font-medium">Index</th>
                    <th className="px-4 py-2.5 font-medium">Vacuum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {tables.map((t, i) => (
                    <motion.tr
                      key={t.table}
                      className="hover:bg-white/[0.02] transition-colors"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.2, delay: i * 0.04 }}
                    >
                      <td className="px-4 py-2.5 font-mono text-xs text-text-primary">{t.table}</td>
                      <td className="px-4 py-2.5 text-xs text-text-secondary">{t.rows.toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-xs text-text-secondary">{t.size} MB</td>
                      <td className="px-4 py-2.5 text-xs text-text-secondary">{t.indexSize} MB</td>
                      <td className="px-4 py-2.5 text-xs text-text-secondary">{t.lastVacuum}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.section>

          {/* Slow Queries */}
          <motion.section
            className="glass rounded-xl border border-white/5 overflow-hidden"
            variants={itemVariants}
            initial="hidden"
            animate="visible"
            aria-labelledby="slow-queries-heading"
          >
            <div className="border-b border-white/5 px-5 py-4">
              <h2 id="slow-queries-heading" className="text-sm font-medium text-text-primary flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-status-warning" />
                Slow Queries
              </h2>
              <p className="mt-0.5 text-xs text-text-secondary">Last 24 hours · Top by total time</p>
            </div>
            <div className="divide-y divide-white/5">
              {slowQueries.map((q, i) => (
                <motion.div
                  key={i}
                  className="px-5 py-3 hover:bg-white/[0.02] transition-colors"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.06 }}
                >
                  <div className="flex items-start justify-between gap-3 mb-1.5">
                    <p className="font-mono text-xs text-text-primary leading-relaxed line-clamp-2 flex-1">
                      {q.query}
                    </p>
                    <span className={clsx('badge shrink-0', {
                      'badge-danger': q.avgTime > 30,
                      'badge-warning': q.avgTime > 10 && q.avgTime <= 30,
                      'badge-info': q.avgTime <= 10,
                    })}>
                      {q.avgTime}ms
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-text-secondary">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {q.calls.toLocaleString()} calls
                    </span>
                    <span>Total: {q.totalTime}</span>
                    <span className="text-text-muted">@ {q.startTime}</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.section>
        </div>

        {/* Footer Info */}
        <motion.footer
          className="flex items-center justify-between text-xs text-text-muted pt-2"
          variants={itemVariants}
          initial="hidden"
          animate="visible"
        >
          <div className="flex items-center gap-4">
            <span>{stats.version}</span>
            <span>Uptime: {stats.uptime}</span>
            <span>Active locks: {stats.activeLocks}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle className="h-3 w-3 text-status-success" />
            <span>All systems operational</span>
          </div>
        </motion.footer>
      </motion.div>
    </PageErrorBoundary>
  )
}
