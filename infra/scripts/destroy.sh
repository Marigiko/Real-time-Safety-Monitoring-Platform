#!/bin/bash
# destroy.sh - Tear down all infrastructure
set -e

echo "=== Destroying RTSP Platform Infrastructure ==="

# Check prerequisites
command -v docker >/dev/null 2>&1 || { echo "Error: docker is required"; exit 1; }
command -v docker compose >/dev/null 2>&1 || { echo "Error: docker compose is required"; exit 1; }

# Stop Docker Compose
echo "Stopping Docker Compose services..."
docker compose -f infra/docker/docker-compose.yml down -v

# Remove images
echo "Removing Docker images..."
docker rmi docker-ingestion-service docker-processing-service docker-alert-service docker-api-gateway 2>/dev/null || true

echo "=== Local infrastructure destroyed ==="
echo ""
echo "To destroy AWS infrastructure:"
echo "  cd infra/terraform && terraform destroy"
