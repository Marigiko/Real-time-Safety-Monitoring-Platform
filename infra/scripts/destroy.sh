#!/bin/bash
set -euo pipefail

echo "=== RTSP Platform - Destroy ==="
echo "WARNING: This will destroy all RTSP Platform resources."
read -p "Are you sure? (y/N) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  echo "Aborted."
  exit 0
fi

# Stop Docker Compose
echo "Stopping Docker Compose services..."
docker compose -f infra/docker/docker-compose.yml down -v

# Destroy Terraform infrastructure (if initialized)
if [ -d "infra/terraform/.terraform" ]; then
  echo "Destroying Terraform infrastructure..."
  cd infra/terraform
  terraform destroy -auto-approve
  cd ../..
fi

echo "=== Destroy Complete ==="
