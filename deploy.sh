#!/usr/bin/env bash
set -e

echo "=== WindsurfAPI Docker Deployment ==="

# Check Docker
if ! command -v docker &> /dev/null; then
    echo "[ERROR] Docker not installed. Install with: curl -fsSL https://get.docker.com | sh"
    exit 1
fi

if ! docker compose version &> /dev/null; then
    echo "[ERROR] Docker Compose not available. Please update Docker."
    exit 1
fi

echo "[1/5] Docker & Docker Compose OK"

# Create directories
echo "[2/5] Creating directories..."
mkdir -p /opt/windsurf/data/db /tmp/windsurf-workspace

# Check Language Server binary
LS_PATH="/opt/windsurf/language_server_linux_x64"
if [ -f "$LS_PATH" ]; then
    chmod +x "$LS_PATH"
    echo "[3/5] Language Server found at $LS_PATH"
else
    echo "[3/5] WARNING: Language Server not found at $LS_PATH"
    echo "       Download Windsurf Linux tarball and extract language_server_linux_x64 to $LS_PATH"
    echo "       Then run: chmod +x $LS_PATH"
    echo ""
    echo "       Quick download method:"
    echo "       1. Download from: https://windsurf.com/download"
    echo "       2. Extract: tar xzf windsurf-*.tar.gz"
    echo "       3. Find and copy: cp language_server_linux_x64 $LS_PATH"
    echo "       4. chmod +x $LS_PATH"
fi

# Create .env if not exists
if [ ! -f .env ]; then
    echo "[4/5] Creating .env from template..."
    cp .env.docker .env
    echo "       IMPORTANT: Edit .env to set your API_KEY and DASHBOARD_PASSWORD"
else
    echo "[4/5] .env already exists, skipping"
fi

# Create empty accounts.json if not exists
if [ ! -f accounts.json ]; then
    echo "[]" > accounts.json
fi

# Build and start
echo "[5/5] Building and starting container..."
docker compose up -d --build

echo ""
echo "=== Deployment Complete ==="
echo "Dashboard:  http://$(hostname -I | awk '{print $1}'):3003/dashboard"
echo "API:        http://$(hostname -I | awk '{print $1}'):3003/v1"
echo ""
echo "Useful commands:"
echo "  docker compose logs -f          # View logs"
echo "  docker compose down             # Stop service"
echo "  docker compose up -d --build    # Rebuild and restart"
echo "  docker compose restart          # Restart service"
