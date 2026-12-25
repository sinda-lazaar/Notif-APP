#!/usr/bin/env bash
# T34: export the real-use database (the free plan has no automatic backup).
#
#   REAL_DB_URL='postgresql://postgres.<ref>:<password>@<host>:5432/postgres' \
#     ./scripts/export-db.sh /path/to/shared/safe/place
#
# REAL_DB_URL: Supabase dashboard > Connect > Session pooler. Keep it out of
# the repository and out of shell history (for example: read -s REAL_DB_URL).
# The output folder must be the team's shared safe place, never this repository.
set -euo pipefail

: "${REAL_DB_URL:?Set REAL_DB_URL to the real-use project connection string}"
OUT_DIR="${1:?Give the folder of the shared safe place as the first argument}"

repo_root="$(cd "$(dirname "$0")/.." && pwd)"
out_abs="$(cd "$OUT_DIR" && pwd)"
case "$out_abs/" in
  "$repo_root"/*) echo "Refusing to write an export inside the repository" >&2; exit 1 ;;
esac

stamp="$(date -u +%Y-%m-%d)"
file="$out_abs/alert-app-real-$stamp.dump"

# Only the app's data: the public schema and the Auth users it points to.
pg_dump --dbname="$REAL_DB_URL" \
  --format=custom --no-owner --no-privileges \
  --schema=public --schema=auth \
  --file="$file"

echo "Export written: $file ($(du -h "$file" | cut -f1))"
