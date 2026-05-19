#!/bin/bash
set -euo pipefail

echo "=== RTSP Platform Bootstrap ==="
echo "This script bootstraps the RTSP Platform on a Kubernetes cluster."

# Check prerequisites
command -v kubectl >/dev/null 2>&1 || { echo "kubectl is required"; exit 1; }
command -v helm >/dev/null 2>&1 || { echo "helm is required"; exit 1; }

# Create namespace
kubectl create namespace rtsp --dry-run=client -o yaml | kubectl apply -f -

# Apply base infrastructure
echo "Applying base infrastructure..."
kubectl apply -f infra/kubernetes/base/

# Wait for infrastructure to be ready
echo "Waiting for infrastructure to be ready..."
kubectl wait --for=condition=Ready pod -l app=zookeeper -n rtsp --timeout=120s
kubectl wait --for=condition=Ready pod -l app=kafka -n rtsp --timeout=120s
kubectl wait --for=condition=Ready pod -l app=rabbitmq -n rtsp --timeout=120s
kubectl wait --for=condition=Ready pod -l app=mqtt -n rtsp --timeout=120s
kubectl wait --for=condition=Ready pod -l app=postgres -n rtsp --timeout=120s

# Deploy application using Helm
echo "Deploying application..."
helm upgrade --install rtsp-platform infra/helm/safety-platform/ -n rtsp

echo "=== Bootstrap Complete ==="
echo "Access services:"
echo "  API Gateway: kubectl port-forward -n rtsp svc/api-gateway 3003:3003"
echo "  RabbitMQ UI: kubectl port-forward -n rtsp svc/rabbitmq 15672:15672"
