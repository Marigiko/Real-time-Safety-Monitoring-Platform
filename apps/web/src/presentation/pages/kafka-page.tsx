import { PageErrorBoundary } from '@/presentation/error-boundaries/page-error-boundary'

export default function KafkaPage() {
  return (
    <PageErrorBoundary>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Kafka Monitoring</h1>
          <p className="mt-1 text-sm text-text-secondary">Broker health, topic metrics, and consumer lag</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Brokers', value: '3', status: 'healthy' },
            { label: 'Topics', value: '6', status: 'healthy' },
            { label: 'Throughput', value: '1.2k msg/s', status: 'healthy' },
            { label: 'Avg Latency', value: '4ms', status: 'healthy' },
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
            <h2 className="text-sm font-medium text-text-primary">Topics</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-bg-border bg-bg-secondary text-xs text-text-secondary">
                <tr>
                  <th className="px-4 py-2">Topic</th>
                  <th className="px-4 py-2">Partitions</th>
                  <th className="px-4 py-2">Replication</th>
                  <th className="px-4 py-2">Messages In/s</th>
                  <th className="px-4 py-2">Bytes In/s</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bg-border">
                {[
                  { topic: 'telemetry.ingested', partitions: 6, replication: 3, msgIn: 850, bytesIn: '245 KB/s' },
                  { topic: 'telemetry.processed', partitions: 6, replication: 3, msgIn: 820, bytesIn: '312 KB/s' },
                  { topic: 'alerts.triggered', partitions: 3, replication: 3, msgIn: 45, bytesIn: '18 KB/s' },
                  { topic: 'alerts.acknowledged', partitions: 3, replication: 3, msgIn: 12, bytesIn: '4 KB/s' },
                  { topic: 'system.health', partitions: 3, replication: 3, msgIn: 60, bytesIn: '12 KB/s' },
                  { topic: 'system.metrics', partitions: 3, replication: 3, msgIn: 180, bytesIn: '48 KB/s' },
                ].map((t) => (
                  <tr key={t.topic} className="hover:bg-bg-secondary/50">
                    <td className="px-4 py-2 font-mono text-xs">{t.topic}</td>
                    <td className="px-4 py-2">{t.partitions}</td>
                    <td className="px-4 py-2">{t.replication}</td>
                    <td className="px-4 py-2">{t.msgIn}</td>
                    <td className="px-4 py-2 text-text-secondary">{t.bytesIn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="border-b border-bg-border px-4 py-3">
            <h2 className="text-sm font-medium text-text-primary">Consumer Groups</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-bg-border bg-bg-secondary text-xs text-text-secondary">
                <tr>
                  <th className="px-4 py-2">Group</th>
                  <th className="px-4 py-2">Topic</th>
                  <th className="px-4 py-2">Lag</th>
                  <th className="px-4 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bg-border">
                {[
                  { group: 'processing-service', topic: 'telemetry.ingested', lag: 0, status: 'healthy' },
                  { group: 'alert-service', topic: 'alerts.triggered', lag: 2, status: 'healthy' },
                  { group: 'metrics-collector', topic: 'system.metrics', lag: 5, status: 'warning' },
                ].map((c) => (
                  <tr key={c.group} className="hover:bg-bg-secondary/50">
                    <td className="px-4 py-2 font-mono text-xs">{c.group}</td>
                    <td className="px-4 py-2 font-mono text-xs">{c.topic}</td>
                    <td className="px-4 py-2">{c.lag}</td>
                    <td className="px-4 py-2">
                      <span className="inline-flex items-center gap-1.5">
                        <div className={`h-2 w-2 rounded-full ${c.lag > 10 ? 'bg-status-danger' : c.lag > 0 ? 'bg-status-warning' : 'bg-status-healthy'}`} />
                        {c.status}
                      </span>
                    </td>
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
