import { useState } from 'react'
import { useTelemetry } from '@/application/hooks/use-telemetry'
import { useAlerts } from '@/application/hooks/use-alerts'
import { metricsApi } from '@/infrastructure/api/metrics-api'
import LoadingSpinner from '@/presentation/components/ui/loading-spinner'
import PageHeader from '@/presentation/components/ui/page-header'
import { PageErrorBoundary } from '@/presentation/error-boundaries/page-error-boundary'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area, BarChart, Bar, Cell } from 'recharts'

export default function MetricsPage() {
  const [rawMetrics, setRawMetrics] = useState<string>('')
  const [showRaw, setShowRaw] = useState(false)

  const { data: telemetry, loading: telemetryLoading } = useTelemetry({ limit: 100 })
  const { data: alerts } = useAlerts({ limit: 100 })

  const handleFetchRaw = async () => {
    try {
      const metrics = await metricsApi.getRawMetrics()
      setRawMetrics(metrics)
      setShowRaw(true)
    } catch {
      setRawMetrics('Failed to fetch raw metrics')
      setShowRaw(true)
    }
  }

  const chartData = telemetry?.slice(-30).map((t, i) => ({
    index: i,
    temperature: t.temperature,
    voltage: t.voltage,
    pressure: t.pressure,
    humidity: t.humidity,
  })) || []

  const alertSeverityData = alerts ? [
    { name: 'CRITICAL', count: alerts.filter(a => a.severity === 'CRITICAL').length },
    { name: 'WARNING', count: alerts.filter(a => a.severity === 'WARNING').length },
    { name: 'INFO', count: alerts.filter(a => a.severity === 'INFO').length },
  ] : []

  if (telemetryLoading) return <LoadingSpinner />

  return (
    <PageErrorBoundary>
      <div>
        <PageHeader
          title="Metrics"
          description="System performance and telemetry metrics"
          actions={
            <button onClick={handleFetchRaw} className="btn btn-secondary">
              Raw Prometheus Metrics
            </button>
          }
        />

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card p-4">
            <p className="text-xs text-text-secondary uppercase tracking-wider">Total Readings</p>
            <p className="mt-1 text-2xl font-mono font-semibold text-text-primary">{telemetry?.length || 0}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-text-secondary uppercase tracking-wider">Avg Temperature</p>
            <p className="mt-1 text-2xl font-mono font-semibold text-text-primary">
              {telemetry && telemetry.length > 0
                ? `${(telemetry.reduce((s, t) => s + t.temperature, 0) / telemetry.length).toFixed(1)}°C`
                : 'N/A'}
            </p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-text-secondary uppercase tracking-wider">Avg Voltage</p>
            <p className="mt-1 text-2xl font-mono font-semibold text-text-primary">
              {telemetry && telemetry.length > 0
                ? `${(telemetry.reduce((s, t) => s + t.voltage, 0) / telemetry.length).toFixed(1)}V`
                : 'N/A'}
            </p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-text-secondary uppercase tracking-wider">Total Alerts</p>
            <p className="mt-1 text-2xl font-mono font-semibold text-text-primary">{alerts?.length || 0}</p>
          </div>
        </div>

        <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="card p-4">
            <h3 className="mb-3 text-sm font-medium text-text-secondary">Temperature Over Time</h3>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={chartData}>
                <XAxis dataKey="index" hide />
                <YAxis hide domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '8px', fontSize: '12px' }}
                  labelStyle={{ display: 'none' }}
                />
                <Line type="monotone" dataKey="temperature" stroke="#3B82F6" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="card p-4">
            <h3 className="mb-3 text-sm font-medium text-text-secondary">Voltage Over Time</h3>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={chartData}>
                <XAxis dataKey="index" hide />
                <YAxis hide domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '8px', fontSize: '12px' }}
                  labelStyle={{ display: 'none' }}
                />
                <Line type="monotone" dataKey="voltage" stroke="#10B981" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="card p-4">
            <h3 className="mb-3 text-sm font-medium text-text-secondary">Pressure Distribution</h3>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="pressureGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="index" hide />
                <YAxis hide domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '8px', fontSize: '12px' }}
                  labelStyle={{ display: 'none' }}
                />
                <Area type="monotone" dataKey="pressure" stroke="#F59E0B" fill="url(#pressureGradient)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="card p-4">
            <h3 className="mb-3 text-sm font-medium text-text-secondary">Alerts by Severity</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={alertSeverityData}>
                <XAxis dataKey="name" tick={{ fill: '#9CA3AF', fontSize: 12 }} />
                <YAxis hide />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '8px', fontSize: '12px' }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {alertSeverityData.map((entry, index) => (
                    <Cell key={index} fill={entry.name === 'CRITICAL' ? '#EF4444' : entry.name === 'WARNING' ? '#F59E0B' : '#3B82F6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {showRaw && (
          <div className="card p-4">
            <h3 className="mb-3 text-sm font-medium text-text-secondary">Raw Prometheus Metrics</h3>
            <pre className="max-h-64 overflow-auto rounded bg-bg-primary p-3 text-xs font-mono text-text-secondary">
              {rawMetrics}
            </pre>
          </div>
        )}
      </div>
    </PageErrorBoundary>
  )
}
