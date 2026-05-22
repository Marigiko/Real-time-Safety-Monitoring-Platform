import { useState, useEffect, useRef } from 'react'
import { useUnacknowledgedAlerts, acknowledgeAlert } from '@/application/hooks/use-alerts'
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
}

function alertToNotification(alert: Alert): NotificationItem {
  return {
    id: alert.id,
    title: alert.severity === 'CRITICAL' ? 'Critical Alert' : alert.severity === 'WARNING' ? 'Warning' : 'Info',
    message: alert.message,
    severity: alert.severity === 'CRITICAL' ? 'critical' : alert.severity === 'WARNING' ? 'warning' : 'info',
    timestamp: alert.timestamp,
    read: alert.acknowledged,
  }
}

export default function NotificationCenter({ open, onClose }: NotificationCenterProps) {
  const { data: unackAlerts } = useUnacknowledgedAlerts()
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [acknowledging, setAcknowledging] = useState<string | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (unackAlerts) {
      setNotifications(unackAlerts.map(alertToNotification))
    }
  }, [unackAlerts])

  useEffect(() => {
    if (!open) return

    const handleClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open, onClose])

  const handleAcknowledge = async (id: string) => {
    setAcknowledging(id)
    try {
      await acknowledgeAlert(id)
      setNotifications(prev => prev.filter(n => n.id !== id))
    } catch (err) {
      console.error('Failed to acknowledge:', err)
    } finally {
      setAcknowledging(null)
    }
  }

  const handleAcknowledgeAll = async () => {
    const unread = notifications.filter(n => !n.read)
    for (const n of unread) {
      try {
        await acknowledgeAlert(n.id)
      } catch {
        // continue
      }
    }
    setNotifications([])
  }

  const unreadCount = notifications.filter(n => !n.read).length
  const criticalCount = notifications.filter(n => n.severity === 'critical').length

  if (!open) return null

  const severityColors = {
    critical: 'border-l-status-danger bg-status-danger/5',
    warning: 'border-l-status-warning bg-status-warning/5',
    info: 'border-l-status-info bg-status-info/5',
  }

  const severityDotColors = {
    critical: 'bg-status-danger',
    warning: 'bg-status-warning',
    info: 'bg-status-info',
  }

  return (
    <div className="absolute right-0 top-full z-50 mt-2 w-96 overflow-hidden rounded-lg border border-bg-border bg-bg-secondary shadow-2xl">
      <div className="flex items-center justify-between border-b border-bg-border px-4 py-3">
        <div>
          <h3 className="text-sm font-medium text-text-primary">Notifications</h3>
          {unreadCount > 0 && (
            <p className="text-xs text-text-secondary">
              {unreadCount} unread{criticalCount > 0 && `, ${criticalCount} critical`}
            </p>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            onClick={handleAcknowledgeAll}
            className="text-xs text-accent hover:text-accent/80 transition-colors"
          >
            Mark all read
          </button>
        )}
      </div>

      <div ref={panelRef} className="max-h-96 overflow-y-auto">
        {notifications.length > 0 ? notifications.map((notification) => (
          <div
            key={notification.id}
            className={`border-l-4 px-4 py-3 transition-colors hover:bg-bg-card ${severityColors[notification.severity]}`}
          >
            <div className="flex items-start gap-2">
              <div className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${severityDotColors[notification.severity]}`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-text-primary">{notification.title}</span>
                  <span className="shrink-0 text-xs text-text-secondary">
                    {new Date(notification.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-text-secondary truncate">{notification.message}</p>
              </div>
            </div>
            {!notification.read && (
              <div className="mt-2 flex justify-end">
                <button
                  onClick={() => handleAcknowledge(notification.id)}
                  disabled={acknowledging === notification.id}
                  className="text-xs text-accent hover:text-accent/80 transition-colors disabled:opacity-50"
                >
                  {acknowledging === notification.id ? '...' : 'Acknowledge'}
                </button>
              </div>
            )}
          </div>
        )) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <svg className="h-8 w-8 text-text-secondary/50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            <p className="mt-2 text-sm text-text-secondary">No notifications</p>
            <p className="text-xs text-text-secondary/70">System is operating normally</p>
          </div>
        )}
      </div>
    </div>
  )
}
