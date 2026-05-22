import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'

interface Command {
  id: string
  label: string
  shortcut?: string
  icon?: React.ReactNode
  action: () => void
  category: 'navigation' | 'action' | 'settings'
}

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
}

const defaultCommands = (navigate: (path: string) => void): Command[] => [
  {
    id: 'nav-dashboard',
    label: 'Go to Dashboard',
    shortcut: 'G D',
    category: 'navigation',
    action: () => navigate('/'),
  },
  {
    id: 'nav-events',
    label: 'Go to Events',
    shortcut: 'G E',
    category: 'navigation',
    action: () => navigate('/events'),
  },
  {
    id: 'nav-alerts',
    label: 'Go to Alerts',
    shortcut: 'G A',
    category: 'navigation',
    action: () => navigate('/alerts'),
  },
  {
    id: 'nav-devices',
    label: 'Go to Devices',
    shortcut: 'G V',
    category: 'navigation',
    action: () => navigate('/devices'),
  },
  {
    id: 'nav-infrastructure',
    label: 'Go to Infrastructure',
    shortcut: 'G I',
    category: 'navigation',
    action: () => navigate('/infrastructure'),
  },
  {
    id: 'nav-kubernetes',
    label: 'Go to Kubernetes',
    shortcut: 'G K',
    category: 'navigation',
    action: () => navigate('/kubernetes'),
  },
  {
    id: 'nav-kafka',
    label: 'Go to Kafka',
    shortcut: 'G F',
    category: 'navigation',
    action: () => navigate('/kafka'),
  },
  {
    id: 'nav-postgres',
    label: 'Go to PostgreSQL',
    shortcut: 'G P',
    category: 'navigation',
    action: () => navigate('/postgres'),
  },
  {
    id: 'nav-topology',
    label: 'Go to Topology',
    shortcut: 'G T',
    category: 'navigation',
    action: () => navigate('/topology'),
  },
  {
    id: 'nav-logs',
    label: 'Go to Logs',
    shortcut: 'G L',
    category: 'navigation',
    action: () => navigate('/logs'),
  },
  {
    id: 'nav-metrics',
    label: 'Go to Metrics',
    shortcut: 'G M',
    category: 'navigation',
    action: () => navigate('/metrics'),
  },
  {
    id: 'nav-settings',
    label: 'Go to Settings',
    shortcut: 'G S',
    category: 'navigation',
    action: () => navigate('/settings'),
  },
  {
    id: 'action-refresh',
    label: 'Refresh Data',
    shortcut: 'R',
    category: 'action',
    action: () => window.location.reload(),
  },
  {
    id: 'settings-theme',
    label: 'Toggle Theme',
    shortcut: 'T',
    category: 'settings',
    action: () => {
      document.documentElement.classList.toggle('dark')
    },
  },
]

export default function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const commands = defaultCommands(navigate)

  const filtered = commands.filter(cmd =>
    cmd.label.toLowerCase().includes(search.toLowerCase())
  )

  const categories = ['navigation', 'action', 'settings'] as const

  useEffect(() => {
    if (open) {
      setSearch('')
      setSelectedIndex(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  useEffect(() => {
    if (!open) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex(prev => Math.min(prev + 1, filtered.length - 1))
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex(prev => Math.max(prev - 1, 0))
      }

      if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault()
        filtered[selectedIndex].action()
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, filtered, selectedIndex, onClose])

  useEffect(() => {
    setSelectedIndex(0)
  }, [search])

  useEffect(() => {
    if (listRef.current) {
      const selected = listRef.current.querySelector('[data-selected="true"]')
      selected?.scrollIntoView({ block: 'nearest' })
    }
  }, [selectedIndex])

  if (!open) return null

  const grouped = categories
    .map(cat => ({
      category: cat,
      items: filtered.filter(cmd => cmd.category === cat),
    }))
    .filter(g => g.items.length > 0)

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-24">
      <div className="fixed inset-0 bg-black/60" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-lg border border-bg-border bg-bg-secondary shadow-2xl">
        <div className="flex items-center gap-2 border-b border-bg-border px-4">
          <svg className="h-4 w-4 text-text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command or search..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-transparent py-3 text-sm text-text-primary placeholder:text-text-secondary focus:outline-none"
          />
          <kbd className="rounded border border-bg-border bg-bg-card px-1.5 py-0.5 text-xs text-text-secondary">ESC</kbd>
        </div>

        <ul ref={listRef} className="max-h-80 overflow-y-auto p-2">
          {grouped.length > 0 ? grouped.map((group) => (
            <li key={group.category}>
              <div className="px-2 py-1.5 text-xs font-medium uppercase tracking-wider text-text-secondary">
                {group.category}
              </div>
              {group.items.map((cmd) => {
                const globalIndex = filtered.indexOf(cmd)
                const isSelected = globalIndex === selectedIndex
                return (
                  <li key={cmd.id}>
                    <button
                      data-selected={isSelected}
                      onClick={() => {
                        cmd.action()
                        onClose()
                      }}
                      onMouseEnter={() => setSelectedIndex(globalIndex)}
                      className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-sm transition-colors ${
                        isSelected
                          ? 'bg-accent/10 text-accent'
                          : 'text-text-primary hover:bg-bg-card'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {cmd.icon}
                        {cmd.label}
                      </span>
                      {cmd.shortcut && (
                        <kbd className="rounded border border-bg-border bg-bg-card px-1.5 py-0.5 text-xs text-text-secondary">
                          {cmd.shortcut}
                        </kbd>
                      )}
                    </button>
                  </li>
                )
              })}
            </li>
          )) : (
            <li className="px-3 py-8 text-center text-sm text-text-secondary">
              No commands found
            </li>
          )}
        </ul>

        <div className="flex items-center justify-between border-t border-bg-border px-4 py-2 text-xs text-text-secondary">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-bg-border bg-bg-card px-1">↑↓</kbd>
              navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-bg-border bg-bg-card px-1">↵</kbd>
              select
            </span>
          </div>
          <span>{filtered.length} commands</span>
        </div>
      </div>
    </div>
  )
}
