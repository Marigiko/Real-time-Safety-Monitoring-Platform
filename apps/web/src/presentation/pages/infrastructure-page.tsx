import { useMemo } from 'react'
import { useHealth } from '@/application/hooks/use-health'
import { infraServicesMock } from '@/infrastructure/mocks/infra-services'
import StatusBadge from '@/presentation/components/ui/status-badge'
import LoadingSpinner from '@/presentation/components/ui/loading-spinner'
import PageHeader from '@/presentation/components/ui/page-header'
import { PageErrorBoundary } from '@/presentation/error-boundaries/page-error-boundary'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import clsx from 'clsx'

export default function InfrastructurePage() {
  const { data: health, loading } = useHealth()

  const infraServices = useMemo(() => infraServicesMock, [])

  const chartData = useMemo(() => [
    { name: 'Kafka', status: 100 },
    { name: 'RabbitMQ', status: 100 },
    { name: 'PostgreSQL', status: health?.checks?.find(c => c.service === 'database')?.status === 'healthy' ? 100 : 0 },
    { name: 'MQTT', status: 100 },
    { name: 'Zookeeper', status: 100 },
  ], [health])

  if (loading) return <LoadingSpinner />

  return (
    <PageErrorBoundary>
      <div>
        <PageHeader title="Infrastructure" description="System infrastructure health and metrics" />

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {infraServices.map((svc) => (
            <div key={svc.name} className="card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">{svc.type}</p>
                  <p className="mt-1 text-lg font-semibold font-mono">{svc.name}</p>
                </div>
                <StatusBadge status={svc.status} />
              </div>
              <div className="mt-3 flex items-center gap-2 text-xs font-mono text-text-secondary">
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
                Port: {svc.port}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="card p-4">
            <h3 className="mb-3 text-sm font-medium text-text-secondary">Service Health</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData}>
                <XAxis dataKey="name" tick={{ fill: '#9CA3AF', fontSize: 12 }} />
                <YAxis hide domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '8px', fontSize: '12px' }}
                />
                <Bar dataKey="status" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={index} fill={entry.status === 100 ? '#10B981' : '#EF4444'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card p-4">
            <h3 className="mb-3 text-sm font-medium text-text-secondary">Health Checks</h3>
            <div className="space-y-2">
              {health?.checks?.map((check) => (
                <div key={check.service} className="flex items-center justify-between rounded-md bg-bg-secondary px-3 py-2">
                  <div className="flex items-center gap-2">
                    <div className={clsx('h-2 w-2 rounded-full', check.status === 'healthy' ? 'bg-status-success' : 'bg-status-danger')} />
                    <span className="text-sm font-mono">{check.service}</span>
                  </div>
                  <StatusBadge status={check.status} />
                </div>
              )) || (
                <p className="text-sm text-text-secondary">No health check data available</p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 card p-4">
          <h3 className="mb-3 text-sm font-medium text-text-secondary">Infrastructure Details</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-bg-border">
                  <th className="px-4 py-2 text-xs font-medium text-text-secondary">Service</th>
                  <th className="px-4 py-2 text-xs font-medium text-text-secondary">Type</th>
                  <th className="px-4 py-2 text-xs font-medium text-text-secondary">Port</th>
                  <th className="px-4 py-2 text-xs font-medium text-text-secondary">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bg-border/50">
                {infraServices.map((svc) => (
                  <tr key={svc.name} className="font-mono text-xs">
                    <td className="px-4 py-2">{svc.name}</td>
                    <td className="px-4 py-2 text-text-secondary">{svc.type}</td>
                    <td className="px-4 py-2 text-text-secondary">{svc.port}</td>
                    <td className="px-4 py-2"><StatusBadge status={svc.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </PageErrorBoundary>
  )
}
