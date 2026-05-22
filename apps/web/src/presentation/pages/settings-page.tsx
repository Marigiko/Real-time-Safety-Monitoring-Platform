import { useState } from 'react'
import PageHeader from '@/presentation/components/ui/page-header'
import { PageErrorBoundary } from '@/presentation/error-boundaries/page-error-boundary'
import { settingsStorage } from '@/infrastructure/storage/settings-storage'

export default function SettingsPage() {
  const [apiUrl, setApiUrl] = useState(settingsStorage.getApiUrl())
  const [refreshInterval, setRefreshInterval] = useState(String(settingsStorage.getRefreshInterval()))
  const [saved, setSaved] = useState(false)

  const handleSave = () => {
    settingsStorage.setApiUrl(apiUrl)
    settingsStorage.setRefreshInterval(Number(refreshInterval))
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <PageErrorBoundary>
      <div>
        <PageHeader title="Settings" description="Application configuration" />

        <div className="max-w-2xl space-y-4">
          <div className="card p-4">
            <h3 className="mb-4 text-sm font-medium text-text-secondary">Connection</h3>
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm text-text-secondary">API Base URL</label>
                <input
                  type="text"
                  value={apiUrl}
                  onChange={e => setApiUrl(e.target.value)}
                  className="input w-full"
                  placeholder="/api"
                />
                <p className="mt-1 text-xs text-text-secondary">Base URL for all API requests. Use /api for proxied requests.</p>
              </div>
              <div>
                <label className="mb-1 block text-sm text-text-secondary">Refresh Interval (ms)</label>
                <input
                  type="number"
                  value={refreshInterval}
                  onChange={e => setRefreshInterval(e.target.value)}
                  className="input w-full"
                  min="1000"
                  max="60000"
                  step="1000"
                />
                <p className="mt-1 text-xs text-text-secondary">How often to poll for new data (1000-60000ms).</p>
              </div>
            </div>
          </div>

          <div className="card p-4">
            <h3 className="mb-4 text-sm font-medium text-text-secondary">About</h3>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-text-secondary">Application</dt>
                <dd className="font-mono">RTSP Dashboard</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-secondary">Version</dt>
                <dd className="font-mono">0.1.0</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-secondary">Stack</dt>
                <dd className="font-mono">React + Vite + TailwindCSS</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-secondary">Backend</dt>
                <dd className="font-mono">NestJS (api-gateway:3003)</dd>
              </div>
            </dl>
          </div>

          <div className="flex items-center gap-3">
            <button onClick={handleSave} className="btn btn-primary">
              Save Settings
            </button>
            {saved && (
              <span className="text-sm text-status-success">Settings saved!</span>
            )}
          </div>
        </div>
      </div>
    </PageErrorBoundary>
  )
}
