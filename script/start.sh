#!/bin/sh
set -e

echo "Pushing database schema..."
npx drizzle-kit push --force

echo "Starting DockerProxmox..."
exec node dist/index.cjs
