import { motion } from 'framer-motion'
import { Inbox, Search, AlertTriangle, Wifi, Filter, LucideIcon } from 'lucide-react'

interface EmptyStateProps {
  title: string
  description?: string
  icon?: React.ReactNode
  variant?: 'default' | 'search' | 'error' | 'offline' | 'filtered'
  action?: {
    label: string
    onClick: () => void
  }
  secondaryAction?: {
    label: string
    onClick: () => void
  }
}

const variantConfig: Record<NonNullable<EmptyStateProps['variant']>, { icon: LucideIcon; gradient: string; glowClass: string }> = {
  default: { icon: Inbox, gradient: 'from-accent/20 to-accent/5', glowClass: 'glow-accent' },
  search: { icon: Search, gradient: 'from-accent/20 to-purple-500/5', glowClass: 'glow-accent' },
  error: { icon: AlertTriangle, gradient: 'from-status-danger/20 to-status-danger/5', glowClass: 'glow-danger' },
  offline: { icon: Wifi, gradient: 'from-status-warning/20 to-status-warning/5', glowClass: 'glow-warning' },
  filtered: { icon: Filter, gradient: 'from-status-info/20 to-status-info/5', glowClass: 'glow-accent' },
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.1,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] },
  },
}

const floatAnimation = {
  y: [0, -6, 0],
  transition: {
    duration: 3,
    repeat: Infinity,
    ease: 'easeInOut' as const,
  },
}

const pulseAnimation = {
  scale: [1, 1.05, 1],
  opacity: [0.5, 0.8, 0.5],
  transition: {
    duration: 2.5,
    repeat: Infinity,
    ease: 'easeInOut' as const,
  },
}

export default function EmptyState({
  title,
  description,
  icon,
  variant = 'default',
  action,
  secondaryAction,
}: EmptyStateProps) {
  const config = variantConfig[variant]
  const IconComponent = config.icon

  return (
    <motion.div
      className="flex flex-col items-center justify-center py-16 px-6 text-center"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      role="status"
      aria-live="polite"
    >
      {/* Animated illustration container */}
      <motion.div variants={itemVariants} className="relative">
        {/* Glow ring behind icon */}
        <motion.div
          className={`absolute inset-0 rounded-full bg-gradient-to-br ${config.gradient} blur-xl`}
          animate={pulseAnimation}
        />

        {/* Icon container with glass effect */}
        <motion.div
          className={`relative flex h-20 w-20 items-center justify-center rounded-2xl glass-strong ${config.glowClass}`}
          animate={floatAnimation}
          whileHover={{ scale: 1.05 }}
          transition={{ type: 'spring', stiffness: 400, damping: 17 }}
        >
          {icon || (
            <IconComponent
              className="h-10 w-10 text-accent"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          )}
        </motion.div>
      </motion.div>

      {/* Title */}
      <motion.h3
        variants={itemVariants}
        className="mt-6 text-lg font-semibold text-text-primary text-balance"
      >
        {title}
      </motion.h3>

      {/* Description */}
      {description && (
        <motion.p
          variants={itemVariants}
          className="mt-2 max-w-sm text-sm text-text-secondary text-balance"
        >
          {description}
        </motion.p>
      )}

      {/* Action buttons */}
      {(action || secondaryAction) && (
        <motion.div
          variants={itemVariants}
          className="mt-6 flex items-center gap-3"
        >
          {action && (
            <motion.button
              type="button"
              onClick={action.onClick}
              className="btn btn-primary"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              whileFocus={{ scale: 1.02 }}
            >
              {action.label}
            </motion.button>
          )}
          {secondaryAction && (
            <motion.button
              type="button"
              onClick={secondaryAction.onClick}
              className="btn btn-ghost"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              whileFocus={{ scale: 1.02 }}
            >
              {secondaryAction.label}
            </motion.button>
          )}
        </motion.div>
      )}

      {/* Decorative shimmer line */}
      <motion.div
        variants={itemVariants}
        className="mt-8 h-px w-32 bg-gradient-to-r from-transparent via-accent/30 to-transparent"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.6, delay: 0.4 }}
      />
    </motion.div>
  )
}
