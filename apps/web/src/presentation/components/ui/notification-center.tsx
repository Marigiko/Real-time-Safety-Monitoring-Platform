import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Bell,
  BellOff,
  Check,
  CheckCheck,
  AlertTriangle,
  AlertCircle,
  Info,
  X,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { acknowledgeAlert } from '@/application/hooks/use-alerts'
import type { Alert } from '@/domain/entities/alert'

interface NotificationItem {
  id: string
  title: string
  message: string
  severity: 'critical' | 'warning' | 'info'
  timestamp: string
  read: boolean
}

interface NotificationCenterProps {
  open: boolean
  onClose: () => void
  alerts?: Alert[] | null
}

function alertToNotification(alert: Alert): NotificationItem {
  return {
    id: alert.id,
    title:
      alert.severity === 'CRITICAL'
        ? 'Critical Alert'
        : alert.severity === 'WARNING'
          ? 'Warning'
          : 'Info',
    message: alert.message,
    severity:
      alert.severity === 'CRITICAL'
        ? 'critical'
        : alert.severity === 'WARNING'
          ? 'warning'
          : 'info',
    timestamp: alert.timestamp,
    read: alert.acknowledged,
  }
}

const severityConfig = {
  critical: {
    icon: AlertCircle,
    borderColor: 'border-l-status-danger',
    bgColor: 'bg-status-danger/5',
    dotColor: 'bg-status-danger',
    glowClass: 'glow-danger',
    badgeClass: 'badge-danger',
  },
  warning: {
    icon: AlertTriangle,
    borderColor: 'border-l-status-warning',
    bgColor: 'bg-status-warning/5',
    dotColor: 'bg-status-warning',
    glowClass: 'glow-warning',
    badgeClass: 'badge-warning',
  },
  info: {
    icon: Info,
    borderColor: 'border-l-status-info',
    bgColor: 'bg-status-info/5',
    dotColor: 'bg-status-info',
    glowClass: 'glow-accent',
    badgeClass: 'badge-info',
  },
}

const panelVariants = {
  hidden: {
    opacity: 0,
    y: -8,
    scale: 0.95,
    transition: { duration: 0.15 },
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: 'spring',
      stiffness: 300,
      damping: 24,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: {
      delay: i * 0.05,
      type: 'spring',
      stiffness: 300,
      damping: 24,
    },
  }),
  exit: {
    opacity: 0,
    x: 20,
    transition: { duration: 0.2 },
  },
}

const badgeVariants = {
  initial: { scale: 0, opacity: 0 },
  animate: {
    scale: 1,
    opacity: 1,
    transition: {
      type: 'spring',
      stiffness: 500,
      damping: 15,
    },
  },
  pulse: {
    scale: [1, 1.2, 1],
    transition: {
      duration: 0.4,
      repeat: 2,
    },
  },
}

function NotificationItemComponent({
  notification,
  index,
  onAcknowledge,
  acknowledging,
}: {
  notification: NotificationItem
  index: number
  onAcknowledge: (id: string) => void
  acknowledging: string | null
}) {
  const config = severityConfig[notification.severity]
  const Icon = config.icon

  return (
    <motion.div
      key={notification.id}
      custom={index}
      variants={itemVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      layout
      role="listitem"
      aria-label={`${notification.title}: ${notification.message}`}
      className={`group relative border-l-4 px-4 py-3 transition-colors hover:bg-bg-card/50 ${config.borderColor} ${config.bgColor}`}
    >
      <div className="flex items-start gap-3">
        <motion.div
          className="mt-0.5 shrink-0 rounded-full bg-bg-secondary p-1.5"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
        >
          <Icon className={`h-3.5 w-3.5 ${notification.severity === 'critical' ? 'text-status-danger' : notification.severity === 'warning' ? 'text-status-warning' : 'text-status-info'}`} />
        </motion.div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-text-primary">
                {notification.title}
              </span>
              {!notification.read && (
                <span className={`badge ${config.badgeClass}`}>
                  {notification.severity}
                </span>
              )}
            </div>
            <time className="shrink-0 text-xs text-text-secondary">
              {new Date(notification.timestamp).toLocaleTimeString()}
            </time>
          </div>

          <p className="mt-0.5 line-clamp-2 text-xs text-text-secondary">
            {notification.message}
          </p>

          {!notification.read && (
            <div className="mt-2 flex items-center gap-2">
              <motion.button
                onClick={() => onAcknowledge(notification.id)}
                disabled={acknowledging === notification.id}
                className="btn-ghost inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                aria-label={`Acknowledge notification: ${notification.title}`}
              >
                {acknowledging === notification.id ? (
                  <motion.div
                    className="h-3 w-3 rounded-full border-2 border-accent border-t-transparent"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                  />
                ) : (
                  <Check className="h-3 w-3" />
                )}
                <span>Acknowledge</span>
              </motion.button>
            </div>
          )}
        </div>
      </div>

      {/* Unread indicator dot */}
      {!notification.read && (
        <motion.div
          className={`absolute right-3 top-3 h-2 w-2 rounded-full ${config.dotColor}`}
          animate={{
            scale: [1, 1.3, 1],
            opacity: [1, 0.7, 1],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          aria-hidden="true"
        />
      )}
    </motion.div>
  )
}

export default function NotificationCenter({
  open,
  onClose,
  alerts,
}: NotificationCenterProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [acknowledging, setAcknowledging] = useState<string | null>(null)
  const [lastAlertCount, setLastAlertCount] = useState(0)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (alerts) {
      const newNotifications = alerts.map(alertToNotification)

      // Show toast for new critical alerts
      if (alerts.length > lastAlertCount && alerts.length > 0) {
        const newAlerts = alerts.slice(0, alerts.length - lastAlertCount)
        newAlerts.forEach((alert) => {
          if (alert.severity === 'CRITICAL') {
            toast.error('Critical Alert', {
              description: alert.message,
              duration: 6000,
              icon: <AlertCircle className="h-4 w-4" />,
            })
          } else if (alert.severity === 'WARNING') {
            toast.warning('Warning', {
              description: alert.message,
              duration: 4000,
              icon: <AlertTriangle className="h-4 w-4" />,
            })
          }
        })
      }

      setLastAlertCount(alerts.length)
      setNotifications(newNotifications)
    }
  }, [alerts, lastAlertCount])

  useEffect(() => {
    if (!open) return

    const handleClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose()
      }
    }

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open, onClose])

  const handleAcknowledge = useCallback(
    async (id: string) => {
      setAcknowledging(id)
      try {
        await acknowledgeAlert(id)
        setNotifications((prev) => prev.filter((n) => n.id !== id))
        toast.success('Acknowledged', {
          description: 'Alert has been acknowledged',
          duration: 2000,
        })
      } catch (err) {
        console.error('Failed to acknowledge:', err)
        toast.error('Failed to acknowledge', {
          description: 'Please try again',
          duration: 3000,
        })
      } finally {
        setAcknowledging(null)
      }
    },
    []
  )

  const handleAcknowledgeAll = useCallback(async () => {
    const unread = notifications.filter((n) => !n.read)
    if (unread.length === 0) return

    const promise = async () => {
      for (const n of unread) {
        try {
          await acknowledgeAlert(n.id)
        } catch {
          // continue
        }
      }
      setNotifications([])
    }

    toast.promise(promise(), {
      loading: 'Acknowledging alerts...',
      success: `${unread.length} alerts acknowledged`,
      error: 'Failed to acknowledge alerts',
    })
  }, [notifications])

  const handleClearAll = useCallback(() => {
    setNotifications([])
    toast.info('Cleared', {
      description: 'All notifications cleared',
      duration: 2000,
    })
  }, [])

  const unreadCount = notifications.filter((n) => !n.read).length
  const criticalCount = notifications.filter(
    (n) => n.severity === 'critical' && !n.read
  ).length

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          variants={panelVariants}
          initial="hidden"
          animate="visible"
          exit="hidden"
          role="dialog"
          aria-label="Notification center"
          aria-modal="false"
          className="absolute right-0 top-full z-50 mt-2 w-96 overflow-hidden rounded-xl border border-white/10 bg-bg-card/95 shadow-card-hover backdrop-blur-xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/5 bg-gradient-to-r from-bg-card to-bg-elevated px-4 py-3">
            <div className="flex items-center gap-2">
              <motion.div
                animate={criticalCount > 0 ? { rotate: [0, 15, -15, 10, -10, 0] } : {}}
                transition={{ duration: 0.6, repeat: criticalCount > 0 ? Infinity : 0, repeatDelay: 3 }}
              >
                <Bell className="h-4 w-4 text-accent" />
              </motion.div>
              <div>
                <h3 className="text-sm font-medium text-text-primary">
                  Notifications
                </h3>
                {unreadCount > 0 && (
                  <motion.p
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-xs text-text-secondary"
                  >
                    {unreadCount} unread
                    {criticalCount > 0 && (
                      <span className="text-status-danger">
                        {` · ${criticalCount} critical`}
                      </span>
                    )}
                  </motion.p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1">
              {notifications.length > 0 && (
                <>
                  <motion.button
                    onClick={handleClearAll}
                    className="btn-ghost rounded-md p-1.5"
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    aria-label="Clear all notifications"
                    title="Clear all"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </motion.button>
                  {unreadCount > 0 && (
                    <motion.button
                      onClick={handleAcknowledgeAll}
                      className="btn-ghost rounded-md p-1.5"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      aria-label="Mark all as read"
                      title="Mark all read"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                    </motion.button>
                  )}
                </>
              )}
              <motion.button
                onClick={onClose}
                className="btn-ghost rounded-md p-1.5"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                aria-label="Close notification center"
              >
                <X className="h-3.5 w-3.5" />
              </motion.button>
            </div>
          </div>

          {/* Notification List */}
          <div
            className="max-h-96 overflow-y-auto scrollbar-hidden"
            role="list"
            aria-label="Notifications list"
          >
            <AnimatePresence mode="popLayout">
              {notifications.length > 0 ? (
                notifications.map((notification, index) => (
                  <NotificationItemComponent
                    key={notification.id}
                    notification={notification}
                    index={index}
                    onAcknowledge={handleAcknowledge}
                    acknowledging={acknowledging}
                  />
                ))
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex flex-col items-center justify-center py-12 text-center"
                >
                  <motion.div
                    className="rounded-full bg-bg-elevated p-3"
                    animate={{ y: [0, -3, 0] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <BellOff className="h-6 w-6 text-text-secondary/50" />
                  </motion.div>
                  <p className="mt-3 text-sm font-medium text-text-secondary">
                    No notifications
                  </p>
                  <p className="text-xs text-text-secondary/70">
                    System is operating normally
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="border-t border-white/5 bg-bg-elevated/50 px-4 py-2"
            >
              <div className="flex items-center justify-between text-xs text-text-secondary">
                <span>
                  {notifications.length} total notification{notifications.length !== 1 ? 's' : ''}
                </span>
                {unreadCount > 0 && (
                  <motion.button
                    onClick={handleAcknowledgeAll}
                    className="text-accent hover:text-accent/80 transition-colors"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    Acknowledge all
                  </motion.button>
                )}
              </div>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// Badge component for use in Topbar
export function NotificationBadge({
  count,
  onClick,
}: {
  count: number
  onClick: () => void
}) {
  const hasNotifications = count > 0

  return (
    <motion.button
      onClick={onClick}
      className="relative rounded-lg p-2 text-text-secondary transition-colors hover:bg-bg-card hover:text-text-primary"
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      aria-label={`Notifications ${hasNotifications ? `, ${count} unread` : ''}`}
      aria-haspopup="dialog"
    >
      <motion.div
        animate={
          hasNotifications
            ? {
                rotate: [0, 15, -15, 10, -10, 0],
              }
            : {}
        }
        transition={{
          duration: 0.6,
          repeat: hasNotifications ? Infinity : 0,
          repeatDelay: 4,
        }}
      >
        <Bell className="h-5 w-5" />
      </motion.div>

      <AnimatePresence>
        {hasNotifications && (
          <motion.span
            variants={badgeVariants}
            initial="initial"
            animate={count > 0 ? ['animate', 'pulse'] : 'animate'}
            exit={{ scale: 0, opacity: 0 }}
            className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gradient-to-r from-status-danger to-red-400 px-1 text-[10px] font-bold text-white shadow-glow-danger"
          >
            {count > 9 ? '9+' : count}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  )
}
