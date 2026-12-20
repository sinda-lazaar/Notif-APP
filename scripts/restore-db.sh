#!/usr/bin/env bash
# T34: restore an export into the DEVELOPMENT project, to prove exports work.
#
#   DEV_DB_URL='postgresql://...development project...' \
#     ./scripts/restore-db.sh /path/to/alert-app-real-YYYY-MM-DD.dump
#
# Never point DEV_DB_URL at the real-use project.
set -euo pipefail

: "${DEV_DB_URL:?Set DEV_DB_URL to the development project connection string}"
DUMP="${1:?Give the export file as the first argument}"

read -r -p "This replaces the public data of the DEVELOPMENT project. Type 'dev' to go on: " answer
[ "$answer" = "dev" ] || { echo "Stopped."; exit 1; }

pg_restore --dbname="$DEV_DB_URL" --no-owner --no-privileges --clean --if-exists \
  --schema=public "$DUMP"

psql "$DEV_DB_URL" -Atc "select 'members: ' || count(*) from public.members
  union all select 'alerts: ' || count(*) from public.alerts"
