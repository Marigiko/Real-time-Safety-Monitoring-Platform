import { useState, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Activity,
  RefreshCw,
  Gauge,
  Zap,
  Thermometer,
  Droplets,
  AlertTriangle,
  Cpu,
  ChevronDown,
  BarChart3,
} from 'lucide-react'
import { useTelemetry } from '@/application/hooks/use-telemetry'
import { useAlerts } from '@/application/hooks/use-alerts'
import { metricsApi } from '@/infrastructure/api/metrics-api'
import MetricCard from '@/presentation/components/ui/metric-card'
import LoadingSpinner from '@/presentation/components/ui/loading-spinner'
import EmptyState from '@/presentation/components/ui/empty-state'
import PageHeader from '@/presentation/components/ui/page-header'
import { PageErrorBoundary } from '@/presentation/error-boundaries/page-error-boundary'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  CartesianGrid,
  TooltipProps,
} from 'recharts'
import { toast } from 'sonner'

type TimeRange = '1h' | '6h' | '24h' | '7d'

const TIME_RANGE_OPTIONS: { value: TimeRange; label: string }[] = [
  { value: '1h', label: '1H' },
  { value: '6h', label: '6H' },
  { value: '24h', label: '24H' },
  { value: '7d', label: '7D' },
]

const TIME_RANGE_SLICE: Record<TimeRange, number> = {
  '1h': 12,
  '6h': 36,
  '24h': 72,
  '7d': 100,
}

const SEVERITY_COLORS: Record<string, string> = {
  CRITICAL: '#EF4444',
  WARNING: '#F59E0B',
  INFO: '#3B82F6',
}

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

const cardVariants = {
  hidden: { opacity: 0, y: 24, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.5,
      ease: [0.25, 0.46, 0.45, 0.94],
    },
  },
}

/* -------------------------------------------------------------------------- */
/*  Time Range Selector                                                       */
/* -------------------------------------------------------------------------- */

function TimeRangeSelector({
  value,
  onChange,
}: {
  value: TimeRange
  onChange: (range: TimeRange) => void
}) {
  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    const lastIndex = TIME_RANGE_OPTIONS.length - 1
    let nextIndex: number | null = null

    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        e.preventDefault()
        nextIndex = Math.min(index + 1, lastIndex)
        break
      case 'ArrowLeft':
      case 'ArrowUp':
        e.preventDefault()
        nextIndex = Math.max(index - 1, 0)
        break
      case 'Home':
        e.preventDefault()
        nextIndex = 0
        break
      case 'End':
        e.preventDefault()
        nextIndex = lastIndex
        break
    }

    if (nextIndex !== null) {
      onChange(TIME_RANGE_OPTIONS[nextIndex].value)
    }
  }

  return (
    <div
      role="tablist"
      aria-label="Time range selector"
      className="relative flex items-center rounded-xl bg-bg-secondary/60 p-1 border border-bg-border/40 backdrop-blur-sm"
    >
      <motion.div
        className="absolute top-1 bottom-1 rounded-lg bg-gradient-accent shadow-glow-sm"
        aria-hidden="true"
        animate={{
          left: `calc(${TIME_RANGE_OPTIONS.findIndex(o => o.value === value)} * (100% - 0.5rem) / ${TIME_RANGE_OPTIONS.length} + 0.25rem)`,
          width: `calc((100% - 0.5rem) / ${TIME_RANGE_OPTIONS.length})`,
        }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      />

      {TIME_RANGE_OPTIONS.map((option, index) => {
        const isActive = value === option.value
        return (
          <button
            key={option.value}
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`relative z-10 flex-1 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-1 focus-visible:ring-offset-bg-secondary ${
              isActive
                ? 'text-white'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Glass Chart Tooltip                                                       */
/* -------------------------------------------------------------------------- */

function ChartTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload || payload.length === 0) return null

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 4 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className="glass-strong rounded-xl px-3.5 py-2.5 shadow-card-hover border border-white/10"
    >
      {label !== undefined && (
        <p className="text-[10px] font-medium uppercase tracking-wider text-text-secondary mb-1.5">
          {String(label)}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span
              className="h-2 w-2 rounded-full flex-shrink-0"
              style={{ backgroundColor: entry.color }}
              aria-hidden="true"
            />
            <span className="text-text-secondary">{entry.name}:</span>
            <span className="font-mono font-semibold text-text-primary">
              {typeof entry.value === 'number' ? entry.value.toFixed(1) : entry.value}
            </span>
          </div>
        ))}
      </div>
    </motion.div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Chart Card                                                                */
/* -------------------------------------------------------------------------- */

interface ChartCardProps {
  title: string
  subtitle?: string
  children: React.ReactNode
  accentColor: string
  legend?: { color: string; label: string }[]
  height?: number
}

function ChartCard({
  title,
  subtitle,
  children,
  accentColor,
  legend,
  height = 220,
}: ChartCardProps) {
  return (
    <motion.div
      className="glass-strong rounded-xl p-5 shadow-card"
      whileHover={{ boxShadow: `0 10px 40px -10px ${accentColor}33` }}
      transition={{ duration: 0.3 }}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-text-secondary">{subtitle}</p>
          )}
        </div>
        {legend && legend.length > 0 && (
          <div className="flex items-center gap-3">
            {legend.map((item) => (
              <span
                key={item.label}
                className="flex items-center gap-1.5 text-xs text-text-secondary"
              >
                <span
                  className="h-2 w-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
                {item.label}
              </span>
            ))}
          </div>
        )}
      </div>
      <div style={{ height }}>{children}</div>
    </motion.div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

/** Build a sparkline array by bucketing a timestamped series into `buckets`. */
function toFrequencySparkline(
  timestamps: string[],
  buckets: number,
): number[] {
  if (timestamps.length === 0) return new Array(buckets).fill(0)

  const times = timestamps
    .map((t) => new Date(t).getTime())
    .filter((t) => !isNaN(t))
  if (times.length === 0) return new Array(buckets).fill(0)

  const min = Math.min(...times)
  const max = Math.max(...times)
  const range = max - min || 1
  const result = new Array(buckets).fill(0)

  for (const time of times) {
    const idx = Math.min(
      buckets - 1,
      Math.floor(((time - min) / range) * buckets),
    )
    result[idx] += 1
  }
  return result
}

/* -------------------------------------------------------------------------- */
/*  Metrics Page                                                              */
/* -------------------------------------------------------------------------- */

export default function MetricsPage() {
  const [timeRange, setTimeRange] = useState<TimeRange>('24h')
  const [rawMetrics, setRawMetrics] = useState<string>('')
  const [showRaw, setShowRaw] = useState(false)

  const {
    data: telemetry,
    loading: telemetryLoading,
    refetch: refetchTelemetry,
  } = useTelemetry({ limit: 100 })
  const { data: alerts, refetch: refetchAlerts } = useAlerts({ limit: 100 })

  const sliceCount = TIME_RANGE_SLICE[timeRange]
  const windowed = useMemo(
    () => (telemetry ? telemetry.slice(-sliceCount) : []),
    [telemetry, sliceCount],
  )

  const chartData = useMemo(
    () =>
      windowed.map((t, i) => ({
        label: `#${i + 1}`,
        temperature: t.temperature,
        voltage: t.voltage,
        pressure: t.pressure,
        humidity: t.humidity,
      })),
    [windowed],
  )

  const alertSeverityData = useMemo(
    () => [
      {
        name: 'CRITICAL',
        count: alerts?.filter((a) => a.severity === 'CRITICAL').length ?? 0,
      },
      {
        name: 'WARNING',
        count: alerts?.filter((a) => a.severity === 'WARNING').length ?? 0,
      },
      {
        name: 'INFO',
        count: alerts?.filter((a) => a.severity === 'INFO').length ?? 0,
      },
    ],
    [alerts],
  )

  const stats = useMemo(() => {
    if (windowed.length === 0) {
      return {
        avgTemp: 0,
        avgVoltage: 0,
        avgPressure: 0,
        avgHumidity: 0,
        maxTemp: 0,
        minTemp: 0,
      }
    }
    const sum = windowed.reduce(
      (acc, t) => ({
        temp: acc.temp + t.temperature,
        voltage: acc.voltage + t.voltage,
        pressure: acc.pressure + t.pressure,
        humidity: acc.humidity + t.humidity,
      }),
      { temp: 0, voltage: 0, pressure: 0, humidity: 0 },
    )
    const temps = windowed.map((t) => t.temperature)
    return {
      avgTemp: sum.temp / windowed.length,
      avgVoltage: sum.voltage / windowed.length,
      avgPressure: sum.pressure / windowed.length,
      avgHumidity: sum.humidity / windowed.length,
      maxTemp: Math.max(...temps),
      minTemp: Math.min(...temps),
    }
  }, [windowed])

  const uniqueDevices = useMemo(() => {
    if (!telemetry) return 0
    return new Set(telemetry.map((t) => t.deviceId)).size
  }, [telemetry])

  const criticalAlerts = alerts?.filter((a) => a.severity === 'CRITICAL') ?? []

  const tempSparkline = useMemo(
    () => windowed.map((t) => t.temperature),
    [windowed],
  )
  const voltageSparkline = useMemo(
    () => windowed.map((t) => t.voltage),
    [windowed],
  )
  const pressureSparkline = useMemo(
    () => windowed.map((t) => t.pressure),
    [windowed],
  )
  const humiditySparkline = useMemo(
    () => windowed.map((t) => t.humidity),
    [windowed],
  )
  const alertSparkline = useMemo(
    () =>
      toFrequencySparkline(
        (alerts ?? []).map((a) => a.timestamp),
        20,
      ),
    [alerts],
  )

  const handleRefresh = useCallback(() => {
    refetchTelemetry()
    refetchAlerts()
    toast.success('Metrics refreshed', {
      description: `Latest data fetched for ${timeRange} window`,
      duration: 2500,
    })
  }, [refetchTelemetry, refetchAlerts, timeRange])

  const handleFetchRaw = useCallback(async () => {
    try {
      const metrics = await metricsApi.getRawMetrics()
      setRawMetrics(metrics)
      if (!showRaw) setShowRaw(true)
      toast.success('Raw metrics fetched', {
        description: 'Prometheus payload loaded',
        duration: 2000,
      })
    } catch {
      setRawMetrics('Failed to fetch raw metrics from /metrics endpoint')
      if (!showRaw) setShowRaw(true)
      toast.error('Failed to fetch raw metrics', {
        description: 'Check API gateway connection',
      })
    }
  }, [showRaw])

  const toggleRaw = useCallback(() => setShowRaw((prev) => !prev), [])

  if (telemetryLoading) {
    return <LoadingSpinner label="Loading metrics data..." />
  }

  const rangeLabel = TIME_RANGE_OPTIONS.find((o) => o.value === timeRange)?.label ?? timeRange

  return (
    <PageErrorBoundary>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        <PageHeader
          title="Metrics"
          description="Real-time telemetry analytics and system performance"
          actions={
            <div className="flex items-center gap-3 flex-wrap">
              <TimeRangeSelector value={timeRange} onChange={setTimeRange} />
              <motion.button
                type="button"
                onClick={handleRefresh}
                className="btn btn-secondary gap-2"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                aria-label="Refresh metrics data"
              >
                <RefreshCw className="h-4 w-4" />
                <span className="hidden sm:inline">Refresh</span>
              </motion.button>
            </div>
          }
        />

        {/* Aggregated metric cards */}
        <motion.div
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
          variants={containerVariants}
          role="region"
          aria-label="Aggregated metrics"
        >
          <motion.div variants={cardVariants}>
            <MetricCard
              title="Total Readings"
              value={telemetry?.length ?? 0}
              status="info"
              trend="neutral"
              trendValue={`${windowed.length} in ${rangeLabel}`}
              sparkline={tempSparkline}
              icon={<BarChart3 className="h-5 w-5" />}
            />
          </motion.div>

          <motion.div variants={cardVariants}>
            <MetricCard
              title="Avg Temperature"
              value={`${stats.avgTemp.toFixed(1)}°C`}
              status={
                stats.avgTemp > 80 ? 'danger' : stats.avgTemp > 60 ? 'warning' : 'success'
              }
              trend={stats.avgTemp > 60 ? 'up' : 'neutral'}
              trendValue={`peak ${stats.maxTemp.toFixed(0)}°C`}
              sparkline={tempSparkline}
              icon={<Thermometer className="h-5 w-5" />}
            />
          </motion.div>

          <motion.div variants={cardVariants}>
            <MetricCard
              title="Avg Voltage"
              value={`${stats.avgVoltage.toFixed(1)}V`}
              status={stats.avgVoltage > 240 ? 'warning' : 'success'}
              sparkline={voltageSparkline}
              icon={<Zap className="h-5 w-5" />}
            />
          </motion.div>

          <motion.div variants={cardVariants}>
            <MetricCard
              title="Avg Pressure"
              value={stats.avgPressure.toFixed(0)}
              status="info"
              trend="neutral"
              trendValue="hPa"
              sparkline={pressureSparkline}
              icon={<Gauge className="h-5 w-5" />}
            />
          </motion.div>

          <motion.div variants={cardVariants}>
            <MetricCard
              title="Avg Humidity"
              value={`${stats.avgHumidity.toFixed(0)}%`}
              status={stats.avgHumidity > 70 ? 'warning' : 'success'}
              sparkline={humiditySparkline}
              icon={<Droplets className="h-5 w-5" />}
            />
          </motion.div>

          <motion.div variants={cardVariants}>
            <MetricCard
              title="Active Alerts"
              value={alerts?.length ?? 0}
              status={criticalAlerts.length > 0 ? 'danger' : 'success'}
              trend={criticalAlerts.length > 0 ? 'up' : 'neutral'}
              trendValue={
                criticalAlerts.length > 0
                  ? `${criticalAlerts.length} critical`
                  : 'all clear'
              }
              sparkline={alertSparkline}
              icon={<AlertTriangle className="h-5 w-5" />}
            />
          </motion.div>
        </motion.div>

        {/* Primary chart: Temperature trend (full width) */}
        <motion.div variants={cardVariants}>
          <ChartCard
            title="Temperature Trend"
            subtitle={`Temperature over last ${rangeLabel} of readings`}
            accentColor="#3B82F6"
            legend={[
              { color: '#3B82F6', label: 'Temperature' },
              { color: '#F59E0B', label: 'Voltage' },
            ]}
            height={260}
          >
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 5, right: 5, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.4} />
                      <stop offset="50%" stopColor="#3B82F6" stopOpacity={0.15} />
                      <stop offset="100%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient
                      id="voltageFillTop"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="#F59E0B" stopOpacity={0} />
                    </linearGradient>
                    <filter id="tempGlow" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="2.5" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(55, 65, 81, 0.3)"
                    vertical={false}
                  />
                  <XAxis dataKey="label" hide />
                  <YAxis hide domain={['auto', 'auto']} />
                  <Tooltip
                    content={<ChartTooltip />}
                    cursor={{ stroke: 'rgba(59, 130, 246, 0.25)', strokeWidth: 1 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="voltage"
                    name="Voltage"
                    stroke="#F59E0B"
                    strokeWidth={2}
                    fill="url(#voltageFillTop)"
                    dot={false}
                    animationDuration={1400}
                    animationEasing="ease-out"
                  />
                  <Area
                    type="monotone"
                    dataKey="temperature"
                    name="Temperature"
                    stroke="#3B82F6"
                    strokeWidth={2.5}
                    fill="url(#tempFill)"
                    filter="url(#tempGlow)"
                    dot={false}
                    animationDuration={1400}
                    animationEasing="ease-out"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                title="No telemetry data"
                description="Start the IoT simulator to populate metrics"
                variant="offline"
              />
            )}
          </ChartCard>
        </motion.div>

        {/* Secondary charts row */}
        <motion.div
          className="grid grid-cols-1 gap-4 lg:grid-cols-2"
          variants={containerVariants}
        >
          <motion.div variants={cardVariants}>
            <ChartCard
              title="Pressure Distribution"
              subtitle="Atmospheric pressure readings"
              accentColor="#10B981"
              legend={[{ color: '#10B981', label: 'Pressure (hPa)' }]}
            >
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={chartData}
                    margin={{ top: 5, right: 5, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="pressureFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="0%" stopColor="#10B981" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
                      </linearGradient>
                      <filter
                        id="pressureGlow"
                        x="-20%"
                        y="-20%"
                        width="140%"
                        height="140%"
                      >
                        <feGaussianBlur stdDeviation="2" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(55, 65, 81, 0.3)"
                      vertical={false}
                    />
                    <XAxis dataKey="label" hide />
                    <YAxis hide domain={['auto', 'auto']} />
                    <Tooltip content={<ChartTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="pressure"
                      name="Pressure"
                      stroke="#10B981"
                      strokeWidth={2}
                      fill="url(#pressureFill)"
                      filter="url(#pressureGlow)"
                      dot={false}
                      animationDuration={1400}
                      animationEasing="ease-out"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState
                  title="No pressure data"
                  description="Awaiting sensor readings"
                  variant="offline"
                />
              )}
            </ChartCard>
          </motion.div>

          <motion.div variants={cardVariants}>
            <ChartCard
              title="Humidity"
              subtitle="Relative humidity levels"
              accentColor="#8B5CF6"
              legend={[{ color: '#8B5CF6', label: 'Humidity (%)' }]}
            >
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={chartData}
                    margin={{ top: 5, right: 5, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="humidityFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(55, 65, 81, 0.3)"
                      vertical={false}
                    />
                    <XAxis dataKey="label" hide />
                    <YAxis hide domain={['auto', 'auto']} />
                    <Tooltip content={<ChartTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="humidity"
                      name="Humidity"
                      stroke="#8B5CF6"
                      strokeWidth={2}
                      fill="url(#humidityFill)"
                      dot={false}
                      animationDuration={1400}
                      animationEasing="ease-out"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState
                  title="No humidity data"
                  description="Awaiting sensor readings"
                  variant="offline"
                />
              )}
            </ChartCard>
          </motion.div>
        </motion.div>

        {/* Alerts + quick stats row */}
        <motion.div
          className="grid grid-cols-1 gap-4 lg:grid-cols-3"
          variants={containerVariants}
        >
          <motion.div variants={cardVariants}>
            <ChartCard
              title="Alerts by Severity"
              subtitle="Current alert breakdown"
              accentColor="#EF4444"
              legend={[
                { color: '#EF4444', label: 'Critical' },
                { color: '#F59E0B', label: 'Warning' },
                { color: '#3B82F6', label: 'Info' },
              ]}
            >
              {alerts && alerts.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={alertSeverityData}
                    margin={{ top: 5, right: 5, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(55, 65, 81, 0.3)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#9CA3AF', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis hide />
                    <Tooltip
                      content={<ChartTooltip />}
                      cursor={{ fill: 'rgba(55, 65, 81, 0.15)' }}
                    />
                    <Bar
                      dataKey="count"
                      name="Count"
                      radius={[6, 6, 0, 0]}
                      animationDuration={1200}
                      animationEasing="ease-out"
                    >
                      {alertSeverityData.map((entry, index) => (
                        <Cell
                          key={index}
                          fill={SEVERITY_COLORS[entry.name] ?? '#3B82F6'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState
                  title="No active alerts"
                  description="System is operating normally"
                  variant="default"
                />
              )}
            </ChartCard>
          </motion.div>

          {/* Quick stats panel */}
          <motion.div variants={cardVariants} className="lg:col-span-2">
            <motion.div
              className="glass-strong rounded-xl p-5 shadow-card h-full"
              whileHover={{
                boxShadow: '0 10px 40px -10px rgba(59, 130, 246, 0.2)',
              }}
              transition={{ duration: 0.3 }}
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-text-primary">
                    Quick Stats
                  </h3>
                  <p className="mt-0.5 text-xs text-text-secondary">
                    Snapshot for the selected {rangeLabel} window
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-text-secondary">
                  <span className="relative flex h-2 w-2" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-status-success opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-status-success" />
                  </span>
                  Live
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <StatRow
                  icon={<Cpu className="h-4 w-4 text-accent" />}
                  label="Active Devices"
                  value={uniqueDevices.toString()}
                />
                <StatRow
                  icon={<Thermometer className="h-4 w-4 text-status-danger" />}
                  label="Peak Temp"
                  value={`${stats.maxTemp.toFixed(1)}°C`}
                />
                <StatRow
                  icon={<Thermometer className="h-4 w-4 text-status-info" />}
                  label="Min Temp"
                  value={`${stats.minTemp.toFixed(1)}°C`}
                />
                <StatRow
                  icon={<Zap className="h-4 w-4 text-status-warning" />}
                  label="Avg Voltage"
                  value={`${stats.avgVoltage.toFixed(1)}V`}
                />
                <StatRow
                  icon={<Gauge className="h-4 w-4 text-status-success" />}
                  label="Avg Pressure"
                  value={`${stats.avgPressure.toFixed(0)} hPa`}
                />
                <StatRow
                  icon={<Droplets className="h-4 w-4 text-status-info" />}
                  label="Avg Humidity"
                  value={`${stats.avgHumidity.toFixed(0)}%`}
                />
              </div>

              {criticalAlerts.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mt-4 rounded-lg border border-status-danger/30 bg-status-danger/5 p-3"
                >
                  <div className="flex items-center gap-2 text-xs font-medium text-status-danger">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {criticalAlerts.length} critical alert
                    {criticalAlerts.length > 1 ? 's' : ''} require attention
                  </div>
                </motion.div>
              )}
            </motion.div>
          </motion.div>
        </motion.div>

        {/* Raw Prometheus metrics panel */}
        <motion.div variants={cardVariants}>
          <motion.div
            className="glass-strong rounded-xl shadow-card overflow-hidden"
            whileHover={{
              boxShadow: '0 10px 40px -10px rgba(59, 130, 246, 0.2)',
            }}
            transition={{ duration: 0.3 }}
          >
            <button
              type="button"
              onClick={toggleRaw}
              className="flex w-full items-center justify-between px-5 py-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-inset"
              aria-expanded={showRaw}
              aria-controls="raw-metrics-panel"
            >
              <div className="flex items-center gap-3">
                <Activity className="h-4 w-4 text-accent" />
                <div>
                  <span className="text-sm font-semibold text-text-primary">
                    Raw Prometheus Metrics
                  </span>
                  <p className="text-xs text-text-secondary mt-0.5">
                    Expose underlying /metrics endpoint payload
                  </p>
                </div>
              </div>
              <motion.div
                animate={{ rotate: showRaw ? 180 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <ChevronDown className="h-4 w-4 text-text-secondary" />
              </motion.div>
            </button>

            <AnimatePresence initial={false}>
              {showRaw && (
                <motion.div
                  id="raw-metrics-panel"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: 'easeInOut' }}
                  className="overflow-hidden"
                >
                  <div className="px-5 pb-5">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs text-text-secondary font-mono">
                        GET /metrics
                      </span>
                      <motion.button
                        type="button"
                        onClick={handleFetchRaw}
                        className="btn btn-secondary gap-2 text-xs px-3 py-1.5"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        aria-label="Fetch raw Prometheus metrics"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Fetch
                      </motion.button>
                    </div>
                    <pre className="max-h-72 overflow-auto rounded-lg bg-bg-primary/80 p-4 text-xs font-mono text-text-secondary leading-relaxed border border-bg-border/30 scrollbar-hidden">
                      {rawMetrics ||
                        'Click "Fetch" to load raw Prometheus data from the API gateway.'}
                    </pre>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      </motion.div>
    </PageErrorBoundary>
  )
}

/* -------------------------------------------------------------------------- */
/*  Stat Row                                                                  */
/* -------------------------------------------------------------------------- */

function StatRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: string
}) {
  return (
    <div className="group flex items-center gap-3 rounded-lg bg-bg-secondary/40 px-3 py-2.5 transition-colors duration-200 hover:bg-bg-elevated/50">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-bg-secondary text-text-secondary transition-colors group-hover:text-accent">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wider text-text-secondary truncate">
          {label}
        </p>
        <p className="text-sm font-semibold font-mono text-text-primary truncate">
          {value}
        </p>
      </div>
    </div>
  )
}
