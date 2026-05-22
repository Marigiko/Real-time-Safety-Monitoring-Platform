#!/usr/bin/env bash
set -euo pipefail

# =============================================================================
# kind-setup.sh — Local Kubernetes Cluster Bootstrap for RTSP
# =============================================================================
# Purpose:
#   1. Purge any dangling Kind cluster artifacts from Docker Desktop.
#   2. Create a new Kind cluster with the RTSP topology configuration.
#   3. Bootstrap a local container registry and patch the cluster to use it.
#   4. Export the KUBECONFIG context so kubectl targets the new cluster.
#
# Prerequisites:
#   - Docker Desktop for Windows running (WSL2 backend recommended)
#   - kind >= 0.20 installed: https://kind.sigs.k8s.io/docs/user/quick-start/
#   - kubectl >= 1.28 installed
#   - Minimum 4 CPU cores and 8 GB RAM allocated to Docker Desktop
#
# Usage:
#   bash kind-setup.sh              # Full bootstrap (destroy + create)
#   bash kind-setup.sh --destroy    # Only destroy existing cluster
#   bash kind-setup.sh --create     # Only create cluster (skip destroy)
#   bash kind-setup.sh --registry   # Only set up local registry
# =============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
KIND_CONFIG="$SCRIPT_DIR/kind-config.yaml"
CLUSTER_NAME="rtsp-local"
REGISTRY_NAME="kind-registry"
REGISTRY_PORT=5001

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

info()  { echo -e "${CYAN}[INFO]${NC}  $*"; }
ok()    { echo -e "${GREEN}[OK]${NC}    $*"; }
warn()  { echo -e "${YELLOW}[WARN]${NC}  $*"; }
err()   { echo -e "${RED}[ERR]${NC}   $*"; }

preflight() {
    info "Running pre-flight checks..."

    if ! command -v docker &>/dev/null; then
        err "docker is not installed or not in PATH"
        exit 1
    fi

    if ! docker info &>/dev/null; then
        err "Docker daemon is not running. Start Docker Desktop first."
        exit 1
    fi

    if ! command -v kind &>/dev/null; then
        err "kind is not installed. Install: https://kind.sigs.k8s.io/docs/user/quick-start/"
        exit 1
    fi

    if ! command -v kubectl &>/dev/null; then
        err "kubectl is not installed. Install: https://kubernetes.io/docs/tasks/tools/"
        exit 1
    fi

    if [ ! -f "$KIND_CONFIG" ]; then
        err "Kind configuration not found at $KIND_CONFIG"
        exit 1
    fi

    local cpu_count
    cpu_count=$(docker info --format '{{.NCPU}}' 2>/dev/null || echo "0")
    local mem_total
    mem_total=$(docker info --format '{{.MemTotal}}' 2>/dev/null || echo "0")
    local mem_gb=$((mem_total / 1073741824))

    if [ "$cpu_count" -lt 4 ]; then
        warn "Docker Desktop has only $cpu_count CPU cores allocated."
        warn "Kind clusters require at least 4 cores. Increase in Docker Desktop Settings -> Resources."
    else
        ok "CPU allocation: $cpu_count cores"
    fi

    if [ "$mem_gb" -lt 6 ]; then
        warn "Docker Desktop has only ${mem_gb}GB RAM allocated."
        warn "Kind clusters require at least 6-8GB. Increase in Docker Desktop Settings -> Resources."
    else
        ok "Memory allocation: ${mem_gb}GB"
    fi

    local docker_os
    docker_os=$(docker info --format '{{.OperatingSystem}}' 2>/dev/null || echo "unknown")
    if [[ "$docker_os" == *"WSL"* ]] || [[ "$docker_os" == *"Docker Desktop"* ]]; then
        ok "Docker backend: $docker_os"
    else
        warn "Docker backend: $docker_os (WSL2 backend recommended for Windows)"
    fi

    ok "All prerequisites satisfied"
}

destroy_cluster() {
    info "Destroying existing Kind cluster '$CLUSTER_NAME'..."

    kind delete cluster --name "$CLUSTER_NAME" 2>/dev/null || true
    docker rm -f "$CLUSTER_NAME-control-plane" 2>/dev/null || true
    docker rm -f "$CLUSTER_NAME-worker" 2>/dev/null || true
    docker network rm kind 2>/dev/null || true

    ok "Cluster '$CLUSTER_NAME' destroyed"
}

create_cluster() {
    info "Creating Kind cluster '$CLUSTER_NAME'..."
    info "Using config: $KIND_CONFIG"
    info "This may take 2-5 minutes depending on your system..."

    if ! kind create cluster \
        --name "$CLUSTER_NAME" \
        --config "$KIND_CONFIG" \
        --wait 180s \
        --retain \
        --verbosity 3; then

        err "Cluster creation failed. Common causes on Windows:"
        echo ""
        echo "  1. Insufficient resources in Docker Desktop:"
        echo "     -> Open Docker Desktop -> Settings -> Resources"
        echo "     -> Set CPUs: 4+, Memory: 8GB+"
        echo "     -> Click 'Apply & restart'"
        echo ""
        echo "  2. WSL2 backend not enabled:"
        echo "     -> Open Docker Desktop -> Settings -> General"
        echo "     -> Check 'Use the WSL 2 based engine'"
        echo "     -> Click 'Apply & restart'"
        echo ""
        echo "  3. Hyper-V conflicts:"
        echo "     -> Run as Administrator: 'bcdedit /set hypervisorlaunchtype auto'"
        echo "     -> Reboot your machine"
        echo ""
        echo "  4. Docker Desktop not fully started:"
        echo "     -> Wait for the Docker whale icon to stop animating"
        echo "     -> Run: 'docker info' to verify daemon is ready"
        echo ""
        echo "  5. Previous Kind containers stuck:"
        echo "     -> Run: 'docker rm -f rtsp-local-control-plane'"
        echo "     -> Run: 'docker system prune -f'"
        echo "     -> Try again: 'bash kind-setup.sh'"
        echo ""

        if docker ps -a --filter "name=$CLUSTER_NAME-control-plane" --format '{{.Names}}' | grep -q .; then
            warn "Dumping kubelet logs from the failed container..."
            docker logs "$CLUSTER_NAME-control-plane" 2>&1 | tail -50 || true
        fi

        exit 1
    fi

    ok "Cluster '$CLUSTER_NAME' created"

    if kubectl cluster-info --context "kind-$CLUSTER_NAME" &>/dev/null; then
        ok "kubectl context set to kind-$CLUSTER_NAME"
        kubectl cluster-info --context "kind-$CLUSTER_NAME"
    else
        err "kubectl cannot reach the cluster. Check Docker Desktop resource allocation."
        exit 1
    fi
}

setup_registry() {
    info "Setting up local container registry on port $REGISTRY_PORT..."

    if docker inspect "$REGISTRY_NAME" &>/dev/null; then
        warn "Registry '$REGISTRY_NAME' already exists. Skipping creation."
    else
        docker run -d \
            --restart=always \
            -p "127.0.0.1:$REGISTRY_PORT:5000" \
            --name "$REGISTRY_NAME" \
            registry:2
        ok "Registry '$REGISTRY_NAME' created on port $REGISTRY_PORT"
    fi

    local kind_network
    kind_network=$(docker network ls --filter name=kind --format '{{.Name}}')
    if [ -n "$kind_network" ]; then
        docker network connect "$kind_network" "$REGISTRY_NAME" 2>/dev/null || true

        for node in $(kind get nodes --name "$CLUSTER_NAME" 2>/dev/null); do
            docker exec "$node" bash -c 'cat > /etc/containerd/config.toml <<TOML
[plugins."io.containerd.grpc.v1.cri".registry]
  [plugins."io.containerd.grpc.v1.cri".registry.mirrors]
    [plugins."io.containerd.grpc.v1.cri".registry.mirrors."localhost:5001"]
      endpoint = ["http://kind-registry:5000"]
    [plugins."io.containerd.grpc.v1.cri".registry.configs]
      [plugins."io.containerd.grpc.v1.cri".registry.configs."localhost:5001".tls]
        insecure_skip_verify = true
TOML'
            docker exec "$node" systemctl restart containerd 2>/dev/null || true
        done
        ok "Registry connected to Kind network and nodes patched"
    fi
}

export_kubeconfig() {
    info "Verifying KUBECONFIG context..."

    local current_context
    current_context=$(kubectl config current-context 2>/dev/null || echo "none")

    if [[ "$current_context" == "kind-$CLUSTER_NAME" ]]; then
        ok "Active context: $current_context"
    else
        warn "Active context is '$current_context'. Switching to kind-$CLUSTER_NAME..."
        kubectl config use-context "kind-$CLUSTER_NAME"
        ok "Context switched to kind-$CLUSTER_NAME"
    fi

    echo ""
    echo "To manually set KUBECONFIG in your shell, run:"
    echo "  export KUBECONFIG=\"\$HOME/.kube/config\""
    echo ""
    echo "Or to isolate to this cluster only:"
    echo "  kind get kubeconfig --name $CLUSTER_NAME > /tmp/rtsp-kubeconfig"
    echo "  export KUBECONFIG=/tmp/rtsp-kubeconfig"
}

diagnostic_summary() {
    echo ""
    echo "=============================================="
    echo "  RTSP Local Cluster — Diagnostic Summary"
    echo "=============================================="
    echo ""

    echo "Cluster:"
    kind get clusters 2>/dev/null || echo "  (none)"
    echo ""

    echo "Nodes:"
    kubectl get nodes 2>/dev/null || echo "  (unreachable)"
    echo ""

    echo "Docker containers (Kind):"
    docker ps --filter name="$CLUSTER_NAME" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" 2>/dev/null || echo "  (none)"
    echo ""

    echo "Local Registry:"
    docker ps --filter name="$REGISTRY_NAME" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" 2>/dev/null || echo "  (not running)"
    echo ""

    echo "kubectl context:"
    kubectl config current-context 2>/dev/null || echo "  (not set)"
    echo ""

    echo "Port mappings (host -> cluster):"
    echo "  127.0.0.1:3000  -> ingestion-service"
    echo "  127.0.0.1:3001  -> processing-service"
    echo "  127.0.0.1:3002  -> alert-service"
    echo "  127.0.0.1:3003  -> api-gateway"
    echo "  127.0.0.1:5173  -> web dashboard"
    echo "  127.0.0.1:5432  -> PostgreSQL"
    echo "  127.0.0.1:9092  -> Kafka"
    echo "  127.0.0.1:5672  -> RabbitMQ"
    echo "  127.0.0.1:15672 -> RabbitMQ Management UI"
    echo "  127.0.0.1:1883  -> MQTT"
    echo "  127.0.0.1:2181  -> Zookeeper"
    echo ""
    echo "=============================================="
}

main() {
    local action="${1:-all}"

    case "$action" in
        --destroy)
            preflight
            destroy_cluster
            ;;
        --create)
            preflight
            create_cluster
            setup_registry
            export_kubeconfig
            diagnostic_summary
            ;;
        --registry)
            preflight
            setup_registry
            ;;
        all|"")
            preflight
            destroy_cluster
            create_cluster
            setup_registry
            export_kubeconfig
            diagnostic_summary
            ;;
        *)
            echo "Usage: $0 [--destroy|--create|--registry]"
            exit 1
            ;;
    esac
}

main "$@"
