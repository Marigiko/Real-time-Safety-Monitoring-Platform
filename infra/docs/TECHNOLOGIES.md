# TECHNOLOGIES.md — Real-time Safety Monitoring Platform

**Project:** Real-time Safety Monitoring Platform (RTSP)
**Last Updated:** May 21, 2026
**Scope:** End-to-end operational verification manual for every technology in the RTSP ecosystem.

---

## Table of Contents

1. [Docker & Docker Compose](#1-docker--docker-compose)
2. [Kind (Kubernetes in Docker)](#2-kind-kubernetes-in-docker)
3. [Kubernetes (K8s)](#3-kubernetes-k8s)
4. [Helm](#4-helm)
5. [Terraform](#5-terraform)
6. [PostgreSQL](#6-postgresql)
7. [Apache Kafka](#7-apache-kafka)
8. [Apache Zookeeper](#8-apache-zookeeper)
9. [RabbitMQ](#9-rabbitmq)
10. [Eclipse Mosquitto (MQTT)](#10-eclipse-mosquitto-mqtt)
11. [NestJS](#11-nestjs)
12. [Bun](#12-bun)
13. [TypeScript](#13-typescript)
14. [React + Vite + TailwindCSS](#14-react--vite--tailwindcss)
15. [TypeORM](#15-typeorm)
16. [Prometheus Operator (kube-prometheus-stack)](#16-prometheus-operator-kube-prometheus-stack)
17. [Grafana](#17-grafana)
18. [GitHub Actions (CI/CD)](#18-github-actions-cicd)

---

## 1. Docker & Docker Compose

### Architectural Purpose
Docker provides containerized isolation for all infrastructure services (Kafka, Zookeeper, RabbitMQ, MQTT, PostgreSQL) and application services (ingestion, processing, alert, api-gateway). Docker Compose orchestrates multi-container local development, handling dependency ordering, health checks, and network isolation via the `rtsp-network` bridge.

### Implementation Details
- **Compose file:** `infra/docker/docker-compose.yml`
- **Dockerfiles:** `apps/*/Dockerfile` (multi-stage: `oven/bun:1` builder + `oven/bun:1` runtime with symlink generation)
- **Network:** `rtsp-network` bridge driver isolates inter-service communication
- **Volumes:** Named volumes for persistent data (`postgres-data`, `kafka-data`, `zookeeper-data`, `rabbitmq-data`, `mqtt-data`)
- **Health checks:** Every service has a native health check with 10s interval, 5s timeout, 5 retries

### Local Operational Checklist

```bash
# Start all infrastructure + application services
docker compose -f infra/docker/docker-compose.yml up -d

# Start only infrastructure (no app services)
docker compose -f infra/docker/docker-compose.yml up -d zookeeper kafka mqtt rabbitmq postgres

# Check service health
docker compose -f infra/docker/docker-compose.yml ps

# View logs for a specific service
docker compose -f infra/docker/docker-compose.yml logs -f api-gateway

# Stop all services
docker compose -f infra/docker/docker-compose.yml down

# Stop and remove volumes (full reset)
docker compose -f infra/docker/docker-compose.yml down -v

# Rebuild a single service after code changes
docker compose -f infra/docker/docker-compose.yml up -d --build api-gateway
```

### Action Verification Blueprint

1. **Start infrastructure:** `docker compose -f infra/docker/docker-compose.yml up -d zookeeper kafka mqtt rabbitmq postgres`
2. **Wait for health:** `docker compose -f infra/docker/docker-compose.yml ps` — all services should show `(healthy)`
3. **Verify PostgreSQL:** `docker exec -it rtsp-postgres pg_isready -U rtsp` — should return `accepting connections`
4. **Verify Kafka:** `docker exec -it rtsp-kafka kafka-topics --bootstrap-server localhost:9092 --list` — should return empty list (no topics yet)
5. **Verify RabbitMQ UI:** Open `http://127.0.0.1:15672` — login with `rtsp`/`rtsp`
6. **Verify MQTT:** `docker exec -it rtsp-mqtt nc -z localhost 1883` — exit code 0 means port is open
7. **Start app services:** `docker compose -f infra/docker/docker-compose.yml up -d ingestion-service processing-service alert-service api-gateway`
8. **Verify api-gateway health:** `curl http://127.0.0.1:3003/health` — should return `{"status":"ok"}`

---

## 2. Kind (Kubernetes in Docker)

### Architectural Purpose
Kind (Kubernetes in Docker) provides a local Kubernetes cluster for development and testing without requiring a cloud provider. Each Kind "node" runs as a Docker container, enabling rapid cluster lifecycle management (create/destroy) on a single developer machine. It serves as the local testing pathway before deploying to AWS EKS.

### Implementation Details
- **Config file:** `infra/docker/kind-config.yaml`
- **Cluster name:** `rtsp-local`
- **API server:** Bound to `127.0.0.1:6443` (explicit IPv4 to avoid Windows IPv6 issues)
- **cgroup driver:** `cgroupfs` (compatible with Docker Desktop on Windows)
- **Port mappings:** All service ports mapped to `127.0.0.1` host addresses (3000-3005, 5173, 9092, 5432, 5672, 15672, 1883, 2181)
- **Local registry:** `kind-registry` container on port 5001 for pushing local images
- **Setup script:** `infra/docker/kind-setup.sh`

### Local Operational Checklist

```bash
# Full bootstrap (destroy existing + create new cluster + registry)
bash infra/docker/kind-setup.sh

# Only create cluster (skip destroy)
bash infra/docker/kind-setup.sh --create

# Only destroy existing cluster
bash infra/docker/kind-setup.sh --destroy

# Only set up local registry
bash infra/docker/kind-setup.sh --registry

# Verify cluster is running
kind get clusters
kubectl cluster-info --context kind-rtsp-local

# Check node status
kubectl get nodes

# Load a local Docker image into the Kind cluster
kind load docker-image my-app:latest --name rtsp-local
```

### Action Verification Blueprint

1. **Run setup:** `bash infra/docker/kind-setup.sh`
2. **Verify cluster:** `kubectl get nodes` — should show `rtsp-local-control-plane` with `Ready` status
3. **Verify API server:** `kubectl cluster-info` — should show Kubernetes control plane at `https://127.0.0.1:6443`
4. **Verify kubeconfig:** `kubectl config current-context` — should return `kind-rtsp-local`
5. **Deploy a test pod:** `kubectl run test --image=nginx --restart=Never` then `kubectl get pods` — should show `test` running
6. **Verify port mapping:** `curl http://127.0.0.1:3003` — should reach the api-gateway if deployed
7. **Cleanup:** `bash infra/docker/kind-setup.sh --destroy`

---

## 3. Kubernetes (K8s)

### Architectural Purpose
Kubernetes orchestrates containerized workloads across the production cluster (AWS EKS). It provides service discovery, load balancing, rolling updates, self-healing (restart failed pods), and resource management (CPU/memory limits). The RTSP platform uses K8s to manage the full event-driven pipeline as a set of coordinated Deployments, Services, ConfigMaps, Secrets, and PersistentVolumeClaims.

### Implementation Details
- **Base manifests:** `infra/kubernetes/base/` (namespace, configmaps, kafka, zookeeper, rabbitmq, mqtt, postgres)
- **App manifests:** `infra/kubernetes/apps/` (4 application deployments with probes, resource limits)
- **PVCs:** `postgres-data` (10Gi), `kafka-data` (10Gi), `zookeeper-data` (5Gi), `rabbitmq-data` (5Gi), `mqtt-data` (2Gi)
- **Secrets:** `rtsp-credentials` (created out-of-band via `kubectl create secret generic rtsp-credentials ...`) containing PostgreSQL and RabbitMQ passwords — see `infra/README.md`
- **Probes:** Liveness and readiness probes on all application deployments
- **Resource limits:** CPU and memory requests/limits defined per deployment

### Local Operational Checklist

```bash
# Apply base infrastructure manifests
kubectl apply -f infra/kubernetes/base/

# Apply application manifests
kubectl apply -f infra/kubernetes/apps/

# Check all resources in rtsp namespace
kubectl get all -n rtsp

# Check pod status
kubectl get pods -n rtsp

# Check persistent volume claims
kubectl get pvc -n rtsp

# Check secrets
kubectl get secrets -n rtsp

# Delete all RTSP resources
kubectl delete -f infra/kubernetes/apps/
kubectl delete -f infra/kubernetes/base/

# Stream logs from a pod
kubectl logs -f deployment/api-gateway -n rtsp

# Exec into a running pod
kubectl exec -it deployment/api-gateway -n rtsp -- sh
```

### Action Verification Blueprint

1. **Deploy infrastructure:** `kubectl apply -f infra/kubernetes/base/`
2. **Wait for pods:** `kubectl get pods -n rtsp -w` — wait until all pods show `Running`
3. **Verify PostgreSQL:** `kubectl exec -it deployment/postgres -n rtsp -- pg_isready -U rtsp`
4. **Deploy applications:** `kubectl apply -f infra/kubernetes/apps/`
5. **Verify api-gateway:** `kubectl port-forward svc/api-gateway 3003:3003 -n rtsp &` then `curl http://127.0.0.1:3003/health`
6. **Check resource usage:** `kubectl top pods -n rtsp` (requires metrics-server)
7. **Verify PVCs:** `kubectl get pvc -n rtsp` — all should be `Bound`

---

## 4. Helm

### Architectural Purpose
Helm packages Kubernetes manifests into reusable, parameterized charts. It enables environment-specific deployments (dev/staging/prod) through `values.yaml` overrides, manages release lifecycle (install/upgrade/rollback), and supports nested sub-charts for complex dependency graphs. RTSP uses Helm to deploy the full platform stack with a single command.

### Implementation Details
- **Root chart:** `infra/helm/` (metadata, values, placeholder templates)
- **Nested chart:** `infra/helm/safety-platform/` (complete deployment chart)
- **Values file:** `infra/helm/safety-platform/values.yaml` (environment variables, resource limits, replica counts)
- **Templates:** Standard Helm template structure (`templates/` directory with Deployment, Service, ConfigMap, Secret, PVC, Ingress)
- **Install command:** `helm install rtsp-platform infra/helm/safety-platform/`

### Local Operational Checklist

```bash
# Install the platform chart on the local Kind cluster
helm install rtsp-platform infra/helm/safety-platform/ --namespace rtsp --create-namespace

# Upgrade after changing values
helm upgrade rtsp-platform infra/helm/safety-platform/ --namespace rtsp

# View release history
helm history rtsp-platform --namespace rtsp

# Rollback to previous release
helm rollback rtsp-platform 1 --namespace rtsp

# Uninstall the release
helm uninstall rtsp-platform --namespace rtsp

# Lint the chart for errors
helm lint infra/helm/safety-platform/

# Render templates without applying (dry run)
helm template rtsp-platform infra/helm/safety-platform/ --namespace rtsp
```

### Action Verification Blueprint

1. **Lint chart:** `helm lint infra/helm/safety-platform/` — should report no errors
2. **Dry run:** `helm template rtsp-platform infra/helm/safety-platform/ --namespace rtsp | head -100` — verify rendered YAML
3. **Install:** `helm install rtsp-platform infra/helm/safety-platform/ --namespace rtsp --create-namespace`
4. **Verify release:** `helm status rtsp-platform --namespace rtsp` — should show `STATUS: deployed`
5. **Verify pods:** `kubectl get pods -n rtsp` — all pods should be `Running`
6. **Upgrade with custom values:** `helm upgrade rtsp-platform infra/helm/safety-platform/ --namespace rtsp --set replicaCount=3`
7. **Cleanup:** `helm uninstall rtsp-platform --namespace rtsp && kubectl delete namespace rtsp`

---

## 5. Terraform

### Architectural Purpose
Terraform provisions the AWS cloud infrastructure required for production deployment. It creates the VPC with multi-AZ subnet topology, EKS cluster, RDS PostgreSQL instance, ECR container repositories, IAM roles, and security groups. The S3 + DynamoDB remote backend enables team collaboration with distributed state locking.

### Implementation Details
- **Modules:** `infra/terraform/modules/vpc/`, `infra/terraform/modules/eks/`, `infra/terraform/modules/rds/`, `infra/terraform/modules/ecr/`
- **Backend:** `infra/terraform/backend.tf` — S3 bucket for state storage, DynamoDB table for state locking
- **Variables:** `infra/terraform/variables.tf` — strictly typed input variables
- **Outputs:** `infra/terraform/outputs.tf` — cluster endpoint, VPC ID, ECR repository URLs
- **Example vars:** `infra/terraform/terraform.tfvars.example`
- **Engine constraints:** Terraform >= 1.5.0, AWS provider >= 5.0, Kubernetes API >= 1.28

### Local Operational Checklist

```bash
# Initialize Terraform (downloads providers, configures backend)
cd infra/terraform && terraform init

# Validate configuration syntax
terraform validate

# Preview infrastructure changes
terraform plan

# Apply changes (creates AWS resources)
terraform apply

# Apply with auto-approve (CI/CD)
terraform apply -auto-approve

# Destroy all infrastructure (with confirmation)
terraform destroy

# Show current state
terraform state list

# Show specific resource details
terraform show -json | jq '.values.root_module.resources[] | select(.type == "aws_eks_cluster")'
```

### Action Verification Blueprint

1. **Initialize:** `cd infra/terraform && terraform init` — should download AWS, Kubernetes, and random providers
2. **Validate:** `terraform validate` — should return `Success!`
3. **Plan:** `terraform plan` — should show all resources to be created (VPC, subnets, EKS, RDS, ECR)
4. **Apply (dry):** Review the plan output for correct CIDR blocks, instance types, and region
5. **Apply (real):** `terraform apply` — enter `yes` when prompted
6. **Verify EKS:** `aws eks update-kubeconfig --name rtsp-cluster --region us-east-1` then `kubectl get nodes`
7. **Verify RDS:** `aws rds describe-db-instances --db-instance-identifier rtsp-postgres` — should show `available` status
8. **Cleanup:** `terraform destroy` — enter `yes` when prompted

---

## 6. PostgreSQL

### Architectural Purpose
PostgreSQL serves as the primary persistent data store for the RTSP platform. It stores all telemetry readings from IoT devices and alert records generated by the alert service. The processing service writes processed telemetry data, and the api-gateway reads from it to serve REST API responses to the frontend dashboard.

### Implementation Details
- **Image:** `postgres:15-alpine`
- **Port:** 5432 (mapped to host `127.0.0.1:5432`)
- **Database:** `rtsp`
- **User:** `rtsp` / password `rtsp`
- **Table:** `telemetry_readings` (id, deviceId, timestamp, readings jsonb, rawPayload text)
- **Table:** `alerts` (id, deviceId, severity, type, message, timestamp, acknowledged, metadata jsonb)
- **ORM:** TypeORM with `synchronize: true` (auto-creates tables on startup)
- **K8s:** PVC `postgres-data` (10Gi), Secret `rtsp-credentials` for credentials

### Local Operational Checklist

```bash
# Start PostgreSQL via Docker Compose
docker compose -f infra/docker/docker-compose.yml up -d postgres

# Connect via psql
docker exec -it rtsp-postgres psql -U rtsp -d rtsp

# List tables
docker exec -it rtsp-postgres psql -U rtsp -d rtsp -c "\dt"

# View telemetry schema
docker exec -it rtsp-postgres psql -U rtsp -d rtsp -c "\d telemetry_readings"

# View alerts schema
docker exec -it rtsp-postgres psql -U rtsp -d rtsp -c "\d alerts"

# Count telemetry records
docker exec -it rtsp-postgres psql -U rtsp -d rtsp -c "SELECT COUNT(*) FROM telemetry_readings;"

# Count alert records
docker exec -it rtsp-postgres psql -U rtsp -d rtsp -c "SELECT COUNT(*) FROM alerts;"

# View recent telemetry
docker exec -it rtsp-postgres psql -U rtsp -d rtsp -c "SELECT id, device_id, timestamp, readings FROM telemetry_readings ORDER BY timestamp DESC LIMIT 5;"

# View recent alerts
docker exec -it rtsp-postgres psql -U rtsp -d rtsp -c "SELECT id, device_id, severity, message, acknowledged FROM alerts ORDER BY timestamp DESC LIMIT 5;"
```

### Action Verification Blueprint

1. **Start PostgreSQL:** `docker compose -f infra/docker/docker-compose.yml up -d postgres`
2. **Wait for ready:** `docker exec -it rtsp-postgres pg_isready -U rtsp` — should return `accepting connections`
3. **Start processing-service:** `docker compose -f infra/docker/docker-compose.yml up -d processing-service` — this creates the tables via TypeORM synchronize
4. **Verify tables exist:** `docker exec -it rtsp-postgres psql -U rtsp -d rtsp -c "\dt"` — should show `telemetry_readings` and `alerts`
5. **Run IoT simulator:** `bun run scripts/iot-simulator.ts` — generates test telemetry data
6. **Verify data:** `docker exec -it rtsp-postgres psql -U rtsp -d rtsp -c "SELECT COUNT(*) FROM telemetry_readings;"` — should show > 0 rows
7. **Verify api-gateway reads data:** `curl http://127.0.0.1:3003/telemetry?limit=5` — should return JSON array

---

## 7. Apache Kafka

### Architectural Purpose
Kafka serves as the high-throughput event streaming backbone of the RTSP platform. The ingestion service publishes raw telemetry events from MQTT into Kafka topics. The processing service consumes these events, applies business logic (threshold checks, anomaly detection), and writes results to PostgreSQL. Kafka decouples ingestion from processing, enabling independent scaling and fault tolerance.

### Implementation Details
- **Image:** `confluentinc/cp-kafka:7.5.0`
- **Port:** 9092 (external), 29092 (internal Docker network)
- **Topics:** `telemetry.raw`, `telemetry.processed`, `alerts.triggered`, `alerts.acknowledged`, `system.health`, `system.metrics`
- **Topic config:** `configs/topics.ts` — defines partition count, replication factor, retention
- **Replication factor:** 1 (single-node for local dev)
- **Auto-create topics:** Enabled for development
- **K8s:** StatefulSet with PVC `kafka-data` (10Gi)

### Local Operational Checklist

```bash
# Start Kafka (and Zookeeper dependency)
docker compose -f infra/docker/docker-compose.yml up -d zookeeper kafka

# List all topics
docker exec -it rtsp-kafka kafka-topics --bootstrap-server localhost:9092 --list

# Describe a specific topic
docker exec -it rtsp-kafka kafka-topics --bootstrap-server localhost:9092 --describe --topic telemetry.raw

# Consume messages from a topic
docker exec -it rtsp-kafka kafka-console-consumer --bootstrap-server localhost:9092 --topic telemetry.raw --from-beginning

# Produce a test message
echo '{"deviceId":"test-001","temperature":45.2}' | docker exec -i rtsp-kafka kafka-console-producer --bootstrap-server localhost:9092 --topic telemetry.raw

# View topic offsets
docker exec -it rtsp-kafka kafka-run-class kafka.tools.GetOffsetShell --broker-list localhost:9092 --topic telemetry.raw
```

### Action Verification Blueprint

1. **Start Kafka:** `docker compose -f infra/docker/docker-compose.yml up -d zookeeper kafka`
2. **Wait for ready:** `docker exec -it rtsp-kafka kafka-topics --bootstrap-server localhost:9092 --list` — should return empty list (no topics yet)
3. **Start ingestion-service:** `docker compose -f infra/docker/docker-compose.yml up -d ingestion-service`
4. **Run IoT simulator:** `bun run scripts/iot-simulator.ts` — publishes telemetry to MQTT, which ingestion forwards to Kafka
5. **Verify topics created:** `docker exec -it rtsp-kafka kafka-topics --bootstrap-server localhost:9092 --list` — should show `telemetry.raw` and others
6. **Consume messages:** `docker exec -it rtsp-kafka kafka-console-consumer --bootstrap-server localhost:9092 --topic telemetry.raw --from-beginning --max-messages 5` — should show JSON telemetry payloads
7. **Verify processing:** `docker exec -it rtsp-kafka kafka-console-consumer --bootstrap-server localhost:9092 --topic telemetry.processed --from-beginning --max-messages 5` — should show processed events

---

## 8. Apache Zookeeper

### Architectural Purpose
Zookeeper provides distributed coordination and configuration management for the Kafka cluster. It manages Kafka broker metadata, topic configurations, consumer group offsets, and leader election. In the RTSP architecture, Zookeeper is a required dependency for Kafka's operation, ensuring broker discovery and cluster state consistency.

### Implementation Details
- **Image:** `confluentinc/cp-zookeeper:7.5.0`
- **Port:** 2181 (client connections)
- **Tick time:** 2000ms (heartbeat interval)
- **Data directory:** `/var/lib/zookeeper/data` (persisted via named volume)
- **K8s:** StatefulSet with PVC `zookeeper-data` (5Gi)

### Local Operational Checklist

```bash
# Start Zookeeper
docker compose -f infra/docker/docker-compose.yml up -d zookeeper

# Verify Zookeeper is accepting connections
docker exec -it rtsp-zookeeper nc -z localhost 2181 && echo "Zookeeper is running"

# Check Zookeeper status via four-letter commands
echo "stat" | docker exec -i rtsp-zookeeper nc localhost 2181

# List Kafka broker registrations
echo "ls /brokers/ids" | docker exec -i rtsp-zookeeper nc localhost 2181

# List Kafka topics stored in Zookeeper
echo "ls /brokers/topics" | docker exec -i rtsp-zookeeper nc localhost 2181
```

### Action Verification Blueprint

1. **Start Zookeeper:** `docker compose -f infra/docker/docker-compose.yml up -d zookeeper`
2. **Verify connection:** `echo "stat" | docker exec -i rtsp-zookeeper nc localhost 2181` — should show Zookeeper version and connection stats
3. **Start Kafka:** `docker compose -f infra/docker/docker-compose.yml up -d kafka`
4. **Verify broker registration:** `echo "ls /brokers/ids" | docker exec -i rtsp-zookeeper nc localhost 2181` — should show `[1]` (broker ID 1)
5. **Verify topic registration:** After running the IoT simulator, `echo "ls /brokers/topics" | docker exec -i rtsp-zookeeper nc localhost 2181` — should show topic names

---

## 9. RabbitMQ

### Architectural Purpose
RabbitMQ serves as the message broker for alert notifications in the RTSP platform. The processing service publishes alert messages to a RabbitMQ queue when telemetry readings exceed configured thresholds. The alert service consumes these messages and processes them (console output, email, webhook). RabbitMQ provides reliable message delivery with acknowledgments, dead-letter queues, and message persistence.

### Implementation Details
- **Image:** `rabbitmq:3.12-management` (includes management plugin with web UI)
- **Ports:** 5672 (AMQP protocol), 15672 (management UI)
- **Credentials:** `rtsp` / `rtsp`
- **Queue:** `alerts` (durable, auto-delete: false)
- **K8s:** StatefulSet with PVC `rabbitmq-data` (5Gi), Secret `rtsp-credentials` for credentials

### Local Operational Checklist

```bash
# Start RabbitMQ
docker compose -f infra/docker/docker-compose.yml up -d rabbitmq

# Verify RabbitMQ is running
docker exec -it rtsp-rabbitmq rabbitmq-diagnostics check_port_connectivity

# Check queue status
docker exec -it rtsp-rabbitmq rabbitmqctl list_queues name messages consumers

# Check exchange status
docker exec -it rtsp-rabbitmq rabbitmqctl list_exchanges name type

# Check consumer connections
docker exec -it rtsp-rabbitmq rabbitmqctl list_connections name state

# Purge the alerts queue (clear all messages)
docker exec -it rtsp-rabbitmq rabbitmqctl purge_queue alerts
```

### Action Verification Blueprint

1. **Start RabbitMQ:** `docker compose -f infra/docker/docker-compose.yml up -d rabbitmq`
2. **Open management UI:** Navigate to `http://127.0.0.1:15672` — login with `rtsp`/`rtsp`
3. **Verify UI loads:** Should show the RabbitMQ dashboard with overview, connections, channels, exchanges, and queues
4. **Start alert-service:** `docker compose -f infra/docker/docker-compose.yml up -d alert-service`
5. **Verify consumer connected:** In the management UI, go to Queues → `alerts` — should show 1 consumer
6. **Run IoT simulator:** `bun run scripts/iot-simulator.ts` — generates telemetry that triggers alerts
7. **Verify messages in queue:** In the management UI, the `alerts` queue should show message count increasing
8. **Verify alert-service consumes:** `docker compose -f infra/docker/docker-compose.yml logs -f alert-service` — should show alert processing logs

---

## 10. Eclipse Mosquitto (MQTT)

### Architectural Purpose
Mosquitto provides the MQTT broker for IoT device connectivity. IoT devices (simulated or real) publish telemetry data to MQTT topics. The ingestion service subscribes to these topics and forwards the raw payloads to Kafka. MQTT is the lightweight, publish-subscribe protocol ideal for resource-constrained IoT devices with intermittent connectivity.

### Implementation Details
- **Image:** `eclipse-mosquitto:2.0.15`
- **Ports:** 1883 (MQTT protocol), 9001 (WebSocket)
- **Config:** `infra/docker/mosquitto.conf`
- **Topics:** `rtsp/telemetry/+` (wildcard subscription for all device telemetry)
- **K8s:** Deployment with service port 1883

### Local Operational Checklist

```bash
# Start Mosquitto
docker compose -f infra/docker/docker-compose.yml up -d mqtt

# Verify Mosquitto is listening
docker exec -it rtsp-mqtt nc -z localhost 1883 && echo "MQTT broker is running"

# Subscribe to all telemetry topics
docker exec -it rtsp-mqtt mosquitto_sub -h localhost -t "rtsp/telemetry/+" -v

# Publish a test telemetry message
docker exec -it rtsp-mqtt mosquitto_pub -h localhost -t "rtsp/telemetry/device-001" -m '{"temperature":42.5,"voltage":220.1,"pressure":1013.25,"humidity":65}'

# View Mosquitto logs
docker compose -f infra/docker/docker-compose.yml logs -f mqtt
```

### Action Verification Blueprint

1. **Start Mosquitto:** `docker compose -f infra/docker/docker-compose.yml up -d mqtt`
2. **Verify port:** `docker exec -it rtsp-mqtt nc -z localhost 1883 && echo "OK"` — should print `OK`
3. **Subscribe in background:** `docker exec -it rtsp-mqtt mosquitto_sub -h localhost -t "rtsp/telemetry/+" -v &`
4. **Publish test message:** `docker exec -it rtsp-mqtt mosquitto_pub -h localhost -t "rtsp/telemetry/device-001" -m '{"temperature":42.5}'`
5. **Verify subscription received:** The subscribe command should output `rtsp/telemetry/device-001 {"temperature":42.5}`
6. **Start ingestion-service:** `docker compose -f infra/docker/docker-compose.yml up -d ingestion-service`
7. **Run IoT simulator:** `bun run scripts/iot-simulator.ts` — publishes to MQTT, ingestion forwards to Kafka
8. **Verify end-to-end:** Check Kafka topic `telemetry.raw` for messages (see Kafka verification)

---

## 11. NestJS

### Architectural Purpose
NestJS is the backend application framework for all four RTSP services. It provides a modular, dependency-injection-based architecture with TypeScript-first development. Each service (ingestion, processing, alert, api-gateway) is a standalone NestJS application with its own modules, controllers, providers, and configuration. NestJS enables clean separation of concerns, testability, and consistent patterns across services.

### Implementation Details
- **Services:** `apps/ingestion-service/`, `apps/processing-service/`, `apps/alert-service/`, `apps/api-gateway/`
- **Architecture:** Module-based with controllers, services, and providers
- **Shared libs:** `libs/domain/`, `libs/application/`, `libs/infrastructure/`, `libs/contracts/`, `libs/shared/`
- **Health endpoints:** All services expose `/health` with dependency checks
- **Metrics endpoints:** All services expose `/metrics` (Prometheus format)
- **Exception filter:** `GlobalExceptionFilter` in `libs/shared/` for unified error handling

### Local Operational Checklist

```bash
# Build all NestJS services
bun run build

# Run a specific service in development mode (from its directory)
cd apps/api-gateway && bun run start:dev

# Run all services via Docker Compose
docker compose -f infra/docker/docker-compose.yml up -d

# Check service health
curl http://127.0.0.1:3000/health  # ingestion-service
curl http://127.0.0.1:3001/health  # processing-service
curl http://127.0.0.1:3002/health  # alert-service
curl http://127.0.0.1:3003/health  # api-gateway

# Check service metrics
curl http://127.0.0.1:3003/metrics

# Run unit tests for a specific service
cd apps/api-gateway && bun run test
```

### Action Verification Blueprint

1. **Build:** `bun run build` — all services should compile without errors
2. **Start infrastructure:** `docker compose -f infra/docker/docker-compose.yml up -d zookeeper kafka mqtt rabbitmq postgres`
3. **Start api-gateway:** `docker compose -f infra/docker/docker-compose.yml up -d api-gateway`
4. **Verify health:** `curl -s http://127.0.0.1:3003/health | jq .` — should return `{"status":"ok","service":"api-gateway",...}`
5. **Verify metrics:** `curl -s http://127.0.0.1:3003/metrics` — should return Prometheus-format metrics
6. **Verify telemetry endpoint:** `curl -s http://127.0.0.1:3003/telemetry?limit=5 | jq .` — should return JSON array
7. **Verify alerts endpoint:** `curl -s http://127.0.0.1:3003/alerts?limit=5 | jq .` — should return JSON array

---

## 12. Bun

### Architectural Purpose
Bun serves as the JavaScript runtime, package manager, and test runner for the entire RTSP monorepo. It replaces Node.js + npm/yarn + Jest with a single, fast toolchain. Bun's native TypeScript support, built-in test runner, and workspace management simplify the development workflow. All services are built and run using Bun, and the Docker images use `oven/bun:1` as the base.

### Implementation Details
- **Workspace config:** Root `package.json` with `workspaces: ["apps/*", "libs/*"]`
- **Lock file:** `bun.lock`
- **Runtime:** `oven/bun:1` Docker image for both builder and runtime stages
- **Test runner:** `bun test` (replaces Jest for most services)
- **Build:** `bun run build` — compiles all services and frontend via `tsc` + Vite

### Local Operational Checklist

```bash
# Install all dependencies (workspace-aware)
bun install

# Build all services + frontend
bun run build

# Run all tests
bun run test

# Run frontend tests only
cd apps/web && bun run test

# Run a specific service
cd apps/api-gateway && bun run start:dev

# Add a dependency to a workspace package
bun add express --filter api-gateway

# Check Bun version
bun --version
```

### Action Verification Blueprint

1. **Install:** `bun install` — should complete without errors
2. **Build:** `bun run build` — all packages should compile
3. **Typecheck:** `bun run typecheck` — strict mode should pass
4. **Test:** `bun run test` — frontend tests should pass (24/24)
5. **Run api-gateway:** `cd apps/api-gateway && bun run start:dev` — should start on port 3003
6. **Verify:** `curl http://127.0.0.1:3003/health` — should return health status

---

## 13. TypeScript

### Architectural Purpose
TypeScript provides static type checking across the entire codebase, catching errors at compile time rather than runtime. Strict mode is enforced across all packages, ensuring type safety for domain entities, API contracts, infrastructure configurations, and frontend components. The shared `tsconfig.all.json` extends base configurations for consistent compiler options.

### Implementation Details
- **Strict mode:** `strict: true` in `tsconfig.all.json`
- **Base config:** `tsconfig.base.json` — shared compiler options
- **Workspace configs:** Each app and lib has its own `tsconfig.json` extending the base
- **Path aliases:** `@/*` mapped to `src/*` in frontend, `@rtsp/*` for workspace packages
- **No implicit any:** `noImplicitAny: true`, `noUnusedLocals: true`, `noUnusedParameters: true`

### Local Operational Checklist

```bash
# Typecheck all packages
bun run typecheck

# Typecheck a specific package
cd apps/api-gateway && bun run typecheck

# Build (includes typecheck)
bun run build

# Frontend typecheck + build
cd apps/web && bun run build
```

### Action Verification Blueprint

1. **Run typecheck:** `bun run typecheck` — all 10 packages should pass
2. **Verify strict mode:** Check `tsconfig.all.json` — `strict` should be `true`
3. **Introduce a type error:** Add `const x: string = 42` to any `.ts` file
4. **Verify detection:** `bun run typecheck` — should fail with type error
5. **Revert the change** and verify typecheck passes again

---

## 14. React + Vite + TailwindCSS

### Architectural Purpose
React 19 with Vite 6 and TailwindCSS 3 powers the RTSP web dashboard. It provides a real-time, responsive UI for monitoring telemetry data, alerts, infrastructure health, and pipeline topology. The frontend follows Clean Architecture with domain, application, infrastructure, presentation, and shared layers. Vite's dev server includes a proxy to the api-gateway for local development.

### Implementation Details
- **Framework:** React 19 with TypeScript
- **Build tool:** Vite 6 with `@vitejs/plugin-react`
- **Styling:** TailwindCSS 3 with custom design tokens (dark theme)
- **Routing:** React Router v7 with `createBrowserRouter`
- **Charts:** Recharts for data visualization
- **Architecture:** Clean Architecture (`domain/` → `application/` → `infrastructure/` → `presentation/` → `shared/`)
- **Pages:** 12 pages (Dashboard, Events, Alerts, Devices, Infrastructure, Topology, Logs, Metrics, Settings, Kubernetes, Kafka, PostgreSQL)
- **Components:** Command palette, notification center, error boundaries, polling hooks with retry
- **Dev server proxy:** `vite.config.ts` proxies `/api/*` to `http://127.0.0.1:3003`

### Local Operational Checklist

```bash
# Start Vite dev server
cd apps/web && bun run dev

# Build for production
cd apps/web && bun run build

# Run frontend tests
cd apps/web && bun run test

# Preview production build
cd apps/web && bun run preview

# Start with backend running
docker compose -f infra/docker/docker-compose.yml up -d api-gateway
cd apps/web && bun run dev
```

### Action Verification Blueprint

1. **Start backend:** `docker compose -f infra/docker/docker-compose.yml up -d api-gateway postgres`
2. **Start dev server:** `cd apps/web && bun run dev` — should start on `http://127.0.0.1:5173`
3. **Open dashboard:** Navigate to `http://127.0.0.1:5173` — should show the RTSP dashboard
4. **Verify proxy:** Check browser console — no `ECONNREFUSED` errors should appear
5. **Verify data loads:** Dashboard should show telemetry data (run IoT simulator if empty)
6. **Test navigation:** Click through all 12 pages in the sidebar — each should load without errors
7. **Test command palette:** Press `Ctrl+K` / `Cmd+K` — should open the command palette
8. **Test notifications:** Click the bell icon — should show the notification center
9. **Build for production:** `cd apps/web && bun run build` — should produce `dist/` directory

---

## 15. TypeORM

### Architectural Purpose
TypeORM provides the Object-Relational Mapping layer between the NestJS services and PostgreSQL. It maps TypeScript entity classes to database tables, handles query construction, and manages the connection pool. The processing service uses TypeORM to persist telemetry readings, and the api-gateway uses it to query telemetry and alert data for REST API responses.

### Implementation Details
- **Entities:** `libs/infrastructure/src/database/entities/` (TelemetryEntity, AlertEntity)
- **Repositories:** `libs/infrastructure/src/database/` (TelemetryRepository, AlertRepository)
- **Module:** `libs/infrastructure/src/database/database.module.ts` — provides DataSource
- **Connection:** Manual DataSource initialization (bypasses `@nestjs/typeorm` for Bun compatibility)
- **Synchronize:** `synchronize: true` — auto-creates/updates tables on startup (dev only)
- **Column naming:** camelCase properties map to camelCase columns (matching `synchronize` default behavior)

### Local Operational Checklist

```bash
# Verify tables were created (after starting processing-service)
docker exec -it rtsp-postgres psql -U rtsp -d rtsp -c "\dt"

# View table schema
docker exec -it rtsp-postgres psql -U rtsp -d rtsp -c "\d telemetry_readings"

# Query via TypeORM (through api-gateway)
curl http://127.0.0.1:3003/telemetry?limit=10

# Check database connection via health endpoint
curl http://127.0.0.1:3003/health | jq '.checks[] | select(.service == "database")'
```

### Action Verification Blueprint

1. **Start PostgreSQL:** `docker compose -f infra/docker/docker-compose.yml up -d postgres`
2. **Start processing-service:** `docker compose -f infra/docker/docker-compose.yml up -d processing-service` — this triggers TypeORM synchronize
3. **Verify tables:** `docker exec -it rtsp-postgres psql -U rtsp -d rtsp -c "\dt"` — should show `telemetry_readings` and `alerts`
4. **Verify columns:** `docker exec -it rtsp-postgres psql -U rtsp -d rtsp -c "\d telemetry_readings"` — columns should be `id`, `deviceId`, `timestamp`, `readings`, `rawPayload`
5. **Run IoT simulator:** `bun run scripts/iot-simulator.ts` — inserts data via TypeORM
6. **Verify data via API:** `curl http://127.0.0.1:3003/telemetry?limit=5` — should return JSON
7. **Verify health check:** `curl http://127.0.0.1:3003/health | jq '.checks[] | select(.service == "database")'` — status should be `healthy`

---

## 16. Prometheus Operator (kube-prometheus-stack)

### Architectural Purpose
The Prometheus Operator manages the full observability stack on Kubernetes. It automatically discovers and scrapes metrics from all RTSP services (via `/metrics` endpoints), stores time-series data, and provides alerting rules. The `kube-prometheus-stack` Helm chart bundles Prometheus, Alertmanager, Grafana, and node-exporter into a single deployment, providing cluster-wide monitoring out of the box.

### Implementation Details
- **Helm chart:** `prometheus-community/kube-prometheus-stack`
- **Installation:** `helm install monitoring prometheus-community/kube-prometheus-stack --namespace monitoring --create-namespace`
- **ServiceMonitors:** Custom CRDs to scrape RTSP service metrics endpoints
- **Alert rules:** Custom PrometheusRule CRDs for RTSP-specific alerts (high temperature, service down, high latency)
- **Retention:** 15 days default, configurable via `values.yaml`

### Local Operational Checklist

```bash
# Add the Prometheus community Helm repository
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update

# Install the monitoring stack on the Kind cluster
helm install monitoring prometheus-community/kube-prometheus-stack \
  --namespace monitoring \
  --create-namespace \
  --set prometheus.prometheusSpec.serviceMonitorSelectorNilUsesHelmValues=false \
  --set prometheus.prometheusSpec.podMonitorSelectorNilUsesHelmValues=false

# Verify Prometheus is running
kubectl get pods -n monitoring

# Port-forward Prometheus UI
kubectl port-forward svc/prometheus-operated -n monitoring 9090:9090

# Port-forward Grafana UI
kubectl port-forward svc/monitoring-grafana -n monitoring 3000:80

# Get Grafana admin password
kubectl get secret monitoring-grafana -n monitoring -o jsonpath='{.data.admin-password}' | base64 -d

# Uninstall the monitoring stack
helm uninstall monitoring -n monitoring
```

### Action Verification Blueprint

1. **Install monitoring stack:** Run the `helm install` command above
2. **Wait for pods:** `kubectl get pods -n monitoring -w` — wait until all pods show `Running`
3. **Port-forward Prometheus:** `kubectl port-forward svc/prometheus-operated -n monitoring 9090:9090 &`
4. **Open Prometheus UI:** Navigate to `http://127.0.0.1:9090`
5. **Verify targets:** In Prometheus UI, go to Status → Targets — should show all RTSP service endpoints as `UP`
6. **Query metrics:** In the Prometheus query bar, enter `up` — should show all scraped targets with value `1`
7. **Query RTSP metrics:** Enter `process_cpu_seconds_total` — should show CPU usage for RTSP services
8. **Port-forward Grafana:** `kubectl port-forward svc/monitoring-grafana -n monitoring 3000:80 &`
9. **Open Grafana UI:** Navigate to `http://127.0.0.1:3000` — login with `admin` and the password from step above
10. **View dashboards:** Go to Dashboards → Kubernetes / Compute Resources / Cluster — should show cluster metrics
11. **Import RTSP dashboard:** Create a custom dashboard with queries like `rate(http_requests_total[5m])` for api-gateway throughput

---

## 17. Grafana

### Architectural Purpose
Grafana provides the visualization layer for the RTSP observability stack. It connects to Prometheus as a data source and provides pre-built dashboards for cluster health, application metrics, and custom RTSP-specific panels. Grafana enables operators to create alerts, annotate events, and share dashboards across the team.

### Implementation Details
- **Deployment:** Bundled within `kube-prometheus-stack` Helm chart
- **Service:** `monitoring-grafana` in the `monitoring` namespace
- **Default credentials:** `admin` / auto-generated password (stored in `monitoring-grafana` Secret)
- **Data source:** Prometheus (auto-configured by the Helm chart)
- **Pre-built dashboards:** Kubernetes cluster, node, pod, and deployment dashboards included
- **Port:** 80 (internal), mapped to host `3000` via port-forward

### Local Operational Checklist

```bash
# Port-forward Grafana
kubectl port-forward svc/monitoring-grafana -n monitoring 3000:80

# Get admin password
kubectl get secret monitoring-grafana -n monitoring -o jsonpath='{.data.admin-password}' | base64 -d && echo

# Open Grafana UI (after port-forward)
# Navigate to http://127.0.0.1:3000

# List available dashboards via API (after login)
curl -s -u admin:<password> http://127.0.0.1:3000/api/search | jq '.[].title'

# Import a custom dashboard via JSON
curl -s -u admin:<password> -X POST http://127.0.0.1:3000/api/dashboards/db \
  -H "Content-Type: application/json" \
  -d @rtsp-dashboard.json
```

### Action Verification Blueprint

1. **Install monitoring stack** (see Prometheus section)
2. **Port-forward:** `kubectl port-forward svc/monitoring-grafana -n monitoring 3000:80 &`
3. **Get password:** `kubectl get secret monitoring-grafana -n monitoring -o jsonpath='{.data.admin-password}' | base64 -d && echo`
4. **Open Grafana:** Navigate to `http://127.0.0.1:3000` — login with `admin` and the password
5. **Verify data source:** Go to Configuration → Data Sources → Prometheus — should show `HTTP 200 OK`
6. **View cluster dashboard:** Go to Dashboards → Kubernetes / Compute Resources / Cluster — should show CPU, memory, and network graphs
7. **Create RTSP dashboard:** Click + → Dashboard → Add new panel → select Prometheus data source → enter query `process_cpu_seconds_total{job="api-gateway"}` → should show a time series graph
8. **Verify alerting:** Go to Alerting → Alert rules — should show default Prometheus alert rules

---

## 18. GitHub Actions (CI/CD)

### Architectural Purpose
GitHub Actions automates the build, test, and deployment pipeline for the RTSP platform. On every push to the main branch, the CI pipeline runs type checking, builds Docker images, pushes them to ECR, and deploys to EKS. The pipeline enforces quality gates (typecheck must pass before Docker builds) and supports environment-specific deployments via branch-based triggers.

### Implementation Details
- **Workflows:** `ci/github/build.yml`, `ci/github/test.yml`, `ci/github/deploy.yml`
- **Build workflow:** Typecheck gate → Docker build → ECR push (triggered on push to main)
- **Test workflow:** Runs `bun run test` across all packages (triggered on pull requests)
- **Deploy workflow:** Builds, pushes to ECR, applies K8s manifests to EKS (triggered on integration/release branches)
- **Typecheck gate:** `bun run typecheck` must pass before Docker images are built (no `|| true`)
- **Docker context:** `.` (project root) with `.dockerignore` at `infra/docker/.dockerignore`

### Local Operational Checklist

```bash
# Validate workflow syntax (requires actionlint)
actionlint ci/github/*.yml

# Simulate the build workflow locally
bun run typecheck
docker compose -f infra/docker/docker-compose.yml build

# Run the test workflow locally
bun run test

# Manually trigger a workflow via GitHub CLI
gh workflow run build.yml --ref main

# Check workflow run status
gh run list --workflow build.yml

# View workflow logs
gh run view <run-id> --log
```

### Action Verification Blueprint

1. **Verify typecheck gate:** `bun run typecheck` — should pass (this is the first step in build.yml)
2. **Verify Docker build:** `docker compose -f infra/docker/docker-compose.yml build api-gateway` — should succeed
3. **Verify tests:** `bun run test` — should pass (this is the test.yml workflow)
4. **Trigger build manually:** `gh workflow run build.yml --ref main` — should start a new run
5. **Check run status:** `gh run list --workflow build.yml --limit 1` — should show the latest run
6. **View logs:** `gh run view <run-id> --log-failed` — should show any failed steps
7. **Verify ECR push:** After a successful build run, check AWS ECR console for new image tags
8. **Verify deployment:** After deploy.yml runs, `kubectl get pods -n rtsp` on the EKS cluster should show updated pods
