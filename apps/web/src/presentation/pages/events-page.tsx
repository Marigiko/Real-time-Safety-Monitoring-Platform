import { useState, useMemo, useRef, useCallback, useEffect } from 'react'
import { useTelemetry } from '@/application/hooks/use-telemetry'
import { useOnlineStatus } from '@/application/hooks/use-online-status'
import LoadingSpinner from '@/presentation/components/ui/loading-spinner'
import EmptyState from '@/presentation/components/ui/empty-state'
import PageHeader from '@/presentation/components/ui/page-header'
import StatusBadge from '@/presentation/components/ui/status-badge'
import { PageErrorBoundary } from '@/presentation/error-boundaries/page-error-boundary'
import { motion, AnimatePresence } from 'framer-motion'
import { useVirtualizer } from '@tanstack/react-virtual'
import { toast } from 'sonner'
import {
  RefreshCw,
  Search,
  ChevronDown,
  Thermometer,
  Zap,
  Gauge,
  Droplets,
  Activity,
  Filter,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Clock,
  Cpu,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Copy,
  Maximize2,
} from 'lucide-react'
import clsx from 'clsx'

type SortField = 'timestamp' | 'deviceId' | 'temperature' | 'voltage' | 'pressure' | 'humidity'
type SortDir = 'asc' | 'desc'
type StatusFilter = 'all' | 'normal' | 'warning' | 'critical'

interface TelemetryRow {
  id: string
  deviceId: string
  timestamp: string
  temperature: number
  voltage: number
  pressure: number
  humidity: number
  status: 'normal' | 'warning' | 'critical'
}

const ROW_HEIGHT = 56
const EXPANDED_ROW_HEIGHT = 220
const HEADER_HEIGHT = 48
const OVERSCAN = 8

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.1,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      ease: [0.25, 0.46, 0.45, 0.94],
    },
  },
}

const expandedRowVariants = {
  collapsed: {
    height: 0,
    opacity: 0,
    transition: { duration: 0.25, ease: [0.4, 0, 0.2, 1] },
  },
  expanded: {
    height: 'auto',
    opacity: 1,
    transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] },
  },
}

function formatTimestamp(ts: string): string {
  const date = new Date(ts)
  return date.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}

function getTimeAgo(ts: string): string {
  const diff = Date.now() - new Date(ts).getTime()
  const seconds = Math.floor(diff / 1000)
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

function getStatusFromTemperature(temp: number): 'normal' | 'warning' | 'critical' {
  if (temp > 80) return 'critical'
  if (temp > 60) return 'warning'
  return 'normal'
}

function StatusIndicator({ status }: { status: 'normal' | 'warning' | 'critical' }) {
  const config = {
    normal: { color: 'bg-status-success', glow: 'shadow-glow-success', Icon: CheckCircle },
    warning: { color: 'bg-status-warning', glow: 'shadow-glow-warning', Icon: AlertTriangle },
    critical: { color: 'bg-status-danger', glow: 'shadow-glow-danger', Icon: XCircle },
  }
  const { color, glow, Icon } = config[status]

  return (
    <motion.div
      className="relative flex items-center gap-2"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
    >
      <span className="relative flex h-2.5 w-2.5">
        {status === 'critical' && (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${color}`}
            aria-hidden="true"
          />
        )}
        <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${color} ${glow} shadow-sm`} />
      </span>
      <Icon
        className={clsx('h-3.5 w-3.5', {
          'text-status-success': status === 'normal',
          'text-status-warning': status === 'warning',
          'text-status-danger': status === 'critical',
        })}
        aria-hidden="true"
      />
    </motion.div>
  )
}

function MetricMiniCard({
  icon: Icon,
  label,
  value,
  unit,
  status,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: number
  unit: string
  status: 'normal' | 'warning' | 'critical'
}) {
  return (
    <motion.div
      className={clsx(
        'flex flex-col gap-1.5 rounded-xl border p-3 transition-all duration-200',
        'bg-bg-secondary/50 border-bg-border/50 hover:border-bg-elevated hover:bg-bg-card/50'
      )}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={{ scale: 1.02 }}
    >
      <div className="flex items-center gap-2">
        <Icon
          className={clsx('h-4 w-4', {
            'text-status-success': status === 'normal',
            'text-status-warning': status === 'warning',
            'text-status-danger': status === 'critical',
            'text-text-secondary': status === 'normal',
          })}
        />
        <span className="text-xs font-medium text-text-secondary">{label}</span>
      </div>
      <div className="flex items-baseline gap-1">
        <span
          className={clsx('text-lg font-bold font-mono', {
            'text-status-success': status === 'normal',
            'text-status-warning': status === 'warning',
            'text-status-danger': status === 'critical',
          })}
        >
          {value.toFixed(1)}
        </span>
        <span className="text-xs text-text-secondary">{unit}</span>
      </div>
    </motion.div>
  )
}

function SortButton({
  field,
  currentField,
  currentDir,
  onClick,
  children,
}: {
  field: SortField
  currentField: SortField
  currentDir: SortDir
  onClick: (field: SortField) => void
  children: React.ReactNode
}) {
  const isActive = currentField === field

  return (
    <motion.button
      type="button"
      onClick={() => onClick(field)}
      className={clsx(
        'flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium transition-all duration-200',
        isActive
          ? 'text-accent bg-accent/10'
          : 'text-text-secondary hover:text-text-primary hover:bg-bg-elevated/50'
      )}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      whileFocus={{ scale: 1.02 }}
      aria-sort={isActive ? (currentDir === 'asc' ? 'ascending' : 'descending') : 'none'}
      aria-label={`Sort by ${field}${isActive ? `, currently ${currentDir === 'asc' ? 'ascending' : 'descending'}` : ''}`}
    >
      {children}
      {isActive ? (
        currentDir === 'asc' ? (
          <ArrowUp className="h-3 w-3" />
        ) : (
          <ArrowDown className="h-3 w-3" />
        )
      ) : (
        <ArrowUpDown className="h-3 w-3 opacity-50" />
      )}
    </motion.button>
  )
}

function FilterPill({
  active,
  onClick,
  children,
  count,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
  count?: number
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-200',
        active
          ? 'border-accent/50 bg-accent/10 text-accent'
          : 'border-bg-border bg-bg-secondary/50 text-text-secondary hover:border-bg-elevated hover:text-text-primary'
      )}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      whileFocus={{ scale: 1.02 }}
      aria-pressed={active}
    >
      {children}
      {count !== undefined && (
        <span
          className={clsx(
            'ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-mono',
            active ? 'bg-accent/20' : 'bg-bg-elevated/50'
          )}
        >
          {count}
        </span>
      )}
    </motion.button>
  )
}

function TelemetryRowComponent({
  row,
  isExpanded,
  onToggle,
  style,
}: {
  row: TelemetryRow
  isExpanded: boolean
  onToggle: () => void
  style: React.CSSProperties
}) {
  const status = row.status

  const handleCopyId = useCallback(() => {
    navigator.clipboard.writeText(row.id).then(() => {
      toast.success('Event ID copied', {
        description: row.id.slice(0, 16) + '...',
        duration: 2000,
      })
    })
  }, [row.id])

  return (
    <motion.div
      style={style}
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="absolute left-0 right-0 top-0 px-2"
    >
      <div
        className={clsx(
          'rounded-xl border transition-all duration-200',
          isExpanded
            ? 'glass-strong border-accent/20 shadow-glow-sm'
            : 'border-bg-border/50 bg-bg-card/30 hover:bg-bg-card/60 hover:border-bg-elevated'
        )}
      >
        {/* Main row */}
        <motion.button
          type="button"
          onClick={onToggle}
          className={clsx(
            'flex w-full items-center gap-4 px-4 py-3 text-left transition-colors duration-200 rounded-xl',
            'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary'
          )}
          whileHover={{ backgroundColor: 'rgba(31, 41, 55, 0.4)' }}
          whileTap={{ scale: 0.995 }}
          aria-expanded={isExpanded}
          aria-label={`Event from ${row.deviceId}, ${status} status. ${isExpanded ? 'Collapse' : 'Expand'} details.`}
        >
          {/* Status indicator with left border accent */}
          <div
            className={clsx(
              'flex w-1 self-strink-0 self-stretch rounded-full',
              {
                'bg-status-success shadow-glow-success': status === 'normal',
                'bg-status-warning shadow-glow-warning': status === 'warning',
                'bg-status-danger shadow-glow-danger animate-pulse': status === 'critical',
              }
            )}
            aria-hidden="true"
          />

          {/* Status icon */}
          <div className="w-8 flex-shrink-0">
            <StatusIndicator status={status} />
          </div>

          {/* Timestamp */}
          <div className="w-36 flex-shrink-0">
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-text-secondary" aria-hidden="true" />
              <span className="text-xs font-mono text-text-secondary">
                {formatTimestamp(row.timestamp)}
              </span>
            </div>
            <span className="ml-5 text-[10px] text-text-muted">{getTimeAgo(row.timestamp)}</span>
          </div>

          {/* Device ID */}
          <div className="w-32 flex-shrink-0">
            <div className="flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-accent/70" aria-hidden="true" />
              <span className="text-xs font-mono font-medium text-accent truncate">
                {row.deviceId}
              </span>
            </div>
          </div>

          {/* Temperature */}
          <div className="w-28 flex-shrink-0">
            <div className="flex items-center gap-1.5">
              <Thermometer
                className={clsx('h-3.5 w-3.5', {
                  'text-status-success': row.temperature <= 60,
                  'text-status-warning': row.temperature > 60 && row.temperature <= 80,
                  'text-status-danger': row.temperature > 80,
                })}
              />
              <span
                className={clsx('text-sm font-mono font-semibold', {
                  'text-status-success': row.temperature <= 60,
                  'text-status-warning': row.temperature > 60 && row.temperature <= 80,
                  'text-status-danger': row.temperature > 80,
                })}
              >
                {row.temperature.toFixed(1)}°C
              </span>
            </div>
          </div>

          {/* Voltage */}
          <div className="w-24 flex-shrink-0">
            <div className="flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-text-secondary" />
              <span className="text-sm font-mono text-text-primary">
                {row.voltage.toFixed(1)}V
              </span>
            </div>
          </div>

          {/* Pressure */}
          <div className="w-24 flex-shrink-0">
            <div className="flex items-center gap-1.5">
              <Gauge className="h-3.5 w-3.5 text-text-secondary" />
              <span className="text-sm font-mono text-text-primary">
                {row.pressure.toFixed(0)}
              </span>
              <span className="text-[10px] text-text-secondary">hPa</span>
            </div>
          </div>

          {/* Humidity */}
          <div className="w-20 flex-shrink-0">
            <div className="flex items-center gap-1.5">
              <Droplets className="h-3.5 w-3.5 text-text-secondary" />
              <span className="text-sm font-mono text-text-primary">
                {row.humidity.toFixed(0)}%
              </span>
            </div>
          </div>

          {/* Status badge */}
          <div className="flex-1 flex justify-end items-center gap-2">
            <StatusBadge status={status === 'critical' ? 'CRITICAL' : status === 'warning' ? 'WARNING' : 'INFO'} variant="severity" />
            <motion.div
              animate={{ rotate: isExpanded ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronDown className="h-4 w-4 text-text-secondary" />
            </motion.div>
          </div>
        </motion.button>

        {/* Expanded details */}
        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              variants={expandedRowVariants}
              initial="collapsed"
              animate="expanded"
              exit="collapsed"
              className="overflow-hidden"
            >
              <div className="border-t border-bg-border/30 px-4 py-4">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  <MetricMiniCard
                    icon={Thermometer}
                    label="Temperature"
                    value={row.temperature}
                    unit="°C"
                    status={row.temperature > 80 ? 'critical' : row.temperature > 60 ? 'warning' : 'normal'}
                  />
                  <MetricMiniCard
                    icon={Zap}
                    label="Voltage"
                    value={row.voltage}
                    unit="V"
                    status={row.voltage < 200 || row.voltage > 260 ? 'warning' : 'normal'}
                  />
                  <MetricMiniCard
                    icon={Gauge}
                    label="Pressure"
                    value={row.pressure}
                    unit="hPa"
                    status={row.pressure < 950 || row.pressure > 1050 ? 'warning' : 'normal'}
                  />
                  <MetricMiniCard
                    icon={Droplets}
                    label="Humidity"
                    value={row.humidity}
                    unit="%"
                    status={row.humidity > 85 ? 'warning' : 'normal'}
                  />
                </div>

                {/* Event metadata */}
                <div className="mt-4 flex items-center justify-between rounded-lg bg-bg-secondary/50 px-3 py-2">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5">
                      <Activity className="h-3.5 w-3.5 text-text-secondary" />
                      <span className="text-[10px] uppercase tracking-wider text-text-secondary">Event ID</span>
                    </div>
                    <code className="text-xs font-mono text-text-primary">{row.id}</code>
                  </div>
                  <div className="flex items-center gap-2">
                    <motion.button
                      type="button"
                      onClick={handleCopyId}
                      className="btn btn-ghost h-7 w-7 p-0"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      aria-label="Copy event ID"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </motion.button>
                    <motion.button
                      type="button"
                      className="btn btn-ghost h-7 w-7 p-0"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      aria-label="Expand full view"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </motion.button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

export default function EventsPage() {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [sortField, setSortField] = useState<SortField>('timestamp')
  const [sortDir, setSortDir] = useState<SortDir>('desc')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())
  const parentRef = useRef<HTMLDivElement>(null)

  const isOnline = useOnlineStatus()
  const { data: telemetry, loading, refetch } = useTelemetry({ limit: 200, intervalMs: 3000 })

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 200)
    return () => clearTimeout(timer)
  }, [search])

  // Transform telemetry data to rows
  const rows: TelemetryRow[] = useMemo(() => {
    if (!telemetry) return []
    return telemetry.map((t) => ({
      id: t.id,
      deviceId: t.deviceId,
      timestamp: t.timestamp,
      temperature: t.temperature,
      voltage: t.voltage,
      pressure: t.pressure,
      humidity: t.humidity,
      status: getStatusFromTemperature(t.temperature),
    }))
  }, [telemetry])

  // Filter rows
  const filtered = useMemo(() => {
    let result = [...rows]

    if (debouncedSearch) {
      const lower = debouncedSearch.toLowerCase()
      result = result.filter(
        (r) =>
          r.deviceId.toLowerCase().includes(lower) ||
          r.id.toLowerCase().includes(lower) ||
          String(r.temperature).includes(lower) ||
          String(r.voltage).includes(lower)
      )
    }

    if (statusFilter !== 'all') {
      result = result.filter((r) => r.status === statusFilter)
    }

    result.sort((a, b) => {
      const aVal = a[sortField]
      const bVal = b[sortField]
      const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0
      return sortDir === 'asc' ? cmp : -cmp
    })

    return result
  }, [rows, debouncedSearch, statusFilter, sortField, sortDir])

  // Status counts
  const statusCounts = useMemo(() => {
    const counts = { normal: 0, warning: 0, critical: 0 }
    rows.forEach((r) => counts[r.status]++)
    return counts
  }, [rows])

  // Virtualizer
  const rowVirtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => parentRef.current,
    estimateSize: useCallback((index: number) => {
      const row = filtered[index]
      return row && expandedIds.has(row.id) ? EXPANDED_ROW_HEIGHT : ROW_HEIGHT
    }, [filtered, expandedIds]),
    overscan: OVERSCAN,
  })

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir('desc')
    }
  }

  const toggleExpanded = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }, [])

  const handleRefresh = useCallback(() => {
    refetch()
    toast.success('Refreshing events...', {
      description: 'Fetching latest telemetry data',
      duration: 2000,
    })
  }, [refetch])

  if (loading) return <LoadingSpinner label="Loading event stream..." />

  return (
    <PageErrorBoundary>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="flex h-full flex-col"
      >
        <PageHeader
          title="Event Stream"
          description="Real-time telemetry data from all devices"
          actions={
            <div className="flex items-center gap-2">
              {/* Live indicator */}
              <motion.div
                className={clsx(
                  'flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium',
                  isOnline
                    ? 'border-status-success/30 bg-status-success/10 text-status-success'
                    : 'border-status-danger/30 bg-status-danger/10 text-status-danger'
                )}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
              >
                <span className="relative flex h-2 w-2">
                  <span
                    className={clsx(
                      'absolute inline-flex h-full w-full animate-ping rounded-full opacity-75',
                      isOnline ? 'bg-status-success' : 'bg-status-danger'
                    )}
                  />
                  <span
                    className={clsx(
                      'relative inline-flex h-2 w-2 rounded-full',
                      isOnline ? 'bg-status-success' : 'bg-status-danger'
                    )}
                  />
                </span>
                {isOnline ? 'LIVE' : 'OFFLINE'}
              </motion.div>

              <motion.button
                type="button"
                onClick={handleRefresh}
                className="btn btn-secondary"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                whileFocus={{ scale: 1.02 }}
                aria-label="Refresh events"
              >
                <RefreshCw className="mr-1.5 h-4 w-4" />
                Refresh
              </motion.button>
            </div>
          }
        />

        {/* Filters bar */}
        <motion.div
          variants={itemVariants}
          className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search
              className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary"
              aria-hidden="true"
            />
            <input
              type="text"
              placeholder="Filter by device ID, temperature, voltage..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input w-full pl-10"
              aria-label="Filter events"
            />
            {search && (
              <motion.button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                aria-label="Clear filter"
              >
                <XCircle className="h-4 w-4" />
              </motion.button>
            )}
          </div>

          {/* Status filters */}
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="h-4 w-4 text-text-secondary" aria-hidden="true" />
            <FilterPill
              active={statusFilter === 'all'}
              onClick={() => setStatusFilter('all')}
              count={rows.length}
            >
              All
            </FilterPill>
            <FilterPill
              active={statusFilter === 'normal'}
              onClick={() => setStatusFilter('normal')}
              count={statusCounts.normal}
            >
              <CheckCircle className="h-3 w-3" />
              Normal
            </FilterPill>
            <FilterPill
              active={statusFilter === 'warning'}
              onClick={() => setStatusFilter('warning')}
              count={statusCounts.warning}
            >
              <AlertTriangle className="h-3 w-3" />
              Warning
            </FilterPill>
            <FilterPill
              active={statusFilter === 'critical'}
              onClick={() => setStatusFilter('critical')}
              count={statusCounts.critical}
            >
              <XCircle className="h-3 w-3" />
              Critical
            </FilterPill>
          </div>
        </motion.div>

        {/* Table */}
        <motion.div
          variants={itemVariants}
          className="flex-1 overflow-hidden rounded-2xl glass border border-bg-border/50 shadow-card"
        >
          {/* Table header */}
          <div
            className="flex items-center gap-4 border-b border-bg-border/50 bg-bg-card/50 px-6 backdrop-blur-md"
            style={{ height: HEADER_HEIGHT }}
            role="row"
          >
            <div className="w-1" aria-hidden="true" />
            <div className="w-8 flex-shrink-0 text-xs font-medium text-text-secondary" role="columnheader">
              Status
            </div>
            <div className="w-36 flex-shrink-0" role="columnheader">
              <SortButton field="timestamp" currentField={sortField} currentDir={sortDir} onClick={handleSort}>
                Timestamp
              </SortButton>
            </div>
            <div className="w-32 flex-shrink-0" role="columnheader">
              <SortButton field="deviceId" currentField={sortField} currentDir={sortDir} onClick={handleSort}>
                Device
              </SortButton>
            </div>
            <div className="w-28 flex-shrink-0" role="columnheader">
              <SortButton field="temperature" currentField={sortField} currentDir={sortDir} onClick={handleSort}>
                Temp
              </SortButton>
            </div>
            <div className="w-24 flex-shrink-0" role="columnheader">
              <SortButton field="voltage" currentField={sortField} currentDir={sortDir} onClick={handleSort}>
                Voltage
              </SortButton>
            </div>
            <div className="w-24 flex-shrink-0" role="columnheader">
              <SortButton field="pressure" currentField={sortField} currentDir={sortDir} onClick={handleSort}>
                Pressure
              </SortButton>
            </div>
            <div className="w-20 flex-shrink-0" role="columnheader">
              <SortButton field="humidity" currentField={sortField} currentDir={sortDir} onClick={handleSort}>
                Humidity
              </SortButton>
            </div>
            <div className="flex-1 text-right text-xs font-medium text-text-secondary" role="columnheader">
              Actions
            </div>
          </div>

          {/* Virtualized list */}
          <div
            ref={parentRef}
            className="overflow-auto scrollbar-hidden"
            style={{ height: `calc(100% - ${HEADER_HEIGHT}px)` }}
            role="grid"
            aria-rowcount={filtered.length}
            aria-label="Telemetry events"
            tabIndex={0}
          >
            {filtered.length === 0 ? (
              <EmptyState
                title={debouncedSearch || statusFilter !== 'all' ? 'No matching events' : 'No events found'}
                description={
                  debouncedSearch || statusFilter !== 'all'
                    ? 'Try adjusting your filters'
                    : 'Start the IoT simulator to see data'
                }
                variant={debouncedSearch ? 'search' : 'default'}
                action={{
                  label: 'Refresh',
                  onClick: handleRefresh,
                }}
              />
            ) : (
              <div
                style={{
                  height: `${rowVirtualizer.getTotalSize()}px`,
                  width: '100%',
                  position: 'relative',
                }}
              >
                {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                  const row = filtered[virtualRow.index]
                  if (!row) return null
                  return (
                    <TelemetryRowComponent
                      key={row.id}
                      row={row}
                      isExpanded={expandedIds.has(row.id)}
                      onToggle={() => toggleExpanded(row.id)}
                      style={{
                        height: `${virtualRow.size}px`,
                        transform: `translateY(${virtualRow.start}px)`,
                      }}
                    />
                  )
                })}
              </div>
            )}
          </div>
        </motion.div>

        {/* Footer stats */}
        <motion.div
          variants={itemVariants}
          className="mt-3 flex items-center justify-between text-xs text-text-secondary"
        >
          <span className="font-mono">
            Showing {filtered.length} of {rows.length} events
          </span>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-status-success" />
              {statusCounts.normal} normal
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-status-warning" />
              {statusCounts.warning} warning
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-status-danger" />
              {statusCounts.critical} critical
            </span>
          </div>
        </motion.div>
      </motion.div>
    </PageErrorBoundary>
  )
}
