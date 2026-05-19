#!/bin/bash
# deploy-local.sh - Deploy locally with Docker Compose
set -e

echo "=== Deploying locally with Docker Compose ==="

# Check prerequisites
command -v docker >/dev/null 2>&1 || { echo "Error: docker is required"; exit 1; }
command -v docker compose >/dev/null 2>&1 || { echo "Error: docker compose is required"; exit 1; }

# Build
echo "Building services..."
docker compose -f infra/docker/docker-compose.yml build

# Start
echo "Starting services..."
docker compose -f infra/docker/docker-compose.yml up -d

# Wait for health
echo "Waiting for services to be healthy..."
sleep 15

# Check status
echo "=== Service Status ==="
docker compose -f infra/docker/docker-compose.yml ps

echo ""
echo "=== Health Checks ==="
for port in 3000 3001 3002 3003; do
  echo -n "Service on port $port: "
  curl -s "http://localhost:$port/health" || echo "not ready"
done

echo ""
echo "=== Deployment complete ==="
