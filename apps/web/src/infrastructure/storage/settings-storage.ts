const STORAGE_KEY = 'rtsp_settings'

export interface AppSettings {
  apiUrl: string
  refreshIntervalMs: number
}

const DEFAULT_SETTINGS: AppSettings = {
  apiUrl: '/api',
  refreshIntervalMs: 5000,
}

export function loadSettings(): AppSettings {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return DEFAULT_SETTINGS

    const parsed = JSON.parse(stored) as Partial<AppSettings>
    return {
      apiUrl: typeof parsed.apiUrl === 'string' ? parsed.apiUrl : DEFAULT_SETTINGS.apiUrl,
      refreshIntervalMs: typeof parsed.refreshIntervalMs === 'number'
        ? Math.max(1000, Math.min(60000, parsed.refreshIntervalMs))
        : DEFAULT_SETTINGS.refreshIntervalMs,
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Storage full or unavailable — silently fail
  }
}

export const settingsStorage = {
  getApiUrl(): string {
    return loadSettings().apiUrl
  },
  setApiUrl(url: string): void {
    const current = loadSettings()
    saveSettings({ ...current, apiUrl: url })
  },
  getRefreshInterval(): number {
    return loadSettings().refreshIntervalMs
  },
  setRefreshInterval(ms: number): void {
    const current = loadSettings()
    saveSettings({ ...current, refreshIntervalMs: ms })
  },
}
