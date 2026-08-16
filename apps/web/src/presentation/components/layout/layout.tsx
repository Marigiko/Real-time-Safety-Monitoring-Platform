import { useState, useEffect, useCallback } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import Sidebar from '@/presentation/components/layout/sidebar'
import Topbar from '@/presentation/components/layout/topbar'
import CommandPalette from '@/presentation/components/ui/command-palette'
import NotificationCenter from '@/presentation/components/ui/notification-center'
import { useUnacknowledgedAlerts } from '@/application/hooks/use-alerts'

const pageVariants = {
  initial: {
    opacity: 0,
    y: 12,
    scale: 0.995,
  },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
  },
  exit: {
    opacity: 0,
    y: -8,
    scale: 0.995,
  },
}

const pageTransition = {
  duration: 0.25,
  ease: [0.25, 0.1, 0.25, 1],
}

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const location = useLocation()

  const { data: unackAlerts } = useUnacknowledgedAlerts(30000)
  const unreadCount = unackAlerts?.length || 0

  const toggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => !prev)
  }, [])

  const openCommandPalette = useCallback(() => {
    setCommandPaletteOpen(true)
  }, [])

  const closeCommandPalette = useCallback(() => {
    setCommandPaletteOpen(false)
  }, [])

  const toggleNotifications = useCallback(() => {
    setNotificationsOpen((prev) => !prev)
  }, [])

  const closeNotifications = useCallback(() => {
    setNotificationsOpen(false)
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setCommandPaletteOpen((prev) => !prev)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-bg-primary">
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} />

      <motion.div
        className="flex flex-1 flex-col overflow-hidden"
        initial={false}
        animate={{
          marginLeft: 0,
        }}
        transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
      >
        <Topbar
          onToggleSidebar={toggleSidebar}
          onOpenCommandPalette={openCommandPalette}
          onToggleNotifications={toggleNotifications}
          unreadCount={unreadCount}
        />

        <motion.main
          className="relative flex-1 overflow-y-auto overflow-x-hidden scroll-smooth"
          initial={false}
          transition={{ duration: 0.2 }}
        >
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-accent/5 blur-[120px] rounded-full" />
          </div>

          <div className="relative z-10 mx-auto max-w-[1600px] p-4 lg:p-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={location.pathname}
                variants={pageVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={pageTransition}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.main>
      </motion.div>

      <CommandPalette open={commandPaletteOpen} onClose={closeCommandPalette} />

      <AnimatePresence>
        {notificationsOpen && (
          <motion.div
            className="absolute right-4 top-14 z-50"
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={{ duration: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <NotificationCenter
              open={notificationsOpen}
              onClose={closeNotifications}
              alerts={unackAlerts}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
