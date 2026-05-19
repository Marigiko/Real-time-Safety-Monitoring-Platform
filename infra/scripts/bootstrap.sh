#!/bin/bash
# bootstrap.sh - Initialize local development environment
set -e

echo "=== RTSP Platform Bootstrap ==="

# Check prerequisites
command -v bun >/dev/null 2>&1 || { echo "Error: bun is required"; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "Error: docker is required"; exit 1; }
command -v docker compose >/dev/null 2>&1 || { echo "Error: docker compose is required"; exit 1; }

echo "Installing dependencies..."
bun install

echo "Building services..."
bun run build

echo "Starting infrastructure services..."
docker compose -f infra/docker/docker-compose.yml up -d kafka rabbitmq mqtt postgres zookeeper

echo "Waiting for infrastructure to be ready..."
sleep 10

echo "=== Bootstrap complete ==="
echo "Run 'docker compose -f infra/docker/docker-compose.yml up -d' to start all services"
