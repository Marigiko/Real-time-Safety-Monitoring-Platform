import { motion } from 'framer-motion'
import { AlertTriangle, AlertCircle, Info, CheckCircle, XCircle, HelpCircle } from 'lucide-react'
import type { Severity } from '@/domain/entities/alert'

interface StatusBadgeProps {
  status: string | Severity
  variant?: 'severity' | 'health'
  pulse?: boolean
}

const severityConfig: Record<string, {
  label: string
  className: string
  dotColor: string
  Icon: React.ComponentType<{ className?: string }>
}> = {
  CRITICAL: {
    label: 'CRITICAL',
    className: 'bg-status-danger/10 text-status-danger border-status-danger/30',
    dotColor: 'bg-status-danger',
    Icon: XCircle,
  },
  WARNING: {
    label: 'WARNING',
    className: 'bg-status-warning/10 text-status-warning border-status-warning/30',
    dotColor: 'bg-status-warning',
    Icon: AlertTriangle,
  },
  INFO: {
    label: 'INFO',
    className: 'bg-status-info/10 text-status-info border-status-info/30',
    dotColor: 'bg-status-info',
    Icon: Info,
  },
}

const healthConfig: Record<string, {
  label: string
  className: string
  dotColor: string
  Icon: React.ComponentType<{ className?: string }>
}> = {
  healthy: {
    label: 'healthy',
    className: 'bg-status-success/10 text-status-success border-status-success/30',
    dotColor: 'bg-status-success',
    Icon: CheckCircle,
  },
  unhealthy: {
    label: 'unhealthy',
    className: 'bg-status-danger/10 text-status-danger border-status-danger/30',
    dotColor: 'bg-status-danger',
    Icon: XCircle,
  },
  degraded: {
    label: 'degraded',
    className: 'bg-status-warning/10 text-status-warning border-status-warning/30',
    dotColor: 'bg-status-warning',
    Icon: AlertCircle,
  },
  unknown: {
    label: 'unknown',
    className: 'bg-text-secondary/10 text-text-secondary border-text-secondary/30',
    dotColor: 'bg-text-secondary',
    Icon: HelpCircle,
  },
}

const defaultHealthConfig = {
  label: 'unknown',
  className: 'bg-text-secondary/10 text-text-secondary border-text-secondary/30',
  dotColor: 'bg-text-secondary',
  Icon: HelpCircle,
}

const defaultSeverityConfig = {
  label: 'INFO',
  className: 'bg-status-info/10 text-status-info border-status-info/30',
  dotColor: 'bg-status-info',
  Icon: Info,
}

function AnimatedDot({ color, pulse }: { color: string; pulse: boolean }) {
  return (
    <span className="relative flex h-2 w-2">
      {pulse && (
        <span
          className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${color}`}
          aria-hidden="true"
        />
      )}
      <span className={`relative inline-flex h-2 w-2 rounded-full ${color}`} />
    </span>
  )
}

export default function StatusBadge({
  status,
  variant = 'health',
  pulse = true,
}: StatusBadgeProps) {
  const config =
    variant === 'severity'
      ? severityConfig[status as string] || { ...defaultSeverityConfig, label: status }
      : healthConfig[status] || { ...defaultHealthConfig, label: status }

  const { label, className, dotColor, Icon } = config

  const ariaLabel =
    variant === 'severity' ? `Severity: ${label}` : `Status: ${label}`

  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`badge ${className} cursor-default`}
      role="status"
      aria-label={ariaLabel}
      tabIndex={0}
    >
      <Icon className="mr-1.5 h-3 w-3 flex-shrink-0" aria-hidden="true" />
      <AnimatedDot color={dotColor} pulse={pulse} />
      <span className="ml-1.5">{label}</span>
    </motion.span>
  )
}
