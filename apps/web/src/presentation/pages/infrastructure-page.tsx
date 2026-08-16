import { useMemo, useState, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Database,
  Server,
  HardDrive,
  Radio,
  ArrowLeftRight,
  RefreshCw,
  Activity,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  Cpu,
  Wifi,
  Hash,
  TrendingUp,
  TrendingDown,
} from 'lucide-react'
import { useHealth } from '@/application/hooks/use-health'
import { useOnlineStatus } from '@/application/hooks/use-online-status'
import { infraServicesMock, type InfraServiceInfo } from '@/infrastructure/mocks/infra-services'
import MetricCard from '@/presentation/components/ui/metric-card'
import StatusBadge from '@/presentation/components/ui/status-badge'
import LoadingSpinner from '@/presentation/components/ui/loading-spinner'
import PageHeader from '@/presentation/components/ui/page-header'
import { PageErrorBoundary } from '@/presentation/error-boundaries/page-error-boundary'
import { toast } from 'sonner'
import { useVirtualizer } from '@tanstack/react-virtual'
import clsx from 'clsx'

// ---------------------------------------------------------------------------
// Service type → icon mapping
// ---------------------------------------------------------------------------
const serviceTypeIcons: Record<InfraServiceInfo['type'], React.ComponentType<{ className?: string }>> = {
  kafka: Database,
  rabbitmq: ArrowLeftRight,
  postgres: HardDrive,
  mqtt: Radio,
  zookeeper: Server,
}

const serviceTypeLabels: Record<InfraServiceInfo['type'], string> = {
  kafka: 'Message Broker',
  rabbitmq: 'Message Queue',
  postgres: 'Database',
  mqtt: 'IoT Broker',
  zookeeper: 'Coordination',
}

// ---------------------------------------------------------------------------
// Deterministic sparkline generator (seeded by service name)
// ---------------------------------------------------------------------------
function generateSparkline(seed: string, points = 24): number[] {
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash) + seed.charCodeAt(i)
    hash |= 0
  }
  const data: number[] = []
  let value = 12 + (Math.abs(hash) % 20)
  for (let i = 0; i < points; i++) {
    const wave = Math.sin(i * 0.4 + hash * 0.07) * 6
    const noise = ((Math.abs(hash >> (i % 8)) % 7) - 3)
    value = Math.max(2, Math.min(60, value + wave * 0.15 + noise * 0.3))
    data.push(Math.round(value * 10) / 10)
  }
  return data
}

// ---------------------------------------------------------------------------
// Animated Sparkline
// ---------------------------------------------------------------------------
function Sparkline({ data, status = 'success' }: { data: number[]; status?: 'success' | 'warning' | 'danger' }) {
  if (!data || data.length < 2) return null

  const width = 120
  const height = 36
  const max = Math.max(...data)
  const min = Math.min(...data)
  const range = max - min || 1

  const points = data.map((v, i) => ({
    x: (i / (data.length - 1)) * width,
    y: height - ((v - min) / range) * (height - 6) - 3,
  }))

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const areaD = `${pathD} L ${width} ${height} L 0 ${height} Z`

  const strokeColor = { success: '#10B981', warning: '#F59E0B', danger: '#EF4444' }[status]
  const gradientId = `spark-${status}-${Math.random().toString(36).slice(2, 8)}`

  return (
    <motion.div
      className="relative h-9 w-full overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.3 }}
    >
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.35" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.path
          d={areaD}
          fill={`url(#${gradientId})`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
        />
        <motion.path
          d={pathD}
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.2, delay: 0.2, ease: 'easeOut' }}
        />
        <motion.circle
          cx={points[points.length - 1].x}
          cy={points[points.length - 1].y}
          r="2.5"
          fill={strokeColor}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.3, delay: 1.2 }}
        />
      </svg>
    </motion.div>
  )
}

// ---------------------------------------------------------------------------
// Animated Service Card
// ---------------------------------------------------------------------------
function ServiceCard({
  service,
  index,
  sparkline,
}: {
  service: InfraServiceInfo & { latency: number }
  index: number
  sparkline: number[]
}) {
  const [focused, setFocused] = useState(false)
  const Icon = serviceTypeIcons[service.type] ?? Server
  const isHealthy = service.status === 'healthy'
  const isDegraded = service.status === 'degraded'
  const status: 'success' | 'warning' | 'danger' = isHealthy ? 'success' : isDegraded ? 'warning' : 'danger'

  return (
    <motion.article
      role="article"
      tabIndex={0}
      aria-label={`${service.name} service: ${service.status}, port ${service.port}`}
      className={clsx(
        'group relative overflow-hidden rounded-xl border bg-gradient-glass p-5 backdrop-blur-md',
        'cursor-pointer outline-none transition-colors duration-300',
        'focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary',
        isHealthy && 'border-status-success/20 hover:border-status-success/40',
        isDegraded && 'border-status-warning/20 hover:border-status-warning/40',
        service.status === 'unhealthy' && 'border-status-danger/20 hover:border-status-danger/40',
      )}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: index * 0.08, ease: [0.25, 0.46, 0.45, 0.94] }}
      whileHover={{ scale: 1.02, y: -4 }}
      whileTap={{ scale: 0.98 }}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      {/* Status glow orb */}
      <motion.div
        className={clsx(
          'absolute -right-6 -top-6 h-20 w-20 rounded-full blur-2xl',
          isHealthy && 'bg-status-success/30',
          isDegraded && 'bg-status-warning/30',
          service.status === 'unhealthy' && 'bg-status-danger/30',
        )}
        animate={{ opacity: focused ? 0.8 : 0.3, scale: focused ? 1.2 : 1 }}
        transition={{ duration: 0.4 }}
        aria-hidden="true"
      />

      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <motion.div
              className={clsx(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border',
                'bg-gradient-to-br from-white/8 to-white/0',
                isHealthy && 'border-status-success/30 text-status-success',
                isDegraded && 'border-status-warning/30 text-status-warning',
                service.status === 'unhealthy' && 'border-status-danger/30 text-status-danger',
              )}
              whileHover={{ scale: 1.1, rotate: 8 }}
              transition={{ type: 'spring', stiffness: 400, damping: 15 }}
              aria-hidden="true"
            >
              <Icon className="h-5 w-5" />
            </motion.div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-text-primary">{service.name}</h3>
              <p className="truncate text-xs font-mono text-text-secondary">{serviceTypeLabels[service.type]}</p>
            </div>
          </div>
          <StatusBadge status={service.status} pulse={!isHealthy} />
        </div>

        {/* Metrics row */}
        <div className="mt-4 grid grid-cols-3 gap-3">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-text-secondary">Port</p>
            <p className="mt-0.5 font-mono text-sm font-medium text-text-primary">{service.port}</p>
          </div>
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-text-secondary">Latency</p>
            <p className={clsx(
              'mt-0.5 font-mono text-sm font-medium',
              service.latency < 20 ? 'text-status-success' : service.latency < 50 ? 'text-status-warning' : 'text-status-danger',
            )}>
              {service.latency}ms
            </p>
          </div>
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-text-secondary">Uptime</p>
            <p className="mt-0.5 font-mono text-sm font-medium text-text-primary">99.98%</p>
          </div>
        </div>

        {/* Sparkline */}
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[10px] font-medium uppercase tracking-wider text-text-secondary">Throughput</span>
            <span className="font-mono text-[10px] text-text-secondary">
              {sparkline[sparkline.length - 1]?.toFixed(1)} msg/s
            </span>
          </div>
          <Sparkline data={sparkline} status={status} />
        </div>
      </div>

      {/* Bottom accent line */}
      <motion.div
        className={clsx(
          'absolute bottom-0 left-0 h-0.5',
          isHealthy && 'bg-gradient-to-r from-status-success to-emerald-400',
          isDegraded && 'bg-gradient-to-r from-status-warning to-amber-400',
          service.status === 'unhealthy' && 'bg-gradient-to-r from-status-danger to-red-400',
        )}
        initial={{ width: '0%' }}
        animate={{ width: '100%' }}
        transition={{ duration: 0.9, delay: index * 0.08 + 0.3, ease: 'easeOut' }}
        aria-hidden="true"
      />
    </motion.article>
  )
}

// ---------------------------------------------------------------------------
// Interactive Status Grid (health checks)
// ---------------------------------------------------------------------------
function StatusGrid({ checks }: { checks: Array<{ service: string; status: 'healthy' | 'unhealthy' | 'degraded' | 'unknown'; latency?: number }> }) {
  const [expanded, setExpanded] = useState<string | null>(null)

  const toggle = useCallback((service: string) => {
    setExpanded((prev) => (prev === service ? null : service))
  }, [])

  return (
    <div className="rounded-xl border border-bg-border bg-gradient-glass p-5 backdrop-blur-md">
      <h3 className="mb-4 flex items-center gap-2 text-sm font-medium text-text-secondary">
        <Activity className="h-4 w-4 text-accent" aria-hidden="true" />
        Health Checks
      </h3>
      <div className="space-y-2" role="list" aria-label="Health check statuses">
        <AnimatePresence mode="popLayout">
          {checks.map((check, i) => {
            const isOpen = expanded === check.service
            const isHealthy = check.status === 'healthy'
            return (
              <motion.div
                key={check.service}
                role="listitem"
                layout
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16 }}
                transition={{ duration: 0.3, delay: i * 0.06 }}
                className={clsx(
                  'overflow-hidden rounded-lg border transition-colors duration-200',
                  isHealthy ? 'border-status-success/15' : 'border-status-danger/15',
                )}
              >
                <button
                  type="button"
                  onClick={() => toggle(check.service)}
                  aria-expanded={isOpen}
                  aria-label={`${check.service} health check: ${check.status}`}
                  className={clsx(
                    'flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left',
                    'outline-none transition-colors duration-200 hover:bg-bg-secondary/60',
                    'focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-inset',
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <motion.span
                      className={clsx(
                        'flex h-2.5 w-2.5 shrink-0 rounded-full',
                        check.status === 'healthy' && 'bg-status-success',
                        check.status === 'degraded' && 'bg-status-warning',
                        check.status === 'unhealthy' && 'bg-status-danger',
                        check.status === 'unknown' && 'bg-text-secondary',
                      )}
                      animate={check.status === 'unhealthy' ? { scale: [1, 1.3, 1], opacity: [1, 0.6, 1] } : {}}
                      transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                      aria-hidden="true"
                    />
                    <span className="truncate font-mono text-sm text-text-primary">{check.service}</span>
                  </div>
                  <StatusBadge status={check.status} pulse={!isHealthy} />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key={`${check.service}-detail`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: 'easeInOut' }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-bg-border bg-bg-secondary/40 px-3 py-2.5">
                        <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                          <div className="flex items-center gap-1.5">
                            <Clock className="h-3 w-3 text-text-secondary" aria-hidden="true" />
                            <dt className="text-text-secondary">Checked</dt>
                            <dd className="ml-auto font-mono text-text-primary">just now</dd>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Wifi className="h-3 w-3 text-text-secondary" aria-hidden="true" />
                            <dt className="text-text-secondary">Latency</dt>
                            <dd className="ml-auto font-mono text-text-primary">{check.latency ?? '<1'}ms</dd>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Hash className="h-3 w-3 text-text-secondary" aria-hidden="true" />
                            <dt className="text-text-secondary">Endpoint</dt>
                            <dd className="ml-auto font-mono text-text-primary">/health</dd>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Cpu className="h-3 w-3 text-text-secondary" aria-hidden="true" />
                            <dt className="text-text-secondary">Checks</dt>
                            <dd className="ml-auto font-mono text-text-primary">5/5 passed</dd>
                          </div>
                        </dl>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Virtualized Details Table
// ---------------------------------------------------------------------------
function DetailsTable({ services }: { services: Array<InfraServiceInfo & { latency: number }> }) {
  const parentRef = useRef<HTMLDivElement>(null)

  const rowVirtualizer = useVirtualizer({
    count: services.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 48,
    overscan: 5,
  })

  return (
    <div className="rounded-xl border border-bg-border bg-gradient-glass p-5 backdrop-blur-md">
      <h3 className="mb-4 flex items-center gap-2 text-sm font-medium text-text-secondary">
        <Server className="h-4 w-4 text-accent" aria-hidden="true" />
        Infrastructure Details
      </h3>
      <div className="overflow-hidden rounded-lg border border-bg-border">
        {/* Sticky header */}
        <div className="grid grid-cols-12 gap-2 border-b border-bg-border bg-bg-secondary px-4 py-2.5 text-xs font-medium uppercase tracking-wider text-text-secondary">
          <span className="col-span-4">Service</span>
          <span className="col-span-3">Type</span>
          <span className="col-span-2">Port</span>
          <span className="col-span-1">Latency</span>
          <span className="col-span-2 text-right">Status</span>
        </div>
        {/* Virtualized rows */}
        <div ref={parentRef} className="h-64 overflow-auto" role="table" aria-label="Infrastructure services">
          <div style={{ height: rowVirtualizer.getTotalSize(), position: 'relative', width: '100%' }}>
            {rowVirtualizer.getVirtualItems().map((virtualRow) => {
              const svc = services[virtualRow.index]
              const TrendIcon = svc.latency < 20 ? TrendingUp : TrendingDown
              const trendColor = svc.latency < 20 ? 'text-status-success' : 'text-status-warning'
              return (
                <motion.div
                  key={svc.name}
                  role="row"
                  aria-rowindex={virtualRow.index + 1}
                  className="absolute left-0 top-0 grid w-full grid-cols-12 gap-2 border-b border-bg-border/50 px-4 py-2.5 transition-colors duration-150 hover:bg-bg-secondary/50"
                  style={{ height: virtualRow.size, transform: `translateY(${virtualRow.start}px)` }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3, delay: virtualRow.index * 0.04 }}
                >
                  <span role="cell" className="col-span-4 flex items-center gap-2 truncate font-mono text-sm text-text-primary">
                    {svc.name}
                  </span>
                  <span role="cell" className="col-span-3 flex items-center truncate text-sm text-text-secondary">
                    {serviceTypeLabels[svc.type]}
                  </span>
                  <span role="cell" className="col-span-2 flex items-center font-mono text-sm text-text-secondary">
                    {svc.port}
                  </span>
                  <span role="cell" className="col-span-1 flex items-center gap-1 font-mono text-sm text-text-primary">
                    <TrendIcon className={clsx('h-3 w-3', trendColor)} aria-hidden="true" />
                    {svc.latency}ms
                  </span>
                  <span role="cell" className="col-span-2 flex items-center justify-end">
                    <StatusBadge status={svc.status} />
                  </span>
                </motion.div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------
export default function InfrastructurePage() {
  const { data: health, loading, error, refetch } = useHealth()
  const isOnline = useOnlineStatus()

  // Enrich mock services with simulated latency
  const services = useMemo(
    () => infraServicesMock.map((s, i) => ({ ...s, latency: 4 + ((i * 7 + s.port) % 40) })),
    [],
  )

  const sparklines = useMemo(
    () => Object.fromEntries(services.map((s) => [s.name, generateSparkline(s.name)])),
    [services],
  )

  // Derive health checks from API or fallback to mock
  const healthChecks = useMemo(() => {
    if (health?.checks && health.checks.length > 0) {
      return health.checks.map((c) => ({
        service: c.service,
        status: c.status,
        latency: c.details && typeof c.details === 'object' && 'latency' in c.details
          ? Number((c.details as Record<string, unknown>).latency) || undefined
          : undefined,
      }))
    }
    return services.map((s) => ({ service: s.name, status: s.status, latency: s.latency }))
  }, [health, services])

  // Aggregate metrics
  const metrics = useMemo(() => {
    const total = services.length
    const healthy = services.filter((s) => s.status === 'healthy').length
    const degraded = services.filter((s) => s.status === 'degraded').length
    const unhealthy = services.filter((s) => s.status === 'unhealthy').length
    const avgLatency = Math.round(services.reduce((sum, s) => sum + s.latency, 0) / total)
    return { total, healthy, degraded, unhealthy, avgLatency }
  }, [services])

  const handleRefresh = useCallback(() => {
    refetch()
    toast.success('Infrastructure refreshed', {
      description: 'Latest health status loaded.',
      icon: <RefreshCw className="h-4 w-4" />,
      duration: 3000,
    })
  }, [refetch])

  const headerActions = (
    <div className="flex items-center gap-2">
      <motion.button
        type="button"
        onClick={handleRefresh}
        disabled={loading}
        className="btn btn-secondary gap-2"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        aria-label="Refresh infrastructure status"
      >
        <motion.span animate={loading ? { rotate: 360 } : { rotate: 0 }} transition={loading ? { duration: 1, repeat: Infinity, ease: 'linear' } : { duration: 0.3 }}>
          <RefreshCw className="h-4 w-4" />
        </motion.span>
        Refresh
      </motion.button>
    </div>
  )

  if (loading && !health) {
    return <LoadingSpinner label="Loading infrastructure status..." />
  }

  return (
    <PageErrorBoundary>
      <div>
        <PageHeader
          title="Infrastructure"
          description="System infrastructure health, metrics, and real-time performance"
          actions={headerActions}
        />

        {/* Online status banner */}
        <AnimatePresence>
          {!isOnline && (
            <motion.div
              role="alert"
              aria-live="assertive"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="mb-4 flex items-center gap-2 rounded-lg border border-status-warning/30 bg-status-warning/10 px-4 py-2.5 text-sm text-status-warning"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>You are offline. Showing last known infrastructure state.</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error banner */}
        <AnimatePresence>
          {error && (
            <motion.div
              role="alert"
              aria-live="polite"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="mb-4 flex items-center gap-2 rounded-lg border border-status-danger/30 bg-status-danger/10 px-4 py-2.5 text-sm text-status-danger"
            >
              <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Failed to load health status: {error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Metric cards */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <MetricCard
            title="Total Services"
            value={metrics.total}
            status="info"
            icon={<Server className="h-5 w-5" />}
          />
          <MetricCard
            title="Healthy"
            value={metrics.healthy}
            status="success"
            trend="up"
            trendValue={`${Math.round((metrics.healthy / metrics.total) * 100)}%`}
            sparkline={sparklines['Kafka']}
            icon={<CheckCircle className="h-5 w-5" />}
          />
          <MetricCard
            title="Degraded"
            value={metrics.degraded}
            status={metrics.degraded > 0 ? 'warning' : 'success'}
            sparkline={metrics.degraded > 0 ? sparklines['Zookeeper'] : undefined}
            icon={<AlertTriangle className="h-5 w-5" />}
          />
          <MetricCard
            title="Unhealthy"
            value={metrics.unhealthy}
            status={metrics.unhealthy > 0 ? 'danger' : 'success'}
            sparkline={metrics.unhealthy > 0 ? sparklines['PostgreSQL'] : undefined}
            icon={<XCircle className="h-5 w-5" />}
          />
          <MetricCard
            title="Avg Latency"
            value={`${metrics.avgLatency}ms`}
            status={metrics.avgLatency < 20 ? 'success' : metrics.avgLatency < 40 ? 'warning' : 'danger'}
            sparkline={sparklines['RabbitMQ']}
            icon={<Activity className="h-5 w-5" />}
          />
        </div>

        {/* Animated service cards */}
        <div className="mb-6">
          <motion.h2
            className="mb-4 text-sm font-medium text-text-secondary"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
          >
            Services
          </motion.h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((svc, i) => (
              <ServiceCard key={svc.name} service={svc} index={i} sparkline={sparklines[svc.name]} />
            ))}
          </div>
        </div>

        {/* Interactive status grid + virtualized table */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <StatusGrid checks={healthChecks} />
          <DetailsTable services={services} />
        </div>
      </div>
    </PageErrorBoundary>
  )
}
