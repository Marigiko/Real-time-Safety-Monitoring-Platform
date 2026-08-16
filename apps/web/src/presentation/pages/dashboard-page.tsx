import { useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Cpu,
  AlertTriangle,
  Thermometer,
  Zap,
  Database,
  GitBranch,
  Activity,
  RefreshCw,
  Clock,
} from 'lucide-react'
import { useTelemetry } from '@/application/hooks/use-telemetry'
import { useAlerts } from '@/application/hooks/use-alerts'
import { useHealth } from '@/application/hooks/use-health'
import { useOnlineStatus } from '@/application/hooks/use-online-status'
import { infraServicesMock, pipelineNodesMock } from '@/infrastructure/mocks/infra-services'
import MetricCard from '@/presentation/components/ui/metric-card'
import StatusBadge from '@/presentation/components/ui/status-badge'
import LoadingSpinner from '@/presentation/components/ui/loading-spinner'
import EmptyState from '@/presentation/components/ui/empty-state'
import PageHeader from '@/presentation/components/ui/page-header'
import { PageErrorBoundary } from '@/presentation/error-boundaries/page-error-boundary'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { toast } from 'sonner'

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

const chartTooltipStyle = {
  backgroundColor: 'rgba(31, 41, 55, 0.95)',
  border: '1px solid rgba(55, 65, 81, 0.8)',
  borderRadius: '12px',
  fontSize: '12px',
  padding: '8px 12px',
  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.4)',
  backdropFilter: 'blur(8px)',
}

export default function DashboardPage() {
  const { data: telemetry, loading: telemetryLoading, refetch: refetchTelemetry } = useTelemetry({ limit: 50 })
  const { data: alerts, refetch: refetchAlerts } = useAlerts({ limit: 20 })
  const { data: health } = useHealth()
  const isOnline = useOnlineStatus()

  const infraServices = useMemo(() => infraServicesMock, [])
  const pipelineNodes = useMemo(() => pipelineNodesMock, [])

  const criticalAlerts = alerts?.filter(a => a.severity === 'CRITICAL') || []
  const warningAlerts = alerts?.filter(a => a.severity === 'WARNING') || []

  const uniqueDevices = useMemo(() => {
    if (!telemetry) return 0
    return new Set(telemetry.map(t => t.deviceId)).size
  }, [telemetry])

  const avgTemp = useMemo(() => {
    if (!telemetry || telemetry.length === 0) return 0
    return telemetry.reduce((sum, t) => sum + t.temperature, 0) / telemetry.length
  }, [telemetry])

  const avgVoltage = useMemo(() => {
    if (!telemetry || telemetry.length === 0) return 0
    return telemetry.reduce((sum, t) => sum + t.voltage, 0) / telemetry.length
  }, [telemetry])

  const sparklineData = useMemo(() => {
    if (!telemetry || telemetry.length === 0) return []
    return telemetry.slice(-20).map((t, i) => ({
      name: i,
      temp: t.temperature,
      voltage: t.voltage,
    }))
  }, [telemetry])

  const voltageSparkline = useMemo(() => {
    if (!telemetry || telemetry.length === 0) return []
    return telemetry.slice(-20).map((t, i) => ({
      name: i,
      voltage: t.voltage,
    }))
  }, [telemetry])

  const handleRefresh = () => {
    refetchTelemetry()
    refetchAlerts()
    toast.success('Dashboard refreshed', {
      description: 'Latest data fetched from all services',
      duration: 2000,
    })
  }

  if (telemetryLoading) {
    return <LoadingSpinner label="Loading dashboard data..." />
  }

  return (
    <PageErrorBoundary>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        <PageHeader
          title="Dashboard"
          description="Real-time operational visibility across all systems"
          actions={
            <motion.button
              type="button"
              onClick={handleRefresh}
              className="btn btn-secondary gap-2"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              aria-label="Refresh dashboard data"
            >
              <RefreshCw className="h-4 w-4" />
              <span className="hidden sm:inline">Refresh</span>
            </motion.button>
          }
        />

        {/* Online status banner */}
        <AnimatePresence>
          {!isOnline && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="flex items-center gap-3 rounded-lg border border-status-warning/30 bg-status-warning/10 px-4 py-3">
                <Activity className="h-4 w-4 text-status-warning" />
                <span className="text-sm font-medium text-status-warning">
                  Connection lost — showing cached data
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Metrics Grid */}
        <motion.div
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
          variants={containerVariants}
          role="region"
          aria-label="Key metrics"
        >
          <motion.div variants={cardVariants}>
            <MetricCard
              title="Active Devices"
              value={uniqueDevices}
              status="info"
              trend="up"
              trendValue="+2 today"
              sparkline={sparklineData.map(d => d.temp)}
              icon={<Cpu className="h-5 w-5" />}
            />
          </motion.div>

          <motion.div variants={cardVariants}>
            <MetricCard
              title="Critical Alerts"
              value={criticalAlerts.length}
              status={criticalAlerts.length > 0 ? 'danger' : 'success'}
              trend={criticalAlerts.length > 0 ? 'up' : 'neutral'}
              trendValue={criticalAlerts.length > 0 ? 'needs attention' : 'all clear'}
              icon={<AlertTriangle className="h-5 w-5" />}
            />
          </motion.div>

          <motion.div variants={cardVariants}>
            <MetricCard
              title="Avg Temperature"
              value={`${avgTemp.toFixed(1)}°C`}
              status={avgTemp > 80 ? 'danger' : avgTemp > 60 ? 'warning' : 'success'}
              sparkline={sparklineData.map(d => d.temp)}
              icon={<Thermometer className="h-5 w-5" />}
            />
          </motion.div>

          <motion.div variants={cardVariants}>
            <MetricCard
              title="Avg Voltage"
              value={`${avgVoltage.toFixed(1)}V`}
              status={avgVoltage > 240 ? 'warning' : 'success'}
              sparkline={voltageSparkline.map(d => d.voltage)}
              icon={<Zap className="h-5 w-5" />}
            />
          </motion.div>

          <motion.div variants={cardVariants}>
            <MetricCard
              title="DB Latency"
              value={health?.checks?.find(c => c.service === 'database')?.status === 'healthy' ? '<5ms' : 'N/A'}
              status={health?.checks?.find(c => c.service === 'database')?.status === 'healthy' ? 'success' : 'danger'}
              icon={<Database className="h-5 w-5" />}
            />
          </motion.div>

          <motion.div variants={cardVariants}>
            <MetricCard
              title="Pipeline"
              value={`${pipelineNodes.filter(n => n.status === 'healthy').length}/${pipelineNodes.length}`}
              status={pipelineNodes.every(n => n.status === 'healthy') ? 'success' : 'warning'}
              icon={<GitBranch className="h-5 w-5" />}
            />
          </motion.div>
        </motion.div>

        {/* Charts Row */}
        <motion.div
          className="grid grid-cols-1 gap-4 lg:grid-cols-3"
          variants={containerVariants}
        >
          {/* Temperature Trend Chart */}
          <motion.div
            variants={cardVariants}
            className="lg:col-span-2"
          >
            <motion.div
              className="glass-strong rounded-xl p-5 shadow-card"
              whileHover={{ boxShadow: '0 10px 40px -10px rgba(59, 130, 246, 0.3)' }}
              transition={{ duration: 0.3 }}
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-text-primary">Temperature Trend</h3>
                  <p className="mt-0.5 text-xs text-text-secondary">Last 20 readings</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-1.5 text-xs text-text-secondary">
                    <span className="h-2 w-2 rounded-full bg-accent" />
                    Temperature
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-text-secondary">
                    <span className="h-2 w-2 rounded-full bg-status-warning" />
                    Voltage
                  </span>
                </div>
              </div>

              {sparklineData.length > 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.6, delay: 0.3 }}
                >
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={sparklineData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="tempGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.4} />
                          <stop offset="50%" stopColor="#3B82F6" stopOpacity={0.15} />
                          <stop offset="100%" stopColor="#3B82F6" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="voltageGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.3} />
                          <stop offset="100%" stopColor="#F59E0B" stopOpacity={0} />
                        </linearGradient>
                        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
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
                      <XAxis
                        dataKey="name"
                        hide
                      />
                      <YAxis
                        hide
                        domain={['auto', 'auto']}
                      />
                      <Tooltip
                        contentStyle={chartTooltipStyle}
                        labelStyle={{ display: 'none' }}
                        itemStyle={{ padding: 0 }}
                        formatter={(value: number, name: string) => [
                          `${value.toFixed(1)}${name === 'temp' ? '°C' : 'V'}`,
                          name === 'temp' ? 'Temperature' : 'Voltage',
                        ]}
                      />
                      <Area
                        type="monotone"
                        dataKey="voltage"
                        stroke="#F59E0B"
                        strokeWidth={2}
                        fill="url(#voltageGradient)"
                        dot={false}
                        animationDuration={1500}
                        animationEasing="ease-out"
                      />
                      <Area
                        type="monotone"
                        dataKey="temp"
                        stroke="#3B82F6"
                        strokeWidth={2.5}
                        fill="url(#tempGradient)"
                        filter="url(#glow)"
                        dot={false}
                        animationDuration={1500}
                        animationEasing="ease-out"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </motion.div>
              ) : (
                <EmptyState
                  title="No telemetry data"
                  description="Start the IoT simulator to see live data"
                  variant="offline"
                />
              )}
            </motion.div>
          </motion.div>

          {/* Infrastructure Status */}
          <motion.div variants={cardVariants}>
            <motion.div
              className="glass-strong rounded-xl p-5 shadow-card h-full"
              whileHover={{ boxShadow: '0 10px 40px -10px rgba(16, 185, 129, 0.2)' }}
              transition={{ duration: 0.3 }}
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-text-primary">Infrastructure</h3>
                  <p className="mt-0.5 text-xs text-text-secondary">Service health status</p>
                </div>
                <span className="badge badge-success">
                  {infraServices.filter(s => s.status === 'healthy').length}/{infraServices.length} healthy
                </span>
              </div>

              <div className="space-y-2">
                <AnimatePresence mode="popLayout">
                  {infraServices.map((svc, index) => (
                    <motion.div
                      key={svc.name}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ duration: 0.3, delay: index * 0.05 }}
                      className="group flex items-center justify-between rounded-lg bg-bg-secondary/50 px-3 py-2.5 transition-all duration-200 hover:bg-bg-elevated/50"
                      whileHover={{ x: 4 }}
                    >
                      <div className="flex items-center gap-3">
                        <StatusBadge status={svc.status} variant="health" pulse={svc.status !== 'healthy'} />
                        <span className="text-sm font-mono text-text-primary group-hover:text-accent transition-colors">
                          {svc.name}
                        </span>
                      </div>
                      <span className="text-xs font-mono text-text-secondary">
                        :{svc.port}
                      </span>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>

        {/* Bottom Row: Events & Alerts */}
        <motion.div
          className="grid grid-cols-1 gap-4 lg:grid-cols-2"
          variants={containerVariants}
        >
          {/* Recent Events */}
          <motion.div variants={cardVariants}>
            <motion.div
              className="glass-strong rounded-xl p-5 shadow-card"
              whileHover={{ boxShadow: '0 10px 40px -10px rgba(59, 130, 246, 0.2)' }}
              transition={{ duration: 0.3 }}
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-text-primary">Recent Events</h3>
                  <p className="mt-0.5 text-xs text-text-secondary">Latest telemetry readings</p>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-text-secondary">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Live</span>
                </div>
              </div>

              {telemetry && telemetry.length > 0 ? (
                <div className="space-y-1.5 max-h-[280px] overflow-y-auto scrollbar-hidden">
                  <AnimatePresence mode="popLayout">
                    {telemetry.slice(0, 8).map((t, index) => (
                      <motion.div
                        key={t.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.25, delay: index * 0.03 }}
                        className="group flex items-center gap-3 rounded-lg bg-bg-secondary/50 px-3 py-2.5 text-xs font-mono transition-all duration-200 hover:bg-bg-elevated/50"
                        whileHover={{ x: 4 }}
                      >
                        <span className="text-text-secondary w-16 shrink-0">
                          {new Date(t.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </span>
                        <span className="text-accent shrink-0">{t.deviceId}</span>
                        <div className="ml-auto flex items-center gap-3">
                          <span className={`${t.temperature > 80 ? 'text-status-danger' : t.temperature > 60 ? 'text-status-warning' : 'text-status-success'}`}>
                            {t.temperature.toFixed(1)}°C
                          </span>
                          <span className="text-text-secondary">
                            {t.voltage.toFixed(1)}V
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              ) : (
                <EmptyState
                  title="No events"
                  description="Events will appear here in real-time"
                  variant="default"
                />
              )}
            </motion.div>
          </motion.div>

          {/* Active Alerts */}
          <motion.div variants={cardVariants}>
            <motion.div
              className="glass-strong rounded-xl p-5 shadow-card"
              whileHover={{ boxShadow: `0 10px 40px -10px ${criticalAlerts.length > 0 ? 'rgba(239, 68, 68, 0.3)' : 'rgba(16, 185, 129, 0.2)'}` }}
              transition={{ duration: 0.3 }}
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-text-primary">Active Alerts</h3>
                  <p className="mt-0.5 text-xs text-text-secondary">
                    {alerts?.length || 0} total alerts
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {warningAlerts.length > 0 && (
                    <span className="badge badge-warning">{warningAlerts.length} warning</span>
                  )}
                  {criticalAlerts.length > 0 && (
                    <span className="badge badge-danger">{criticalAlerts.length} critical</span>
                  )}
                  {alerts && alerts.length > 0 && criticalAlerts.length === 0 && warningAlerts.length === 0 && (
                    <span className="badge badge-success">all clear</span>
                  )}
                </div>
              </div>

              {alerts && alerts.length > 0 ? (
                <div className="space-y-1.5 max-h-[280px] overflow-y-auto scrollbar-hidden">
                  <AnimatePresence mode="popLayout">
                    {alerts.slice(0, 8).map((a, index) => (
                      <motion.div
                        key={a.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.25, delay: index * 0.03 }}
                        className="group flex items-center gap-3 rounded-lg bg-bg-secondary/50 px-3 py-2.5 transition-all duration-200 hover:bg-bg-elevated/50"
                        whileHover={{ x: 4 }}
                      >
                        <StatusBadge status={a.severity} variant="severity" />
                        <span className="flex-1 truncate text-xs font-mono text-text-primary group-hover:text-accent transition-colors">
                          {a.message}
                        </span>
                        <span className="shrink-0 text-xs text-text-secondary">
                          {a.deviceId}
                        </span>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              ) : (
                <EmptyState
                  title="No alerts"
                  description="System is operating normally"
                  variant="default"
                />
              )}
            </motion.div>
          </motion.div>
        </motion.div>
      </motion.div>
    </PageErrorBoundary>
  )
}
