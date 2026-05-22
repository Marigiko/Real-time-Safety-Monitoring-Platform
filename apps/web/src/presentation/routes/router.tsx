import { createBrowserRouter } from 'react-router-dom'
import Layout from '@/presentation/components/layout/layout'
import DashboardPage from '@/presentation/pages/dashboard-page'
import EventsPage from '@/presentation/pages/events-page'
import AlertsPage from '@/presentation/pages/alerts-page'
import DevicesPage from '@/presentation/pages/devices-page'
import InfrastructurePage from '@/presentation/pages/infrastructure-page'
import TopologyPage from '@/presentation/pages/topology-page'
import LogsPage from '@/presentation/pages/logs-page'
import MetricsPage from '@/presentation/pages/metrics-page'
import SettingsPage from '@/presentation/pages/settings-page'
import KubernetesPage from '@/presentation/pages/kubernetes-page'
import KafkaPage from '@/presentation/pages/kafka-page'
import PostgresPage from '@/presentation/pages/postgres-page'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'events', element: <EventsPage /> },
      { path: 'alerts', element: <AlertsPage /> },
      { path: 'devices', element: <DevicesPage /> },
      { path: 'infrastructure', element: <InfrastructurePage /> },
      { path: 'kubernetes', element: <KubernetesPage /> },
      { path: 'topology', element: <TopologyPage /> },
      { path: 'kafka', element: <KafkaPage /> },
      { path: 'postgres', element: <PostgresPage /> },
      { path: 'logs', element: <LogsPage /> },
      { path: 'metrics', element: <MetricsPage /> },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
])
