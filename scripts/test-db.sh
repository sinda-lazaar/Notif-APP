#!/usr/bin/env bash
# Applies every migration to a fresh local Postgres database, then runs every
# test file in tests/db/*.sql. Stops at the first failure.
#
# Needs a local Postgres. Connection settings come from the usual PG* variables,
# for example: PGHOST=/tmp PGPORT=54329 PGUSER=postgres ./scripts/test-db.sh
set -euo pipefail

cd "$(dirname "$0")/.."
DB="${TEST_DB:-notif_test}"

psql -q -v ON_ERROR_STOP=1 -d postgres -c "drop database if exists $DB" -c "create database $DB"

run() { psql -q -X -t -v ON_ERROR_STOP=1 -d "$DB" -f "$1"; }

run tests/db/local/00_supabase_stub.sql

for f in supabase/migrations/*.sql; do
  echo "migration: $f"
  run "$f"
done

for f in tests/db/*.sql; do
  [ -e "$f" ] || continue
  echo "test: $f"
  run "$f" 2>&1 | sed -n "s/^psql:[^:]*:[0-9]*: NOTICE:  /  /p; /ERROR/p"
done

echo "All database tests passed."
