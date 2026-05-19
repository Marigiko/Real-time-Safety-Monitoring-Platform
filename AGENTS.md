# AGENTS.md - Real-time Safety Monitoring Platform

## Project Status

**Foundation Phase Complete** — Monorepo, Docker, Kubernetes, Helm, Terraform, CI/CD initialized.

**Current Maturity:** ~40%

**Critical Issues:** Docker build broken, CI/CD broken, DB in-memory only, 10 empty files.

See [CURRENT_STATUS.md](./CURRENT_STATUS.md) for full details.

## Architecture Overview

```
apps/
├── ingestion-service/     # MQTT → Kafka
├── processing-service/    # Kafka → PostgreSQL + RabbitMQ
├── alert-service/         # RabbitMQ consumer
└── api-gateway/           # REST API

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
└── scripts/               # Deployment scripts (currently empty)

ci/github/
├── build.yml              # Build and push Docker images
├── test.yml               # Run tests
└── deploy.yml             # Deploy to EKS

configs/
├── env/                   # dev.env, prod.env
└── topics.ts              # Kafka topics config (currently empty)

docs/
├── ARCHITECTURE.md        # DDD boundaries, event flow
├── CURRENT_STATUS.md      # Honest project status
├── IMPROVEMENTS.md        # Future improvements plan
├── PROJECT_STRUCTURE.md   # Folder-by-folder guide
├── DEVELOPMENT_GUIDE.md   # How to add features
├── STANDARDS.md           # Conventions and strategies
└── REFACTOR_PLAN.md       # Refactoring roadmap
```

## Infrastructure Stack

- **Compute**: Kubernetes (EKS)
- **Messaging**: Kafka, MQTT, RabbitMQ, Zookeeper
- **Storage**: PostgreSQL (RDS)
- **Container Registry**: ECR

## Implemented Services

- **ingestion-service** (port 3000) - MQTT consumer → Kafka producer
- **processing-service** (port 3001) - Kafka consumer → PostgreSQL + RabbitMQ
- **alert-service** (port 3002) - RabbitMQ consumer → notifications
- **api-gateway** (port 3003) - REST API with telemetry/alerts endpoints

## Commands

```bash
# Install dependencies
bun install

# Build all services
bun run build

# Run tests
bun run test

# Local development with Docker Compose
docker compose -f infra/docker/docker-compose.yml up -d

# Deploy to EKS (requires AWS credentials)
./infra/scripts/deploy-eks.sh
```

## CI/CD

GitHub Actions workflows in `ci/github/`:
- `build.yml` - Builds and pushes Docker images to ECR
- `test.yml` - Runs unit tests
- `deploy.yml` - Deploys to EKS on integration/release branches

## Active Development

The following services are partially implemented (skeleton only):
- **Phase 7-10** - Application services need business logic implementation

## Next Steps

**IMMEDIATE (see REFACTOR_PLAN.md for details):**

1. Fix Docker build strategy (unified multi-stage Dockerfiles)
2. Fix CI/CD pipelines (remove `\|\| true`, fix Docker contexts)
3. Connect database to PostgreSQL (implement TypeORM)
4. Populate empty files (scripts, Helm root, topics)
5. Add missing npm dependencies to services
6. Clean up (compiled files, strict mode, versions)

**FUTURE:**

1. Implement IoT simulator for end-to-end testing
2. Add integration tests
3. Add observability stack (Phase 11)
4. Add security features (Phase 12)
5. Add production hardening (Phase 13)

## Architecture Constraints

- Must follow DDD principles (domain → application → infrastructure)
- Must use Bun as package manager
- Must use NestJS framework
- Must use TypeScript strict mode
- Must maintain clean separation of concerns
- All services must have health endpoints at /health
- All services must expose metrics at /metrics
- No circular dependencies between libs
- Services must NOT depend on other services, only on libs

## Documentation

Before making changes, agents should read:
- [ARCHITECTURE.md](./ARCHITECTURE.md) — Understand DDD boundaries and event flow
- [CURRENT_STATUS.md](./CURRENT_STATUS.md) — Know what works and what doesn't
- [REFACTOR_PLAN.md](./REFACTOR_PLAN.md) — Follow the fix plan
- [STANDARDS.md](./STANDARDS.md) — Follow naming and strategy conventions
- [DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md) — How to add features properly
