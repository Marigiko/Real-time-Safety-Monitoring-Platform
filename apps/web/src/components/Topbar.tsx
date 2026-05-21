import { useState } from 'react'
import { usePolling } from '@/hooks/usePolling'
import { getHealth } from '@/api/client'

interface TopbarProps {
  onToggleSidebar: () => void
}

export default function Topbar({ onToggleSidebar }: TopbarProps) {
  const [searchOpen, setSearchOpen] = useState(false)
  const { data: health } = usePolling({
    fetchFn: getHealth,
    intervalMs: 10000,
  })

  const overallStatus = health?.status === 'healthy' ? 'healthy' : 'degraded'

  return (
    <header className="flex h-14 items-center justify-between border-b border-bg-border bg-bg-secondary px-4">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="rounded-md p-1.5 text-text-secondary hover:bg-bg-card hover:text-text-primary transition-colors lg:hidden"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div className="relative hidden sm:block">
          <button
            onClick={() => setSearchOpen(!searchOpen)}
            className="flex items-center gap-2 rounded-md border border-bg-border bg-bg-primary px-3 py-1.5 text-sm text-text-secondary hover:border-bg-border/80 transition-colors w-64"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <span>Search devices, alerts, events...</span>
            <kbd className="ml-auto rounded border border-bg-border bg-bg-card px-1.5 py-0.5 text-xs font-mono">/</kbd>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className={clsx('h-2 w-2 rounded-full', overallStatus === 'healthy' ? 'bg-status-success' : 'bg-status-warning')} />
          <span className="hidden text-xs font-mono text-text-secondary sm:inline">
            {overallStatus === 'healthy' ? 'ALL SYSTEMS OPERATIONAL' : 'DEGRADED'}
          </span>
        </div>

        <select className="rounded-md border border-bg-border bg-bg-primary px-2 py-1 text-xs font-mono text-text-secondary focus:outline-none focus:ring-1 focus:ring-accent">
          <option>DEV</option>
          <option>STAGING</option>
          <option>PROD</option>
        </select>

        <button className="relative rounded-md p-1.5 text-text-secondary hover:bg-bg-card hover:text-text-primary transition-colors">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          {health?.checks?.some(c => c.status === 'unhealthy') && (
            <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-status-danger" />
          )}
        </button>

        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-accent/20 text-xs font-medium text-accent">
          OP
        </div>
      </div>
    </header>
  )
}

function clsx(...classes: (string | false | undefined | null)[]) {
  return classes.filter(Boolean).join(' ')
}
