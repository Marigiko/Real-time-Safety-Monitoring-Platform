import { PageErrorBoundary } from '@/presentation/error-boundaries/page-error-boundary'

export default function KubernetesPage() {
  return (
    <PageErrorBoundary>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Kubernetes</h1>
          <p className="mt-1 text-sm text-text-secondary">Cluster health, pod status, and resource utilization</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Nodes', value: '3', status: 'healthy' },
            { label: 'Pods', value: '24', status: 'healthy' },
            { label: 'CPU Usage', value: '42%', status: 'healthy' },
            { label: 'Memory Usage', value: '68%', status: 'warning' },
          ].map((stat) => (
            <div key={stat.label} className="card p-4">
              <p className="text-xs text-text-secondary">{stat.label}</p>
              <p className="mt-1 text-2xl font-semibold text-text-primary">{stat.value}</p>
              <div className="mt-2 flex items-center gap-1.5">
                <div
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: stat.status === 'healthy' ? '#10B981' : '#F59E0B' }}
                />
                <span className="text-xs text-text-secondary capitalize">{stat.status}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="card overflow-hidden">
          <div className="border-b border-bg-border px-4 py-3">
            <h2 className="text-sm font-medium text-text-primary">Pods</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-bg-border bg-bg-secondary text-xs text-text-secondary">
                <tr>
                  <th className="px-4 py-2">Name</th>
                  <th className="px-4 py-2">Namespace</th>
                  <th className="px-4 py-2">Status</th>
                  <th className="px-4 py-2">Restarts</th>
                  <th className="px-4 py-2">Age</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bg-border">
                {[
                  { name: 'ingestion-service-7d9f8b6c4-x2k9p', ns: 'default', status: 'Running', restarts: 0, age: '3d' },
                  { name: 'processing-service-5c8d7e9f1-m4n2q', ns: 'default', status: 'Running', restarts: 0, age: '3d' },
                  { name: 'alert-service-6b7c8d9e2-p5r3s', ns: 'default', status: 'Running', restarts: 1, age: '3d' },
                  { name: 'api-gateway-8e9f0a1b3-t6u4v', ns: 'default', status: 'Running', restarts: 0, age: '3d' },
                  { name: 'web-4a5b6c7d8-w7x5y', ns: 'default', status: 'Running', restarts: 0, age: '3d' },
                  { name: 'kafka-0', ns: 'kafka', status: 'Running', restarts: 0, age: '5d' },
                  { name: 'zookeeper-0', ns: 'kafka', status: 'Running', restarts: 0, age: '5d' },
                  { name: 'rabbitmq-0', ns: 'messaging', status: 'Running', restarts: 0, age: '5d' },
                  { name: 'postgres-0', ns: 'database', status: 'Running', restarts: 0, age: '5d' },
                ].map((pod) => (
                  <tr key={pod.name} className="hover:bg-bg-secondary/50">
                    <td className="px-4 py-2 font-mono text-xs">{pod.name}</td>
                    <td className="px-4 py-2 text-text-secondary">{pod.ns}</td>
                    <td className="px-4 py-2">
                      <span className="inline-flex items-center gap-1.5">
                        <div className="h-2 w-2 rounded-full bg-status-healthy" />
                        {pod.status}
                      </span>
                    </td>
                    <td className="px-4 py-2">{pod.restarts}</td>
                    <td className="px-4 py-2 text-text-secondary">{pod.age}</td>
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
