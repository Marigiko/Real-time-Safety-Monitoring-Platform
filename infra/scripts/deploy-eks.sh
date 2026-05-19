#!/bin/bash
# deploy-eks.sh - Deploy to AWS EKS
set -e

echo "=== Deploying to EKS ==="

# Check prerequisites
command -v aws >/dev/null 2>&1 || { echo "Error: aws cli is required"; exit 1; }
command -v kubectl >/dev/null 2>&1 || { echo "Error: kubectl is required"; exit 1; }
command -v helm >/dev/null 2>&1 || { echo "Error: helm is required"; exit 1; }

# Configuration
CLUSTER_NAME="${EKS_CLUSTER_NAME:-rtsp-cluster}"
REGION="${AWS_REGION:-us-east-1}"
ECR_REGISTRY="${ECR_REGISTRY}"
IMAGE_TAG="${IMAGE_TAG:-latest}"

if [ -z "$ECR_REGISTRY" ]; then
  echo "Error: ECR_REGISTRY environment variable is required"
  exit 1
fi

# Update kubeconfig
echo "Updating kubeconfig for cluster: $CLUSTER_NAME"
aws eks update-kubeconfig --name "$CLUSTER_NAME" --region "$REGION"

# Build and push images
echo "Building and pushing Docker images..."
for service in ingestion-service processing-service alert-service api-gateway; do
  echo "Building $service..."
  docker build -t "$ECR_REGISTRY/$service:$IMAGE_TAG" -f "apps/$service/Dockerfile" .
  docker push "$ECR_REGISTRY/$service:$IMAGE_TAG"
done

# Deploy with Helm
echo "Deploying with Helm..."
helm upgrade --install rtsp-platform infra/helm/safety-platform/ \
  --set image.repository="$ECR_REGISTRY" \
  --set image.tag="$IMAGE_TAG" \
  --namespace rtsp --create-namespace

echo "=== Deployment complete ==="
kubectl get pods -n rtsp
