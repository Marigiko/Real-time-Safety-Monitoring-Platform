import { PageErrorBoundary } from '@/presentation/error-boundaries/page-error-boundary'

export default function PostgresPage() {
  return (
    <PageErrorBoundary>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">PostgreSQL Monitoring</h1>
          <p className="mt-1 text-sm text-text-secondary">Database health, connections, and query performance</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Status', value: 'Running', status: 'healthy' },
            { label: 'Connections', value: '12/100', status: 'healthy' },
            { label: 'Avg Query Time', value: '8ms', status: 'healthy' },
            { label: 'DB Size', value: '2.4 GB', status: 'healthy' },
          ].map((stat) => (
            <div key={stat.label} className="card p-4">
              <p className="text-xs text-text-secondary">{stat.label}</p>
              <p className="mt-1 text-2xl font-semibold text-text-primary">{stat.value}</p>
              <div className="mt-2 flex items-center gap-1.5">
                <div className="h-2 w-2 rounded-full bg-status-healthy" />
                <span className="text-xs text-text-secondary">{stat.status}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="card overflow-hidden">
          <div className="border-b border-bg-border px-4 py-3">
            <h2 className="text-sm font-medium text-text-primary">Tables</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-bg-border bg-bg-secondary text-xs text-text-secondary">
                <tr>
                  <th className="px-4 py-2">Table</th>
                  <th className="px-4 py-2">Rows</th>
                  <th className="px-4 py-2">Size</th>
                  <th className="px-4 py-2">Index Size</th>
                  <th className="px-4 py-2">Last Vacuum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bg-border">
                {[
                  { table: 'telemetry_readings', rows: '1,245,890', size: '890 MB', indexSize: '124 MB', lastVacuum: '2h ago' },
                  { table: 'alerts', rows: '34,567', size: '45 MB', indexSize: '8 MB', lastVacuum: '1h ago' },
                  { table: 'devices', rows: '156', size: '2.1 MB', indexSize: '0.5 MB', lastVacuum: '3h ago' },
                  { table: 'device_configs', rows: '156', size: '1.8 MB', indexSize: '0.3 MB', lastVacuum: '3h ago' },
                ].map((t) => (
                  <tr key={t.table} className="hover:bg-bg-secondary/50">
                    <td className="px-4 py-2 font-mono text-xs">{t.table}</td>
                    <td className="px-4 py-2">{t.rows}</td>
                    <td className="px-4 py-2">{t.size}</td>
                    <td className="px-4 py-2 text-text-secondary">{t.indexSize}</td>
                    <td className="px-4 py-2 text-text-secondary">{t.lastVacuum}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="border-b border-bg-border px-4 py-3">
            <h2 className="text-sm font-medium text-text-primary">Slow Queries (last 24h)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-bg-border bg-bg-secondary text-xs text-text-secondary">
                <tr>
                  <th className="px-4 py-2">Query</th>
                  <th className="px-4 py-2">Avg Time</th>
                  <th className="px-4 py-2">Calls</th>
                  <th className="px-4 py-2">Total Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bg-border">
                {[
                  { query: 'SELECT * FROM telemetry_readings WHERE device_id = $1 ORDER BY timestamp DESC LIMIT $2', avgTime: '45ms', calls: 1240, totalTime: '55.8s' },
                  { query: 'SELECT COUNT(*) FROM alerts WHERE acknowledged = false', avgTime: '12ms', calls: 3600, totalTime: '43.2s' },
                  { query: 'INSERT INTO telemetry_readings ...', avgTime: '8ms', calls: 86400, totalTime: '11.5m' },
                ].map((q, i) => (
                  <tr key={i} className="hover:bg-bg-secondary/50">
                    <td className="px-4 py-2 font-mono text-xs max-w-md truncate">{q.query}</td>
                    <td className="px-4 py-2">{q.avgTime}</td>
                    <td className="px-4 py-2">{q.calls.toLocaleString()}</td>
                    <td className="px-4 py-2 text-text-secondary">{q.totalTime}</td>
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
