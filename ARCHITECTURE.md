# Architecture

## DDD Boundaries

```
┌──────────────────────────────────────────────────────────────────────┐
│                        APPLICATION LAYER                              │
│                                                                       │
│  ┌──────────────────┐  ┌───────────────────┐  ┌──────────────────┐   │
│  │ Ingestion Svc    │  │ Processing Svc    │  │ Alert Svc        │   │
│  │ (port 3000)      │  │ (port 3001)       │  │ (port 3002)      │   │
│  │ MQTT → Kafka     │  │ Kafka → DB + RMQ  │  │ RMQ → Notify     │   │
│  └───────┬──────────┘  └────────┬──────────┘  └───────┬──────────┘   │
│          │                      │                      │              │
│  ┌───────▼──────────────────────▼──────────────────────▼──────────┐   │
│  │                    API Gateway (port 3003)                     │   │
│  │                    REST API → PostgreSQL                       │   │
│  └────────────────────────────────────────────────────────────────┘   │
│                                                                       │
├──────────────────────────────────────────────────────────────────────┤
│                         LIBS (DDD Layers)                             │
│                                                                       │
│  ┌──────────────────┐  ┌──────────────────────────────────────────┐   │
│  │ @rtsp/domain     │  │ @rtsp/infrastructure                     │   │
│  │                  │  │  ┌─────────────┐ ┌─────────────────────┐  │   │
│  │ - TelemetryEntity│  │  │ KafkaModule │ │ RabbitMQModule      │  │   │
│  │ - AlertEntity    │  │  │ - Producer  │ │ - Publisher         │  │   │
│  │ - ProcessingRes  │  │  │ - Consumer  │ │ - Consumer          │  │   │
│  │ - Repo Interfaces│  │  └─────────────┘ └─────────────────────┘  │   │
│  │                  │  │  ┌─────────────┐ ┌─────────────────────┐  │   │
│  └────────┬─────────┘  │  │ MqttModule  │ │ DatabaseModule      │  │   │
│           │            │  │ - Client    │ │ - TelemetryRepo     │  │   │
│           │            │  │             │ │ - AlertRepo         │  │   │
│           │            │  └─────────────┘ └─────────────────────┘  │   │
│  ┌────────▼─────────┐  └──────────────────────────────────────────┘   │
│  │ @rtsp/application│                                                  │
│  │                  │  ┌──────────────────────────────────────────┐   │
│  │ - IngestUseCase  │  │ @rtsp/contracts                          │   │
│  │ - ProcessUseCase │  │  - TelemetryEvent (JSON Schema)          │   │
│  │ - Service Ifaces │  │  - AlertEvent (JSON Schema)              │   │
│  │                  │  │  - HealthEvent (JSON Schema)             │   │
│  └──────────────────┘  └──────────────────────────────────────────┘   │
│                                                                       │
│  ┌──────────────────┐                                                 │
│  │ @rtsp/shared     │                                                 │
│  │  - ValidationPipe│                                                 │
│  │  - LoggerService │                                                 │
│  │  - MetricsService│                                                 │
│  │  - HealthService │                                                 │
│  └──────────────────┘                                                 │
└──────────────────────────────────────────────────────────────────────┘
```

## Clean Architecture Layers

```
┌─────────────────────────────────────────────────────────┐
│                   EXTERNAL (Adapters)                    │
│   MQTT Broker │ Kafka │ RabbitMQ │ PostgreSQL │ HTTP    │
└────────────────────────┬────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────┐
│               INFRASTRUCTURE LAYER                       │
│   @rtsp/infrastructure                                  │
│   KafkaModule │ MqttModule │ RabbitMQModule │ DBModule  │
│   (implements domain interfaces)                        │
└────────────────────────┬────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────┐
│               APPLICATION LAYER                          │
│   @rtsp/application                                     │
│   Use Cases │ Service Interfaces                        │
│   (orchestrates domain logic)                           │
└────────────────────────┬────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────┐
│               DOMAIN LAYER                               │
│   @rtsp/domain                                          │
│   Entities │ Value Objects │ Repository Interfaces       │
│   (pure business logic, zero dependencies)              │
└─────────────────────────────────────────────────────────┘

Supporting layers (cross-cutting):
  @rtsp/shared     → Validation, Logging, Metrics, Health
  @rtsp/contracts  → Event Schemas, JSON Schema Validation
```

## Dependency Flow (correct direction)

```
@rtsp/infrastructure  ──►  @rtsp/domain
@rtsp/infrastructure  ──►  @rtsp/application
@rtsp/infrastructure  ──►  @rtsp/shared
@rtsp/application     ──►  @rtsp/domain
apps/*                ──►  @rtsp/domain
apps/*                ──►  @rtsp/application
apps/*                ──►  @rtsp/infrastructure
apps/*                ──►  @rtsp/contracts
apps/*                ──►  @rtsp/shared

NO circular dependencies exist.
```

## Event-Driven Communication Flow

```
┌─────────┐   MQTT    ┌──────────┐   Kafka    ┌──────────────┐
│ IoT Dev │ ────────► │ Ingestion│ ────────►  │ Processing   │
│ Simulator│          │ Service  │            │ Service      │
└─────────┘           └──────────┘            └──────┬───────┘
                                                     │
                                    ┌────────────────┼────────────────┐
                                    │                │                │
                                    ▼                ▼                ▼
                              ┌──────────┐   ┌──────────┐    ┌──────────┐
                              │PostgreSQL│   │RabbitMQ  │    │ In-Memory│
                              │(Telemetry│   │(Alerts)  │    │ Arrays  │
                              │ storage) │   └────┬─────┘    │(current)│
                              └──────────┘        │          └──────────┘
                                                  │
                                                  ▼
                                            ┌──────────┐
                                            │ Alert    │
                                            │ Service  │
                                            └──────────┘

                              ┌──────────────────────────┐
                              │     API Gateway          │
                              │  REST queries → DB       │
                              └──────────────────────────┘
```

## Step-by-Step Event Flow

1. **IoT Simulator** publishes telemetry to MQTT topic `rtsp/telemetry`
2. **Ingestion Service** subscribes to MQTT, receives raw payload
3. **Ingestion Service** validates payload using `@rtsp/contracts` JSON Schema
4. **Ingestion Service** transforms to `TelemetryEvent` and publishes to Kafka topic `telemetry.raw`
5. **Processing Service** consumes from Kafka topic `telemetry.raw`
6. **Processing Service** runs threshold-based alert detection:
   - Temperature > 80°C → HIGH_TEMPERATURE alert
   - Voltage > 250V → HIGH_VOLTAGE alert
   - Current > 15A → HIGH_CURRENT alert
   - Power Factor < 0.8 → LOW_POWER_FACTOR alert
7. **Processing Service** saves telemetry to PostgreSQL (currently in-memory)
8. **Processing Service** publishes `AlertEvent` to RabbitMQ queue `alerts`
9. **Alert Service** consumes from RabbitMQ queue `alerts`
10. **Alert Service** dispatches notification via registered handlers (console/email/SMS)
11. **API Gateway** serves REST queries against PostgreSQL for telemetry and alerts

## Event Schemas

### TelemetryEvent (Kafka: `telemetry.raw`)

```json
{
  "deviceId": "string (required)",
  "timestamp": "ISO8601 string (required)",
  "temperature": "number (°C)",
  "humidity": "number (%)",
  "voltage": "number (V)",
  "current": "number (A)",
  "powerFactor": "number (0.0 - 1.0)"
}
```

### AlertEvent (RabbitMQ queue: `alerts`)

```json
{
  "alertId": "string (UUID)",
  "deviceId": "string",
  "type": "HIGH_TEMPERATURE | HIGH_VOLTAGE | HIGH_CURRENT | LOW_POWER_FACTOR",
  "severity": "INFO | WARNING | CRITICAL",
  "value": "number",
  "threshold": "number",
  "timestamp": "ISO8601",
  "message": "string"
}
```

## Service Responsibilities

| Service | Responsibility | Input | Output |
|---|---|---|---|
| **Ingestion** | Receive MQTT, validate, publish to Kafka | MQTT telemetry | Kafka events |
| **Processing** | Consume Kafka, detect alerts, store, publish alerts | Kafka events | DB writes + RabbitMQ alerts |
| **Alert** | Consume RabbitMQ, dispatch notifications | RabbitMQ alerts | Console/email/SMS |
| **API Gateway** | REST API for queries and management | HTTP requests | JSON responses |

## Library Responsibilities

| Library | Layer | Responsibility |
|---|---|---|
| `@rtsp/domain` | Domain | Entities, value objects, repository interfaces |
| `@rtsp/application` | Application | Use cases, service interfaces |
| `@rtsp/infrastructure` | Infrastructure | Kafka, MQTT, RabbitMQ, Database modules |
| `@rtsp/contracts` | Contracts | Event schemas with JSON Schema validation |
| `@rtsp/shared` | Shared | ValidationPipe, Logger, Metrics, Health |

## Build Flow

```
bun install          → Install all workspace dependencies
bun run build        → Compile TypeScript (tsconfig.all.json)
                       Output: dist/apps/* + dist/libs/*
bun run test         → Run Jest tests across all workspaces
```

## Deployment Flow

```
Local:     docker compose -f infra/docker/docker-compose.yml up -d
K8s:       kubectl apply -f infra/kubernetes/
Helm:      helm install safety-platform infra/helm/safety-platform/
Terraform: cd infra/terraform && terraform init && terraform apply
CI/CD:     Push to integration*/release → GitHub Actions → ECR → EKS
```
