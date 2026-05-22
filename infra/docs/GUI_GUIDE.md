# GUI Guide — Real-Time Safety Monitoring Platform

## Overview

The RTSP Dashboard is a React-based web application providing real-time operational visibility into the safety monitoring platform. It connects to the API Gateway (port 3003) to display telemetry, alerts, infrastructure health, and pipeline topology.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 19 |
| Build Tool | Vite 6 |
| Styling | TailwindCSS 3 |
| Routing | React Router DOM 7 |
| Charts | Recharts 2 |
| Testing | Vitest 3 + Testing Library |
| Language | TypeScript 5 (strict mode) |

## Project Structure

### Current Structure (Flat — Being Reorganized)

```
apps/web/
├── public/
│   └── vite.svg
├── src/
│   ├── api/
│   │   ├── client.ts              # API client with all backend endpoints
│   │   └── __tests__/
│   │       └── client.test.ts     # API client unit tests
│   ├── components/
│   │   ├── Layout.tsx             # Main layout shell (sidebar + topbar + content)
│   │   ├── Sidebar.tsx            # Collapsible navigation sidebar
│   │   ├── Topbar.tsx             # Top bar with search, env selector, health status
│   │   ├── MetricCard.tsx         # Dashboard metric card with sparkline
│   │   ├── StatusBadge.tsx        # Severity/health status badge
│   │   ├── LoadingSpinner.tsx     # Loading indicator
│   │   ├── EmptyState.tsx         # Empty state placeholder
│   │   ├── PageHeader.tsx         # Page title with optional actions
│   │   └── __tests__/
│   │       └── components.test.tsx # Component unit tests
│   ├── hooks/
│   │   ├── usePolling.ts          # Generic polling hook for real-time data
│   │   └── __tests__/
│   │       └── usePolling.test.ts # Hook unit tests
│   ├── pages/
│   │   ├── DashboardPage.tsx      # Main operational dashboard
│   │   ├── EventsPage.tsx         # Real-time telemetry event stream
│   │   ├── AlertsPage.tsx         # Alert management with acknowledgement
│   │   ├── DevicesPage.tsx        # Device list and detail view
│   │   ├── InfrastructurePage.tsx # Infrastructure health monitoring
```

### Target Structure (Clean Architecture — Phase 8)

```
apps/web/src/
├── domain/                    # Framework-agnostic business layer
│   ├── entities/              # Telemetry, Alert, HealthStatus with validation
│   ├── value-objects/         # Severity, DeviceId
│   └── repositories/          # Repository interfaces (ports)
├── application/               # Use cases and state interfaces
│   ├── use-cases/             # FetchTelemetry, FetchAlerts, AcknowledgeAlert
│   └── hooks/                 # useTelemetry, useAlerts, useHealth, usePolling
├── infrastructure/            # External system adapters
│   ├── api/                   # HTTP client, telemetry-api, alerts-api, health-api
│   ├── mocks/                 # Static mock data (infra services, pipeline)
│   └── storage/               # localStorage adapter
├── presentation/              # UI layer (framework-specific)
│   ├── components/            # layout/, ui/, charts/
│   ├── pages/                 # Route-level page components
│   ├── routes/                # Route definitions
│   ├── providers/             # Context providers
│   └── error-boundaries/      # Global + page-level error boundaries
├── shared/                    # Cross-cutting concerns
│   ├── types/                 # Shared TypeScript types
│   ├── utils/                 # Formatters, validators
│   ├── constants/             # Application constants
│   └── config/                # Environment configuration
├── app.tsx                    # Root component
├── main.tsx                   # Entry point
└── index.css                  # Global styles
```

**Reorganization Plan**: See Phase 8 in [REFACTOR_PLAN.md](../REFACTOR_PLAN.md).
```

### Target Structure (Clean Architecture — Phase 8)

```
apps/web/src/
├── domain/                    # Framework-agnostic business layer
│   ├── entities/              # Telemetry, Alert, HealthStatus with validation
│   ├── value-objects/         # Severity, DeviceId
│   └── repositories/          # Repository interfaces (ports)
├── application/               # Use cases and state interfaces
│   ├── use-cases/             # FetchTelemetry, FetchAlerts, AcknowledgeAlert
│   └── hooks/                 # useTelemetry, useAlerts, useHealth, usePolling
├── infrastructure/            # External system adapters
│   ├── api/                   # HTTP client, telemetry-api, alerts-api, health-api
│   ├── mocks/                 # Static mock data (infra services, pipeline)
│   └── storage/               # localStorage adapter
├── presentation/              # UI layer (framework-specific)
│   ├── components/            # layout/, ui/, charts/
│   ├── pages/                 # Route-level page components
│   ├── routes/                # Route definitions
│   ├── providers/             # Context providers
│   └── error-boundaries/      # Global + page-level error boundaries
├── shared/                    # Cross-cutting concerns
│   ├── types/                 # Shared TypeScript types
│   ├── utils/                 # Formatters, validators
│   ├── constants/             # Application constants
│   └── config/                # Environment configuration
├── app.tsx                    # Root component
├── main.tsx                   # Entry point
└── index.css                  # Global styles
```

**Reorganization Plan**: See Phase 8 in [REFACTOR_PLAN.md](../REFACTOR_PLAN.md).
│   │   ├── TopologyPage.tsx       # Pipeline topology visualization
│   │   ├── LogsPage.tsx           # Aggregated log viewer
│   │   ├── MetricsPage.tsx        # Metrics charts and Prometheus data
│   │   └── SettingsPage.tsx       # Application settings
│   ├── types/
│   │   └── index.ts               # Shared TypeScript types
│   ├── test/
│   │   └── setup.ts               # Vitest setup with jest-dom
│   ├── App.tsx                    # Root component with routing
│   ├── main.tsx                   # Entry point
│   ├── index.css                  # Global styles + Tailwind
│   └── env.d.ts                   # Vite environment type declarations
├── index.html                     # HTML entry point
├── package.json
├── tsconfig.json
├── vite.config.ts                 # Vite config with API proxy
├── vitest.config.ts               # Vitest test config
├── tailwind.config.js             # Tailwind theme (DESIGN.md colors)
└── postcss.config.js
```

## Architecture

### Data Flow

```
Browser → Vite Dev Server → React App
                              │
                              ├─ usePolling hook (5s interval)
                              │    │
                              │    └─ API client (fetch)
                              │         │
                              │         └─ Vite proxy → API Gateway (:3003)
                              │              │
                              │              └─ Backend services
                              │
                              └─ State: local component state (no global store needed)
```

### API Proxy

The Vite dev server proxies `/api/*` requests to `http://localhost:3003/*`. This avoids CORS issues during local development.

```typescript
// vite.config.ts
server: {
  port: 5173,
  proxy: {
    '/api': {
      target: 'http://localhost:3003',
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api/, ''),
    },
  },
}
```

### API Endpoints

| Endpoint | Method | Description |
|---|---|---|
| `/api/health` | GET | System health status |
| `/api/telemetry?limit=N&deviceId=X` | GET | List telemetry readings |
| `/api/telemetry?id=X` | GET | Single telemetry record |
| `/api/alerts?limit=N&severity=X` | GET | List alerts |
| `/api/alerts/unacknowledged` | GET | Unacknowledged alerts |
| `/api/alerts/:id/acknowledge` | POST | Acknowledge an alert |
| `/api/metrics` | GET | Prometheus metrics (plain text) |

### Polling Strategy

The `usePolling` hook provides configurable interval-based data fetching:

- **Dashboard**: 5s interval for telemetry and alerts, 10s for health
- **Events**: 3s interval for real-time stream
- **Alerts**: 5s interval
- **Infrastructure**: 10s interval
- **Topology**: 10s interval

All polling can be toggled on/off per page.

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `/api` | Base URL for API requests. Use `/api` for proxied dev, or `http://localhost:3003` for direct access |

## Design System

Colors and typography follow `DESIGN.md` exactly:

### Colors
- Background primary: `#0B1020`
- Background secondary: `#111827`
- Surface cards: `#1F2937`
- Borders: `#374151`
- Primary accent: `#3B82F6`
- Success: `#10B981`
- Warning: `#F59E0B`
- Danger: `#EF4444`
- Text primary: `#F9FAFB`
- Text secondary: `#9CA3AF`

### Typography
- Sans: Inter (navigation, labels, buttons, content)
- Mono: JetBrains Mono (logs, metrics, IDs, timestamps)

## Pages

### Dashboard (`/`)
- 6 metric cards with sparklines (devices, alerts, temperature, events/sec, DB latency, pipeline)
- Temperature trend area chart
- Infrastructure status list
- Recent events table (8 rows)
- Active alerts panel

### Events (`/events`)
- Real-time telemetry table with virtualization
- Search/filter by device ID, temperature
- Sortable columns (timestamp, device, temperature)
- Auto-refresh toggle
- Severity-based row coloring

### Alerts (`/alerts`)
- Filter by all/unacknowledged
- Filter by severity (CRITICAL, WARNING, INFO)
- Expandable alert details with metadata
- Acknowledge button with loading state
- Critical alert pulse animation

### Devices (`/devices`)
- Device list with status indicators
- Device detail panel with aggregated metrics
- Recent readings table per device

### Infrastructure (`/infrastructure`)
- Service health cards (Kafka, RabbitMQ, PostgreSQL, MQTT, Zookeeper)
- Health bar chart
- Health check detail list
- Infrastructure detail table

### Topology (`/topology`)
- SVG pipeline visualization with animated flow
- Node hover effects with glow
- Throughput and latency labels
- Node detail cards below

### Logs (`/logs`)
- Aggregated log stream from telemetry and alerts
- Level filter (ALL, INFO, WARN, ERROR)
- Search across messages and services
- Auto-scroll toggle
- Terminal-style monospace display

### Metrics (`/metrics`)
- Summary metric cards
- Temperature, voltage, pressure charts
- Alert severity distribution bar chart
- Raw Prometheus metrics viewer

### Settings (`/settings`)
- API URL configuration
- Refresh interval configuration
- Settings persisted to localStorage
- Application info

## Testing

### Run Unit Tests

```bash
cd apps/web
bun run test
```

### Run Tests in Watch Mode

```bash
cd apps/web
bun run test:watch
```

### Test Coverage

Tests cover:
- All UI components (MetricCard, StatusBadge, LoadingSpinner, EmptyState, PageHeader)
- API client static functions (getInfraServices, getPipelineNodes, getPipelineEdges)
- usePolling hook (data fetching, error handling, refetch)

## Local Development

### Quick Start

```bash
# From project root
bun install
cd apps/web
bun run dev
```

Open `http://localhost:5173` in your browser.

### Full Stack (Backend + Frontend)

```bash
# Terminal 1: Start infrastructure
docker compose -f infra/docker/docker-compose.yml up -d

# Terminal 2: Start backend
bun run build
# Then start api-gateway (port 3003)

# Terminal 3: Start frontend
cd apps/web && bun run dev
```

Or use the convenience script:

```bash
./run-local.sh
```

## Build for Production

```bash
cd apps/web
bun run build
```

Output is in `apps/web/dist/`. Serve with any static file server.

### Preview Production Build

```bash
cd apps/web
bun run preview
```

## Browser Support

- Chrome 120+
- Firefox 120+
- Safari 17+
- Edge 120+

## Accessibility

- WCAG 2.1 AA contrast ratios
- Keyboard navigation support
- Semantic HTML structure
- Focus ring indicators
- Screen reader friendly labels
