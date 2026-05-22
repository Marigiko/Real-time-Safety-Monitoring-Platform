import { useMemo } from 'react'
import { useTelemetry } from '@/application/hooks/use-telemetry'
import { useAlerts } from '@/application/hooks/use-alerts'
import { useHealth } from '@/application/hooks/use-health'
import { infraServicesMock, pipelineNodesMock } from '@/infrastructure/mocks/infra-services'
import MetricCard from '@/presentation/components/ui/metric-card'
import StatusBadge from '@/presentation/components/ui/status-badge'
import LoadingSpinner from '@/presentation/components/ui/loading-spinner'
import EmptyState from '@/presentation/components/ui/empty-state'
import PageHeader from '@/presentation/components/ui/page-header'
import { PageErrorBoundary } from '@/presentation/error-boundaries/page-error-boundary'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'

export default function DashboardPage() {
  const { data: telemetry, loading: telemetryLoading } = useTelemetry({ limit: 50 })
  const { data: alerts } = useAlerts({ limit: 20 })
  const { data: health } = useHealth()

  const infraServices = useMemo(() => infraServicesMock, [])
  const pipelineNodes = useMemo(() => pipelineNodesMock, [])

  const criticalAlerts = alerts?.filter(a => a.severity === 'CRITICAL') || []

  const uniqueDevices = useMemo(() => {
    if (!telemetry) return 0
    return new Set(telemetry.map(t => t.deviceId)).size
  }, [telemetry])

  const avgTemp = useMemo(() => {
    if (!telemetry || telemetry.length === 0) return 0
    return (telemetry.reduce((sum, t) => sum + t.temperature, 0) / telemetry.length).toFixed(1)
  }, [telemetry])

  const sparklineData = useMemo(() => {
    if (!telemetry || telemetry.length === 0) return []
    return telemetry.slice(-20).map((t, i) => ({
      name: i,
      temp: t.temperature,
      voltage: t.voltage,
    }))
  }, [telemetry])

  if (telemetryLoading) {
    return <LoadingSpinner />
  }

  return (
    <PageErrorBoundary>
      <div>
        <PageHeader title="Dashboard" description="Real-time operational visibility" />

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <MetricCard
            title="Active Devices"
            value={uniqueDevices}
            status="info"
            trend="up"
            trendValue="+2 today"
            sparkline={sparklineData.map(d => d.temp)}
            icon={
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
              </svg>
            }
          />
          <MetricCard
            title="Critical Alerts"
            value={criticalAlerts.length}
            status={criticalAlerts.length > 0 ? 'danger' : 'success'}
            icon={
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            }
          />
          <MetricCard
            title="Avg Temperature"
            value={`${avgTemp}°C`}
            status={Number(avgTemp) > 80 ? 'danger' : Number(avgTemp) > 60 ? 'warning' : 'success'}
            sparkline={sparklineData.map(d => d.temp)}
            icon={
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            }
          />
          <MetricCard
            title="Events/sec"
            value={telemetry?.length || 0}
            status="info"
            trend="up"
            trendValue="stable"
            sparkline={sparklineData.map(d => d.voltage)}
            icon={
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            }
          />
          <MetricCard
            title="DB Latency"
            value={health?.checks?.find(c => c.service === 'database')?.status === 'healthy' ? '<5ms' : 'N/A'}
            status={health?.checks?.find(c => c.service === 'database')?.status === 'healthy' ? 'success' : 'danger'}
            icon={
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
              </svg>
            }
          />
          <MetricCard
            title="Pipeline"
            value={pipelineNodes.filter(n => n.status === 'healthy').length}
            status={pipelineNodes.every(n => n.status === 'healthy') ? 'success' : 'warning'}
            icon={
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 8v-4m0 0l4-4m-4 4l-4-4" />
              </svg>
            }
          />
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="card col-span-2 p-4">
            <h3 className="mb-3 text-sm font-medium text-text-secondary">Temperature Trend</h3>
            {sparklineData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={sparklineData}>
                  <defs>
                    <linearGradient id="tempGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" hide />
                  <YAxis hide domain={['auto', 'auto']} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '8px', fontSize: '12px' }}
                    labelStyle={{ display: 'none' }}
                  />
                  <Area type="monotone" dataKey="temp" stroke="#3B82F6" fill="url(#tempGradient)" strokeWidth={2} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState title="No telemetry data" description="Start the IoT simulator to see data" />
            )}
          </div>

          <div className="card p-4">
            <h3 className="mb-3 text-sm font-medium text-text-secondary">Infrastructure Status</h3>
            <div className="space-y-2">
              {infraServices.map((svc) => (
                <div key={svc.name} className="flex items-center justify-between rounded-md bg-bg-secondary px-3 py-2">
                  <div className="flex items-center gap-2">
                    <div className={`h-2 w-2 rounded-full ${svc.status === 'healthy' ? 'bg-status-success' : 'bg-status-danger'}`} />
                    <span className="text-sm font-mono">{svc.name}</span>
                  </div>
                  <span className="text-xs font-mono text-text-secondary">:{svc.port}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="card p-4">
            <h3 className="mb-3 text-sm font-medium text-text-secondary">Recent Events</h3>
            {telemetry && telemetry.length > 0 ? (
              <div className="space-y-1">
                {telemetry.slice(0, 8).map((t) => (
                  <div key={t.id} className="flex items-center gap-3 rounded-md bg-bg-secondary px-3 py-2 text-xs font-mono">
                    <span className="text-text-secondary">{new Date(t.timestamp).toLocaleTimeString()}</span>
                    <span className="text-accent">{t.deviceId}</span>
                    <span className="ml-auto">{t.temperature}°C</span>
                    <span>{t.voltage.toFixed(1)}V</span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="No events" description="Events will appear here in real-time" />
            )}
          </div>

          <div className="card p-4">
            <h3 className="mb-3 flex items-center justify-between text-sm font-medium text-text-secondary">
              Active Alerts
              {criticalAlerts.length > 0 && (
                <span className="badge badge-danger">{criticalAlerts.length} critical</span>
              )}
            </h3>
            {alerts && alerts.length > 0 ? (
              <div className="space-y-1">
                {alerts.slice(0, 8).map((a) => (
                  <div key={a.id} className="flex items-center gap-3 rounded-md bg-bg-secondary px-3 py-2">
                    <StatusBadge status={a.severity} variant="severity" />
                    <span className="flex-1 truncate text-xs font-mono">{a.message}</span>
                    <span className="text-xs text-text-secondary">{a.deviceId}</span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="No alerts" description="System is operating normally" />
            )}
          </div>
        </div>
      </div>
    </PageErrorBoundary>
  )
}
