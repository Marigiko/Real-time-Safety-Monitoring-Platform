# AGENTS.md - Real-time Safety Monitoring Platform

## Project Status

**Foundation Phase Complete** — Monorepo, Docker, Kubernetes, Helm, Terraform, CI/CD, GUI Dashboard with Clean Architecture, Command Palette, Notification Center. Codebase pruned of all dead code (~2,483 lines removed).

**Current Maturity:** ~96%

See [CURRENT_STATUS.md](./CURRENT_STATUS.md) for full details.

## Architecture Overview

```
apps/
├── ingestion-service/     # MQTT → Kafka
├── processing-service/    # Kafka → PostgreSQL + RabbitMQ
├── alert-service/         # RabbitMQ consumer
├── api-gateway/           # REST API
└── web/                   # React GUI Dashboard (Clean Architecture)
    └── src/
        ├── domain/        # Entities, value objects, repository interfaces
        ├── application/   # Use cases, React hooks
        ├── infrastructure/# API adapters, mocks, storage
        ├── presentation/  # UI components, pages, routes, error boundaries
        └── shared/        # Types, utils, constants, config

libs/
├── domain/                # Entities, value objects, repository interfaces
├── application/           # Use cases, service interfaces
├── infrastructure/        # Kafka, RabbitMQ, MQTT, Database modules
├── contracts/             # Event schemas
└── shared/                # Logger, validation, health, metrics

infra/
├── docker/                # Dockerfiles, docker-compose.yml
├── kubernetes/            # K8s manifests (base + apps)
├── helm/                  # Helm chart (safety-platform/)
├── terraform/             # AWS infrastructure (VPC, EKS, RDS, ECR)
└── scripts/               # Deployment scripts (bootstrap, deploy-eks, deploy-local, destroy)

ci/github/
├── build.yml              # Build and push Docker images
├── test.yml               # Run tests
└── deploy.yml             # Deploy to EKS

configs/
├── env/                   # dev.env, prod.env
└── topics.ts              # Kafka topics config
```

## Infrastructure Stack

- **Compute**: Kubernetes (EKS)
- **Messaging**: Kafka, MQTT, RabbitMQ, Zookeeper
- **Storage**: PostgreSQL (RDS)
- **Container Registry**: ECR
- **Frontend**: React 19 + Vite 6 + TailwindCSS 3 (port 5173 dev, static prod)

## Implemented Services

- **ingestion-service** (port 3000) - MQTT consumer → Kafka producer
- **processing-service** (port 3001) - Kafka consumer → PostgreSQL + RabbitMQ
- **alert-service** (port 3002) - RabbitMQ consumer → notifications
- **api-gateway** (port 3003) - REST API with telemetry/alerts endpoints
- **web** (port 5173) - React dashboard with 12 pages, Clean Architecture, command palette, notification center, 25 unit tests

## Commands

```bash
# Install dependencies
bun install

# Build all services + frontend
bun run build

# Build frontend only
cd apps/web && bun run build

# Run all tests (backend + frontend)
bun run test

# Run frontend tests only
cd apps/web && bun run test

# Local development with Docker Compose
docker compose -f infra/docker/docker-compose.yml up -d

# Quick local launch (infra + backend + frontend)
./run-local.sh        # Linux/macOS
run-local.bat         # Windows

# Deploy to EKS (requires AWS credentials)
./infra/scripts/deploy-eks.sh
```

## CI/CD

GitHub Actions workflows in `ci/github/`:
- `build.yml` - Builds and pushes Docker images to ECR (typecheck gate enforced)
- `test.yml` - Runs unit tests (no `|| true`)
- `deploy.yml` - Deploys to EKS on integration/release branches

## Active Development

The following areas need attention:
- Command palette and notification center
- Virtualized tables for event stream
- Accessibility improvements (keyboard navigation, ARIA labels)

## Next Steps

**IMMEDIATE (see REFACTOR_PLAN.md for details):**

1. Add command palette and notification center
2. Implement virtualized tables for event stream
3. Improve accessibility (keyboard shortcuts, ARIA labels, focus management)

**FUTURE:**

1. Implement IoT simulator for end-to-end testing
2. Add integration tests
3. Add observability stack (Phase 11)
4. Add security features (Phase 12)
5. Add production hardening (Phase 13)

## Architecture Constraints

- Must follow DDD principles (domain → application → infrastructure)
- Must use Bun as package manager
- Must use NestJS framework (backend services)
- Must use React + Vite + TailwindCSS (frontend)
- Must use TypeScript strict mode
- Must maintain clean separation of concerns
- All services must have health endpoints at /health
- All services must expose metrics at /metrics
- No circular dependencies between libs
- Services must NOT depend on other services, only on libs
- Frontend must follow Clean Architecture: domain → application → infrastructure → presentation

## Frontend Architecture Constraints

- **Domain layer** must never import from application, infrastructure, or presentation
- **Application layer** may only import from domain
- **Infrastructure layer** may import from domain and application (implements ports)
- **Presentation layer** may import from all inner layers
- **Shared layer** has no internal dependencies
- API responses must be validated at runtime before entering domain layer
- All network operations must support cancellation via AbortController
- All pages must be wrapped in error boundaries

## Documentation

Before making changes, agents should read:
- [ARCHITECTURE.md](./ARCHITECTURE.md) — Understand DDD boundaries and event flow
- [CURRENT_STATUS.md](./CURRENT_STATUS.md) — Know what works and what doesn't
- [REFACTOR_PLAN.md](./REFACTOR_PLAN.md) — Follow the fix plan
- [STANDARDS.md](./STANDARDS.md) — Follow naming and strategy conventions
- [DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md) — How to add features
- [GUI_GUIDE.md](./GUI_GUIDE.md) — Frontend architecture and development guide

Skills provide specialized instructions and workflows for specific tasks.
Use the skill tool to load a skill when a task matches its description.
