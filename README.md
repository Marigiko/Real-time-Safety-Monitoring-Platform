# Real-Time Safety Monitoring Platform (RTSP)

> A distributed, event-driven real-time safety monitoring platform for industrial and electrical hazard detection.

## Architecture

```
┌─────────────┐     MQTT      ┌──────────────┐
│  IoT Device │ ────────────► │  MQTT Broker │
│  Simulator  │               │  (Mosquitto) │
└─────────────┘               └──────┬───────┘
                                     │
                                     ▼
                          ┌─────────────────────┐
                          │  Ingestion Service  │  ← port 3000
                          │  MQTT → Kafka       │
                          └──────────┬──────────┘
                                     │ Kafka
                                     ▼
                          ┌─────────────────────┐
                          │ Processing Service  │  ← port 3001
                          │  Kafka → DB + RMQ   │
                          └──────────┬──────────┘
                    ┌────────────────┼────────────────┐
                    ▼                ▼                ▼
              ┌──────────┐   ┌──────────────┐  ┌──────────┐
              │PostgreSQL│   │  RabbitMQ    │  │  Alerts  │
              └──────────┘   └──────┬───────┘  └────┬─────┘
                                    │               │
                                    ▼               ▼
                          ┌─────────────────────────────┐
                          │      Alert Service          │  ← port 3002
                          │      RMQ → Notifications    │
                          └─────────────────────────────┘

              ┌─────────────────────────────────────────┐
              │           API Gateway                   │  ← port 3003
              │           REST API → PostgreSQL         │
              └─────────────────────────────────────────┘
```

## Tech Stack

| Layer | Technology |
|---|---|
| **Runtime** | Bun (dev), Node.js 20 (Docker) |
| **Framework** | NestJS 10 |
| **Language** | TypeScript 5 (strict mode) |
| **Messaging** | Kafka 7.5, RabbitMQ 3.12, MQTT (Mosquitto 2.0) |
| **Database** | PostgreSQL 15 (TypeORM) |
| **Container** | Docker + Docker Compose |
| **Orchestration** | Kubernetes (EKS on AWS) |
| **Package Mgmt** | Helm 3 |
| **Infrastructure** | Terraform (AWS: VPC, EKS, RDS, ECR) |
| **CI/CD** | GitHub Actions |
| **Testing** | Jest |

## Quick Start

### Prerequisites

- Bun >= 1.0
- Docker + Docker Compose
- Node.js >= 20 (for Docker runtime)

### Local Development

```bash
# Install dependencies
bun install

# Build all services
bun run build

# Run tests
bun run test

# Start infrastructure only (Kafka, RabbitMQ, MQTT, PostgreSQL, Zookeeper)
docker compose -f infra/docker/docker-compose.yml up -d kafka rabbitmq mqtt postgres zookeeper

# Start everything (including app services)
docker compose -f infra/docker/docker-compose.yml up -d
```

### Service Ports

| Service | Port | Purpose |
|---|---|---|
| Ingestion Service | 3000 | MQTT → Kafka |
| Processing Service | 3001 | Kafka → DB + RabbitMQ |
| Alert Service | 3002 | RabbitMQ → Notifications |
| API Gateway | 3003 | REST API |
| Kafka | 9092 | Event streaming |
| RabbitMQ | 5672 / 15672 | Message queue (mgmt UI at 15672) |
| MQTT | 1883 / 9001 | IoT telemetry |
| PostgreSQL | 5432 | Data persistence |
| Zookeeper | 2181 | Kafka coordination |

## Project Structure

```
Real-time-Safety-Monitoring-Platform/
├── apps/                          # Application services (NestJS)
│   ├── ingestion-service/         #   MQTT consumer → Kafka producer
│   ├── processing-service/        #   Kafka consumer → DB + RabbitMQ
│   ├── alert-service/             #   RabbitMQ consumer → notifications
│   └── api-gateway/               #   REST API with telemetry/alerts
│
├── libs/                          # Shared libraries (DDD layers)
│   ├── domain/                    #   Entities, value objects, repository interfaces
│   ├── application/               #   Use cases, service interfaces
│   ├── infrastructure/            #   Kafka, RabbitMQ, MQTT, Database modules
│   ├── contracts/                 #   Event schemas (JSON Schema)
│   └── shared/                    #   Logger, validation, metrics, health
│
├── infra/                         # Infrastructure
│   ├── docker/                    #   Dockerfiles, docker-compose.yml
│   ├── kubernetes/                #   K8s manifests (base + apps)
│   ├── helm/                      #   Helm chart (safety-platform/)
│   ├── terraform/                 #   AWS infrastructure (VPC, EKS, RDS, ECR)
│   └── scripts/                   #   Deployment scripts
│
├── ci/github/                     # GitHub Actions workflows
│   ├── build.yml                  #   Build and push Docker images to ECR
│   ├── test.yml                   #   Run unit tests
│   └── deploy.yml                 #   Deploy to EKS
│
├── configs/                       # Configuration
│   ├── env/                       #   dev.env, prod.env
│   └── topics.ts                  #   Kafka topic definitions
│
├── docs/                          # Documentation
│   ├── ARCHITECTURE.md            #   DDD boundaries, event flow
│   ├── CURRENT_STATUS.md          #   Honest project status
│   ├── IMPROVEMENTS.md            #   Future improvements plan
│   ├── PROJECT_STRUCTURE.md       #   Folder-by-folder guide
│   ├── DEVELOPMENT_GUIDE.md       #   How to add features
│   ├── STANDARDS.md               #   Conventions and strategies
│   └── REFACTOR_PLAN.md           #   Refactoring roadmap
│
├── package.json                   # Root workspace config
├── tsconfig.base.json             # Shared TypeScript config
├── bunfig.toml                    # Bun configuration
│
├── README.md                      # This file
├── ROADMAP.md                     # Development phases and status
├── AGENTS.md                      # AI agent instructions
├── SETUP.md                       # Setup guide
├── DESIGN.md                      # UI/UX design specification
└── INSTRUCTOR.md                  # Detailed implementation guide
```

## Services

| Service | Port | Responsibility | Dependencies |
|---|---|---|---|
| **Ingestion** | 3000 | Consume MQTT telemetry, validate, publish to Kafka | MQTT, Kafka |
| **Processing** | 3001 | Consume Kafka, detect alerts, store in DB, publish to RabbitMQ | Kafka, PostgreSQL, RabbitMQ |
| **Alert** | 3002 | Consume RabbitMQ alerts, dispatch notifications | RabbitMQ |
| **API Gateway** | 3003 | REST API for telemetry queries, alert management, metrics | PostgreSQL |

## Libraries

| Library | DDD Layer | Responsibility |
|---|---|---|
| `@rtsp/domain` | Domain | Entities (Telemetry, Alert), repository interfaces |
| `@rtsp/application` | Application | Use cases, service interfaces |
| `@rtsp/infrastructure` | Infrastructure | Kafka, MQTT, RabbitMQ, Database NestJS modules |
| `@rtsp/contracts` | Contracts | Event schemas with JSON Schema validation |
| `@rtsp/shared` | Shared | ValidationPipe, Logger, Metrics, Health |

## Infrastructure

### Docker

All services run on a shared `rtsp-network`. Health checks on all infrastructure components. Volumes for data persistence.

```bash
docker compose -f infra/docker/docker-compose.yml up -d
```

### Kubernetes

- **Namespace**: `rtsp`
- **ConfigMaps**: Environment variables for all services
- **Probes**: Liveness and readiness probes on all app deployments
- **Resources**: CPU and memory limits configured

```bash
kubectl apply -f infra/kubernetes/
```

### Helm

- **Chart location**: `infra/helm/safety-platform/`
- **Deploy**: `helm install safety-platform infra/helm/safety-platform/`

### Terraform

- **Location**: `infra/terraform/`
- **Provisions**: VPC, EKS cluster, RDS PostgreSQL, ECR repos
- **Init**: `cd infra/terraform && terraform init && terraform plan`

## Development

See the following guides for detailed information:

- **[ARCHITECTURE.md](./ARCHITECTURE.md)** — DDD boundaries, Clean Architecture, event flow
- **[DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md)** — How to add services, modules, events
- **[PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md)** — Folder-by-folder guide
- **[STANDARDS.md](./STANDARDS.md)** — Naming, TypeScript, Docker, CI/CD conventions
- **[REFACTOR_PLAN.md](./REFACTOR_PLAN.md)** — Refactoring roadmap with execution order
- **[CURRENT_STATUS.md](./CURRENT_STATUS.md)** — Honest status of what works and what doesn't
- **[IMPROVEMENTS.md](./IMPROVEMENTS.md)** — Future improvements with priority and impact

## Troubleshooting

### Services won't start

```bash
# Check container logs
docker logs rtsp-ingestion-service

# Check all container status
docker compose -f infra/docker/docker-compose.yml ps
```

### Kafka connection issues

```bash
# Verify Kafka is healthy
docker exec rtsp-kafka kafka-topics --bootstrap-server localhost:9092 --list
```

### Database connection issues

```bash
# Verify PostgreSQL is running
docker exec rtsp-postgres pg_isready -U rtsp
```

### Build issues

```bash
# Clean and rebuild
rm -rf dist
bun install
bun run build
```

## Current Project Status

**Overall maturity: ~40%**

- ✅ Phases 1-10: Architecture and code scaffolding complete
- 🔴 Critical issues: Docker build, CI/CD, database connection need fixing
- ⏳ Phases 11-13: Observability, Security, Production hardening pending

See **[CURRENT_STATUS.md](./CURRENT_STATUS.md)** for detailed status and **[REFACTOR_PLAN.md](./REFACTOR_PLAN.md)** for the fix roadmap.

## License

Private — All rights reserved.
