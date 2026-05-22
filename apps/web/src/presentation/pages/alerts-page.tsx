import { useState, useMemo } from 'react'
import { useAlerts, useUnacknowledgedAlerts, acknowledgeAlert } from '@/application/hooks/use-alerts'
import type { Severity } from '@/domain/entities/alert'
import StatusBadge from '@/presentation/components/ui/status-badge'
import LoadingSpinner from '@/presentation/components/ui/loading-spinner'
import EmptyState from '@/presentation/components/ui/empty-state'
import PageHeader from '@/presentation/components/ui/page-header'
import { PageErrorBoundary } from '@/presentation/error-boundaries/page-error-boundary'
import clsx from 'clsx'

export default function AlertsPage() {
  const [filter, setFilter] = useState<'all' | 'unacknowledged'>('all')
  const [severityFilter, setSeverityFilter] = useState<Severity | 'ALL'>('ALL')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [acknowledging, setAcknowledging] = useState<string | null>(null)

  const { data: allAlerts, loading, refetch } = useAlerts({ limit: 200 })
  const { data: unackAlerts } = useUnacknowledgedAlerts()

  const alerts = useMemo(() => {
    let result = filter === 'unacknowledged' ? (unackAlerts || []) : (allAlerts || [])

    if (severityFilter !== 'ALL') {
      result = result.filter(a => a.severity === severityFilter)
    }

    return result.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
  }, [allAlerts, unackAlerts, filter, severityFilter])

  const handleAcknowledge = async (id: string) => {
    setAcknowledging(id)
    try {
      await acknowledgeAlert(id)
      refetch()
    } catch (err) {
      console.error('Failed to acknowledge alert:', err)
    } finally {
      setAcknowledging(null)
    }
  }

  const criticalCount = allAlerts?.filter(a => a.severity === 'CRITICAL' && !a.acknowledged).length || 0

  if (loading) return <LoadingSpinner />

  return (
    <PageErrorBoundary>
      <div>
        <PageHeader
          title="Alerts"
          description="Hazard detection and incident management"
          actions={
            <div className="flex items-center gap-2">
              {criticalCount > 0 && (
                <span className="badge badge-danger animate-pulse-slow">{criticalCount} unacknowledged critical</span>
              )}
              <button onClick={() => refetch()} className="btn btn-secondary">
                <svg className="mr-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh
              </button>
            </div>
          }
        />

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <div className="flex rounded-md border border-bg-border overflow-hidden">
            {(['all', 'unacknowledged'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={clsx(
                  'px-3 py-1.5 text-xs font-medium transition-colors',
                  filter === f ? 'bg-accent text-white' : 'bg-bg-card text-text-secondary hover:text-text-primary',
                )}
              >
                {f === 'all' ? 'All' : 'Unacknowledged'}
              </button>
            ))}
          </div>

          <div className="flex rounded-md border border-bg-border overflow-hidden">
            {(['ALL', 'CRITICAL', 'WARNING', 'INFO'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSeverityFilter(s)}
                className={clsx(
                  'px-3 py-1.5 text-xs font-medium transition-colors',
                  severityFilter === s ? 'bg-accent text-white' : 'bg-bg-card text-text-secondary hover:text-text-primary',
                )}
              >
                {s === 'ALL' ? 'All' : s}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {alerts.length > 0 ? alerts.map((alert) => (
            <div
              key={alert.id}
              className={clsx(
                'card overflow-hidden transition-all',
                alert.severity === 'CRITICAL' && !alert.acknowledged && 'border-status-danger/50',
              )}
            >
              <div
                className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-bg-secondary/50 transition-colors"
                onClick={() => setExpandedId(expandedId === alert.id ? null : alert.id)}
              >
                <StatusBadge status={alert.severity} variant="severity" />
                <span className="flex-1 truncate text-sm">{alert.message}</span>
                <span className="text-xs font-mono text-text-secondary">{alert.deviceId}</span>
                <span className="text-xs text-text-secondary">{new Date(alert.timestamp).toLocaleTimeString()}</span>
                {alert.acknowledged ? (
                  <span className="badge badge-success">ACK</span>
                ) : (
                  <button
                    onClick={(e) => { e.stopPropagation(); handleAcknowledge(alert.id) }}
                    disabled={acknowledging === alert.id}
                    className="btn btn-primary text-xs"
                  >
                    {acknowledging === alert.id ? '...' : 'Acknowledge'}
                  </button>
                )}
              </div>

              {expandedId === alert.id && (
                <div className="border-t border-bg-border bg-bg-secondary px-4 py-3">
                  <dl className="grid grid-cols-2 gap-2 text-xs font-mono sm:grid-cols-4">
                    <div>
                      <dt className="text-text-secondary">Alert ID</dt>
                      <dd className="text-text-primary">{alert.id}</dd>
                    </div>
                    <div>
                      <dt className="text-text-secondary">Device</dt>
                      <dd className="text-accent">{alert.deviceId}</dd>
                    </div>
                    <div>
                      <dt className="text-text-secondary">Severity</dt>
                      <dd><StatusBadge status={alert.severity} variant="severity" /></dd>
                    </div>
                    <div>
                      <dt className="text-text-secondary">Timestamp</dt>
                      <dd className="text-text-primary">{new Date(alert.timestamp).toLocaleString()}</dd>
                    </div>
                  </dl>
                  {alert.metadata && Object.keys(alert.metadata).length > 0 && (
                    <div className="mt-3">
                      <dt className="text-xs text-text-secondary">Metadata</dt>
                      <pre className="mt-1 rounded bg-bg-primary p-2 text-xs font-mono text-text-secondary overflow-x-auto">
                        {JSON.stringify(alert.metadata, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          )) : (
            <EmptyState
              title="No alerts"
              description={filter === 'unacknowledged' ? 'All alerts have been acknowledged' : 'System is operating normally'}
            />
          )}
        </div>
      </div>
    </PageErrorBoundary>
  )
}
