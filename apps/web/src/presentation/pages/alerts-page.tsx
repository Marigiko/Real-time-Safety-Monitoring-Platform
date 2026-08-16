import { useState, useMemo, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  XCircle,
  ChevronRight,
  Clock,
  Zap,
  Shield,
  ArrowUpCircle,
  ArrowDownCircle,
  Search,
  Filter,
  Bell,
  BellRing,
  X,
  Activity,
  Timer,
  User,
  Users,
} from 'lucide-react'
import { useAlerts, acknowledgeAlert, resolveAlert, escalateAlert } from '@/application/hooks/use-alerts'
import type { Severity } from '@/domain/entities/alert'
import StatusBadge from '@/presentation/components/ui/status-badge'
import LoadingSpinner from '@/presentation/components/ui/loading-spinner'
import EmptyState from '@/presentation/components/ui/empty-state'
import PageHeader from '@/presentation/components/ui/page-header'
import { PageErrorBoundary } from '@/presentation/error-boundaries/page-error-boundary'
import { toast } from 'sonner'
import clsx from 'clsx'

// ─── Types ───────────────────────────────────────────────────────────────────

type AlertStatus = 'active' | 'acknowledged' | 'resolved' | 'escalated'

interface TimelineEvent {
  id: string
  type: 'created' | 'acknowledged' | 'resolved' | 'escalated' | 'note'
  timestamp: string
  message: string
  user?: string
}

// ─── Animation Variants ──────────────────────────────────────────────────────

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.04,
      delayChildren: 0.1,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, x: -12 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] },
  },
  exit: {
    opacity: 0,
    x: 12,
    transition: { duration: 0.2 },
  },
}

const slideInVariants = {
  hidden: { opacity: 0, x: 24 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] },
  },
  exit: {
    opacity: 0,
    x: 24,
    transition: { duration: 0.2 },
  },
}

const pulseRingVariants = {
  initial: { scale: 1, opacity: 0.6 },
  animate: {
    scale: [1, 1.8, 1],
    opacity: [0.6, 0, 0.6],
    transition: {
      duration: 2,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getSeverityIcon(severity: Severity) {
  switch (severity) {
    case 'CRITICAL':
      return XCircle
    case 'WARNING':
      return AlertTriangle
    case 'INFO':
      return Activity
  }
}

function getSeverityAccent(severity: Severity) {
  switch (severity) {
    case 'CRITICAL':
      return 'border-l-status-danger'
    case 'WARNING':
      return 'border-l-status-warning'
    case 'INFO':
      return 'border-l-status-info'
  }
}

function getStatusFromAlert(alert: { acknowledged: boolean }, statusOverride?: AlertStatus): AlertStatus {
  if (statusOverride) return statusOverride
  return alert.acknowledged ? 'acknowledged' : 'active'
}

function generateTimeline(alert: { id: string; timestamp: string; acknowledged: boolean; severity: Severity }): TimelineEvent[] {
  const events: TimelineEvent[] = []
  const baseTime = new Date(alert.timestamp)

  events.push({
    id: `${alert.id}-created`,
    type: 'created',
    timestamp: alert.timestamp,
    message: `${alert.severity} alert triggered`,
  })

  if (alert.acknowledged) {
    const ackTime = new Date(baseTime.getTime() + 1000 * 60 * 2)
    events.push({
      id: `${alert.id}-ack`,
      type: 'acknowledged',
      timestamp: ackTime.toISOString(),
      message: 'Alert acknowledged by operator',
      user: 'operator-1',
    })
  }

  return events.reverse()
}

function formatRelativeTime(timestamp: string): string {
  const now = Date.now()
  const then = new Date(timestamp).getTime()
  const diff = now - then
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (days > 0) return `${days}d ago`
  if (hours > 0) return `${hours}h ago`
  if (minutes > 0) return `${minutes}m ago`
  return 'just now'
}

function formatDuration(startTimestamp: string): string {
  const now = Date.now()
  const start = new Date(startTimestamp).getTime()
  const diff = now - start
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(minutes / 60)

  if (hours > 0) return `${hours}h ${minutes % 60}m`
  if (minutes > 0) return `${minutes}m`
  return '<1m'
}

// ─── Components ──────────────────────────────────────────────────────────────

function SeverityPulse({ severity }: { severity: Severity }) {
  if (severity !== 'CRITICAL') return null

  return (
    <span className="absolute -right-1 -top-1 flex h-3 w-3" aria-hidden="true">
      <motion.span
        className="absolute inline-flex h-full w-full rounded-full bg-status-danger opacity-75"
        variants={pulseRingVariants}
        initial="initial"
        animate="animate"
      />
      <span className="relative inline-flex h-3 w-3 rounded-full bg-status-danger" />
    </span>
  )
}

function AlertListItem({
  alert,
  isSelected,
  status,
  onClick,
}: {
  alert: { id: string; deviceId: string; severity: Severity; message: string; timestamp: string; acknowledged: boolean }
  isSelected: boolean
  status: AlertStatus
  onClick: () => void
}) {
  const SeverityIcon = getSeverityIcon(alert.severity)
  const isCritical = alert.severity === 'CRITICAL' && status === 'active'

  return (
    <motion.button
      type="button"
      variants={itemVariants}
      exit="exit"
      onClick={onClick}
      className={clsx(
        'group relative w-full border-l-4 px-4 py-3 text-left transition-all duration-200',
        'hover:bg-bg-secondary/70 focus:bg-bg-secondary/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50',
        getSeverityAccent(alert.severity),
        isSelected ? 'bg-bg-secondary/90 shadow-inset-glow' : 'bg-transparent',
        isCritical && 'animate-pulse-fast',
      )}
      whileHover={{ x: 4 }}
      whileTap={{ scale: 0.99 }}
      aria-label={`${alert.severity} alert: ${alert.message}`}
      aria-pressed={isSelected}
    >
      <div className="flex items-start gap-3">
        {/* Severity Icon */}
        <div className={clsx('relative mt-0.5 flex-shrink-0', isCritical && 'text-status-danger')}>
          <SeverityIcon
            className={clsx(
              'h-5 w-5',
              alert.severity === 'CRITICAL' && 'text-status-danger',
              alert.severity === 'WARNING' && 'text-status-warning',
              alert.severity === 'INFO' && 'text-status-info',
            )}
            aria-hidden="true"
          />
          <SeverityPulse severity={alert.severity} />
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-medium text-text-primary">
              {alert.message}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs">
            <span className="font-mono text-accent">{alert.deviceId}</span>
            <span className="text-text-secondary">•</span>
            <span className="flex items-center gap-1 text-text-secondary">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {formatRelativeTime(alert.timestamp)}
            </span>
          </div>
        </div>

        {/* Status + Chevron */}
        <div className="flex flex-shrink-0 items-center gap-2">
          {status === 'acknowledged' && (
            <span className="badge badge-success text-[10px]">ACK</span>
          )}
          {status === 'resolved' && (
            <span className="badge badge-success text-[10px]">RESOLVED</span>
          )}
          {status === 'escalated' && (
            <span className="badge badge-danger text-[10px]">ESCALATED</span>
          )}
          <ChevronRight
            className={clsx(
              'h-4 w-4 text-text-secondary transition-transform duration-200',
              isSelected ? 'translate-x-0.5 text-accent' : '-translate-x-0.5 opacity-0 group-hover:translate-x-0 group-hover:opacity-100',
            )}
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Critical glow bar */}
      {isCritical && (
        <motion.div
          className="absolute bottom-0 left-0 h-0.5 bg-gradient-to-r from-status-danger via-status-warning to-status-danger"
          initial={{ width: '0%' }}
          animate={{ width: '100%' }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
          aria-hidden="true"
        />
      )}
    </motion.button>
  )
}

function TimelineItem({ event, isLast }: { event: TimelineEvent; isLast: boolean }) {
  const iconMap = {
    created: { Icon: BellRing, color: 'text-status-danger', bg: 'bg-status-danger/10' },
    acknowledged: { Icon: CheckCircle, color: 'text-status-success', bg: 'bg-status-success/10' },
    resolved: { Icon: Shield, color: 'text-accent', bg: 'bg-accent/10' },
    escalated: { Icon: ArrowUpCircle, color: 'text-status-warning', bg: 'bg-status-warning/10' },
    note: { Icon: User, color: 'text-text-secondary', bg: 'bg-bg-elevated' },
  }

  const config = iconMap[event.type]

  return (
    <motion.div
      className="relative flex gap-3 pb-4"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Vertical line */}
      {!isLast && (
        <div className="absolute left-[11px] top-6 h-full w-px bg-bg-border" aria-hidden="true" />
      )}

      {/* Icon */}
      <div className={clsx('relative z-10 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full', config.bg)}>
        <config.Icon className={clsx('h-3.5 w-3.5', config.color)} aria-hidden="true" />
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="text-sm text-text-primary">{event.message}</p>
        <div className="mt-1 flex items-center gap-2 text-xs text-text-secondary">
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" aria-hidden="true" />
            {new Date(event.timestamp).toLocaleString()}
          </span>
          {event.user && (
            <>
              <span>•</span>
              <span className="flex items-center gap-1">
                <User className="h-3 w-3" aria-hidden="true" />
                {event.user}
              </span>
            </>
          )}
        </div>
      </div>
    </motion.div>
  )
}

function DetailPanel({
  alert,
  status,
  onClose,
  onStatusChange,
}: {
  alert: { id: string; deviceId: string; severity: Severity; message: string; timestamp: string; acknowledged: boolean; metadata: Record<string, unknown> }
  status: AlertStatus
  onClose: () => void
  onStatusChange: (id: string, action: 'acknowledge' | 'resolve' | 'escalate') => void
}) {
  const SeverityIcon = getSeverityIcon(alert.severity)
  const timeline = generateTimeline(alert)

  return (
    <motion.div
      className="flex h-full flex-col glass-strong rounded-xl border border-bg-border shadow-card"
      variants={slideInVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      role="region"
      aria-label="Alert details"
    >
      {/* Header */}
      <div className="flex items-start justify-between border-b border-bg-border p-4">
        <div className="flex items-center gap-3">
          <div className={clsx('flex h-10 w-10 items-center justify-center rounded-lg', `bg-status-${alert.severity.toLowerCase()}/10`)}>
            <SeverityIcon
              className={clsx(
                'h-5 w-5',
                alert.severity === 'CRITICAL' && 'text-status-danger',
                alert.severity === 'WARNING' && 'text-status-warning',
                alert.severity === 'INFO' && 'text-status-info',
              )}
              aria-hidden="true"
            />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-text-primary">Alert Details</h3>
            <p className="text-xs font-mono text-text-secondary">{alert.id}</p>
          </div>
        </div>
        <motion.button
          type="button"
          onClick={onClose}
          className="btn-ghost p-2"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          aria-label="Close details panel"
        >
          <X className="h-4 w-4" />
        </motion.button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* Message */}
        <div className="mb-4">
          <h4 className="text-xs font-medium uppercase tracking-wider text-text-secondary">Message</h4>
          <p className="mt-1 text-sm text-text-primary">{alert.message}</p>
        </div>

        {/* Meta Grid */}
        <div className="mb-4 grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-bg-secondary/50 p-3">
            <div className="flex items-center gap-1.5 text-xs text-text-secondary">
              <Zap className="h-3 w-3" aria-hidden="true" />
              Severity
            </div>
            <div className="mt-1">
              <StatusBadge status={alert.severity} variant="severity" />
            </div>
          </div>
          <div className="rounded-lg bg-bg-secondary/50 p-3">
            <div className="flex items-center gap-1.5 text-xs text-text-secondary">
              <Activity className="h-3 w-3" aria-hidden="true" />
              Status
            </div>
            <p className={clsx(
              'mt-1 text-sm font-medium capitalize',
              status === 'active' && 'text-status-danger',
              status === 'acknowledged' && 'text-status-warning',
              status === 'resolved' && 'text-status-success',
              status === 'escalated' && 'text-status-warning',
            )}>
              {status}
            </p>
          </div>
          <div className="rounded-lg bg-bg-secondary/50 p-3">
            <div className="flex items-center gap-1.5 text-xs text-text-secondary">
              <Timer className="h-3 w-3" aria-hidden="true" />
              Duration
            </div>
            <p className="mt-1 text-sm font-mono text-text-primary">{formatDuration(alert.timestamp)}</p>
          </div>
          <div className="rounded-lg bg-bg-secondary/50 p-3">
            <div className="flex items-center gap-1.5 text-xs text-text-secondary">
              <Clock className="h-3 w-3" aria-hidden="true" />
              Triggered
            </div>
            <p className="mt-1 text-xs font-mono text-text-primary">{new Date(alert.timestamp).toLocaleString()}</p>
          </div>
        </div>

        {/* Device Info */}
        <div className="mb-4 rounded-lg bg-bg-secondary/50 p-3">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <ArrowDownCircle className="h-3 w-3" aria-hidden="true" />
            Device
          </div>
          <p className="mt-1 font-mono text-sm text-accent">{alert.deviceId}</p>
        </div>

        {/* Metadata */}
        {alert.metadata && Object.keys(alert.metadata).length > 0 && (
          <div className="mb-4">
            <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-text-secondary">Metadata</h4>
            <pre className="overflow-x-auto rounded-lg bg-bg-primary p-3 text-xs font-mono text-text-secondary">
              {JSON.stringify(alert.metadata, null, 2)}
            </pre>
          </div>
        )}

        {/* Timeline */}
        <div>
          <h4 className="mb-3 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-text-secondary">
            <Activity className="h-3 w-3" aria-hidden="true" />
            Incident Timeline
          </h4>
          <div className="ml-1">
            {timeline.map((event, idx) => (
              <TimelineItem key={event.id} event={event} isLast={idx === timeline.length - 1} />
            ))}
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="border-t border-bg-border p-4">
        <div className="flex flex-wrap gap-2">
          {status === 'active' && (
            <motion.button
              type="button"
              onClick={() => onStatusChange(alert.id, 'acknowledge')}
              className="btn btn-secondary flex-1"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              whileFocus={{ scale: 1.02 }}
            >
              <CheckCircle className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Acknowledge
            </motion.button>
          )}
          {(status === 'active' || status === 'acknowledged') && (
            <>
              <motion.button
                type="button"
                onClick={() => onStatusChange(alert.id, 'resolve')}
                className="btn btn-primary flex-1"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                whileFocus={{ scale: 1.02 }}
              >
                <Shield className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Resolve
              </motion.button>
              <motion.button
                type="button"
                onClick={() => onStatusChange(alert.id, 'escalate')}
                className="btn btn-danger flex-1"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                whileFocus={{ scale: 1.02 }}
              >
                <ArrowUpCircle className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Escalate
              </motion.button>
            </>
          )}
          {status === 'escalated' && (
            <div className="flex w-full items-center justify-center gap-2 rounded-lg bg-status-warning/10 px-4 py-2 text-sm text-status-warning">
              <Users className="h-4 w-4" aria-hidden="true" />
              Escalated to on-call team
            </div>
          )}
          {status === 'resolved' && (
            <div className="flex w-full items-center justify-center gap-2 rounded-lg bg-status-success/10 px-4 py-2 text-sm text-status-success">
              <CheckCircle className="h-4 w-4" aria-hidden="true" />
              Incident resolved
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function AlertsPage() {
  const [filter, setFilter] = useState<'all' | 'unacknowledged'>('all')
  const [severityFilter, setSeverityFilter] = useState<Severity | 'ALL'>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [statusOverrides, setStatusOverrides] = useState<Record<string, AlertStatus>>({})
  const listRef = useRef<HTMLDivElement>(null)

  const { data: alertsData, loading, refetch } = useAlerts({ limit: 200 })

  const alerts = useMemo(() => {
    let result = alertsData || []

    if (filter === 'unacknowledged') {
      result = result.filter(a => !a.acknowledged)
    }

    if (severityFilter !== 'ALL') {
      result = result.filter(a => a.severity === severityFilter)
    }

    if (searchQuery) {
      const lower = searchQuery.toLowerCase()
      result = result.filter(a =>
        a.message.toLowerCase().includes(lower) ||
        a.deviceId.toLowerCase().includes(lower) ||
        a.id.toLowerCase().includes(lower)
      )
    }

    return result.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
  }, [alertsData, filter, severityFilter, searchQuery])

  const selectedAlert = useMemo(() => {
    if (!selectedId) return null
    return alerts.find(a => a.id === selectedId) || null
  }, [alerts, selectedId])

  const criticalCount = alertsData?.filter(a => a.severity === 'CRITICAL' && !a.acknowledged).length || 0
  const activeCount = alertsData?.filter(a => !a.acknowledged).length || 0

  const handleStatusChange = useCallback(async (id: string, action: 'acknowledge' | 'resolve' | 'escalate') => {
    try {
      if (action === 'acknowledge') {
        await acknowledgeAlert(id)
        setStatusOverrides(prev => ({ ...prev, [id]: 'acknowledged' }))
        toast.success('Alert acknowledged', {
          description: `Alert ${id.slice(0, 8)}... has been acknowledged`,
          icon: <CheckCircle className="h-4 w-4 text-status-success" />,
        })
      } else if (action === 'resolve') {
        await resolveAlert(id)
        setStatusOverrides(prev => ({ ...prev, [id]: 'resolved' }))
        toast.success('Alert resolved', {
          description: `Incident ${id.slice(0, 8)}... marked as resolved`,
          icon: <Shield className="h-4 w-4 text-accent" />,
        })
      } else if (action === 'escalate') {
        await escalateAlert(id)
        setStatusOverrides(prev => ({ ...prev, [id]: 'escalated' }))
        toast.warning('Alert escalated', {
          description: `Incident ${id.slice(0, 8)}... escalated to on-call team`,
          icon: <ArrowUpCircle className="h-4 w-4 text-status-warning" />,
        })
      }
      refetch()
    } catch (err) {
      console.error(`Failed to ${action} alert:`, err)
      toast.error(`Failed to ${action} alert`, {
        description: 'Please try again or contact support',
        icon: <XCircle className="h-4 w-4 text-status-danger" />,
      })
    } finally {
      // Action completed
    }
  }, [refetch])

  const handleSelectAlert = useCallback((id: string) => {
    setSelectedId(prev => prev === id ? null : id)
  }, [])

  if (loading) return <LoadingSpinner label="Loading alerts..." variant="skeleton" />

  return (
    <PageErrorBoundary>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="flex h-full flex-col"
      >
        {/* Header */}
        <PageHeader
          title="Incident Response"
          description="Monitor, acknowledge, and resolve safety alerts"
          actions={
            <div className="flex items-center gap-2">
              {criticalCount > 0 && (
                <motion.span
                  className="badge badge-danger relative flex items-center gap-1.5"
                  initial={{ scale: 0.9 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 15 }}
                >
                  <BellRing className="h-3 w-3" aria-hidden="true" />
                  {criticalCount} critical
                </motion.span>
              )}
              {activeCount > 0 && (
                <span className="badge badge-warning">
                  {activeCount} active
                </span>
              )}
              <motion.button
                type="button"
                onClick={() => refetch()}
                className="btn btn-secondary"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                whileFocus={{ scale: 1.02 }}
                aria-label="Refresh alerts"
              >
                <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Refresh
              </motion.button>
            </div>
          }
        />

        {/* Filters Bar */}
        <motion.div
          className="mb-4 flex flex-wrap items-center gap-3"
          variants={itemVariants}
        >
          {/* Search */}
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
            <input
              type="text"
              placeholder="Search alerts..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="input w-full pl-9"
              aria-label="Search alerts by message, device, or ID"
            />
          </div>

          {/* Status Filter */}
          <div className="flex rounded-lg border border-bg-border overflow-hidden" role="group" aria-label="Filter by status">
            {(['all', 'unacknowledged'] as const).map((f) => (
              <motion.button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={clsx(
                  'px-3 py-1.5 text-xs font-medium transition-all',
                  filter === f
                    ? 'bg-gradient-accent text-white shadow-glow-sm'
                    : 'bg-bg-card text-text-secondary hover:text-text-primary',
                )}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                aria-pressed={filter === f}
              >
                {f === 'all' ? 'All' : 'Unacknowledged'}
              </motion.button>
            ))}
          </div>

          {/* Severity Filter */}
          <div className="flex rounded-lg border border-bg-border overflow-hidden" role="group" aria-label="Filter by severity">
            {(['ALL', 'CRITICAL', 'WARNING', 'INFO'] as const).map((s) => (
              <motion.button
                key={s}
                type="button"
                onClick={() => setSeverityFilter(s)}
                className={clsx(
                  'px-3 py-1.5 text-xs font-medium transition-all',
                  severityFilter === s
                    ? 'bg-gradient-accent text-white shadow-glow-sm'
                    : 'bg-bg-card text-text-secondary hover:text-text-primary',
                )}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                aria-pressed={severityFilter === s}
              >
                {s === 'ALL' ? (
                  <span className="flex items-center gap-1">
                    <Filter className="h-3 w-3" aria-hidden="true" />
                    All
                  </span>
                ) : s}
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* Split View */}
        <div className="flex min-h-0 flex-1 gap-4">
          {/* Alert List */}
          <motion.div
            className={clsx(
              'flex flex-col glass-strong rounded-xl border border-bg-border shadow-card',
              selectedAlert ? 'w-2/5' : 'w-full',
            )}
            layout
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            {/* List Header */}
            <div className="flex items-center justify-between border-b border-bg-border px-4 py-3">
              <h2 className="text-sm font-medium text-text-primary">
                {alerts.length} {alerts.length === 1 ? 'Alert' : 'Alerts'}
              </h2>
              <div className="flex items-center gap-1.5 text-xs text-text-secondary">
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                Live
                <motion.span
                  className="h-2 w-2 rounded-full bg-status-success"
                  animate={{ opacity: [1, 0.4, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* List Content */}
            <div ref={listRef} className="flex-1 overflow-y-auto scrollbar-hidden" role="listbox" aria-label="Alerts list">
              <AnimatePresence mode="popLayout">
                {alerts.length > 0 ? (
                  alerts.map((alert) => (
                    <AlertListItem
                      key={alert.id}
                      alert={alert}
                      isSelected={selectedId === alert.id}
                      status={getStatusFromAlert(alert, statusOverrides[alert.id])}
                      onClick={() => handleSelectAlert(alert.id)}
                    />
                  ))
                ) : (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <EmptyState
                      title="No alerts found"
                      description={
                        filter === 'unacknowledged' || severityFilter !== 'ALL' || searchQuery
                          ? 'Try adjusting your filters'
                          : 'System is operating normally'
                      }
                      variant={searchQuery ? 'search' : filter === 'unacknowledged' ? 'filtered' : 'default'}
                      icon={<Bell className="h-10 w-10 text-accent" strokeWidth={1.5} />}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Detail Panel */}
          <AnimatePresence mode="wait">
            {selectedAlert && (
              <motion.div
                key={selectedAlert.id}
                className="w-3/5"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              >
                <DetailPanel
                  alert={selectedAlert}
                  status={getStatusFromAlert(selectedAlert, statusOverrides[selectedAlert.id])}
                  onClose={() => setSelectedId(null)}
                  onStatusChange={handleStatusChange}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </PageErrorBoundary>
  )
}
