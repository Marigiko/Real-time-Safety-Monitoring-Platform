# Project Structure Guide

## Root Directory

| File/Dir | Purpose | Critical? | Notes |
|---|---|---|---|
| `package.json` | Bun workspace root, defines `apps/*` and `libs/*` | ✅ YES | Adding new libs/services requires updating workspaces array |
| `tsconfig.base.json` | Shared TS config with path mappings for all libs | ✅ YES | New libs require adding paths here |
| `tsconfig.all.json` | Compiles all files (apps + libs) | ✅ YES | Used by `bun run build` |
| `tsconfig.libs.json` | Compiles libs only (with project references) | ⚠️ | Incremental build config |
| `bunfig.toml` | Bun config (coverage thresholds) | ⚠️ | |
| `bun.lock` | Dependency lock file | ✅ YES | Regenerate with `bun install` |
| `.gitignore` | Git exclusions | ✅ YES | |
| `run-local.sh` | Linux/macOS local dev launcher | ✅ YES | Starts infra + backend + frontend |
| `run-local.bat` | Windows local dev launcher | ✅ YES | Starts infra + backend + frontend |

## apps/ — Application Services

Each backend app is a NestJS microservice with this structure:

```
apps/<service>/
├── src/
│   ├── main.ts                    # Entry point (NestFactory.create)
│   ├── app.module.ts              # Root NestJS module
│   ├── *.controller.ts            # HTTP endpoint handlers
│   ├── *.service.ts               # Business logic
│   ├── health.controller.ts       # GET /health endpoint
│   └── __tests__/                 # Jest test files
├── package.json                   # Service dependencies
├── tsconfig.json                  # Extends tsconfig.base.json
├── Dockerfile                     # Container build
└── jest.config.ts                 # Test configuration
```

### Service Ports

| Service | Port | Purpose |
|---|---|---|
| `ingestion-service` | 3000 | MQTT consumer → Kafka producer |
| `processing-service` | 3001 | Kafka consumer → PostgreSQL + RabbitMQ |
| `alert-service` | 3002 | RabbitMQ consumer → notification dispatch |
| `api-gateway` | 3003 | REST API for queries and management |
| `web` (GUI) | 5173 | React dashboard (dev) / static (prod) |

### Adding a New Backend Service

1. Create `apps/new-service/` directory
2. Copy structure from an existing service
3. Create `package.json` with `@rtsp/new-service` name
4. Create `tsconfig.json` extending `../../tsconfig.base.json`
5. Add to root `package.json` workspaces array
6. Add path mapping to `tsconfig.base.json`: `"@rtsp/new-service": ["apps/new-service/src"]`
7. Add to `docker-compose.yml`
8. Add K8s deployment in `infra/kubernetes/apps/`
9. Run `bun install && bun run build`

## apps/web/ — Frontend GUI (Clean Architecture)

The frontend follows strict Clean Architecture layers. Dependency flow is unidirectional:

```
domain → application → infrastructure → presentation
              ↑              ↑
           shared ←──────────┘
```

### Directory Structure

```
apps/web/
├── public/                        # Static assets (vite.svg, favicons)
├── src/
│   ├── domain/                    # Framework-agnostic business layer
│   │   ├── entities/              # Core business entities with validation
│   │   │   ├── telemetry.ts       # TelemetryReading entity
│   │   │   ├── alert.ts           # Alert entity
│   │   │   └── health.ts          # HealthStatus entity
│   │   ├── value-objects/         # Immutable value objects
│   │   │   ├── severity.ts        # Severity value object
│   │   │   └── device-id.ts       # DeviceId value object
│   │   └── repositories/          # Repository interfaces (ports)
│   │       ├── telemetry-repository.ts
│   │       ├── alert-repository.ts
│   │       └── health-repository.ts
│   ├── application/               # Use cases and state interfaces
│   │   ├── use-cases/             # Application use cases
│   │   │   ├── fetch-telemetry.ts
│   │   │   ├── fetch-alerts.ts
│   │   │   ├── acknowledge-alert.ts
│   │   │   ├── fetch-health.ts
│   │   │   └── fetch-metrics.ts
│   │   └── hooks/                 # React hooks implementing use cases
│   │       ├── use-telemetry.ts
│   │       ├── use-alerts.ts
│   │       ├── use-health.ts
│   │       └── use-polling.ts     # Generic polling hook
│   ├── infrastructure/            # External system adapters
│   │   ├── api/                   # API client implementations
│   │   │   ├── http-client.ts     # Generic HTTP client
│   │   │   ├── telemetry-api.ts   # Telemetry API adapter
│   │   │   ├── alerts-api.ts      # Alerts API adapter
│   │   │   ├── health-api.ts      # Health API adapter
│   │   │   └── metrics-api.ts     # Metrics API adapter
│   │   ├── mocks/                 # Mock/stub adapters for static data
│   │   │   ├── infra-services.ts  # Mock infrastructure services
│   │   │   └── pipeline-data.ts   # Mock pipeline topology data
│   │   └── storage/               # Local storage adapters
│   │       └── settings-storage.ts
│   ├── presentation/              # UI layer (framework-specific)
│   │   ├── components/            # Reusable UI components
│   │   │   ├── layout/            # Layout components
│   │   │   │   ├── layout.tsx
│   │   │   │   ├── sidebar.tsx
│   │   │   │   └── topbar.tsx
│   │   │   ├── ui/                # Primitive UI components
│   │   │   │   ├── metric-card.tsx
│   │   │   │   ├── status-badge.tsx
│   │   │   │   ├── loading-spinner.tsx
│   │   │   │   ├── empty-state.tsx
│   │   │   │   └── page-header.tsx
│   │   │   └── charts/            # Chart components
│   │   │       └── sparkline.tsx
│   │   ├── pages/                 # Route-level page components
│   │   │   ├── dashboard-page.tsx
│   │   │   ├── events-page.tsx
│   │   │   ├── alerts-page.tsx
│   │   │   ├── devices-page.tsx
│   │   │   ├── infrastructure-page.tsx
│   │   │   ├── topology-page.tsx
│   │   │   ├── logs-page.tsx
│   │   │   ├── metrics-page.tsx
│   │   │   └── settings-page.tsx
│   │   ├── routes/                # Route definitions
│   │   │   └── index.tsx
│   │   ├── providers/             # Context providers
│   │   │   └── app-provider.tsx
│   │   └── error-boundaries/      # Error boundary components
│   │       └── app-error-boundary.tsx
│   ├── shared/                    # Cross-cutting concerns
│   │   ├── types/                 # Shared TypeScript types
│   │   │   └── index.ts
│   │   ├── utils/                 # Utility functions
│   │   │   ├── formatters.ts
│   │   │   └── validators.ts
│   │   ├── constants/             # Application constants
│   │   │   └── index.ts
│   │   └── config/                # Configuration
│   │       └── env.ts
│   ├── app.tsx                    # Root component with routing
│   ├── main.tsx                   # Entry point
│   └── index.css                  # Global styles + Tailwind
├── index.html                     # HTML entry point
├── package.json                   # Frontend dependencies
├── tsconfig.json                  # TypeScript config (strict mode)
├── vite.config.ts                 # Vite config (includes API proxy)
├── vitest.config.ts               # Vitest test config
├── tailwind.config.js             # Tailwind theme (DESIGN.md colors)
└── postcss.config.js
```

### Frontend Dependency Rules

| Layer | Can Import From | Cannot Import From |
|---|---|---|
| `domain/` | `shared/` only | `application/`, `infrastructure/`, `presentation/` |
| `application/` | `domain/`, `shared/` | `infrastructure/`, `presentation/` |
| `infrastructure/` | `domain/`, `application/`, `shared/` | `presentation/` |
| `presentation/` | All inner layers | — |
| `shared/` | Nothing internal | — |

### Frontend Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 19 |
| Build Tool | Vite 6 |
| Styling | TailwindCSS 3 |
| Routing | React Router DOM 7 |
| Charts | Recharts 2 |
| Testing | Vitest 3 + Testing Library |
| Language | TypeScript 5 (strict mode) |

### Adding a New Frontend Page

1. Create page component in `src/presentation/pages/<page-name>-page.tsx`
2. Add route in `src/presentation/routes/index.tsx`
3. Add sidebar navigation item in `src/presentation/components/layout/sidebar.tsx`
4. If the page needs data, create a use case in `src/application/use-cases/` and hook in `src/application/hooks/`
5. If the page needs new API endpoints, create adapter in `src/infrastructure/api/`
6. Add tests in `src/presentation/pages/__tests__/`

## libs/ — Shared Libraries (DDD Layers)

```
libs/<lib>/
├── src/
│   ├── index.ts                   # Public API (exports)
│   └── *.ts                       # Implementation files
├── package.json                   # Lib dependencies
└── tsconfig.json                  # Extends tsconfig.base.json
```

### Library Responsibilities

| Library | DDD Layer | Responsibility | Internal Dependencies |
|---|---|---|---|
| `@rtsp/domain` | Domain | Entities, value objects, repository interfaces | None |
| `@rtsp/application` | Application | Use cases, service interfaces | `@rtsp/domain` |
| `@rtsp/infrastructure` | Infrastructure | Kafka, MQTT, RabbitMQ, Database modules | `@rtsp/domain`, `@rtsp/application`, `@rtsp/shared` |
| `@rtsp/contracts` | Contracts | Event schemas, JSON Schema validation | None |
| `@rtsp/shared` | Shared | ValidationPipe, Logger, Metrics, Health | None |

### Dependency Rules

```
domain         → no internal deps (pure)
application    → domain only
infrastructure → domain, application, shared
contracts      → no internal deps (pure)
shared         → no internal deps (pure)
apps/*         → any lib
```

**NO circular dependencies are allowed.**

## infra/ — Infrastructure

| Directory | Purpose | Status |
|---|---|---|
| `docker/` | Dockerfiles, docker-compose.yml, mosquitto.conf | ✅ Working for infra services |
| `kubernetes/` | K8s manifests (base/ for infra, apps/ for services) | ✅ Complete with PVCs and Secrets |
| `helm/` | Helm chart at `helm/safety-platform/` | ✅ Root populated, nested works |
| `terraform/` | AWS infrastructure (VPC, EKS, RDS, ECR) | ✅ Complete with S3 backend |
| `scripts/` | Deployment scripts | ✅ All populated |

## ci/github/ — CI/CD

| File | Purpose | Status |
|---|---|---|
| `build.yml` | Build and push Docker images to ECR | ✅ Fixed (context corrected, typecheck gate enforced) |
| `test.yml` | Run unit tests | ✅ OK |
| `deploy.yml` | Deploy to EKS | ✅ OK (needs secrets) |

## configs/ — Configuration

| File | Purpose | Status |
|---|---|---|
| `env/dev.env` | Development environment variables | ✅ Complete |
| `env/prod.env` | Production environment variables | ✅ Complete |
| `topics.ts` | Kafka topic definitions | ✅ Complete |

## dist/ — Compiled Output (Generated)

**DO NOT edit manually.** Generated by `bun run build`.

```
dist/
├── apps/
│   ├── ingestion-service/src/    # Compiled service JS
│   ├── processing-service/src/
│   ├── alert-service/src/
│   └── api-gateway/src/
└── libs/
    ├── domain/src/               # Compiled library JS
    ├── application/src/
    ├── infrastructure/src/
    ├── contracts/src/
    └── shared/src/
```

## Documentation Files

| File | Purpose |
|---|---|
| `README.md` | Project overview, quick start, architecture diagram |
| `ARCHITECTURE.md` | DDD boundaries, Clean Architecture, event flow |
| `CURRENT_STATUS.md` | Honest status of what works and what doesn't |
| `IMPROVEMENTS.md` | Future improvements with priority, impact, difficulty |
| `PROJECT_STRUCTURE.md` | This file — folder-by-folder guide |
| `DEVELOPMENT_GUIDE.md` | How to add features, services, modules |
| `STANDARDS.md` | Conventions, naming, strategies |
| `REFACTOR_PLAN.md` | Refactoring roadmap with execution order |
| `ROADMAP.md` | Development phases and milestones |
| `AGENTS.md` | AI agent instructions and project rules |
| `SETUP.md` | Detailed setup guide |
| `DESIGN.md` | UI/UX design specification (1109 lines) |
| `GUI_GUIDE.md` | Frontend architecture and development guide |
| `INSTRUCTOR.md` | Detailed implementation guide for agents (1676 lines) |

## Critical Files (DO NOT BREAK)

1. `package.json` — Workspace root, defines all packages
2. `tsconfig.base.json` — Path mappings for all libs
3. `infra/docker/docker-compose.yml` — Service orchestration
4. `infra/kubernetes/` — Production Kubernetes manifests
5. `infra/terraform/` — AWS infrastructure definitions
6. `run-local.sh` / `run-local.bat` — Local development launcher

## Safe to Modify

- `apps/*/src/*.ts` — Service business logic
- `libs/*/src/*.ts` — Library implementations
- `apps/*/__tests__/*.ts` — Tests
- `apps/web/src/presentation/` — Frontend UI components and pages
- `apps/web/src/application/` — Frontend use cases and hooks
- `apps/web/src/infrastructure/` — Frontend API adapters
- `apps/web/src/domain/` — Frontend entities and repository interfaces
- `configs/env/*.env` — Environment variables
- Documentation files (this directory)
