import { useOnlineStatus } from '@/application/hooks/use-online-status'

interface TopbarProps {
  onToggleSidebar: () => void
  onOpenCommandPalette: () => void
  onToggleNotifications: () => void
  unreadCount: number
}

export default function Topbar({ onToggleSidebar, onOpenCommandPalette, onToggleNotifications, unreadCount }: TopbarProps) {
  const isOnline = useOnlineStatus()

  return (
    <header className="flex h-14 items-center justify-between border-b border-bg-border bg-bg-secondary px-4">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="rounded-md p-1.5 text-text-secondary hover:bg-bg-card hover:text-text-primary transition-colors"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <h1 className="text-sm font-medium text-text-primary">Real-time Safety Monitoring Platform</h1>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={onOpenCommandPalette}
          className="flex items-center gap-2 rounded-md border border-bg-border bg-bg-card px-3 py-1.5 text-xs text-text-secondary hover:border-bg-border/60 hover:text-text-primary transition-colors"
        >
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          Search...
          <kbd className="ml-2 rounded border border-bg-border bg-bg-secondary px-1.5 py-0.5 font-mono text-xs">⌘K</kbd>
        </button>

        <div className="relative">
          <button
            onClick={onToggleNotifications}
            className="relative rounded-md p-1.5 text-text-secondary hover:bg-bg-card hover:text-text-primary transition-colors"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-status-danger text-xs font-medium text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <div
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: isOnline ? '#10B981' : '#EF4444' }}
          />
          <span className="text-xs text-text-secondary">
            {isOnline ? 'Connected' : 'Offline'}
          </span>
        </div>
      </div>
    </header>
  )
}
