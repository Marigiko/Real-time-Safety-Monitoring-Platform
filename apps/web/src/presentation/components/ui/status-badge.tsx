import clsx from 'clsx'
import type { Severity } from '@/domain/entities/alert'

interface StatusBadgeProps {
  status: string | Severity
  variant?: 'severity' | 'health'
}

export default function StatusBadge({ status, variant = 'health' }: StatusBadgeProps) {
  if (variant === 'severity') {
    const severityMap: Record<string, { cls: string; label: string }> = {
      CRITICAL: { cls: 'badge-danger', label: 'CRITICAL' },
      WARNING: { cls: 'badge-warning', label: 'WARNING' },
      INFO: { cls: 'badge-info', label: 'INFO' },
    }
    const config = severityMap[status] || { cls: 'badge-info', label: status }
    return <span className={clsx('badge', config.cls)}>{config.label}</span>
  }

  const healthMap: Record<string, { cls: string; dot: string }> = {
    healthy: { cls: 'badge-success', dot: 'bg-status-success' },
    unhealthy: { cls: 'badge-danger', dot: 'bg-status-danger' },
    degraded: { cls: 'badge-warning', dot: 'bg-status-warning' },
    unknown: { cls: 'badge-info', dot: 'bg-text-secondary' },
  }
  const config = healthMap[status] || healthMap.unknown
  return (
    <span className={clsx('badge', config.cls)}>
      <span className={clsx('mr-1 h-1.5 w-1.5 rounded-full', config.dot)} />
      {status}
    </span>
  )
}
