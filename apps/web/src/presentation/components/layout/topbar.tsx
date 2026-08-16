import { motion, AnimatePresence } from 'framer-motion'
import {
  Menu,
  Search,
  Bell,
  Wifi,
  WifiOff,
  Command,
  Zap,
} from 'lucide-react'
import clsx from 'clsx'
import { useOnlineStatus } from '@/application/hooks/use-online-status'

interface TopbarProps {
  onToggleSidebar: () => void
  onOpenCommandPalette: () => void
  onToggleNotifications: () => void
  unreadCount: number
}

const environment = import.meta.env.VITE_ENVIRONMENT || 'development'

const environmentConfig: Record<string, { label: string; color: string; glowClass: string }> = {
  production: {
    label: 'PROD',
    color: '#EF4444',
    glowClass: 'glow-danger',
  },
  staging: {
    label: 'STG',
    color: '#F59E0B',
    glowClass: 'shadow-glow-warning',
  },
  development: {
    label: 'DEV',
    color: '#10B981',
    glowClass: 'glow-success',
  },
  local: {
    label: 'LOCAL',
    color: '#3B82F6',
    glowClass: 'glow-accent',
  },
}

const bellShake = {
  initial: { rotate: 0 },
  animate: {
    rotate: [0, 14, -14, 8, -8, 0],
    transition: {
      duration: 0.6,
      ease: 'easeInOut',
    },
  },
}

export default function Topbar({
  onToggleSidebar,
  onOpenCommandPalette,
  onToggleNotifications,
  unreadCount,
}: TopbarProps) {
  const isOnline = useOnlineStatus()
  const env = environmentConfig[environment] || environmentConfig.development

  return (
    <motion.header
      className="glass-strong sticky top-0 z-40 flex h-16 items-center justify-between border-b border-white/5 px-4 md:px-6"
      initial={{ y: -10, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
      role="banner"
    >
      {/* Left section: menu + title */}
      <div className="flex items-center gap-3">
        <motion.button
          onClick={onToggleSidebar}
          className="rounded-lg p-2 text-text-secondary transition-colors duration-200 hover:bg-white/5 hover:text-text-primary"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          aria-label="Toggle sidebar"
        >
          <Menu className="h-5 w-5" />
        </motion.button>

        <motion.div
          className="hidden items-center gap-2 sm:flex"
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
        >
          <Zap className="h-5 w-5 text-accent" />
          <h1 className="text-sm font-semibold tracking-wide text-text-primary">
            RTSP
          </h1>
          <span className="hidden text-xs text-text-muted md:block">
            Real-time Safety Monitoring
          </span>
        </motion.div>
      </div>

      {/* Center section: environment badge */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.15, duration: 0.3 }}
        className="hidden md:flex items-center gap-2"
      >
        <div
          className={`badge ${env.glowClass}`}
          style={{
            backgroundColor: `${env.color}15`,
            color: env.color,
            borderColor: `${env.color}30`,
          }}
        >
          <span
            className="mr-1.5 h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: env.color }}
          />
          {env.label}
        </div>
      </motion.div>

      {/* Right section: search + notifications + status */}
      <div className="flex items-center gap-2">
        {/* Search button with Cmd+K hint */}
        <motion.button
          onClick={onOpenCommandPalette}
          className={clsx(
            'hidden items-center gap-2 rounded-lg border border-white/10',
            'bg-white/5 px-3 py-1.5 text-xs text-text-secondary',
            'hover:border-white/20 hover:bg-white/10 hover:text-text-primary',
            'transition-all duration-200 sm:flex',
          )}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          aria-label="Open command palette (Ctrl+K)"
        >
          <Search className="h-3.5 w-3.5" />
          <span>Search</span>
          <kbd className="ml-2 flex items-center gap-0.5 rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px]">
            <Command className="h-2.5 w-2.5" />K
          </kbd>
        </motion.button>

        {/* Mobile search button */}
        <motion.button
          className="rounded-lg p-2 text-text-secondary transition-colors duration-200 hover:bg-white/5 hover:text-text-primary sm:hidden"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onOpenCommandPalette}
          aria-label="Open command palette"
        >
          <Search className="h-5 w-5" />
        </motion.button>

        {/* Notification bell with animation */}
        <div className="relative">
          <motion.button
            onClick={onToggleNotifications}
            className={clsx(
              'relative rounded-lg p-2 text-text-secondary',
              'transition-colors duration-200 hover:bg-white/5 hover:text-text-primary',
              unreadCount > 0 && 'text-accent',
            )}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
          >
            <motion.div
              variants={bellShake}
              initial="initial"
              animate={unreadCount > 0 ? 'animate' : 'initial'}
              key={`bell-${unreadCount}`}
            >
              <Bell className="h-5 w-5" />
            </motion.div>

            <AnimatePresence>
              {unreadCount > 0 && (
                <motion.span
                  className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-gradient-danger text-[10px] font-bold text-white shadow-glow-danger"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 500,
                    damping: 25,
                  }}
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>

        {/* Divider */}
        <div className="mx-1 h-5 w-px bg-white/10" />

        {/* Live status indicator with pulse */}
        <motion.div
          className="flex items-center gap-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.2 }}
        >
          <div className="relative flex items-center justify-center">
            {/* Pulse ring */}
            {isOnline && (
              <motion.div
                className="absolute h-2.5 w-2.5 rounded-full bg-status-success"
                animate={{
                  scale: [1, 2.5],
                  opacity: [0.5, 0],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: 'easeOut',
                }}
              />
            )}
            {/* Center dot */}
            <motion.div
              className={clsx(
                'relative h-2 w-2 rounded-full',
                isOnline ? 'bg-status-success' : 'bg-status-danger',
              )}
              animate={{
                scale: isOnline ? [1, 1.2, 1] : 1,
                opacity: isOnline ? [1, 0.7, 1] : 1,
              }}
              transition={{
                duration: 2,
                repeat: isOnline ? Infinity : 0,
                ease: 'easeInOut',
              }}
              style={{
                boxShadow: isOnline
                  ? '0 0 8px rgba(16, 185, 129, 0.6)'
                  : '0 0 8px rgba(239, 68, 68, 0.6)',
              }}
            />
          </div>
          <div className="hidden items-center gap-1.5 sm:flex">
            {isOnline ? (
              <Wifi className="h-3.5 w-3.5 text-status-success" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 text-status-danger" />
            )}
            <span
              className={clsx(
                'text-xs font-medium',
                isOnline ? 'text-status-success' : 'text-status-danger',
              )}
            >
              {isOnline ? 'Connected' : 'Offline'}
            </span>
          </div>
        </motion.div>
      </div>
    </motion.header>
  )
}
