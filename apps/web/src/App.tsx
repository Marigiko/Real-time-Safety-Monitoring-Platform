import { Routes, Route } from 'react-router-dom'
import Layout from '@/components/Layout'
import DashboardPage from '@/pages/DashboardPage'
import EventsPage from '@/pages/EventsPage'
import AlertsPage from '@/pages/AlertsPage'
import DevicesPage from '@/pages/DevicesPage'
import InfrastructurePage from '@/pages/InfrastructurePage'
import TopologyPage from '@/pages/TopologyPage'
import LogsPage from '@/pages/LogsPage'
import MetricsPage from '@/pages/MetricsPage'
import SettingsPage from '@/pages/SettingsPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<DashboardPage />} />
        <Route path="events" element={<EventsPage />} />
        <Route path="alerts" element={<AlertsPage />} />
        <Route path="devices" element={<DevicesPage />} />
        <Route path="infrastructure" element={<InfrastructurePage />} />
        <Route path="topology" element={<TopologyPage />} />
        <Route path="logs" element={<LogsPage />} />
        <Route path="metrics" element={<MetricsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  )
}
