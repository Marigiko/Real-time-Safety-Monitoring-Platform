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

## apps/ — Application Services

Each app is a NestJS microservice with this structure:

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

### Web GUI (`apps/web/`)

The frontend dashboard is a standalone React application:

```
apps/web/
├── public/                        # Static assets
├── src/
│   ├── api/
│   │   └── client.ts              # API client for backend endpoints
│   ├── components/                # Reusable UI components
│   ├── hooks/                     # Custom React hooks (usePolling)
│   ├── pages/                     # Route-level page components
│   ├── types/                     # Shared TypeScript types
│   ├── test/                      # Test setup
│   ├── App.tsx                    # Root component with routing
│   ├── main.tsx                   # Entry point
│   └── index.css                  # Global styles + Tailwind
├── index.html
├── package.json
├── vite.config.ts                 # Vite config (includes API proxy)
├── vitest.config.ts               # Test configuration
├── tailwind.config.js             # Theme (DESIGN.md colors)
└── postcss.config.js
```

**Tech Stack**: React 19 + Vite 6 + TailwindCSS 3 + React Router 7 + Recharts 2

**API Proxy**: Vite dev server proxies `/api/*` → `http://localhost:3003/*`

### Service Ports

| Service | Port | Purpose |
|---|---|---|
| `ingestion-service` | 3000 | MQTT consumer → Kafka producer |
| `processing-service` | 3001 | Kafka consumer → PostgreSQL + RabbitMQ |
| `alert-service` | 3002 | RabbitMQ consumer → notification dispatch |
| `api-gateway` | 3003 | REST API for queries and management |
| `web` (GUI) | 5173 | React dashboard (dev) / static (prod) |

### Adding a New Service

1. Create `apps/new-service/` directory
2. Copy structure from an existing service
3. Create `package.json` with `@rtsp/new-service` name
4. Create `tsconfig.json` extending `../../tsconfig.base.json`
5. Add to root `package.json` workspaces array
6. Add path mapping to `tsconfig.base.json`: `"@rtsp/new-service": ["apps/new-service/src"]`
7. Add to `docker-compose.yml`
8. Add K8s deployment in `infra/kubernetes/apps/`
9. Run `bun install && bun run build`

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
| `kubernetes/` | K8s manifests (base/ for infra, apps/ for services) | ✅ Complete |
| `helm/` | Helm chart at `helm/safety-platform/` | ✅ Root populated, nested works |
| `terraform/` | AWS infrastructure (VPC, EKS, RDS, ECR) | ✅ Complete |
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
- `configs/env/*.env` — Environment variables
- Documentation files (this directory)
