import { useState, useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '@/presentation/components/layout/sidebar'
import Topbar from '@/presentation/components/layout/topbar'
import CommandPalette from '@/presentation/components/ui/command-palette'
import NotificationCenter from '@/presentation/components/ui/notification-center'
import { useUnacknowledgedAlerts } from '@/application/hooks/use-alerts'

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)

  const { data: unackAlerts } = useUnacknowledgedAlerts(30000)
  const unreadCount = unackAlerts?.length || 0

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setCommandPaletteOpen(prev => !prev)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-bg-primary">
      <Sidebar open={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          onToggleNotifications={() => setNotificationsOpen(prev => !prev)}
          unreadCount={unreadCount}
        />
        <main className="flex-1 overflow-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>

      <CommandPalette
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
      />

      {notificationsOpen && (
        <div className="absolute right-4 top-14 z-50">
          <NotificationCenter
            open={notificationsOpen}
            onClose={() => setNotificationsOpen(false)}
            alerts={unackAlerts}
          />
        </div>
      )}
    </div>
  )
}
