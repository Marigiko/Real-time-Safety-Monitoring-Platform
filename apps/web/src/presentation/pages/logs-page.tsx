import { useState, useMemo, useRef, useEffect } from 'react'
import { useTelemetry } from '@/application/hooks/use-telemetry'
import { useAlerts } from '@/application/hooks/use-alerts'
import LoadingSpinner from '@/presentation/components/ui/loading-spinner'
import PageHeader from '@/presentation/components/ui/page-header'
import { PageErrorBoundary } from '@/presentation/error-boundaries/page-error-boundary'
import clsx from 'clsx'

interface LogEntry {
  timestamp: string
  level: 'INFO' | 'WARN' | 'ERROR'
  service: string
  message: string
}

export default function LogsPage() {
  const [filter, setFilter] = useState('')
  const [levelFilter, setLevelFilter] = useState<string>('ALL')
  const [autoScroll, setAutoScroll] = useState(true)
  const logEndRef = useRef<HTMLDivElement>(null)

  const { data: telemetry } = useTelemetry({ limit: 100 })
  const { data: alerts } = useAlerts({ limit: 50 })

  const logs = useMemo(() => {
    const entries: LogEntry[] = []

    if (telemetry) {
      for (const t of telemetry) {
        entries.push({
          timestamp: t.timestamp,
          level: t.temperature > 80 ? 'ERROR' : t.temperature > 60 ? 'WARN' : 'INFO',
          service: 'processing-service',
          message: `Telemetry from ${t.deviceId}: temp=${t.temperature}°C voltage=${t.voltage.toFixed(1)}V pressure=${t.pressure.toFixed(0)}hPa`,
        })
      }
    }

    if (alerts) {
      for (const a of alerts) {
        entries.push({
          timestamp: a.timestamp,
          level: a.severity === 'CRITICAL' ? 'ERROR' : a.severity === 'WARNING' ? 'WARN' : 'INFO',
          service: 'alert-service',
          message: `[${a.severity}] ${a.message} (device: ${a.deviceId})`,
        })
      }
    }

    entries.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

    let filtered = entries
    if (levelFilter !== 'ALL') {
      filtered = filtered.filter(l => l.level === levelFilter)
    }
    if (filter) {
      const lower = filter.toLowerCase()
      filtered = filtered.filter(l =>
        l.message.toLowerCase().includes(lower) ||
        l.service.toLowerCase().includes(lower)
      )
    }

    return filtered.slice(0, 200)
  }, [telemetry, alerts, filter, levelFilter])

  useEffect(() => {
    if (autoScroll && logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [logs, autoScroll])

  const levelColors: Record<string, string> = {
    INFO: 'text-status-info',
    WARN: 'text-status-warning',
    ERROR: 'text-status-danger',
  }

  if (!telemetry && !alerts) return <LoadingSpinner />

  return (
    <PageErrorBoundary>
      <div>
        <PageHeader
          title="Logs"
          description="Aggregated event and alert log stream"
          actions={
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1 text-xs text-text-secondary">
                <input
                  type="checkbox"
                  checked={autoScroll}
                  onChange={e => setAutoScroll(e.target.checked)}
                  className="rounded border-bg-border bg-bg-secondary"
                />
                Auto-scroll
              </label>
            </div>
          }
        />

        <div className="card">
          <div className="flex flex-wrap items-center gap-3 border-b border-bg-border p-3">
            <div className="relative flex-1 min-w-48">
              <svg className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search logs..."
                value={filter}
                onChange={e => setFilter(e.target.value)}
                className="input w-full pl-9"
              />
            </div>

            <div className="flex rounded-md border border-bg-border overflow-hidden">
              {['ALL', 'INFO', 'WARN', 'ERROR'].map((level) => (
                <button
                  key={level}
                  onClick={() => setLevelFilter(level)}
                  className={clsx(
                    'px-3 py-1.5 text-xs font-mono font-medium transition-colors',
                    levelFilter === level
                      ? level === 'ERROR' ? 'bg-status-danger text-white'
                        : level === 'WARN' ? 'bg-status-warning text-white'
                        : 'bg-accent text-white'
                      : 'bg-bg-card text-text-secondary hover:text-text-primary',
                  )}
                >
                  {level}
                </button>
              ))}
            </div>

            <span className="text-xs font-mono text-text-secondary">{logs.length} entries</span>
          </div>

          <div className="h-96 overflow-y-auto bg-bg-primary p-3 font-mono text-xs">
            {logs.map((log, i) => (
              <div key={i} className="flex items-start gap-3 py-1 hover:bg-bg-secondary/30 rounded px-1">
                <span className="shrink-0 text-text-secondary">{new Date(log.timestamp).toLocaleTimeString()}</span>
                <span className={clsx('shrink-0 w-12 font-semibold', levelColors[log.level])}>{log.level}</span>
                <span className="shrink-0 w-32 text-accent">{log.service}</span>
                <span className="text-text-primary">{log.message}</span>
              </div>
            ))}
            <div ref={logEndRef} />
          </div>
        </div>
      </div>
    </PageErrorBoundary>
  )
}
