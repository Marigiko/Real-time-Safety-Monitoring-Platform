import { Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard,
  Zap,
  Bell,
  Cpu,
  Server,
  Container,
  GitBranch,
  Database,
  FileText,
  BarChart3,
  Settings,
  ChevronLeft,
  Activity,
} from 'lucide-react'
import clsx from 'clsx'

interface NavItem {
  path: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}

const navItems: NavItem[] = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/events', label: 'Events', icon: Zap },
  { path: '/alerts', label: 'Alerts', icon: Bell },
  { path: '/devices', label: 'Devices', icon: Cpu },
  { path: '/infrastructure', label: 'Infrastructure', icon: Server },
  { path: '/kubernetes', label: 'Kubernetes', icon: Container },
  { path: '/topology', label: 'Topology', icon: GitBranch },
  { path: '/kafka', label: 'Kafka', icon: Activity },
  { path: '/postgres', label: 'PostgreSQL', icon: Database },
  { path: '/logs', label: 'Logs', icon: FileText },
  { path: '/metrics', label: 'Metrics', icon: BarChart3 },
  { path: '/settings', label: 'Settings', icon: Settings },
]

interface SidebarProps {
  open: boolean
  onToggle: () => void
}

const sidebarVariants = {
  open: {
    width: 224,
    transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] },
  },
  closed: {
    width: 64,
    transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] },
  },
}

const overlayVariants = {
  open: {
    opacity: 1,
    transition: { duration: 0.2 },
  },
  closed: {
    opacity: 0,
    transition: { duration: 0.2, delay: 0.1 },
  },
}

export default function Sidebar({ open, onToggle }: SidebarProps) {
  const location = useLocation()

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-20 bg-black/60 backdrop-blur-sm lg:hidden"
            variants={overlayVariants}
            initial="closed"
            animate="open"
            exit="closed"
            onClick={onToggle}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <motion.aside
        className={clsx(
          'fixed z-30 flex h-full flex-col glass-strong lg:static lg:z-auto',
          'border-r border-white/5',
        )}
        variants={sidebarVariants}
        initial={false}
        animate={open ? 'open' : 'closed'}
        role="navigation"
        aria-label="Main navigation"
      >
        <div className="flex h-14 items-center border-b border-white/5 px-4">
          <AnimatePresence mode="wait">
            {open ? (
              <motion.div
                key="logo-full"
                className="flex items-center gap-2.5"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.2 }}
              >
                  <motion.div
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-accent shadow-glow-sm"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Zap className="h-4 w-4 text-white" />
                  </motion.div>
                  <span className="text-sm font-semibold tracking-wide text-gradient">
                    RTSP
                  </span>
              </motion.div>
            ) : (
              <motion.div
                key="logo-icon"
                className="mx-auto"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.2 }}
              >
                <motion.div
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-accent shadow-glow-sm"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Zap className="h-4 w-4 text-white" />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 scrollbar-hidden">
          <ul className="space-y-1 px-2">
            {navItems.map((item) => {
              const active = location.pathname === item.path
              const Icon = item.icon

              return (
                <li key={item.path}>
                  <motion.div
                    whileHover={{ x: 2 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                  >
                    <Link
                      to={item.path}
                      className={clsx(
                        'relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-200',
                        active
                          ? 'text-white'
                          : 'text-text-secondary hover:text-text-primary hover:bg-white/5',
                        !open && 'justify-center px-0',
                      )}
                      title={!open ? item.label : undefined}
                      aria-current={active ? 'page' : undefined}
                    >
                      {active && (
                        <motion.div
                          className="absolute inset-0 rounded-lg bg-gradient-accent shadow-glow-sm"
                          layoutId="sidebar-active-bg"
                          initial={false}
                          transition={{
                            type: 'spring',
                            stiffness: 350,
                            damping: 30,
                          }}
                        />
                      )}
                      <motion.div
                        className="relative z-10 flex items-center gap-3"
                        whileHover={open ? { x: 2 } : undefined}
                      >
                        <Icon
                          className={clsx(
                            'h-5 w-5 shrink-0 transition-colors duration-200',
                            active ? 'text-white' : 'text-current',
                          )}
                        />
                        <AnimatePresence mode="wait">
                          {open && (
                            <motion.span
                              initial={{ opacity: 0, width: 0 }}
                              animate={{ opacity: 1, width: 'auto' }}
                              exit={{ opacity: 0, width: 0 }}
                              transition={{ duration: 0.2 }}
                              className="whitespace-nowrap"
                            >
                              {item.label}
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    </Link>
                  </motion.div>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="border-t border-white/5 p-3">
          <motion.button
            onClick={onToggle}
            className={clsx(
              'flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs',
              'text-text-secondary hover:text-text-primary hover:bg-white/5',
              'transition-colors duration-200',
            )}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            aria-label={open ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            <motion.div
              initial={false}
              animate={{ rotate: open ? 0 : 180 }}
              transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
            >
              <ChevronLeft className="h-4 w-4" />
            </motion.div>
            <AnimatePresence mode="wait">
              {open && (
                <motion.span
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 'auto' }}
                  exit={{ opacity: 0, width: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  Collapse
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </motion.aside>
    </>
  )
}
