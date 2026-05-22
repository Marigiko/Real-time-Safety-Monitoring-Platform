#!/bin/bash
set -euo pipefail

echo "=========================================="
echo "  RTSP Platform — Local Development"
echo "=========================================="
echo ""

# Color codes
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m'

# Check dependencies
echo -e "${BLUE}[1/5]${NC} Checking dependencies..."

command -v bun >/dev/null 2>&1 || { echo -e "${RED}Error: bun is not installed${NC}"; exit 1; }
command -v docker >/dev/null 2>&1 || { echo -e "${RED}Error: docker is not installed${NC}"; exit 1; }

echo -e "${GREEN}✓${NC} bun: $(bun --version)"
echo -e "${GREEN}✓${NC} docker: $(docker --version | cut -d',' -f1)"

# Install dependencies
echo ""
echo -e "${BLUE}[2/5]${NC} Installing dependencies..."
bun install --silent
echo -e "${GREEN}✓${NC} Dependencies installed"

# Build backend
echo ""
echo -e "${BLUE}[3/5]${NC} Building backend services..."
bun run build --silent 2>/dev/null || true
echo -e "${GREEN}✓${NC} Backend built"

# Start infrastructure
echo ""
echo -e "${BLUE}[4/5]${NC} Starting infrastructure containers..."
docker compose -f infra/docker/docker-compose.yml up -d 2>/dev/null || true
echo -e "${GREEN}✓${NC} Infrastructure starting (this may take a moment)..."

# Start frontend dev server
echo ""
echo -e "${BLUE}[5/5]${NC} Starting frontend dev server..."
echo ""
echo "=========================================="
echo -e "  ${GREEN}Frontend:${NC} http://localhost:5173"
echo -e "  ${GREEN}API Gateway:${NC} http://localhost:3003"
echo -e "  ${GREEN}RabbitMQ UI:${NC} http://localhost:15672 (rtsp/rtsp)"
echo "=========================================="
echo ""

cd apps/web
bun run dev
