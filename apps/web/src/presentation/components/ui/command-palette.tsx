import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  LayoutDashboard,
  Zap,
  Bell,
  Cpu,
  Server,
  Cloud,
  GitBranch,
  Database,
  FileText,
  BarChart3,
  Settings,
  RefreshCw,
  Moon,
  CornerDownLeft,
  ChevronUp,
  ChevronDown,
  Command,
} from 'lucide-react'

interface Command {
  id: string
  label: string
  shortcut?: string
  icon: React.ReactNode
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
    icon: <LayoutDashboard className="h-4 w-4" />,
    category: 'navigation',
    action: () => navigate('/'),
  },
  {
    id: 'nav-events',
    label: 'Go to Events',
    shortcut: 'G E',
    icon: <Zap className="h-4 w-4" />,
    category: 'navigation',
    action: () => navigate('/events'),
  },
  {
    id: 'nav-alerts',
    label: 'Go to Alerts',
    shortcut: 'G A',
    icon: <Bell className="h-4 w-4" />,
    category: 'navigation',
    action: () => navigate('/alerts'),
  },
  {
    id: 'nav-devices',
    label: 'Go to Devices',
    shortcut: 'G V',
    icon: <Cpu className="h-4 w-4" />,
    category: 'navigation',
    action: () => navigate('/devices'),
  },
  {
    id: 'nav-infrastructure',
    label: 'Go to Infrastructure',
    shortcut: 'G I',
    icon: <Server className="h-4 w-4" />,
    category: 'navigation',
    action: () => navigate('/infrastructure'),
  },
  {
    id: 'nav-kubernetes',
    label: 'Go to Kubernetes',
    shortcut: 'G K',
    icon: <Cloud className="h-4 w-4" />,
    category: 'navigation',
    action: () => navigate('/kubernetes'),
  },
  {
    id: 'nav-kafka',
    label: 'Go to Kafka',
    shortcut: 'G F',
    icon: <Database className="h-4 w-4" />,
    category: 'navigation',
    action: () => navigate('/kafka'),
  },
  {
    id: 'nav-postgres',
    label: 'Go to PostgreSQL',
    shortcut: 'G P',
    icon: <Database className="h-4 w-4" />,
    category: 'navigation',
    action: () => navigate('/postgres'),
  },
  {
    id: 'nav-topology',
    label: 'Go to Topology',
    shortcut: 'G T',
    icon: <GitBranch className="h-4 w-4" />,
    category: 'navigation',
    action: () => navigate('/topology'),
  },
  {
    id: 'nav-logs',
    label: 'Go to Logs',
    shortcut: 'G L',
    icon: <FileText className="h-4 w-4" />,
    category: 'navigation',
    action: () => navigate('/logs'),
  },
  {
    id: 'nav-metrics',
    label: 'Go to Metrics',
    shortcut: 'G M',
    icon: <BarChart3 className="h-4 w-4" />,
    category: 'navigation',
    action: () => navigate('/metrics'),
  },
  {
    id: 'nav-settings',
    label: 'Go to Settings',
    shortcut: 'G S',
    icon: <Settings className="h-4 w-4" />,
    category: 'navigation',
    action: () => navigate('/settings'),
  },
  {
    id: 'action-refresh',
    label: 'Refresh Data',
    shortcut: 'R',
    icon: <RefreshCw className="h-4 w-4" />,
    category: 'action',
    action: () => window.location.reload(),
  },
  {
    id: 'settings-theme',
    label: 'Toggle Theme',
    shortcut: 'T',
    icon: <Moon className="h-4 w-4" />,
    category: 'settings',
    action: () => {
      document.documentElement.classList.toggle('dark')
    },
  },
]

const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0, transition: { duration: 0.15 } },
}

const paletteVariants = {
  hidden: { opacity: 0, scale: 0.95, y: -20 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      type: 'spring',
      stiffness: 350,
      damping: 25,
      mass: 0.8,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: -10,
    transition: { duration: 0.15, ease: 'easeIn' },
  },
}

const itemVariants = {
  hidden: { opacity: 0, x: -10 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: {
      delay: i * 0.03,
      duration: 0.2,
      ease: 'easeOut',
    },
  }),
}

const categoryLabels: Record<string, string> = {
  navigation: 'Navigation',
  action: 'Actions',
  settings: 'Settings',
}

export default function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const commands = defaultCommands(navigate)

  const filtered = commands.filter(
    cmd =>
      cmd.label.toLowerCase().includes(search.toLowerCase()) ||
      cmd.category.toLowerCase().includes(search.toLowerCase())
  )

  const categories = ['navigation', 'action', 'settings'] as const

  const handleClose = useCallback(() => {
    setSearch('')
    setSelectedIndex(0)
    onClose()
  }, [onClose])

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
        handleClose()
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
        handleClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, filtered, selectedIndex, handleClose])

  useEffect(() => {
    setSelectedIndex(0)
  }, [search])

  useEffect(() => {
    if (listRef.current) {
      const selected = listRef.current.querySelector('[data-selected="true"]')
      selected?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  }, [selectedIndex])

  const grouped = categories
    .map(cat => ({
      category: cat,
      items: filtered.filter(cmd => cmd.category === cat),
    }))
    .filter(g => g.items.length > 0)

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh]"
          initial="hidden"
          animate="visible"
          exit="exit"
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
        >
          {/* Overlay */}
          <motion.div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            variants={overlayVariants}
            onClick={handleClose}
            aria-hidden="true"
          />

          {/* Palette Container */}
          <motion.div
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-bg-secondary/90 shadow-glow-lg backdrop-blur-xl"
            variants={paletteVariants}
            role="listbox"
            aria-label="Commands"
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 border-b border-white/5 px-4 py-3">
              <Search className="h-5 w-5 shrink-0 text-accent" />
              <input
                ref={inputRef}
                type="text"
                placeholder="Type a command or search..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full bg-transparent py-1 text-sm text-text-primary placeholder:text-text-secondary/60 focus:outline-none"
                aria-label="Search commands"
                role="combobox"
                aria-expanded="true"
                aria-controls="command-list"
                aria-activedescendant={
                  filtered[selectedIndex] ? `command-${filtered[selectedIndex].id}` : undefined
                }
              />
              <motion.kbd
                className="hidden rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-xs text-text-secondary sm:inline-block"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                ESC
              </motion.kbd>
            </div>

            {/* Command List */}
            <ul
              ref={listRef}
              id="command-list"
              className="max-h-80 overflow-y-auto p-2 scrollbar-hidden"
              role="presentation"
            >
              {grouped.length > 0 ? (
                grouped.map((group, groupIndex) => (
                  <li key={group.category} role="presentation">
                    <motion.div
                      className="flex items-center gap-2 px-2 py-2"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: groupIndex * 0.05 }}
                    >
                      <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary/70">
                        {categoryLabels[group.category]}
                      </span>
                      <div className="h-px flex-1 bg-gradient-to-r from-white/5 to-transparent" />
                    </motion.div>
                    {group.items.map((cmd, cmdIndex) => {
                      const globalIndex = filtered.indexOf(cmd)
                      const isSelected = globalIndex === selectedIndex
                      return (
                        <motion.li
                          key={cmd.id}
                          id={`command-${cmd.id}`}
                          custom={cmdIndex}
                          variants={itemVariants}
                          initial="hidden"
                          animate="visible"
                          role="option"
                          aria-selected={isSelected}
                        >
                          <motion.button
                            data-selected={isSelected}
                            onClick={() => {
                              cmd.action()
                              handleClose()
                            }}
                            onMouseEnter={() => setSelectedIndex(globalIndex)}
                            className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm transition-all duration-150 ${
                              isSelected
                                ? 'bg-gradient-to-r from-accent/15 to-accent/5 text-accent shadow-glow-sm'
                                : 'text-text-primary hover:bg-white/5'
                            }`}
                            whileHover={{ x: 4 }}
                            whileTap={{ scale: 0.98 }}
                            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                          >
                            <span className="flex items-center gap-3">
                              <span
                                className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                                  isSelected
                                    ? 'bg-accent/20 text-accent'
                                    : 'bg-white/5 text-text-secondary'
                                }`}
                              >
                                {cmd.icon}
                              </span>
                              <span className="font-medium">{cmd.label}</span>
                            </span>
                            {cmd.shortcut && (
                              <motion.kbd
                                className={`hidden rounded-md border px-2 py-0.5 font-mono text-xs sm:inline-block ${
                                  isSelected
                                    ? 'border-accent/30 bg-accent/10 text-accent'
                                    : 'border-white/10 bg-white/5 text-text-secondary'
                                }`}
                                initial={{ opacity: 0.7 }}
                                animate={{ opacity: 1 }}
                              >
                                {cmd.shortcut}
                              </motion.kbd>
                            )}
                          </motion.button>
                        </motion.li>
                      )
                    })}
                  </li>
                ))
              ) : (
                <motion.li
                  className="flex flex-col items-center justify-center px-3 py-10 text-center"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <Search className="mb-3 h-8 w-8 text-text-secondary/40" />
                  <p className="text-sm text-text-secondary">No commands found</p>
                  <p className="mt-1 text-xs text-text-secondary/60">
                    Try a different search term
                  </p>
                </motion.li>
              )}
            </ul>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-white/5 bg-white/[0.02] px-4 py-2.5">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5 text-xs text-text-secondary/70">
                  <kbd className="flex h-5 w-5 items-center justify-center rounded border border-white/10 bg-white/5 text-[10px]">
                    <ChevronUp className="h-3 w-3" />
                  </kbd>
                  <kbd className="flex h-5 w-5 items-center justify-center rounded border border-white/10 bg-white/5 text-[10px]">
                    <ChevronDown className="h-3 w-3" />
                  </kbd>
                  <span className="ml-1">navigate</span>
                </span>
                <span className="flex items-center gap-1.5 text-xs text-text-secondary/70">
                  <kbd className="flex h-5 w-5 items-center justify-center rounded border border-white/10 bg-white/5 text-[10px]">
                    <CornerDownLeft className="h-3 w-3" />
                  </kbd>
                  <span className="ml-1">select</span>
                </span>
                <span className="flex items-center gap-1.5 text-xs text-text-secondary/70">
                  <Command className="h-3 w-3" />
                  <span className="ml-1">K to open</span>
                </span>
              </div>
              <span className="text-xs text-text-secondary/60">
                {filtered.length} command{filtered.length !== 1 ? 's' : ''}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
