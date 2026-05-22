import { useMemo, useState } from 'react'
import { useTelemetry } from '@/application/hooks/use-telemetry'
import LoadingSpinner from '@/presentation/components/ui/loading-spinner'
import EmptyState from '@/presentation/components/ui/empty-state'
import PageHeader from '@/presentation/components/ui/page-header'
import { PageErrorBoundary } from '@/presentation/error-boundaries/page-error-boundary'
import clsx from 'clsx'

interface DeviceInfo {
  deviceId: string
  lastSeen: string
  readings: number
  avgTemp: number
  avgVoltage: number
  avgPressure: number
  avgHumidity: number
  maxTemp: number
  status: 'healthy' | 'warning' | 'critical'
}

export default function DevicesPage() {
  const [selectedDevice, setSelectedDevice] = useState<string | null>(null)

  const { data: telemetry, loading } = useTelemetry({ limit: 500 })

  const devices = useMemo(() => {
    if (!telemetry) return []
    const map = new Map<string, DeviceInfo>()

    for (const t of telemetry) {
      const existing = map.get(t.deviceId)
      if (!existing) {
        map.set(t.deviceId, {
          deviceId: t.deviceId,
          lastSeen: t.timestamp,
          readings: 1,
          avgTemp: t.temperature,
          avgVoltage: t.voltage,
          avgPressure: t.pressure,
          avgHumidity: t.humidity,
          maxTemp: t.temperature,
          status: t.temperature > 80 ? 'critical' : t.temperature > 60 ? 'warning' : 'healthy',
        })
      } else {
        existing.readings++
        existing.avgTemp = (existing.avgTemp * (existing.readings - 1) + t.temperature) / existing.readings
        existing.avgVoltage = (existing.avgVoltage * (existing.readings - 1) + t.voltage) / existing.readings
        existing.avgPressure = (existing.avgPressure * (existing.readings - 1) + t.pressure) / existing.readings
        existing.avgHumidity = (existing.avgHumidity * (existing.readings - 1) + t.humidity) / existing.readings
        existing.maxTemp = Math.max(existing.maxTemp, t.temperature)
        existing.lastSeen = t.timestamp
        if (t.temperature > 80) existing.status = 'critical'
        else if (t.temperature > 60 && existing.status !== 'critical') existing.status = 'warning'
      }
    }

    return Array.from(map.values()).sort((a, b) => b.readings - a.readings)
  }, [telemetry])

  const selectedData = useMemo(() => {
    if (!selectedDevice || !telemetry) return []
    return telemetry.filter(t => t.deviceId === selectedDevice).slice(-20)
  }, [telemetry, selectedDevice])

  if (loading) return <LoadingSpinner />

  return (
    <PageErrorBoundary>
      <div>
        <PageHeader
          title="Devices"
          description="Connected IoT devices and their telemetry"
          actions={
            <span className="badge badge-info">{devices.length} devices</span>
          }
        />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <div className="card">
              <div className="border-b border-bg-border px-4 py-3">
                <h3 className="text-sm font-medium text-text-secondary">Device List</h3>
              </div>
              <div className="max-h-96 overflow-y-auto divide-y divide-bg-border/50">
                {devices.length > 0 ? devices.map((d) => (
                  <button
                    key={d.deviceId}
                    onClick={() => setSelectedDevice(d.deviceId)}
                    className={clsx(
                      'flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-bg-secondary/50 transition-colors',
                      selectedDevice === d.deviceId && 'bg-bg-secondary',
                    )}
                  >
                    <div className={clsx('h-2.5 w-2.5 rounded-full', d.status === 'healthy' ? 'bg-status-success' : d.status === 'warning' ? 'bg-status-warning' : 'bg-status-danger')} />
                    <div className="flex-1">
                      <p className="text-sm font-mono">{d.deviceId}</p>
                      <p className="text-xs text-text-secondary">{d.readings} readings</p>
                    </div>
                    <span className="text-xs font-mono text-text-secondary">{d.avgTemp.toFixed(1)}°C</span>
                  </button>
                )) : (
                  <EmptyState title="No devices" description="Start the IoT simulator to register devices" />
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            {selectedDevice ? (
              <div className="card p-4">
                <h3 className="mb-4 text-sm font-medium text-text-secondary">
                  Device Details: <span className="font-mono text-accent">{selectedDevice}</span>
                </h3>
                {selectedData.length > 0 ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div className="rounded-md bg-bg-secondary p-3">
                        <p className="text-xs text-text-secondary">Avg Temp</p>
                        <p className="text-lg font-mono font-semibold">{selectedData.reduce((s, t) => s + t.temperature, 0) / selectedData.length}°C</p>
                      </div>
                      <div className="rounded-md bg-bg-secondary p-3">
                        <p className="text-xs text-text-secondary">Avg Voltage</p>
                        <p className="text-lg font-mono font-semibold">{(selectedData.reduce((s, t) => s + t.voltage, 0) / selectedData.length).toFixed(1)}V</p>
                      </div>
                      <div className="rounded-md bg-bg-secondary p-3">
                        <p className="text-xs text-text-secondary">Avg Pressure</p>
                        <p className="text-lg font-mono font-semibold">{(selectedData.reduce((s, t) => s + t.pressure, 0) / selectedData.length).toFixed(0)} hPa</p>
                      </div>
                      <div className="rounded-md bg-bg-secondary p-3">
                        <p className="text-xs text-text-secondary">Avg Humidity</p>
                        <p className="text-lg font-mono font-semibold">{(selectedData.reduce((s, t) => s + t.humidity, 0) / selectedData.length).toFixed(0)}%</p>
                      </div>
                    </div>

                    <div className="rounded-md bg-bg-secondary p-3">
                      <p className="mb-2 text-xs text-text-secondary">Recent Readings</p>
                      <div className="space-y-1">
                        {selectedData.slice(-10).reverse().map((t) => (
                          <div key={t.id} className="flex items-center gap-4 text-xs font-mono">
                            <span className="text-text-secondary w-20">{new Date(t.timestamp).toLocaleTimeString()}</span>
                            <span className={clsx('w-16', t.temperature > 80 ? 'text-status-danger' : t.temperature > 60 ? 'text-status-warning' : 'text-status-success')}>
                              {t.temperature}°C
                            </span>
                            <span className="w-16">{t.voltage.toFixed(1)}V</span>
                            <span className="w-20">{t.pressure.toFixed(0)} hPa</span>
                            <span className="w-16">{t.humidity.toFixed(0)}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <EmptyState title="No data for this device" />
                )}
              </div>
            ) : (
              <div className="card flex h-64 items-center justify-center">
                <EmptyState title="Select a device" description="Choose a device from the list to view details" />
              </div>
            )}
          </div>
        </div>
      </div>
    </PageErrorBoundary>
  )
}
