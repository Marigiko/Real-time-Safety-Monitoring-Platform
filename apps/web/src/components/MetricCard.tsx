import clsx from 'clsx'

interface MetricCardProps {
  title: string
  value: string | number
  icon: React.ReactNode
  trend?: 'up' | 'down' | 'neutral'
  trendValue?: string
  status?: 'success' | 'warning' | 'danger' | 'info'
  sparkline?: number[]
}

export default function MetricCard({ title, value, icon, trend, trendValue, status = 'info', sparkline }: MetricCardProps) {
  const statusColors = {
    success: 'text-status-success',
    warning: 'text-status-warning',
    danger: 'text-status-danger',
    info: 'text-accent',
  }

  return (
    <div className="card p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">{title}</p>
          <p className={clsx('mt-1 text-2xl font-semibold font-mono', statusColors[status])}>{value}</p>
          {trend && trendValue && (
            <div className="mt-1 flex items-center gap-1 text-xs">
              <svg
                className={clsx('h-3 w-3', trend === 'up' ? 'text-status-success rotate-0' : trend === 'down' ? 'text-status-danger rotate-180' : 'text-text-secondary')}
                fill="none" viewBox="0 0 24 24" stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
              </svg>
              <span className={clsx(trend === 'up' ? 'text-status-success' : trend === 'down' ? 'text-status-danger' : 'text-text-secondary')}>
                {trendValue}
              </span>
            </div>
          )}
        </div>
        <div className={clsx('rounded-lg p-2', statusColors[status])}>
          {icon}
        </div>
      </div>
      {sparkline && sparkline.length > 1 && (
        <div className="mt-3 flex items-end gap-px h-8">
          {sparkline.map((v, i) => (
            <div
              key={i}
              className={clsx('flex-1 rounded-sm transition-all', statusColors[status])}
              style={{
                height: `${Math.max(10, (v / Math.max(...sparkline)) * 100)}%`,
                opacity: 0.3 + (i / sparkline.length) * 0.7,
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}
