#!/usr/bin/env bash
# One-command deploy for the Redbelly Network public dashboard.
#
# Usage:
#   ./scripts/deploy.sh vercel   # deploy to Vercel (prompts for login on first run)
#   ./scripts/deploy.sh docker   # build + run self-hosted via docker compose
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

target="${1:-}"

if [[ -z "$target" ]]; then
  echo "Usage: $0 <vercel|docker>" >&2
  exit 1
fi

case "$target" in
  vercel)
    echo "==> Deploying to Vercel"
    npx --yes vercel --prod
    ;;
  docker)
    echo "==> Building and starting self-hosted container via docker compose"
    if [[ ! -f .env ]] && [[ -f .env.example ]]; then
      echo "No .env found — copying .env.example. Edit it before redeploying if needed."
      cp .env.example .env
    fi
    docker compose up -d --build
    echo "==> Dashboard running at http://localhost:3000"
    ;;
  *)
    echo "Unknown target: $target (expected 'vercel' or 'docker')" >&2
    exit 1
    ;;
esac
