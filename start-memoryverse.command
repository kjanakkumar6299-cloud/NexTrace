#!/bin/bash
set -e
cd "$(dirname "$0")"
if ! command -v docker >/dev/null 2>&1; then
  echo "Docker Desktop is required for the bundled multi-language runner."
  echo "Install/open Docker Desktop, then run this file again."
  read -p "Press Enter to close..."
  exit 1
fi
docker compose up --build -d
echo
echo "MemoryVerse starting. Open http://localhost:8080 after the containers are healthy."
echo "Piston API: http://localhost:2000"
read -p "Press Enter to close..."
