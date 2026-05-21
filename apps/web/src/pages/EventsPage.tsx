import { useState, useMemo } from 'react'
import { usePolling } from '@/hooks/usePolling'
import { getTelemetry } from '@/api/client'
import LoadingSpinner from '@/components/LoadingSpinner'
import EmptyState from '@/components/EmptyState'
import PageHeader from '@/components/PageHeader'

export default function EventsPage() {
  const [search, setSearch] = useState('')
  const [sortField, setSortField] = useState<'timestamp' | 'deviceId' | 'temperature'>('timestamp')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [autoScroll, setAutoScroll] = useState(true)

  const { data: telemetry, loading, refetch } = usePolling({
    fetchFn: () => getTelemetry(200),
    intervalMs: 3000,
  })

  const filtered = useMemo(() => {
    if (!telemetry) return []
    let result = [...telemetry]

    if (search) {
      const lower = search.toLowerCase()
      result = result.filter(t =>
        t.deviceId.toLowerCase().includes(lower) ||
        t.id.toLowerCase().includes(lower) ||
        String(t.temperature).includes(lower)
      )
    }

    result.sort((a, b) => {
      const aVal = a[sortField]
      const bVal = b[sortField]
      const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0
      return sortDir === 'asc' ? cmp : -cmp
    })

    return result
  }, [telemetry, search, sortField, sortDir])

  const handleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDir('desc')
    }
  }

  const SortIcon = ({ field }: { field: typeof sortField }) => {
    if (sortField !== field) return <span className="ml-1 text-text-secondary/50">↕</span>
    return <span className="ml-1 text-accent">{sortDir === 'asc' ? '↑' : '↓'}</span>
  }

  const getTempColor = (temp: number) => {
    if (temp > 80) return 'text-status-danger'
    if (temp > 60) return 'text-status-warning'
    return 'text-status-success'
  }

  if (loading) return <LoadingSpinner />

  return (
    <div>
      <PageHeader
        title="Event Stream"
        description="Real-time telemetry data from all devices"
        actions={
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1 text-xs text-text-secondary">
              <input
                type="checkbox"
                checked={autoScroll}
                onChange={e => setAutoScroll(e.target.checked)}
                className="rounded border-bg-border bg-bg-secondary"
              />
              Auto-refresh
            </label>
            <button onClick={() => refetch()} className="btn btn-secondary">
              <svg className="mr-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>
          </div>
        }
      />

      <div className="card">
        <div className="flex items-center gap-3 border-b border-bg-border p-3">
          <div className="relative flex-1">
            <svg className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Filter by device ID, temperature..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input w-full pl-9"
            />
          </div>
          <span className="text-xs font-mono text-text-secondary">{filtered.length} events</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-bg-card">
              <tr className="border-b border-bg-border">
                <th className="px-4 py-2.5 text-xs font-medium text-text-secondary">
                  <button onClick={() => handleSort('timestamp')} className="flex items-center">
                    Timestamp<SortIcon field="timestamp" />
                  </button>
                </th>
                <th className="px-4 py-2.5 text-xs font-medium text-text-secondary">
                  <button onClick={() => handleSort('deviceId')} className="flex items-center">
                    Device ID<SortIcon field="deviceId" />
                  </button>
                </th>
                <th className="px-4 py-2.5 text-xs font-medium text-text-secondary">Temperature</th>
                <th className="px-4 py-2.5 text-xs font-medium text-text-secondary">Voltage</th>
                <th className="px-4 py-2.5 text-xs font-medium text-text-secondary">Pressure</th>
                <th className="px-4 py-2.5 text-xs font-medium text-text-secondary">Humidity</th>
                <th className="px-4 py-2.5 text-xs font-medium text-text-secondary">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bg-border/50">
              {filtered.length > 0 ? filtered.map((t) => (
                <tr key={t.id} className="font-mono text-xs hover:bg-bg-secondary/50 transition-colors">
                  <td className="px-4 py-2 text-text-secondary">{new Date(t.timestamp).toLocaleString()}</td>
                  <td className="px-4 py-2 text-accent">{t.deviceId}</td>
                  <td className={clsx('px-4 py-2 font-medium', getTempColor(t.temperature))}>{t.temperature}°C</td>
                  <td className="px-4 py-2">{t.voltage.toFixed(1)}V</td>
                  <td className="px-4 py-2">{t.pressure.toFixed(0)} hPa</td>
                  <td className="px-4 py-2">{t.humidity.toFixed(0)}%</td>
                  <td className="px-4 py-2">
                    <span className={clsx('badge', t.temperature > 80 ? 'badge-danger' : t.temperature > 60 ? 'badge-warning' : 'badge-success')}>
                      {t.temperature > 80 ? 'CRITICAL' : t.temperature > 60 ? 'WARNING' : 'NORMAL'}
                    </span>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={7}>
                    <EmptyState title="No events found" description={search ? 'Try adjusting your filter' : 'Start the IoT simulator to see data'} />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function clsx(...classes: (string | false | undefined | null)[]) {
  return classes.filter(Boolean).join(' ')
}
