#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Node.js is not installed. Please install Node.js LTS from https://nodejs.org"
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "First-time setup: installing packages..."
  npm install
fi

if [ ! -f "dist/index.html" ]; then
  echo "Building app for fast offline launch..."
  npm run build
fi

echo "Starting Amritha's Learning Studio on http://127.0.0.1:4173 ..."
if command -v open >/dev/null 2>&1; then
  (sleep 2 && open "http://127.0.0.1:4173") &
elif command -v xdg-open >/dev/null 2>&1; then
  (sleep 2 && xdg-open "http://127.0.0.1:4173") &
fi

npm run preview
