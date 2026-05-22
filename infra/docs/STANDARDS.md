# Standards

## Naming Conventions

| Element | Convention | Example |
|---|---|---|
| **Files** | kebab-case | `telemetry-ingestion.service.ts` |
| **Classes** | PascalCase | `TelemetryIngestionService` |
| **Interfaces** | PascalCase + descriptive suffix | `TelemetryRepository`, `AlertHandler` |
| **Packages** | `@rtsp/kebab-case` | `@rtsp/ingestion-service` |
| **Directories** | kebab-case | `ingestion-service/`, `notification-handlers/` |
| **Variables** | camelCase | `telemetryData`, `alertCount` |
| **Functions** | camelCase | `processTelemetry()`, `publishAlert()` |
| **Constants** | UPPER_SNAKE_CASE | `MAX_TEMPERATURE_THRESHOLD` |
| **Types/Enums** | PascalCase | `AlertSeverity`, `TelemetryReading` |
| **Test files** | same name + `.spec.ts` or `.test.tsx` | `telemetry.controller.spec.ts`, `metric-card.test.tsx` |

## Folder Conventions

### Backend Service Structure

```
apps/<service>/
├── src/
│   ├── main.ts                          # Entry point
│   ├── app.module.ts                    # Root NestJS module
│   ├── *.controller.ts                  # HTTP endpoints
│   ├── *.service.ts                     # Business logic
│   ├── health.controller.ts             # GET /health
│   └── __tests__/                       # Jest tests
│       ├── *.spec.ts
│       └── setup.ts
├── package.json
├── tsconfig.json
├── Dockerfile
└── jest.config.ts
```

### Library Structure

```
libs/<lib>/
├── src/
│   ├── index.ts                         # Public API (re-exports)
│   ├── *.entity.ts                      # Domain entities
│   ├── *.interface.ts                   # Repository/service interfaces
│   ├── *.module.ts                      # NestJS modules (infrastructure)
│   ├── *.service.ts                     # Service implementations
│   └── <subdir>/                        # Feature subdirectories
│       ├── *.module.ts
│       └── *.service.ts
├── package.json
└── tsconfig.json
```

### Frontend Clean Architecture Structure

```
apps/web/src/
├── domain/                              # Framework-agnostic business layer
│   ├── entities/                        # Core business entities with validation
│   ├── value-objects/                   # Immutable value objects
│   └── repositories/                    # Repository interfaces (ports)
├── application/                         # Use cases and state interfaces
│   ├── use-cases/                       # Application use cases
│   └── hooks/                           # React hooks implementing use cases
├── infrastructure/                      # External system adapters
│   ├── api/                             # API client implementations
│   ├── mocks/                           # Mock/stub adapters for static data
│   └── storage/                         # Local storage adapters
├── presentation/                        # UI layer (framework-specific)
│   ├── components/                      # Reusable UI components
│   │   ├── layout/                      # Layout components
│   │   ├── ui/                          # Primitive UI components
│   │   └── charts/                      # Chart components
│   ├── pages/                           # Route-level page components
│   ├── routes/                          # Route definitions
│   ├── providers/                       # Context providers
│   └── error-boundaries/                # Error boundary components
├── shared/                              # Cross-cutting concerns
│   ├── types/                           # Shared TypeScript types
│   ├── utils/                           # Utility functions
│   ├── constants/                       # Application constants
│   └── config/                          # Configuration
├── app.tsx                              # Root component
├── main.tsx                             # Entry point
└── index.css                            # Global styles
```

### Frontend Layer Dependency Rules

```
domain ──────────→ (shared only)
    ↑
application ──────→ (domain, shared)
    ↑
infrastructure ───→ (domain, application, shared)
    ↑
presentation ─────→ (all inner layers)
```

**Strict rules:**
- `domain/` must NEVER import from `application/`, `infrastructure/`, or `presentation/`
- `application/` must NEVER import from `infrastructure/` or `presentation/`
- `infrastructure/` must NEVER import from `presentation/`
- `presentation/` may import from any inner layer
- `shared/` has NO internal dependencies

## TypeScript Strategy

### Config Hierarchy

```
tsconfig.base.json          ← Shared base config (paths, compiler options)
    ├── tsconfig.libs.json  ← Libs-only config (project references)
    ├── tsconfig.all.json   ← All-files config (for compilation)
    ├── apps/*/tsconfig.json ← Per-service config (extends base)
    ├── libs/*/tsconfig.json ← Per-lib config (extends base)
    └── apps/web/tsconfig.json ← Frontend config (standalone, strict)
```

### Base Config (tsconfig.base.json)

- **Target**: ES2021
- **Module**: CommonJS
- **Strict**: true (required)
- **esModuleInterop**: true
- **skipLibCheck**: true
- **declaration**: true
- **sourceMap**: true
- **outDir**: `./dist`

### Frontend Config (apps/web/tsconfig.json)

- **Target**: ES2020
- **Module**: ESNext
- **Strict**: true (required)
- **jsx**: react-jsx
- **noUnusedLocals**: true
- **noUnusedParameters**: true
- **baseUrl**: `.`
- **paths**: `{ "@/*": ["src/*"] }`

### Path Mappings

All libs are mapped via `@rtsp/*` prefix:

```json
{
  "compilerOptions": {
    "paths": {
      "@rtsp/domain": ["libs/domain/src"],
      "@rtsp/application": ["libs/application/src"],
      "@rtsp/infrastructure": ["libs/infrastructure/src"],
      "@rtsp/contracts": ["libs/contracts/src"],
      "@rtsp/shared": ["libs/shared/src"]
    }
  }
}
```

### Build Commands

```bash
bun run build        # Compile all (tsconfig.all.json)
bun run build:libs   # Compile libs only (tsconfig.libs.json)
bun run typecheck    # Type-check without emitting
cd apps/web && bun run build  # Build frontend only
```

## Docker Strategy

### Base Image

- **Runtime**: `oven/bun:1` (unified for both builder and runtime)
- **Build**: `oven/bun:1` (for install and compile)

### Multi-Stage Pattern

```dockerfile
# Stage 1: Build
FROM oven/bun:1 AS builder
WORKDIR /app
COPY . .
RUN bun install
RUN bun run build

# Stage 2: Runtime
FROM oven/bun:1
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
# Generate symlinks for Bun workspace packages
RUN ln -sf node_modules/@nestjs/* node_modules/@nestjs/ 2>/dev/null || true
RUN ln -sf node_modules/@rtsp/* node_modules/@rtsp/ 2>/dev/null || true
RUN ln -sf node_modules/.bun/* node_modules/.bun/ 2>/dev/null || true
USER node
EXPOSE <port>
ENV NODE_ENV=production
CMD ["bun", "run", "dist/apps/<service>/src/main.js"]
```

### Dockerfile Requirements

- Non-root user (`USER node`)
- `EXPOSE` instruction for the service port
- `ENV NODE_ENV=production`
- Symlink generation for Bun workspace packages in runtime stage
- Health check instruction (optional but recommended)

### .dockerignore

Must exist at project root. Should exclude:

```
node_modules
dist
.git
*.log
.env
*.md
ci
coverage
```

## Bun Strategy

### Package Manager

- **Primary**: Bun (not npm/yarn/pnpm)
- **Workspaces**: Root `package.json` with `workspaces: ["apps/*", "libs/*"]`
- **Lock file**: `bun.lock` (committed to repo)

### Commands

```bash
bun install                    # Install all workspace dependencies
bun install --frozen-lockfile  # CI install (deterministic)
bun run build                  # Build all workspaces
bun run test                   # Test all workspaces
bun run --filter <pkg> test    # Test specific package
bun run --filter <pkg> build   # Build specific package
```

### Workspace References

Internal libs use `workspace:*` in package.json:

```json
{
  "dependencies": {
    "@rtsp/domain": "workspace:*",
    "@rtsp/infrastructure": "workspace:*"
  }
}
```

## Build Strategy

### Compiler

- **Tool**: TypeScript (tsc via Bun)
- **Config**: `tsconfig.all.json` for full build
- **Output**: `dist/` at project root
- **Structure**:
  - `dist/apps/<service>/src/` — Compiled service code
  - `dist/libs/<lib>/src/` — Compiled library code

### Build Artifacts

- `.js` — Compiled JavaScript
- `.d.ts` — Type declarations
- `.js.map` — Source maps
- `.d.ts.map` — Declaration maps

### Rules

- Never commit compiled files to `src/` directories
- `dist/` is gitignored
- Build must succeed before running tests or Docker builds

## Logging Strategy

### Library

- **Tool**: Winston (via `@rtsp/shared`)
- **Service**: `LoggerService`

### Format

- **Development**: Colored console output
- **Production**: JSON format

### Levels

- `error` — Application errors
- `warn` — Warnings and non-critical issues
- `info` — Important operational events
- `debug` — Detailed debugging information

### Usage

```typescript
import { LoggerService } from '@rtsp/shared';

@Injectable()
export class MyService {
  private readonly logger = new LoggerService(MyService.name);

  doSomething() {
    this.logger.info('Doing something');
    this.logger.error('Something went wrong', new Error('details'));
  }
}
```

## Environment Variable Strategy

### Sources

| Environment | Source |
|---|---|
| Local development | `configs/env/dev.env` |
| Production | `configs/env/prod.env` |
| Docker Compose | `environment` section in docker-compose.yml |
| Kubernetes | ConfigMaps and Secrets |
| CI/CD | GitHub Actions secrets |
| Frontend (dev) | `apps/web/.env` or `import.meta.env.VITE_*` |

### Naming

- `UPPER_SNAKE_CASE`
- Service-prefixed when ambiguous: `KAFKA_BROKERS`, `POSTGRES_HOST`
- Frontend variables prefixed with `VITE_`: `VITE_API_BASE_URL`

### Sensitive Data

- **NEVER** commit secrets to repository
- Use K8s Secrets for production
- Use GitHub Actions secrets for CI/CD
- Use `.env` files locally (gitignored)

### Required Variables

| Variable | Service | Purpose |
|---|---|---|
| `NODE_ENV` | All | Environment (development/production) |
| `PORT` | All | Service port |
| `MQTT_HOST` | Ingestion | MQTT broker host |
| `MQTT_PORT` | Ingestion | MQTT broker port |
| `KAFKA_BROKERS` | Ingestion, Processing | Kafka connection string |
| `POSTGRES_HOST` | Processing, API Gateway | Database host |
| `POSTGRES_PORT` | Processing, API Gateway | Database port |
| `POSTGRES_USER` | Processing, API Gateway | Database user |
| `POSTGRES_PASSWORD` | Processing, API Gateway | Database password |
| `POSTGRES_DB` | Processing, API Gateway | Database name |
| `RABBITMQ_URL` | Processing, Alert | RabbitMQ connection string |
| `RABBITMQ_QUEUE` | Processing, Alert | Queue name |
| `VITE_API_BASE_URL` | Frontend | API base URL (default: `/api`) |

## CI/CD Strategy

### Triggers

| Event | Pipeline |
|---|---|
| Push to any branch | test.yml |
| Push to `integration*` or `release` | build.yml + deploy.yml |
| Pull request | test.yml |

### Quality Gates

- Tests MUST pass (no `\|\| true`)
- Type-check must pass
- Docker build must succeed
- Frontend build must pass (`apps/web`)

### Deployment

- `release` branch triggers production deployment
- `integration*` branches trigger staging deployment
- Helm manages application deployments to EKS
- Terraform manages AWS infrastructure

## Frontend Code Standards

### Component Structure

```tsx
import { useState } from 'react'
import { useTelemetry } from '@/application/hooks/use-telemetry'
import PageHeader from '@/presentation/components/ui/page-header'
import LoadingSpinner from '@/presentation/components/ui/loading-spinner'
import EmptyState from '@/presentation/components/ui/empty-state'

export default function MyPage() {
  const { data, loading, error } = useTelemetry()

  if (loading) return <LoadingSpinner />
  if (error) return <EmptyState title="Error" description={error} />
  if (!data || data.length === 0) return <EmptyState title="No data" />

  return (
    <div>
      <PageHeader title="My Page" />
      {/* Render data */}
    </div>
  )
}
```

### Hook Structure

```ts
import { usePolling } from './use-polling'
import { fetchMyData } from '@/infrastructure/api/my-data-api'

export function useMyData() {
  return usePolling({
    fetchFn: fetchMyData,
    intervalMs: 5000,
  })
}
```

### API Adapter Structure

```ts
import { httpClient } from './http-client'
import type { MyData } from '@/domain/entities/my-data'

export async function fetchMyData(): Promise<MyData[]> {
  return httpClient.get<MyData[]>('/my-data')
}
```

### Error Boundary Pattern

```tsx
import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props { children: ReactNode }
interface State { hasError: boolean; error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return <div>Something went wrong: {this.state.error?.message}</div>
    }
    return this.props.children
  }
}
```
