#!/bin/bash
set -euo pipefail

echo "=== RTSP Platform - Deploy to EKS ==="

# Check prerequisites
command -v aws >/dev/null 2>&1 || { echo "aws cli is required"; exit 1; }
command -v kubectl >/dev/null 2>&1 || { echo "kubectl is required"; exit 1; }
command -v helm >/dev/null 2>&1 || { echo "helm is required"; exit 1; }

# Configuration
REGION="${AWS_REGION:-us-east-1}"
CLUSTER_NAME="${CLUSTER_NAME:-rtsp-cluster}"
ECR_REGISTRY="${AWS_ACCOUNT_ID}.dkr.ecr.${REGION}.amazonaws.com"
IMAGE_TAG="${IMAGE_TAG:-latest}"

# Update kubeconfig
echo "Updating kubeconfig..."
aws eks update-kubeconfig --region "$REGION" --name "$CLUSTER_NAME"

# Login to ECR
echo "Logging into ECR..."
aws ecr get-login-password --region "$REGION" | docker login --username AWS --password-stdin "$ECR_REGISTRY"

# Build and push images
echo "Building and pushing images..."
for service in ingestion-service processing-service alert-service api-gateway; do
  echo "Building $service..."
  docker build -f "apps/$service/Dockerfile" -t "$ECR_REGISTRY/$service:$IMAGE_TAG" .
  docker push "$ECR_REGISTRY/$service:$IMAGE_TAG"
done

# Deploy using Helm
echo "Deploying to EKS..."
helm upgrade --install rtsp-platform infra/helm/safety-platform/ \
  --namespace rtsp \
  --create-namespace \
  --set image.repository="$ECR_REGISTRY" \
  --set image.tag="$IMAGE_TAG"

echo "=== Deploy Complete ==="
