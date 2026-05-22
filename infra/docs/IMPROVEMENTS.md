# Improvements Plan

## Critical Priority

| # | Improvement | Impact | Difficulty | Reason | Risk | Recommendation |
|---|---|---|---|---|---|---|
| 1 | Fix Docker build strategy | 🔴 Blocks all deployment | Medium | Current Dockerfiles are broken and inconsistent after multiple fix attempts | Low | Create unified multi-stage Dockerfile: Stage 1 (Bun install + build), Stage 2 (Node runtime) |
| 2 | Connect DB to PostgreSQL | 🔴 No data persistence | Medium | Repositories use in-memory arrays; TypeOrmModule.forRoot() never called | Low | Implement TypeOrmModule.forRoot() with proper entity loading and connection config |
| 3 | Fix CI test pipeline | 🔴 No quality gate | Low | `\|\| true` on `bun run test` means CI never fails | None | Remove `\|\| true` from test.yml |
| 4 | Fix CI build pipeline | 🔴 Cannot build in CI | Low | Docker context `./apps/<service>` doesn't include root files | None | Change context to `.` with `dockerfile: apps/<service>/Dockerfile` |
| 5 | Populate 10 empty files | 🔴 Missing functionality | Low | Scripts, Helm root, topics.ts are all 0 bytes | None | Create proper content for each file |

## High Priority

| # | Improvement | Impact | Difficulty | Reason | Risk | Recommendation |
|---|---|---|---|---|---|---|
| 6 | Add missing npm dependencies | 🟠 Services fail at runtime | Low | Service package.json files don't list all required deps | Low | Audit all imports and add missing packages to each service's package.json |
| 7 | Clean compiled files from src/ | 🟠 Confusing, bloats repo | Low | .js and .d.ts mixed with .ts in domain/src and shared/src | Low | Add to .gitignore, configure outDir properly |
| 8 | Enable strict TypeScript | 🟠 Contradicts requirements | Medium | strict: false in tsconfig.all.json contradicts AGENTS.md | Medium (may reveal many errors) | Enable strict mode incrementally, fix errors as they appear |
| 9 | Fix API Gateway health | 🟠 False health reports | Low | Health controller returns hardcoded "healthy" without checking DB | Low | Implement actual database connectivity check |
| 10 | Standardize lib versions | 🟠 Inconsistent versioning | Low | Infrastructure is 1.0.0, all others are 0.1.0 | None | Align all libs to 0.1.0 |

## Medium Priority

| # | Improvement | Impact | Difficulty | Reason | Risk | Recommendation |
|---|---|---|---|---|---|---|
| 11 | Use application layer use cases | 🟡 Duplicated logic | Medium | Services implement own logic instead of using defined use cases | Medium (requires refactor) | Wire IngestTelemetryUseCase and ProcessTelemetryUseCase into services |
| 12 | Add IoT simulator | 🟡 No way to test end-to-end | Medium | Architecture depends on MQTT input but no simulator exists | Low | Create simple Node.js script that publishes MQTT telemetry |
| 13 | Fix Helm root chart | 🟡 Confusing deploy path | Low | Root Chart.yaml is empty but nested chart works | Low | Either populate root chart or remove empty files and document correct path |
| 14 | Add PVCs to K8s infra | 🟡 Data loss on pod restart | Low | No persistent volumes for Kafka, Zookeeper, etc. | Low | Add PersistentVolumeClaim resources to base manifests |
| 15 | Move passwords to K8s Secrets | 🟡 Security risk | Low | PostgreSQL password stored in ConfigMap, not Secret | Low | Create Secret resources and reference in deployments |

## Frontend Critical (New Audit)

| # | Improvement | Impact | Difficulty | Reason | Risk | Recommendation |
|---|---|---|---|---|---|---|
| F1 | Add React error boundaries | 🔴 Single component crash kills entire app | Low | No error boundaries at any level in frontend | Low | Create global `AppErrorBoundary` + page-level boundaries |
| F2 | Add AbortController to polling | 🔴 Memory leaks on unmount | Low | `usePolling` doesn't cancel in-flight requests | Low | Add AbortController, pass signal to fetch, abort on cleanup |
| F3 | Separate mock data from API client | 🟠 `api/client.ts` mixes real calls with static mocks | Low | `getInfraServices`, `getPipelineNodes`, `getPipelineEdges` are hardcoded | Low | Move static data to `infrastructure/mocks/` directory |
| F4 | Extract business logic from pages | 🟠 Pages contain aggregation, filtering, sorting logic | Medium | DashboardPage, EventsPage, DevicesPage, LogsPage all have computation mixed with rendering | Medium | Create use cases in `application/use-cases/` and hooks in `application/hooks/` |
| F5 | Add runtime API validation | 🟠 Backend shape changes crash app | Medium | No validation of API responses before entering domain layer | Medium | Add zod schemas for all API response types |

## Frontend High (New Audit)

| # | Improvement | Impact | Difficulty | Reason | Risk | Recommendation |
|---|---|---|---|---|---|---|
| F6 | Add retry mechanics | 🟠 Network errors silently swallowed | Medium | `usePolling` catches errors but shows no retry UI | Low | Add exponential backoff retry with user-facing retry button |
| F7 | Add request deduplication | 🟠 Redundant API calls across pages | Medium | Multiple components poll same endpoints independently | Low | Implement shared request cache or centralized state |
| F8 | Add offline detection | 🟠 No reconnection logic | Low | App doesn't detect or handle network loss | Low | Add `useOnlineStatus` hook, show offline banner |
| F9 | Add debounced search | 🟠 EventsPage re-filters on every keystroke | Low | No debounce on search inputs | Low | Add 300ms debounce to all search inputs |
| F10 | Add input validation | 🟠 SettingsPage accepts invalid URLs/intervals | Low | No JS validation on form inputs | Low | Add URL validation, range validation for refresh interval |

## Frontend Medium (New Audit)

| # | Improvement | Impact | Difficulty | Reason | Risk | Recommendation |
|---|---|---|---|---|---|---|
| F11 | Implement Clean Architecture structure | 🟡 Flat directory structure violates layer boundaries | Medium | Current `api/`, `hooks/`, `pages/`, `components/`, `types/` flat layout | Medium | Reorganize into `domain/`, `application/`, `infrastructure/`, `presentation/`, `shared/` |
| F12 | Add pagination | 🟡 All data loaded at once | Medium | No pagination for telemetry/alerts endpoints | Low | Implement cursor-based or offset pagination |
| F13 | Add keyboard navigation | 🟡 DESIGN.md accessibility not met | Medium | No keyboard shortcuts or focus management | Low | Add keyboard shortcuts, ARIA labels, focus rings |
| F14 | Add loading skeletons | 🟡 Only full-page spinner exists | Low | No skeleton components for partial loading states | Low | Create skeleton components for cards, tables, lists |

## Frontend Missing Pages (New Audit)

| # | Page | DESIGN.md Reference | Impact | Difficulty |
|---|---|---|---|---|
| F15 | Kubernetes View | §4.3, §5 | 🟡 | Medium |
| F16 | Kafka Monitoring | §4.3 | 🟡 | Medium |
| F17 | PostgreSQL Monitoring | §4.3 | 🟡 | Medium |

## Frontend Missing Components (New Audit)

| # | Component | DESIGN.md Reference | Impact | Difficulty |
|---|---|---|---|---|
| F18 | Command Palette | §5, §6 | 🟡 | Medium |
| F19 | Notification Center | §3 | 🟡 | Medium |
| F20 | User Profile | §3 | 🟢 | Low |
| F21 | Virtualized Table | §6 | 🟡 | Medium |
| F22 | Syntax-Highlighted Log Viewer | §6 | 🟢 | Low |
| F23 | Expandable Payload Details | §6 | 🟢 | Low |

## Low Priority

| # | Improvement | Impact | Difficulty | Reason | Risk | Recommendation |
|---|---|---|---|---|---|---|
| 16 | Add observability stack | 🟢 Phase 11 pending | Medium | No Prometheus, Grafana, or distributed tracing | Low | Future phase — add Prometheus operator, Grafana dashboards |
| 17 | Add distributed tracing | 🟢 Phase 11 pending | Medium | No OpenTelemetry or Jaeger | Low | Future phase — add OpenTelemetry SDK to all services |
| 18 | Add JWT auth | 🟢 Phase 12 pending | Medium | No authentication on API Gateway | Medium (breaking change) | Future phase — add JWT middleware to API Gateway |
| 19 | Add HPA/autoscaling | 🟢 Phase 13 pending | Low | No horizontal pod autoscaling | Low | Future phase — add HPA with CPU/memory metrics |

## Docker Improvements

| # | Improvement | Impact | Difficulty | Recommendation |
|---|---|---|---|---|
| D1 | Multi-stage builds | Medium | Low | Stage 1: Bun install + build, Stage 2: Node runtime with only production deps |
| D2 | Non-root user | High | Low | Add `USER node` in runtime stage for security |
| D3 | Root .dockerignore | Medium | Low | Create at project root to prevent sending unnecessary files to Docker daemon |
| D4 | Health checks in Dockerfile | Low | Low | Add HEALTHCHECK instruction to each Dockerfile |
| D5 | Image size optimization | Low | Medium | Use alpine base, remove dev deps, use .dockerignore properly |

## Testing Improvements

| # | Improvement | Impact | Difficulty | Recommendation |
|---|---|---|---|---|
| T1 | Generate coverage | High | Low | Add coverage config to jest.config.ts across all services |
| T2 | Integration tests | High | Medium | Test full MQTT → Kafka → Processing → DB → RabbitMQ → Alert flow |
| T3 | E2E tests | Medium | High | Test with real infrastructure using docker-compose |
| T4 | Test in CI properly | Critical | Low | Remove `\|\| true` from test.yml |
| T5 | Frontend component tests | High | Low | Expand frontend test coverage beyond 25 tests |
| T6 | Frontend E2E tests | Medium | Medium | Add Playwright or Cypress E2E tests for critical user flows |

## CI/CD Improvements

| # | Improvement | Impact | Difficulty | Recommendation |
|---|---|---|---|---|
| C1 | Fix test pipeline | Critical | Low | Remove `\|\| true` |
| C2 | Fix build pipeline | Critical | Low | Change Docker context to `.` |
| C3 | Add linting step | Medium | Low | Add ESLint/Prettier check to CI |
| C4 | Add security scanning | Low | Medium | Add Trivy or Snyk container scan |
| C5 | Add PR checks | Medium | Low | Require PR reviews, passing status checks before merge |

## Kubernetes Improvements

| # | Improvement | Impact | Difficulty | Recommendation |
|---|---|---|---|---|
| K1 | Add PVCs for infra | High | Low | Persistent volumes for Kafka, Zookeeper, RabbitMQ, PostgreSQL |
| K2 | Use Secrets for passwords | High | Low | Move from ConfigMap to Secret for all sensitive data |
| K3 | Add PodDisruptionBudgets | Medium | Low | Ensure high availability during node drains |
| K4 | Use specific image tags | Medium | Low | Replace `:latest` with commit SHA or semver tags |
| K5 | Add network policies | Low | Medium | Restrict inter-service traffic to only required connections |

## Terraform Improvements

| # | Improvement | Impact | Difficulty | Recommendation |
|---|---|---|---|---|
| T1 | Add remote backend | High | Low | S3 + DynamoDB for state locking and remote storage |
| T2 | Add terraform.tfvars | Medium | Low | Example configuration file with sensible defaults |
| T3 | Add IAM roles for EKS | Medium | Medium | Proper OIDC service accounts for workloads |
| T4 | Add outputs for K8s config | Low | Low | Generate kubeconfig automatically after apply |
