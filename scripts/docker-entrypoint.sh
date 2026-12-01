#!/bin/sh
set -eu

echo "[entrypoint] Applying database migrations"
npx prisma migrate deploy

echo "[entrypoint] Seeding reference data"
npx prisma db seed

if [ "${NEXT_TELEMETRY_DISABLED:-0}" = "1" ]; then
  echo "[entrypoint] Starting Nexa"
fi

exec npm start
