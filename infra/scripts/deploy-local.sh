#!/bin/bash
set -euo pipefail

echo "=== RTSP Platform - Local Deployment ==="

# Check prerequisites
command -v docker >/dev/null 2>&1 || { echo "docker is required"; exit 1; }
command -v docker-compose >/dev/null 2>&1 || { echo "docker-compose is required"; exit 1; }

# Build and start
echo "Building and starting services..."
docker compose -f infra/docker/docker-compose.yml up -d --build

# Wait for services to be healthy
echo "Waiting for services to start..."
sleep 10

# Check health
echo "Checking service health..."
curl -sf http://localhost:3000/health && echo " - ingestion-service OK" || echo " - ingestion-service FAILED"
curl -sf http://localhost:3001/health && echo " - processing-service OK" || echo " - processing-service FAILED"
curl -sf http://localhost:3002/health && echo " - alert-service OK" || echo " - alert-service FAILED"
curl -sf http://localhost:3003/health && echo " - api-gateway OK" || echo " - api-gateway FAILED"

echo "=== Local Deployment Complete ==="
echo "Access services:"
echo "  API Gateway: http://localhost:3003"
echo "  RabbitMQ UI: http://localhost:15672 (rtsp/rtsp)"
