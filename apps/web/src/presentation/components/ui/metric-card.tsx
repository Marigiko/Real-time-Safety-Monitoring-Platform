import { useEffect, useRef, useState } from 'react'
import { motion, useSpring, useMotionValueEvent } from 'framer-motion'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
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

const statusConfig = {
  success: {
    text: 'text-status-success',
    bg: 'bg-status-success',
    glow: 'glow-success',
    gradient: 'from-status-success/20 to-transparent',
    border: 'border-status-success/30',
  },
  warning: {
    text: 'text-status-warning',
    bg: 'bg-status-warning',
    glow: 'shadow-glow-warning',
    gradient: 'from-status-warning/20 to-transparent',
    border: 'border-status-warning/30',
  },
  danger: {
    text: 'text-status-danger',
    bg: 'bg-status-danger',
    glow: 'glow-danger',
    gradient: 'from-status-danger/20 to-transparent',
    border: 'border-status-danger/30',
  },
  info: {
    text: 'text-accent',
    bg: 'bg-accent',
    glow: 'glow-accent',
    gradient: 'from-accent/20 to-transparent',
    border: 'border-accent/30',
  },
}

function AnimatedNumber({ value, className }: { value: string | number; className?: string }) {
  const spring = useSpring(0, { stiffness: 100, damping: 30, mass: 1 })
  const [display, setDisplay] = useState<string>(() => {
    const num = typeof value === 'number' ? value : parseFloat(String(value))
    if (isNaN(num)) return String(value)
    if (Number.isInteger(num)) return num.toLocaleString()
    return num.toFixed(1)
  })

  useMotionValueEvent(spring, 'change', (v) => {
    const num = typeof value === 'number' ? value : parseFloat(String(value))
    if (isNaN(num)) {
      setDisplay(String(value))
    } else if (Number.isInteger(num)) {
      setDisplay(Math.round(v).toLocaleString())
    } else {
      setDisplay(v.toFixed(1))
    }
  })

  useEffect(() => {
    const numValue = typeof value === 'number' ? value : parseFloat(String(value))
    if (!isNaN(numValue)) {
      spring.set(numValue)
    }
  }, [value, spring])

  return <motion.span className={className}>{display}</motion.span>
}

function Sparkline({ data, status = 'info' }: { data: number[]; status: 'success' | 'warning' | 'danger' | 'info' }) {
  if (!data || data.length < 2) return null

  const max = Math.max(...data)
  const min = Math.min(...data)
  const range = max - min || 1
  const height = 32
  const width = 100

  const points = data.map((v, i) => ({
    x: (i / (data.length - 1)) * width,
    y: height - ((v - min) / range) * (height - 4) - 2,
  }))

  const pathD = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ')

  const areaD = `${pathD} L ${width} ${height} L 0 ${height} Z`

  const gradientId = `sparkline-gradient-${status}`
  const glowId = `sparkline-glow-${status}`

  const strokeColor = {
    success: '#10B981',
    warning: '#F59E0B',
    danger: '#EF4444',
    info: '#3B82F6',
  }[status]

  return (
    <motion.div
      className="relative mt-3 h-8 w-full overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.2 }}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.4" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
          </linearGradient>
          <filter id={glowId} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <motion.path
          d={areaD}
          fill={`url(#${gradientId})`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.3 }}
        />
        <motion.path
          d={pathD}
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter={`url(#${glowId})`}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1, delay: 0.2, ease: 'easeOut' }}
        />
        <motion.circle
          cx={points[points.length - 1].x}
          cy={points[points.length - 1].y}
          r="2"
          fill={strokeColor}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.3, delay: 1 }}
        />
      </svg>
    </motion.div>
  )
}

function StatusIndicator({ status }: { status: 'success' | 'warning' | 'danger' | 'info' }) {
  const pulseColor = {
    success: 'bg-status-success',
    warning: 'bg-status-warning',
    danger: 'bg-status-danger',
    info: 'bg-accent',
  }[status]

  return (
    <span className="relative flex h-2 w-2" aria-hidden="true">
      <span
        className={clsx(
          'absolute inline-flex h-full w-full rounded-full opacity-75',
          pulseColor,
          status === 'danger' && 'animate-pulse-fast',
          status !== 'danger' && 'animate-pulse-slow'
        )}
      />
      <span className={clsx('relative inline-flex h-2 w-2 rounded-full', pulseColor)} />
    </span>
  )
}

export default function MetricCard({
  title,
  value,
  icon,
  trend,
  trendValue,
  status = 'info',
  sparkline,
}: MetricCardProps) {
  const config = statusConfig[status]
  const [isFocused, setIsFocused] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)

  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus

  const trendColor =
    trend === 'up'
      ? 'text-status-success'
      : trend === 'down'
        ? 'text-status-danger'
        : 'text-text-secondary'

  return (
    <motion.div
      ref={cardRef}
      role="article"
      tabIndex={0}
      aria-label={`${title}: ${value}${trendValue ? `, ${trendValue}` : ''}`}
      className={clsx(
        'group relative overflow-hidden rounded-xl border bg-gradient-glass p-4 backdrop-blur-md',
        'cursor-pointer outline-none transition-all duration-300',
        'hover:shadow-card-hover hover:scale-[1.02]',
        'focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary',
        config.border
      )}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
    >
      {/* Gradient glow background on hover/focus */}
      <motion.div
        className={clsx(
          'absolute inset-0 bg-gradient-to-br opacity-0 transition-opacity duration-500',
          config.gradient
        )}
        animate={{ opacity: isFocused ? 0.5 : 0 }}
        aria-hidden="true"
      />

      {/* Subtle glow effect */}
      <motion.div
        className={clsx(
          'absolute -right-4 -top-4 h-16 w-16 rounded-full blur-2xl transition-opacity duration-500',
          config.bg
        )}
        animate={{ opacity: 0.15 }}
        aria-hidden="true"
      />

      <div className="relative z-10">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-xs font-medium text-text-secondary uppercase tracking-wider truncate">
                {title}
              </p>
              <StatusIndicator status={status} />
            </div>

            <div className="mt-2 flex items-baseline gap-2">
              <AnimatedNumber
                value={value}
                className={clsx(
                  'text-2xl font-semibold font-mono tabular-nums',
                  config.text
                )}
              />
            </div>

            {trend && trendValue && (
              <motion.div
                className="mt-2 flex items-center gap-1.5 text-xs"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: 0.4 }}
              >
                <TrendIcon className={clsx('h-3.5 w-3.5', trendColor)} />
                <span className={clsx('font-medium', trendColor)}>{trendValue}</span>
              </motion.div>
            )}
          </div>

          <motion.div
            className={clsx(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
              'bg-gradient-to-br from-white/5 to-white/0 border border-white/10',
              'transition-all duration-300',
              'group-hover:scale-110 group-hover:border-white/20'
            )}
            whileHover={{ scale: 1.1, rotate: 5 }}
            transition={{ type: 'spring', stiffness: 400, damping: 15 }}
            aria-hidden="true"
          >
            <span className={config.text}>{icon}</span>
          </motion.div>
        </div>

        {sparkline && sparkline.length > 1 && (
          <Sparkline data={sparkline} status={status} />
        )}
      </div>

      {/* Bottom accent line */}
      <motion.div
        className={clsx('absolute bottom-0 left-0 h-0.5 bg-gradient-to-r', {
          'from-status-success to-emerald-300': status === 'success',
          'from-status-warning to-amber-300': status === 'warning',
          'from-status-danger to-red-300': status === 'danger',
          'from-accent to-violet-400': status === 'info',
        })}
        initial={{ width: '0%' }}
        animate={{ width: '100%' }}
        transition={{ duration: 0.8, delay: 0.3, ease: 'easeOut' }}
        aria-hidden="true"
      />
    </motion.div>
  )
}
