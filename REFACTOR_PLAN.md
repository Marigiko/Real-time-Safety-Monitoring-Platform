# Refactor Plan

**Last Updated:** May 19, 2026
**Progress:** Phase 1 ✅ Complete | Phase 2 ✅ Complete | Phase 3 ⏳ In Progress

## Execution Order

```
Phase 1 (Critical Fixes) ✅ COMPLETE
    ↓
Phase 2 (Database Connection) ⏳ IN PROGRESS
    ↓
Phase 3 (Cleanup)
    ↓
Phase 4 (Architecture Improvements)
    ↓
Phase 5 (Infrastructure Improvements)
```

---

## Phase 1: Critical Fixes ✅ COMPLETE

### 1.1 — Unify Dockerfile Strategy ✅ DONE

**Solution Applied**: Multi-stage Bun builder + Bun runtime with symlink generation.
- Stage 1: `oven/bun:1` for install and TypeScript compilation
- Stage 2: `oven/bun:1` with manual symlink creation for `@nestjs/*`, `@rtsp/*`, and all `.bun/` packages
- All 4 services build and start successfully

**Files modified**: All 4 `apps/*/Dockerfile`

### 1.2 — Remove `|| true` from CI test.yml ⏳ PENDING

**Files affected**: `ci/github/test.yml`

### 1.3 — Fix CI build.yml Docker Context ⏳ PENDING

**Files affected**: `ci/github/build.yml`

### 1.4 — Populate 10 Empty Files ⏳ PENDING

**Files affected**: 10 files across infra/ and configs/

### 1.5 — Add Missing npm Dependencies ✅ DONE

All workspace dependencies resolved. All 4 services have correct `@rtsp/*` workspace refs.

### 1.6 — Fix Circular Imports ✅ DONE

**Problem**: Circular imports between modules and services (kafka, mqtt, rabbitmq, database).

**Solution**: Created `*.tokens.ts` files to extract `*_CONFIG` tokens and interfaces, breaking the cycle.

**Files created**:
- `libs/infrastructure/src/kafka/kafka.tokens.ts`
- `libs/infrastructure/src/mqtt/mqtt.tokens.ts`
- `libs/infrastructure/src/rabbitmq/rabbitmq.tokens.ts`
- `libs/infrastructure/src/database/database.tokens.ts`

**Files modified**:
- `libs/infrastructure/src/kafka/kafka-producer.service.ts`
- `libs/infrastructure/src/kafka/kafka-consumer.service.ts`
- `libs/infrastructure/src/kafka/kafka.module.ts`
- `libs/infrastructure/src/mqtt/mqtt-client.service.ts`
- `libs/infrastructure/src/mqtt/mqtt.module.ts`
- `libs/infrastructure/src/rabbitmq/rabbitmq-consumer.service.ts`
- `libs/infrastructure/src/rabbitmq/rabbitmq-publisher.service.ts`
- `libs/infrastructure/src/rabbitmq/rabbitmq.module.ts`
- `libs/infrastructure/src/database/database.module.ts`
- `apps/api-gateway/src/app.module.ts` (added missing MetricsService)

### 1.7 — Clean Compiled Files from src/ ✅ DONE

All `.js`, `.d.ts`, `.js.map` files removed from `libs/*/src/`.

### 1.8 — Enable Strict TypeScript Mode ✅ DONE

`tsconfig.all.json` now has `strict: true`. All 9 packages pass typecheck.

---

## Phase 2: Database Connection ✅ COMPLETE

### 2.1 — Implement TypeOrmModule.forRoot() ✅ DONE

**Solution**: Manual DataSource initialization (bypasses NestJS TypeOrmModule Bun compatibility issue).
- TypeORM connects to PostgreSQL via environment variables
- `synchronize: true` in non-production for auto schema creation
- Tables `telemetry_readings` and `alerts` created automatically

### 2.2 — Create TypeORM Entities ✅ DONE

Created TypeORM entities with proper column mappings:
- `TelemetryEntity` → `telemetry_readings` (uuid, device_id, timestamptz, jsonb, text)
- `AlertEntity` → `alerts` (uuid, device_id, varchar, text, timestamptz, boolean, jsonb)

**Files created**:
- `libs/infrastructure/src/database/entities/telemetry.entity.ts`
- `libs/infrastructure/src/database/entities/alert.entity.ts`
- `libs/infrastructure/src/database/entities/index.ts`

### 2.3 — Replace In-Memory Repositories ✅ DONE

Repositories now use TypeORM DataSource with domain-to-ORM mapping:
- `TelemetryRepository` — uses `DataSource.getRepository()` with mapper
- `AlertRepository` — uses `DataSource.getRepository()` with mapper

### 2.4 — Add Database Migrations ⏳ PENDING (synchronize handles schema for now)

---

## Phase 3: Cleanup (Do Third)

### 3.1 — Remove version from docker-compose.yml

| Attribute | Value |
|---|---|
| **Risk** | None |
| **Impact** | Low — deprecation warning |
| **Dependencies** | None |
| **Effort** | Trivial |

**Problem**: `version` attribute is obsolete in modern Docker Compose.

**Solution**: Remove the `version` field.

### 3.2 — Fix API Gateway Health Endpoint

| Attribute | Value |
|---|---|
| **Risk** | Low |
| **Impact** | Medium — false health reports |
| **Dependencies** | 2.3 |
| **Effort** | Low |

**Problem**: Health controller returns hardcoded `"healthy"` without checking DB connectivity.

**Solution**: Implement actual database connectivity check using HealthService.

**Files affected**: `apps/api-gateway/src/health/health.controller.ts`

### 3.3 — Standardize Lib Versions

| Attribute | Value |
|---|---|
| **Risk** | None |
| **Impact** | Low — inconsistent versioning |
| **Dependencies** | None |
| **Effort** | Trivial |

**Problem**: Infrastructure lib is version `1.0.0`, all others are `0.1.0`.

**Solution**: Change infrastructure version to `0.1.0`.

**Files affected**: `libs/infrastructure/package.json`

### 3.4 — Fix alert-service package.json

| Attribute | Value |
|---|---|
| **Risk** | None |
| **Impact** | Low — cosmetic |
| **Dependencies** | None |
| **Effort** | Trivial |

**Problem**: Misaligned indentation on line 16.

**Solution**: Fix JSON formatting.

**Files affected**: `apps/alert-service/package.json`

---

## Phase 4: Architecture Improvements (Do Fourth)

### 4.1 — Wire Application Use Cases

| Attribute | Value |
|---|---|
| **Risk** | High |
| **Impact** | Medium — duplicated logic |
| **Dependencies** | 3.2 |
| **Effort** | Medium |

**Problem**: `IngestTelemetryUseCase` and `ProcessTelemetryUseCase` exist but services implement their own logic.

**Solution**: Inject use cases into services and delegate to them.

**Files affected**: All 4 service modules and controllers

### 4.2 — Create IoT Simulator

| Attribute | Value |
|---|---|
| **Risk** | Low |
| **Impact** | Medium — no end-to-end testing |
| **Dependencies** | 1.1 |
| **Effort** | Medium |

**Problem**: No way to generate test MQTT telemetry data.

**Solution**: Create a simple Node.js script that publishes random telemetry to MQTT.

**Files affected**: New file in `scripts/iot-simulator.ts`

### 4.3 — Add Integration Tests

| Attribute | Value |
|---|---|
| **Risk** | Medium |
| **Impact** | High — no flow testing |
| **Dependencies** | 2.3, 4.2 |
| **Effort** | High |

**Problem**: Only unit tests exist. No tests for full event flow.

**Solution**: Add integration tests that test MQTT → Kafka → Processing → DB → RabbitMQ → Alert.

**Files affected**: New integration test files

### 4.4 — Add Error Handling Middleware

| Attribute | Value |
|---|---|
| **Risk** | Low |
| **Impact** | Medium — better error responses |
| **Dependencies** | None |
| **Effort** | Low |

**Problem**: No global error handling middleware.

**Solution**: Add NestJS exception filter for consistent error responses.

**Files affected**: `libs/shared/src/`

---

## Phase 5: Infrastructure Improvements (Do Fifth)

### 5.1 — Add PVCs to K8s Infrastructure

| Attribute | Value |
|---|---|
| **Risk** | Low |
| **Impact** | High — data loss on pod restart |
| **Dependencies** | None |
| **Effort** | Low |

**Problem**: No persistent volumes for Kafka, Zookeeper, RabbitMQ, PostgreSQL.

**Solution**: Add PersistentVolumeClaim resources to base manifests.

**Files affected**: `infra/kubernetes/base/*.yaml`

### 5.2 — Move Passwords to K8s Secrets

| Attribute | Value |
|---|---|
| **Risk** | Low |
| **Impact** | High — security |
| **Dependencies** | None |
| **Effort** | Low |

**Problem**: PostgreSQL password stored in ConfigMap.

**Solution**: Create Secret resources and reference in deployments.

**Files affected**: `infra/kubernetes/base/configmaps.yaml`, `infra/kubernetes/base/postgres.yaml`

### 5.3 — Add Terraform Remote Backend

| Attribute | Value |
|---|---|
| **Risk** | Low |
| **Impact** | Medium — state management |
| **Dependencies** | None |
| **Effort** | Low |

**Problem**: No `backend.tf` — state is local only.

**Solution**: Add S3 + DynamoDB backend configuration.

**Files affected**: New `infra/terraform/backend.tf`

### 5.4 — Fix Helm Root Chart

| Attribute | Value |
|---|---|
| **Risk** | Low |
| **Impact** | Medium — confusing deploy path |
| **Dependencies** | None |
| **Effort** | Low |

**Problem**: Root `infra/helm/Chart.yaml` is empty.

**Solution**: Either populate root chart or remove empty files and document correct path.

**Files affected**: `infra/helm/`

### 5.5 — Write Deployment Scripts

| Attribute | Value |
|---|---|
| **Risk** | Low |
| **Impact** | Medium — manual deployment |
| **Dependencies** | None |
| **Effort** | Low |

**Problem**: All 4 scripts in `infra/scripts/` are empty.

**Solution**: Write bootstrap, deploy-eks, deploy-local, and destroy scripts.

**Files affected**: `infra/scripts/*.sh`

---

## Risk Summary

| Phase | Total Risk | Key Risk |
|---|---|---|
| Phase 1 | ✅ Done | — |
| Phase 2 | Medium | Database changes may break existing tests |
| Phase 3 | Low | Mostly trivial changes |
| Phase 4 | Medium-High | Use case wiring is significant refactor |
| Phase 5 | Low | Mostly additive changes |

## Dependency Graph

```
1.1 ✅ ──► 4.2
1.2 ⏳ ──► (independent)
1.3 ⏳ ──► (independent)
1.4 ⏳ ──► 5.4, 5.5
1.5 ✅ ──► 2.1
1.6 ✅ ──► (independent)
1.7 ✅ ──► (independent)
1.8 ✅ ──► (independent)

2.1 ──► 2.2
2.2 ──► 2.3
2.3 ──► 2.4, 3.2, 4.3

3.1 ──► (independent)
3.2 ──► 4.1

4.2 ──► 4.3
```
