@echo off
setlocal enabledelayedexpansion

echo ==========================================
echo   RTSP Platform -- Local Development
echo ==========================================
echo.

echo [1/5] Checking dependencies...
where bun >nul 2>&1 || (echo Error: bun is not installed && exit /b 1)
where docker >nul 2>&1 || (echo Error: docker is not installed && exit /b 1)
echo [OK] Dependencies found

echo.
echo [2/5] Installing dependencies...
call bun install --silent
echo [OK] Dependencies installed

echo.
echo [3/5] Building backend services...
call bun run build 2>nul
echo [OK] Backend built

echo.
echo [4/5] Starting infrastructure containers...
docker compose -f infra\docker\docker-compose.yml up -d 2>nul
echo [OK] Infrastructure starting...

echo.
echo [5/5] Starting frontend dev server...
echo.
echo ==========================================
echo   Frontend:    http://localhost:5173
echo   API Gateway: http://localhost:3003
echo   RabbitMQ UI: http://localhost:15672 (rtsp/rtsp)
echo ==========================================
echo.

cd apps\web
call bun run dev
